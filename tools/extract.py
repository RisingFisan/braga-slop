"""Download an OpenStreetMap district extract and cache the features around Braga.
Run from the root, with osmium and requests installed.
"""
import json
import sys
import math
from pathlib import Path
import requests

cache = Path(".cache")
cache.mkdir(exist_ok=True)
sys.path.insert(0,str(cache/"python"))
import osmium as osm

source = cache/"braga.osm.pbf"
if not source.exists():
    with requests.get('https://download.openstreetmap.fr/extracts/europe/portugal/braga-latest.osm.pbf',timeout=120) as r:
        r.raise_for_status()
        source.write_bytes(r.content)

lat0,lon0=41.5500,-8.4250
mx,mz=83427.9,111062.1
def xy(pt):
    return [round((pt.lon-lon0)*mx,1),round((lat0-pt.lat)*mz,1)]
def keep(pt):
    return pt.valid() and 41.467<pt.lat<41.62 and -8.549<pt.lon<-8.327
def line(nodes):
    return [xy(n.location) for n in nodes if n.location.valid()]

if __name__ == "__main__":
    with osm.io.Reader(str(source)) as f: print("Source",f.header().get('osmosis_replication_timestamp'))
    ns,ws,rs=0,0,0
    with open(cache/"data.jsonl","w",encoding='utf8') as out:
        for obj in osm.FileProcessor(str(source)).with_locations().with_areas():
            if obj.is_node():
                if not obj.tags or not keep(obj.location): continue
                pts = xy(obj.location)
                ns+=1
                kind='n'
            elif obj.is_way():
                if not obj.tags or len(obj.nodes)<2 or not (keep(obj.nodes[0].location) or keep(obj.nodes[-1].location) or keep(obj.nodes[len(obj.nodes)//2].location)): continue
                pts = line(obj.nodes)
                if len(pts)<2:continue
                kind='w'
                ws+=1
            elif obj.is_area() and not obj.from_way():
                pts=[]
                for ring in obj.outer_rings():
                    if not keep(ring[0].location):continue
                    pts.append([line(ring)]+[line(hole) for hole in obj.inner_rings(ring)])
                if not pts:continue
                kind='r'
                rs+=1
            else:
                continue
            out.write(json.dumps([kind,obj.orig_id() if kind=='r' else obj.id,dict(obj.tags),pts],separators=(',',':'),ensure_ascii=False)+'\n')
    print(ns,"nodes,",ws,"ways,",rs,"relations")
