"""Prepare water polygons independently from the land and transport layers.

Retain surveyed riverbanks in preference to estimated centre-line widths.
A road crossing a narrow, uncovered stream gets a culvert if it has no deck.
Split the result into 96 m cells so the client streams real water meshes.
"""
from pathlib import Path
import math
from shapely import box, Polygon, LineString, union_all, STRtree, orient_polygons, set_precision
from shapely.errors import GEOSException

SIZE=96

def polys(geometry):
    if geometry.is_empty:
        return
    if geometry.geom_type=='Polygon':
        if geometry.area>.33:yield geometry
    elif hasattr(geometry,'geoms'):
        for part in geometry.geoms:
            yield from polys(part)

def work(line):
    return LineString([(x*.1,z*.1) for x,z in zip(line[::2],line[1::2])])

def prepare(bodies,ways,bounds):
    limit=box(bounds[0]-96,bounds[1]-96,bounds[2]+96,bounds[3]+96)
    still=[]
    broad=[]
    streams=[]
    channels=[]
    for i,t,g in bodies:
        if not limit.intersects(g):continue
        g=g.intersection(limit)
        if i in (361989834,19663610): # Penide and Ruães reservoirs
            still.append((3,-17027 if i==361989834 else -16536,g))
        elif t.get('water')=='river' or t.get('waterway')=='riverbank':
            broad.append(g)
            continue
        else:
            pool=t.get('leisure')=='swimming_pool' or t.get('water') in ('wastewater','basin')
            indoor=pool and (str(t.get('swimming_pool','')).lower() in ('indoor','roof','covered')
                or str(t.get('location','')).lower() in ('indoor','inside','roof')
                or str(t.get('indoor','')).lower() in ('yes','true','1')
                or bool(t.get('building') and t.get('building')!='no'))
            if indoor:continue
            still.append((0 if pool else 1,0,g))

    # Process the fine stream network separately. Remove narrow roads at
    # grade here. The real bridges leave open water beneath their decks.
    culverts=[]
    for kind,width,style,flags,n,p in ways:
        if kind==10:
            radius=max(.68,min(12,width*.05))
            piece=work(p).intersection(limit)
            if piece.is_empty:continue
            bank=piece.buffer(radius,quad_segs=3,join_style='round')
            (channels if radius>=2.6 else streams).append(bank)
        elif kind<12 and not flags&6:
            culverts.append((work(p),max(.48,width*.05+.22)))
    tree=STRtree([g for g,_ in culverts])
    def carve(g):
        cutters=[culverts[j][0].buffer(culverts[j][1],quad_segs=2) for j in tree.query(g,predicate='intersects')]
        if cutters:g=g.difference(union_all(cutters))
        return g
    areas=[geom for _,_,geom in still]
    banks=union_all(broad)
    existing=union_all(areas)
    # The mapped outline of Rio Este is often considerably more precise
    # than a symmetrical buffer. Use the buffer only where banks are absent.
    additional=union_all(channels).difference(banks.buffer(.82,quad_segs=2))
    connection=union_all(channels).intersection(banks.buffer(.86)).intersection(additional.buffer(1.05))
    channel=union_all([banks,additional,connection]).difference(existing)
    for part in polys(channel):
        for g in polys(carve(part)):still.append((2,0,g))
    smaller=union_all(streams).difference(existing).difference(channel)
    for part in polys(smaller):
        for g in polys(carve(part)):still.append((4,0,g))
    result=[]
    for kind,level,geometry in still:
        for poly in polys(geometry):
            poly=set_precision(poly.simplify(.105),.01)
            if poly.is_empty:continue
            x0,z0,x1,z1=poly.bounds
            cx,cz=poly.representative_point().coords[0]
            for i in range(math.floor(x0/SIZE),math.floor(x1/SIZE)+1):
                for j in range(math.floor(z0/SIZE),math.floor(z1/SIZE)+1):
                    clipped=poly.intersection(box(i*SIZE,j*SIZE,(i+1)*SIZE,(j+1)*SIZE))
                    for piece in polys(clipped):
                        fixed=orient_polygons(piece)
                        def encode(ring):
                            return [round(c*100) for pt in ring.coords[:-1] for c in pt]
                        rings=[encode(fixed.exterior)]+[encode(r) for r in fixed.interiors if Polygon(r).area>.25]
                        result.append([i,j,kind,level,round(cx*10),round(cz*10),rings])
    print("Water",len(bodies),"surveyed polygons and",len(streams)+len(channels),"centre lines in",len(result),"patches",flush=True)
    return result
