"""Extract service yards before the final paving pass."""
from pathlib import Path
import math, json, gzip
from shapely import Point, Polygon, box
from hydrology import polys

CITY=Path('assets/city.json.gz')
data=json.loads(gzip.decompress(CITY.read_bytes()))
fuel=[s for s in data['services'] if s['kind']=='fuel']
yards=[]
with open('.cache/data.jsonl',encoding='utf8') as raw:
    for row in raw:
        if '"fuel"' not in row:continue
        kind,number,tags,coords=json.loads(row)
        if kind=='n' or tags.get('amenity')!='fuel':continue
        for parts in ([ [coords] ] if kind=='w' else coords):
            g=Polygon(parts[0],parts[1:]).buffer(0)
            if g.area>19:yards.append(g)
floors=[]
known=0
for s in fuel:
    x,z,a=s['canopyX'],s['canopyZ'],s['canopyA']
    p=list(zip(s['canopyRing'][::2],s['canopyRing'][1::2]))
    deck=Polygon(p).buffer(.62,quad_segs=2)
    mapped=next((yard for yard in yards if yard.distance(Point(x,z))<4),None)
    if mapped is not None:
        deck=deck.union(mapped)
        known+=1
    else:
        deck=deck.buffer(2.38,quad_segs=2)
    # Asphalt lanes take priority. Join both the turning lane and the
    # validated stopping position to the forecourt if they pass its edge.
    deck=deck.union(Point(s['driveX'],s['driveZ']).buffer(3.28,quad_segs=3))
    for poly in polys(deck):
        floors.append([[v for pos in ring.coords[:-1] for v in (round(pos[0]*100),round(pos[1]*100))]
                       for ring in [poly.exterior,*poly.interiors]])
data['forecourts']=floors
CITY.write_bytes(gzip.compress(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=7,mtime=0))
print(known,'mapped forecourts and',len(fuel)-known,'adapted from canopy and access geometry.')
