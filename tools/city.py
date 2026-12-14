"""Pack OSM ways, points, and building rings for the browser.
World +x is east, +z is south. Coordinates are signed decimetres in the file.
The resulting database includes OpenStreetMap data © contributors, ODbL 1.0.
"""
import json, gzip, math, re, collections
from pathlib import Path
from shapely import STRtree, Polygon, LineString, Point, box, orient_polygons
from shapely import union_all, set_precision
from shapely.ops import split
from extract import cache
from hydrology import prepare as prepare_water

OUT=Path('assets/city.json.gz')
bounds=(-6144,-5376,6144,7424)
extent=box(bounds[0]-400,bounds[1]-400,bounds[2]+400,bounds[3]+400)
streets={
    'motorway':(0,8.0), 'trunk':(0,8.0), 'primary':(1,7.6),
    'secondary':(1,7.2), 'tertiary':(2,6.6), 'unclassified':(2,5.6),
    'motorway_link':(2,4.5),'trunk_link':(2,4.5),'primary_link':(2,4.3),'secondary_link':(2,4.3),'tertiary_link':(2,4.1),
    'residential':(3,5.7),'living_street':(3,4.8),'service':(4,4.4),'track':(5,3.8),
    'raceway':(4,6.6),
    'pedestrian':(6,5.8),'cycleway':(7,2.2),'footway':(8,1.8),'path':(8,1.5),'steps':(9,1.8),
}
def smooth_track(line):
    ring=line[:-1]
    result=[]
    for i,b in enumerate(ring):
        a,c,d=ring[i-1],ring[(i+1)%len(ring)],ring[(i+2)%len(ring)]
        dist=math.dist(b,c)
        def tangent(p,q,length):
            gain=length/max(.1,math.dist(p,q))
            return [(v-u)*gain for u,v in zip(p,q)]
        m=tangent(a,c,min(dist,math.dist(a,b)*1.5))
        n=tangent(b,d,min(dist,math.dist(c,d)*1.5))
        count=max(1,math.ceil(dist/5))
        for j in range(count):
            t=j/count
            result.append([round(b[k]*(1+2*t)*(1-t)**2+c[k]*t*t*(3-2*t)+m[k]*t*(1-t)**2-n[k]*t*t*(1-t),1) for k in (0,1)])
    return result+result[:1]

names={'':0}
buildings=[]
ways=[]
areas=[]
points=[]
blocks=[]
building_refs=[]
bodies=[]
metadata={}
street_data={}
road_materials=('','asphalt','sett','paving_stones','concrete','cobblestone','metal','wood','compacted','gravel','fine_gravel','earth','ground','unpaved','dirt','unhewn_cobblestone')
def street_properties(tags,highway):
    # Directions are stored relative to the final, possibly reversed way.
    rev=tags.get('oneway')=='-1'
    def sidewalk(side):
        val=tags.get('sidewalk:'+side,tags.get('sidewalk:both',tags.get('sidewalk')))
        if val in (side,'both','yes','footway'):return 1
        if val in ('no','none','right','left'):return 2
        if val=='separate':return 3
        return 0
    walks=sidewalk('right' if rev else 'left')+4*sidewalk('left' if rev else 'right')
    material=tags.get('surface')
    paint=tags.get('lane_markings')
    flags=(1 if paint=='yes' else 2 if paint=='no' else 0)
    flags|=4 if tags.get('footway')=='sidewalk' else 0
    flags|=8 if 'link' in highway else 0
    flags|=16 if tags.get('service')=='parking_aisle' else 0
    flags|=32 if tags.get('footway')=='traffic_island' else 0
    flags|=64 if tags.get('lit')=='yes' else 0
    flags|=128 if tags.get('access')=='private' else 0
    flags|=256 if tags.get('junction')=='circular' else 0
    fwd,bwd=('backward','forward') if rev else ('forward','backward')
    turns=tags.get('turn:lanes:'+fwd,tags.get('turn:lanes',''))
    return [int(number(tags.get('lanes'))),int(number(tags.get('lanes:'+fwd))),
            walks,material and road_materials.index(material) if material in road_materials else 0,
            flags,int(number(tags.get('maxspeed'))),tags.get('ref',''),turns,tags.get('turn:lanes:'+bwd,'')]

road_space=[]
passages=[]
building_class={
  1: 'house terrace detached semidetached_house',
  2: 'apartments residential dormitory hotel',
  3: 'industrial warehouse commercial supermarket farm_auxiliary retail sports_centre',
  4: 'garage garages shed kiosk transformer_tower storage_tank service',
  5: 'cathedral church chapel wayside_shrine monastery',
  6: 'school university civic museum public government train_station hospital library',
  7: 'ruins',
}
classes={s:n for n,values in building_class.items() for s in values.split()}
def number(t,otherwise=0):
    try:return float(str(t).strip().split(' ')[0].split(';')[0].replace(',','.'))
    except ValueError:return otherwise
def flat(q):
    return [int(round(c*10)) for pt in q for c in pt]
def rings(g):
    g=orient_polygons(g)
    return [flat(g.exterior.coords[:-1])]+[flat(i.coords[:-1]) for i in g.interiors if Polygon(i).area>5]
def polygon(outer,holes=[],eps=.18):
    if len(outer)<3:return None
    g=Polygon(outer,[r for r in holes if len(r)>3])
    if not g.is_valid: g=g.buffer(0)
    if g.geom_type=='MultiPolygon': g=max(g.geoms,key=lambda r:r.area)
    if g.geom_type!='Polygon' or g.is_empty or g.area<.65 or not g.intersects(extent):return None
    return g.simplify(eps)
def insert_building(i,t,g):
    if g.area<4.2:return
    if t['building'] in ('no','roof','carport','bridge','stadium','construction'):return
    if number(t.get('layer'))<0 or t.get('location')=='underground':return
    if not i:
        # Satellite outlines occasionally interpret the roof overhangs at
        # these schools as extra blocks, hiding entrances and arcades.
        l,n,r,s=g.bounds
        if any(abs((l+r)*.5-X)<1.9 and abs((n+s)*.5-Z)<1.9 for X,Z in
               [(742.7,-671),(756.1,-708.3),(583,-751),(533.8,-735.5),
                (523.7,-762.6),(599.3,-637),(619.7,-641.5),(638.4,-646.9),
                (1326,-291.85),(1305.1,-303.95),(1286.8,-312.4)]):return
    floors=max(0,min(23,round(number(t.get('building:levels')))))
    h=number(t.get('height'),number(t.get('building:height')))
    category=classes.get(t['building'],0)
    if h<2.1 or h>88: h=0
    if i and g.area<20 and not floors and category==0:category=4
    buildings.append([i,category,floors,round(h*10),rings(g)])
    building_refs.append(g)
    blocks.append(g)
def indoor_pool(t):
    """Indoor/covered pools are building interiors, not open water."""
    if t.get('leisure')!='swimming_pool':return False
    return (str(t.get('swimming_pool','')).lower() in ('indoor','roof','covered')
        or str(t.get('location','')).lower() in ('indoor','inside','roof')
        or str(t.get('indoor','')).lower() in ('yes','true','1')
        or bool(t.get('building') and t.get('building')!='no'))
def read():
    pools=[]
    for line in (cache/'data.jsonl').open(encoding='utf8'):
        k,i,t,p=json.loads(line)
        if k=='n':
            x,z=p
            if not (bounds[0]-100<x<bounds[2]+100 and bounds[1]-100<z<bounds[3]+100):continue
            category=None
            if t.get('natural')=='tree':
                category=1 if t.get('leaf_type')=='needleleaved' else 0
            elif t.get('highway') in ('street_lamp','crossing','bus_stop','traffic_signals','stop'):
                category={'street_lamp':2,'crossing':3,'bus_stop':4,'traffic_signals':5,'stop':6}[t['highway']]
                if category==3 and t.get('crossing')=='unmarked':continue
            elif t.get('amenity') in ('bench','fountain','drinking_water'):
                category={'bench':7,'fountain':8,'drinking_water':9}[t['amenity']]
            if category is not None:points.extend([category,round(x*10),round(z*10)])
            continue
        if k=='w':
            if not extent.intersects(LineString(p)):continue
            hw=t.get('highway','')
            if hw in streets and t.get('area')!='yes' and not t.get('indoor')=='yes':
                kind,width=streets[hw]
                if t.get('access')=='private' and kind==4 and len(p)<4:continue
                covered=t.get('tunnel')=='building_passage' or t.get('covered')=='yes'
                ow=t.get('oneway') in ('yes','1','-1') or t.get('junction')=='roundabout' or hw=='motorway'
                if t.get('oneway')=='-1':p=p[::-1]
                lanes=number(t.get('lanes'),0)
                if kind<=3:
                    if lanes:width=max(3.55,min(16,lanes*3.15+.45))
                    elif ow and kind in (1,2,3): width=max(3.5,width*.68)
                width=number(t.get('width'),width)
                width=max(.75,min(width,18))
                surf=t.get('surface')
                style=0
                if kind>=6 or surf in ('sett','cobblestone','paving_stones','unhewn_cobblestone'):style=1
                if kind==5 or surf in ('unpaved','dirt','earth','ground','fine_gravel','compacted','gravel') or (hw=='path' and not surf):style=2
                if hw=='cycleway':style=3
                if hw=='footway' and t.get('footway')=='crossing':continue
                nm=t.get('name',t.get('ref',''))
                flags=int(ow)+2*int('bridge' in t)+4*int('tunnel' in t and not covered)+8*int(t.get('junction')=='roundabout')+16*int(covered)+32*int(hw=='raceway')
                if hw=='raceway' and i==104661118:
                    # Insert short tangent transitions at the sampled bends.
                    # Every original node (including pit connections) is retained.
                    p=smooth_track(p)
                if covered:
                    passages.append(LineString(p).buffer(max(1.11,width*.473),quad_segs=2))
                ways.append([kind,round(10*width),style,flags,names.setdefault(nm,len(names)),flat(p)])
                attributes=street_properties(t,hw)
                if any(attributes):street_data[len(ways)-1]=attributes
                if flags&6:
                    metadata[len(ways)-1]=[i,int(number(t.get('layer'),-1 if flags&4 else 1)),t.get('bridge',''),t.get('access',''),t.get('service','')]
                if not flags&4:road_space.append((LineString(p),width*.44))
                continue
            if t.get('waterway') in ('river','stream','canal') and not t.get('tunnel'):
                ways.append([10,round(number(t.get('width'),7 if t['waterway']=='river' else 2)*10),0,0,0,flat(p)])
                continue
            if t.get('railway') in ('rail','funicular') and not t.get('tunnel'):
                flags=2 if t.get('bridge') and t.get('bridge')!='no' else 0
                ways.append([11,28,0,flags,0,flat(p)])
                if flags:metadata[len(ways)-1]=[i,int(number(t.get('layer'),1)),t.get('bridge',''),'','']
                continue
            if t.get('aeroway') in ('runway','taxiway') and p[0]!=p[-1]:
                ways.append([12,240 if t['aeroway']=='runway' else 84,0,0,0,flat(p)])
                continue
            if p[0]!=p[-1]:continue
        for parts in (p if k=='r' else [[p]]):
            if t.get('building') and not t.get('building:part')=='roof':
                g=polygon(parts[0],parts[1:],.10)
                if g is not None:insert_building(i,t,g)
                continue
            land=t.get('landuse')
            nat=t.get('natural')
            amen=t.get('amenity')
            lei=t.get('leisure')
            area=None
            if t.get('highway') in ('pedestrian','footway','steps','living_street','service') or t.get('place')=='square' or t.get('area:highway') in ('pedestrian','footway','sidewalk'):area=0
            elif nat in ('water','bay') or t.get('waterway')=='riverbank' or (lei=='swimming_pool' and not indoor_pool(t)):area=1
            elif nat in ('wood','scrub','heath') or land=='forest':area=2
            elif land in ('grass','meadow','village_green','recreation_ground','cemetery','allotments') or lei in ('park','garden','dog_park','playground','nature_reserve') or nat=='grassland':area=3
            elif land in ('farmland','vineyard','orchard','farmyard','plant_nursery'):area=4
            elif land in ('residential','industrial','commercial','retail','construction','railway') or amen in ('school','college','university','hospital'):area=5
            elif amen=='parking' or t.get('area:highway') in ('residential','primary','secondary','tertiary','unclassified'):area=6
            elif lei in ('pitch','stadium','track'):area=7
            elif land=='flowerbed' or lei=='flowerbed':area=8
            elif amen=='fountain' or t.get('man_made')=='fountain':area=9
            if area is not None:
                g=polygon(parts[0],parts[1:],.25 if area in (1,2,3,4,5) else .08)
                if g is not None:
                    if i==22660782 and area==1:
                        # The small planted island and two short rustic bridges
                        # are visible in the municipal park photographs. The
                        # water outline has no island, so fit it inside the bank.
                        island=Polygon([(365.7,1057.1),(366.3,1054.3),(368.8,1051.7),
                            (373.3,1050.7),(377.8,1052.8),(379.7,1056.9),(378.3,1060.7),
                            (374.9,1062.5),(369.7,1061.7),(366.7,1059.7)])
                        g=g.difference(island)
                    swim=lei=='swimming_pool' and area==1
                    if swim:pools.append((g,len(bodies),len(areas),len(blocks)))
                    if area==1:bodies.append((i,t,g))
                    if area in (0,1,7,9):blocks.append(g)
                    areas.append([area,rings(g)])
    if pools:
        # Drop any pool whose polygon sits inside a mapped building footprint,
        # even when the extract omits an explicit indoor tag.
        tree=STRtree(building_refs);dropb=set();dropa=set();dropk=set()
        for g,bi,ai,ki in pools:
            pt=g.representative_point()
            inside_any=any(building_refs[int(j)].contains(pt) for j in tree.query(pt))
            if inside_any or g.area<.33:
                dropb.add(bi);dropa.add(ai);dropk.add(ki)
        if dropa:
            bodies[:]=[v for n,v in enumerate(bodies) if n not in dropb]
            areas[:]=[v for n,v in enumerate(areas) if n not in dropa]
            for n in dropk:blocks[n]=Polygon()
            print('Skipped',len(dropa),'covered or tiny pools',flush=True)
    print('OSM',len(buildings),'buildings,',len(ways),'ways,',len(points)//3,'nodes,',len(areas),'areas',flush=True)

def components(g):
    if g.geom_type=='Polygon':
        if not g.is_empty and g.area>23:yield g
    elif g.geom_type in ('MultiPolygon','GeometryCollection'):
        for p in g.geoms:yield from components(p)

def subdivide(g,core,depth=0):
    """The satellite detector joins several adjoining houses under one roof.
    Estimate party walls in these blocks without enlarging their outline."""
    if depth>9 or g.area<(335 if core else 820):
        yield g
        return
    q=list(g.minimum_rotated_rectangle.exterior.coords)
    a,b,c=max(((q[i],q[i+1],q[i+2]) for i in (0,1)),key=lambda t:math.dist(t[0],t[1]))
    L=math.dist(a,b)
    if L<(20 if core else 42):
        yield g
        return
    t=round(L/(13 if core else 22))
    mid=(max(1,t//2)/max(2,t)) if t<=5 else .5
    x,z=a[0]+(b[0]-a[0])*mid,a[1]+(b[1]-a[1])*mid
    dx,dz=c[0]-b[0],c[1]-b[1]
    parts=list(components(split(g,LineString([(x-dx,z-dz),(x+dx*2,z+dz*2)]))))
    if len(parts)<2:
        yield g
        return
    for p in parts:
        if p.area>=27 and not p.buffer(-1.5).is_empty:
            yield from subdivide(p,core,depth+1)

def ground_floors():
    """Give mapped covered streets a clear opening while keeping upper storeys."""
    index=STRtree(passages)
    n=0
    for b,g in zip(buildings,building_refs):
        cuts=[passages[j] for j in index.query(g,predicate="intersects")]
        if not cuts:continue
        r=g.difference(union_all(cuts))
        if g.area-r.area<1:continue
        q=[]
        for part in components(r):
            p=set_precision(part.simplify(.092),.1)
            if p.geom_type=='Polygon' and not p.is_empty:q.append(rings(p))
        b.append(q)
        n+=1
    print(len(passages),'covered segments,',n,'cut-outs',flush=True)

def add_more():
    tree=STRtree(blocks)
    roads=STRtree([p[0] for p in road_space])
    old=len(buildings)
    # Keep landmarks, courtyards, public gardens, footways, open water and
    # carriageways clear even when a predicted footprint bridges the street.
    extra=[Polygon([(flat[i]/10,flat[i+1]/10) for i in range(0,len(flat),2)]).buffer(0)
           for k,rings in areas if k in (3,6,8) for flat in rings[:1]]
    extra.extend([box(-529,-1515,-275,-1262),box(244,1114,485,1375),
                  box(-411,389,-369,437),box(3839,-545,3958,-484),
                  box(-386,-32,-351,-17),box(-143,211,-114,241),
                  # Clear forecourts and light wells in front of heritage sites.
                  box(-287,-136,-264,-87),box(65,49,94,77),box(192,182,221,208),
                  box(-815,112,-737,199),box(-115,-397,-96,-361),
                  box(-205,376,-156,441),box(-138,113,-79,187),
                  box(112,65,161,124),box(-307,-242,-263,-207),
                  box(282,-146,333,-115),box(-285,-4339,-245,-4270),
                  box(12,-5,40,17),box(-191,-60,-157,-49)])
    dense=STRtree(blocks+extra)
    cut_count=0
    for h,p in json.loads((cache/'footprints.json').read_text()):
        x,z=p[0]
        g=polygon(p,eps=.28)
        if g is None or g.area<19:continue
        core=(-540<x<655 and -590<z<506)
        if core or (-1750<x<2260 and -1930<z<1875 and g.area>=250):
            fixed=[dense.geometries[i] for i in dense.query(g,predicate="intersects")]
            affected=[road_space[i] for i in roads.query(g.buffer(10))]
            if fixed and any(a.contains(g) for a in fixed):continue
            if len(fixed)>2:
                g=g.difference(union_all(fixed).buffer(.12))
            elif fixed:g=g.difference(union_all(fixed).buffer(.14))
            if g.is_empty or g.area<33:continue
            streets=[p.buffer(r*1.22+.42,quad_segs=2) for p,r in affected if p.distance(g)<r*1.22+.5]
            if streets:g=g.difference(union_all(streets))
            if g.is_empty or g.area<33:continue
            g=g.buffer(-1.94,join_style="mitre").buffer(1.90,join_style="mitre").intersection(g)
            for block in components(g):
                if block.area<39:continue
                for piece in subdivide(block.simplify(.49),core):
                    if piece.area<32 or piece.buffer(-1.814).is_empty:continue
                    p=set_precision(piece.simplify(.28),.1)
                    if p.geom_type!='Polygon' or p.is_empty:continue
                    insert_building(0,{'building':'house' if core or p.area<326 else 'yes','height':h},p)
                    cut_count+=1
            continue
        if g.area>9000:continue
        if len(tree.query(g,predicate="intersects")):continue
        if any(road_space[i][0].distance(g)<road_space[i][1] for i in roads.query(g.buffer(7))):continue
        insert_building(0,{'building':'house' if g.area<295 else 'yes','height':h},g)
    print("Clipped blocks",cut_count,flush=True)
    print("Microsoft",len(buildings)-old,"additional footprints",flush=True)

def park_links():
    def path(seq,bridge=False):
        if bridge:metadata[len(ways)]=[0,1,'park','','']
        ways.append([8,15 if bridge else 18,1,2 if bridge else 0,0,flat(seq)])
    path([(351.3,1065.1),(355.2,1061.4),(358.1,1056.7)])
    path([(358.1,1056.7),(359.7,1056.8),(361.3,1056.9),(363.0,1057.0),(364.6,1057.1),(366.6,1057.2)],True)
    path([(366.6,1057.2),(370.5,1057.6),(373.2,1061.2)])
    path([(373.2,1061.2),(373.3,1062.9),(373.5,1064.7),(373.7,1066.4),(373.8,1068.4),(374.0,1070.5)],True)
    path([(374.0,1070.5),(373.9,1076.5),(368.3,1082.7)])

if __name__=="__main__":
    read()
    park_links()
    ground_floors()
    add_more()
    water=prepare_water(bodies,ways,bounds)
    payload=dict(bounds=bounds,buildings=buildings,roads=ways,areas=areas,points=points,names=list(names),water=water,meta=metadata,streets=street_data)
    with OUT.open('wb') as f:f.write(gzip.compress(json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=7,mtime=0))
    print(len(names),'road names,',OUT.stat().st_size,"bytes")
