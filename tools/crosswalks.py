"""Restore mapped pedestrian crossings in Braga's walking graph.

Run this after the city, paving, shop and infill passes. The game already
draws the road surface and zebra marks. These links only join existing
nodes, without duplicating asphalt or altering any shared road indices.
Source: © OpenStreetMap contributors, ODbL 1.0, from tools/extract.py.
"""
import argparse
from collections import defaultdict
import gzip
import json
import math
from pathlib import Path
import subprocess
import tempfile


CITY = Path("assets/city.json.gz")
OSM = Path(".cache/data.jsonl")
OUT = Path(".cache/crosswalks.json")


def pairs(flat):
    return zip(flat[::2], flat[1::2])


def crossings(path, bounds):
    west, north, east, south = bounds
    with path.open(encoding="utf-8") as data:
        for text in data:
            if '"crossing"' not in text:
                continue
            kind, _, tags, points = json.loads(text)
            # Other highway classes already enter the normal road graph.
            if (kind != "w" or tags.get("highway") != "footway"
                    or tags.get("footway") != "crossing"):
                continue
            if (tags.get("layer", "0") != "0"
                    or any(tags.get(k, "no") != "no" for k in ("bridge", "tunnel", "indoor"))
                    or tags.get("foot", tags.get("access")) in {"no", "private"}):
                continue
            if not all(west <= x <= east and north <= z <= south for x, z in points):
                continue
            line = []
            for x, z in points:
                p = (round(10 * x), round(10 * z))
                if not line or line[-1] != p:
                    line.append(p)
            if len(line) > 1:
                yield line


def join_pieces(ways, nodes):
    """Reconnect split OSM ways at otherwise unrepresented intermediate points."""
    ends = defaultdict(list)
    for i, line in enumerate(ways):
        ends[line[0]].append(i)
        ends[line[-1]].append(i)
    used = set()
    for i, line in enumerate(ways):
        if i in used:
            continue
        used.add(i)
        joined = list(line)
        for _ in range(2):
            while joined[-1] not in nodes:
                joint = joined[-1]
                adjacent = ends[joint]
                if len(adjacent) != 2:
                    break
                follow = next((j for j in adjacent if j not in used), None)
                if follow is None:
                    break
                used.add(follow)
                extra = ways[follow]
                joined.extend(extra[1:] if extra[0] == joint else extra[-2::-1])
            joined.reverse()
        yield joined


def follows_source(points, a, b):
    # There is no new graph node for a slight kerb deflection. Only join
    # directly when the chord stays within 40 cm of the mapped path.
    length = math.dist(a, b)
    if length <= .5:
        return False
    dx, dz = (b[0] - a[0]) / length, (b[1] - a[1]) / length
    last = 0
    for x, z in points:
        along = (x - a[0])*dx + (z - a[1])*dz
        across = (x - a[0])*dz - (z - a[1])*dx
        if not last <= along <= length or abs(across) > 4:
            return False
        last = along
    return True


def proposals(city, path):
    nodes = set()
    for kind, *_, flat in city["roads"]:
        if kind < 10:
            nodes.update(pairs(flat))
    ways = list(crossings(path, city["bounds"]))
    if not ways:
        raise ValueError(f"No matching OSM crossings in {path}")
    for line in join_pieces(ways, nodes):
        # Drop unsupported dangling ends and split at large unmapped bends.
        first = None
        current = []
        for i, b in enumerate(line):
            if b not in nodes:
                continue
            if first is not None:
                a = line[first]
                if follows_source(line[first+1:i], a, b):
                    if not current:
                        current.extend(a)
                    current.extend(b)
                elif current:
                    yield current
                    current = []
            first = i
        if current:
            yield current


# Check the same meshes, entrances, hydrography and grade separation used
# by the player. A cache or previous run of this pass never supplies links.
CHECK = """
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {World} from './src/world/world.js';
import {keyFor} from './src/world/spatial.js';
import {distance,mix} from './src/core/math.js';

const raw=JSON.parse(gunzipSync(readFileSync(process.argv[1])));
delete raw.crosswalks;
const heights=new Int16Array(Uint8Array.from(readFileSync('assets/elevation.bin')).buffer);
const w=new World(raw,heights);
const candidates=JSON.parse(readFileSync(0,'utf8'));
const links=[], rejected={};
const node=(line,i)=>w.nodes.get(keyFor(line[i]*.1,line[i+1]*.1));
function surface(n){
  if(!n)return false;
  return n.edges.some(({road:r})=>r.kind>0&&r.kind<10&&
    (!(r.flags&6)||r.underDeck)&&!r.underground&&r.meta?.[3]!=='private');
}
function ramp(x,z){
  const near=w.infra.at(x,z);
  if(!near)return false;
  // Approaching a ramp sideways can attach the walker to a different
  // level at some step sizes. Check its profile independently of motion.
  // Leave the surface streets over buried tunnels and under high decks.
  for(const id of new Set(near.map(s=>s.route.id))){
    const q=w.infra.pick(x,z,id,.4);
    if(!q||q.margin>.4||q.s.bore||q.route.rail)continue;
    if(Math.abs(q.delta)>.31&&q.delta<2.9)return true;
  }
  return false;
}
function clear(a,b){
  const count=Math.ceil(distance(a,b)/.15);
  let prev={x:a.x,z:a.z,level:null};
  let y=w.floor(a.x,a.z,null);
  for(let i=0;i<=count;i++){
    const x=mix(a.x,b.x,i/count),z=mix(a.z,b.z,i/count);
    if(w.blocked(x,z,.44))return 'walls';
    if(w.water(x,z))return 'water';
    if(w.infra.openCut(x,z))return 'cut';
    if(ramp(x,z))return 'ramp';
    const p=w.infra.move(prev,x,z,.36);
    if(p.wall||Math.abs(p.delta||0)>.32)return 'ramp';
    const floor=w.floor(x,z,p.level);
    if(!Number.isFinite(floor)||Math.abs(y-floor)>.34)return 'grade';
    prev=p;y=floor;
  }
}
function check(a,b){
  if(!surface(a)||!surface(b))return 'level';
  if(a.edges.some(e=>e.a===b||e.b===b))return 'existing';
  return clear(a,b)||clear(b,a);
}
for(const flat of candidates){
  let active=[];
  for(let i=2;i<flat.length;i+=2){
    const a=node(flat,i-2),b=node(flat,i);
    const reason=check(a,b);
    if(reason){
      rejected[reason]=(rejected[reason]||0)+1;
      if(active.length)links.push(active);
      active=[];
    }else{
      const edge={road:{kind:8},a,b};
      a.edges.push(edge);b.edges.push(edge);
      if(!active.length)active.push(flat[i-2],flat[i-1]);
      active.push(flat[i],flat[i+1]);
    }
  }
  if(active.length)links.push(active);
}
// A crossing between two dead-end islands is still disconnected. Test
// against the full network once all valid links have been attached.
for(const n of w.nodesList)n.footLink=false;
w.markNetwork(false);
const connected=links.filter(line=>node(line,0).footLink);
rejected.isolated=links.reduce((n,line)=>n+(node(line,0).footLink?0:line.length/2-1),0);
process.stdout.write(JSON.stringify({links:connected,rejected}));
"""


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()


def checked(path, candidates):
    result = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", CHECK, str(path)], input=encode(candidates)))
    links = result["links"]
    if not links:
        raise ValueError("No compatible pedestrian graph links")
    edge_count = sum(len(line)//2 - 1 for line in links)
    print(f"{len(links):,} crossing paths, {edge_count:,} walking graph edges")
    print("Omitted segments", result["rejected"])
    return links


def pack(path, original, city, links):
    if city.get("crosswalks") == links:
        print(f"{path} already up to date")
        return
    city["crosswalks"] = links
    data = gzip.compress(encode(city), compresslevel=7, mtime=0)
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix=path.name, delete=False) as temp:
        target = Path(temp.name)
        temp.write(data)
    try:
        if path.read_bytes() != original:
            raise RuntimeError(f"{path} changed while checking crossings")
        target.replace(path)
    finally:
        target.unlink(missing_ok=True)
    print(f"Packed crossings into {path}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", action="store_true", help="Update the city's walking graph")
    parser.add_argument("--city", type=Path, default=CITY, help="Override the input and pack path")
    parser.add_argument("--osm", type=Path, default=OSM, help="Local output from tools/extract.py")
    parser.add_argument("--out", type=Path, default=OUT, help="Output for graph-only crossings")
    args = parser.parse_args()
    original = args.city.read_bytes()
    city = json.loads(gzip.decompress(original))
    links = checked(args.city, list(proposals(city, args.osm)))
    args.out.parent.mkdir(exist_ok=True)
    args.out.write_bytes(encode(links))
    if args.pack:
        pack(args.city, original, city, links)


if __name__ == "__main__":
    main()
