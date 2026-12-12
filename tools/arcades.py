"""Recess ground-floor walls around passages located inside mapped buildings.

The full outer ring remains the building envelope for the upper floors. The
first five fields, indices and all mapped shop doors are left intact.
"""
from pathlib import Path
from math import sin, cos
import gzip
import json
from shapely import LineString, Polygon, STRtree, union_all, set_precision
from hydrology import polys

CITY=Path('assets/city.json.gz')
WAYS={1176388892:4.66,1462454983:2.28,468956666:6.94,1462712819:4.62,
    **{j:2.26 for j in (
    1364378514,1364378516,1464067685,1464067704,1469621058,1473971765,
    1206156982,1301308825,1301308832,1301308837,1301308840,
    1301308850,1301308857,1301308860,1301308882,1301308917,
    1189418013,1303521398,1302509213,1302509215)}}

def points(p):
    return [(x/10,z/10) for x,z in zip(p[::2],p[1::2])]

def shape(q):
    p=Polygon(points(q[0]),[points(r) for r in q[1:]])
    return p if p.is_valid else p.buffer(0)

def pack(g):
    return [[round(v*10) for point in list(r.coords)[:-1] for v in point]
            for r in (g.exterior,*g.interiors)]

def extend(data):
    strips=[]
    for i,meta in data['meta'].items():
        if meta[0] in WAYS:
            line=LineString(points(data['roads'][int(i)][5]))
            strips.append(line.buffer(WAYS[meta[0]]/2,join_style=2,cap_style=3))
    if not strips:return
    tree=STRtree(strips)
    for index,b in enumerate(data['buildings']):
        # Several intermediate apartment blocks share the covered sidewalk
        # but have no separately mapped ground-floor outline.
        has_parts=len(b)>5 and bool(b[5])
        if not has_parts and b[0] not in {602174117,1013197116,1013197115,1013197114}:continue
        base=union_all([shape(poly) for poly in b[5]]) if has_parts else shape(b[4])
        nearby=tree.query(base,predicate='dwithin',distance=.16)
        if not len(nearby):continue
        cut=union_all([strips[k] for k in nearby])
        if base.intersection(cut).area>=.16:
            walls=set_precision(base.difference(cut),.1)
            result=[pack(g) for g in polys(walls) if g.area>.46]
            if result:
                if len(b)<6:b.append(result)
                else:b[5]=result
        if len(b)<6 or not b[5]:continue
        # A polygon subtraction can reorder pieces and cyclically shift
        # their start vertices. Rebind the existing shops by position.
        for shop in data.get('businesses',[]):
            if shop.get('bIndex')!=index or (has_parts and shop.get('part') is None):continue
            u,v=cos(shop['a']),sin(shop['a'])
            ends=[(shop['tx']+s*u,shop['tz']+s*v) for s in (-shop['width']/2,shop['width']/2)]
            for part,rings in enumerate(b[5]):
                wall=points(rings[0])
                for i,p in enumerate(wall):
                    segment=LineString([wall[i-1],p])
                    if segment.buffer(.002).covers(LineString(ends)):
                        shop.update(part=part,edge=i*2)
                        break
                else:continue
                break
            else:raise ValueError('Passage intersects storefront '+shop['name'])

if __name__=='__main__':
    data=json.loads(gzip.decompress(CITY.read_bytes()))
    extend(data)
    packed=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
    CITY.write_bytes(gzip.compress(packed,compresslevel=7,mtime=0))

