"""Widen only the sealed part of Rua Cidade do Porto.

OpenStreetMap's way and lane count describe the running lanes. The orthophoto
also shows crosshatched shoulders and a long painted separator by the station.
Keep those pieces at asphalt level instead of painting through the footway.
Positive area is right of the direction of the source polyline.
"""
from shapely import Polygon
from shapely.ops import substring

def margins(index,line,road,add,walk,apron):
    if index in (806,12399,12331):
        # The central hatched refuge starts before the motorway viaduct and
        # ends where the left-turn bay begins across from the east platform.
        h=5.29
        bank=line.buffer(h,quad_segs=5)
        add(walk,line.buffer(h+1.66,quad_segs=4))
        add(apron,line.buffer(h+2.55,quad_segs=3))
        return bank
    if index in (9823,12503,13442,8394):
        # Leave the measured crossing across 13442 in its original kerbs.
        # The two shoulders taper independently at the bus stop.
        edge=[line]
        if index==13442:
            edge=[substring(line,0,line.length-24),substring(line,line.length-7,line.length)]
        for segment in edge:
            shoulder=5.82 if index in (9823,12503) else 5.985
            bank=segment.buffer(-shoulder,single_sided=True,quad_segs=4)
            bank=bank.union(segment.buffer(4.086,single_sided=True,quad_segs=4))
            road=road.union(bank)
            for k,v in [(-1,shoulder),(1,4.086)]:
                add(walk,segment.buffer(k*(v+1.45),single_sided=True,quad_segs=3))
                add(apron,segment.buffer(k*(v+1.763),single_sided=True,quad_segs=3))
        return road
    if index in (13443,8393):
        add(walk,line.buffer(6.78,quad_segs=4))
    # Aprons behind the bay rows, bounded by the setbacks of the actual
    # shopfronts. Existing mapped gardens, terrain openings and kerbs win.
    widths={
        7426:11.2,20517:13.6,13608:12.42,10273:14.5,20520:7.7,
        20518:7.28,7427:7.6,10276:16.5,10277:16.9,10278:15.118,
        1399:10.36,20521:9.89,10279:13.4,8364:14.8,8363:14.81
    }
    if index in widths:
        add(apron,line.buffer(-widths[index],quad_segs=3,single_sided=True))
    if index==8392:
        add(apron,line.buffer(11.13,quad_segs=3,single_sided=True))
    return road

def forecourts(add,apron,carpark,concrete,bay_index):
    # Drive-through and public footways at the foot of the roundabout.
    add(carpark,Polygon([(-1119,1709),(-1109,1686),(-1091,1688),(-1064,1704),
        (-1075,1727),(-1085,1739),(-1104,1727)]))
    add(apron,Polygon([(-1114,1707),(-1104,1693),(-1080,1710),(-1079,1721),
        (-1084,1730),(-1105,1720)]))
    # Perpendicular/angled parking at the car dealers. Fill the shallow
    # wedge from the line of parked cars to the glass of the showrooms.
    for q in [[(-767.4,1240.1),(-754.7,1248.5),(-777.8,1285.54),(-792.6,1281.55)],
              [(-958,1519),(-938,1533),(-957,1565),(-976,1553)],
              [(-982,1559),(-956,1562),(-973,1591),(-994,1582)]]:
        area=Polygon(q)
        for bay in bay_index.query(area,predicate='intersects'):
            area=area.difference(bay_index.geometries[bay].buffer(.33,quad_segs=2))
        if not area.is_empty:add(concrete,area)

