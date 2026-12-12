"""Survey Line 43 between Braga station and the Gualtar campus.

OSM relation 4285786 describes a round trip. Store only references into
the city's existing roads for the outbound leg. The official outbound
itinerary also calls at Santo Condestável (not in the OSM member list).
See https://tub.pt/uploads/horarios/43e.pdf.
"""
from pathlib import Path
import gzip
import json
import sys
import argparse

CACHE = Path(".cache")
sys.path.insert(0, str(CACHE / "python"))
import osmium as osm

CITY = Path("assets/city.json.gz")
STOPS = ["1722", "0042", "0226", "0228", "0049", "1399", "0054", "0370"]
RELATION = 4285786


def extract(city):
    members = []
    for rel in osm.FileProcessor(str(CACHE / "braga.osm.pbf"), osm.osm.RELATION):
        if rel.id == RELATION and rel.tags.get("route") == "bus":
            members = [m.ref for m in rel.members if m.type == 'w']
            break
    if not members:
        raise ValueError("No matching Line 43 relation in the extract")
    ways = {}
    needed = set(members)
    platforms = []
    for row in (CACHE / "data.jsonl").open(encoding="utf-8"):
        kind, osm_id, tags, p = json.loads(row)
        if kind == "w" and osm_id in needed:
            ways[osm_id] = tuple(round(v * 10) for xy in p for v in xy)
        if kind == "n" and tags.get("highway") == "platform" and tags.get("bus") == "yes":
            x, z = p
            x0, z0, x1, z1 = city['bounds']
            if not (x0 < x < x1 and z0 < z < z1):
                continue
            flags = sum(1 << i for i, key in enumerate(
                ['shelter', 'bench', 'bin', 'lit', 'passenger_information_display']) if tags.get(key) == 'yes')
            platforms.append([round(x * 10), round(z * 10), tags.get("name", ""), tags.get("ref", ""), flags])
    stops = {p[3]:p for p in city["streetscape"]["stops"] + platforms}
    for ref in STOPS:
        if ref not in stops:
            raise ValueError("Missing bus platform " + ref)
    roads = {tuple(p):idx for idx,(k,_,_,_,_,p) in enumerate(city['roads']) if k < 6}
    route = []
    end = None
    target = stops[STOPS[-1]]
    for osm_id in members:
        p = ways[osm_id]
        if end and end != p[:2]:
            raise ValueError("Discontinuous Line 43. Check relation at " + str(osm_id))
        route.append(roads[p])
        end = p[-2:]
        # Stop at the next junction after passing the university platform.
        if end[1] < target[1] - 25 and abs(end[0] - target[0]) < 220:
            break
    else:
        raise ValueError("Line 43 did not reach Gualtar")
    return dict(ways=route, stops=STOPS, platforms=platforms)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", action="store_true")
    args = parser.parse_args()
    city = json.loads(gzip.decompress(CITY.read_bytes()))
    result = extract(city)
    print("Line 43", len(result["ways"]), "roads,", len(STOPS), "platforms")
    if args.pack and city.get("transit") != result:
        city["transit"] = result
        data = json.dumps(city, ensure_ascii=False, separators=(",", ":")).encode()
        tmp = CITY.with_suffix(".tmp")
        tmp.write_bytes(gzip.compress(data, compresslevel=7, mtime=0))
        tmp.replace(CITY)


if __name__ == "__main__":
    main()
