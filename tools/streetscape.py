"""Add local street and building details to the offline city database."""
from pathlib import Path
import subprocess
import gzip
import json
import re
from shapely import STRtree, union_all, orient_polygons, set_precision, make_valid, box, Polygon, LineString

CITY=Path('assets/city.json.gz')
def color(value):
    v=value.lower().strip().lstrip('#')
    if re.fullmatch('[a-f0-9]{6}',v):return int(v,16)
    return dict(white=0xf5f2ea,gray=0x9a9c9b,grey=0x96948d,orange=0xe0814d,
                coral=0xe18463,beige=0xe9dfca,silver=0xbbc5c6,black=0x424143,
                red=0xce6053,green=0x506651,brown=0x8f6c52,yellow=0xf6d483).get(v,0)

def polygons(g):
    if g.is_empty:return
    if isinstance(g,Polygon):yield g
    elif hasattr(g,'geoms'):
        for p in g.geoms:yield from polygons(p)

def flatten(a):
    return [int(round(v*10)) for pt in a for v in pt]

def portals(data):
    """Where a shallow ramp enters an outline, leave an open lower floor.

    This also handles a satellite outline misinterpreting a covered walkway
    as a solid building. Keep indices and full upper storey footprints stable.
    """
    raw=json.loads(subprocess.check_output(['node','tools/cuts.mjs']))['access']
    cuts=[LineString([(x,z),(u,v)]).buffer(radius,quad_segs=3) for x,z,u,v,radius in raw]
    tree=STRtree(cuts)
    changes=0
    def read(q):
        return [(q[i]*.1,q[i+1]*.1) for i in range(0,len(q),2)]
    def packed(g):
        q=orient_polygons(g)
        return [flatten(ring.coords[:-1])for ring in [q.exterior,*q.interiors]]
    for b in data['buildings']:
        if b[0]==418994277:continue
        rings=b[4]
        g=make_valid(Polygon(read(rings[0]),[read(h) for h in rings[1:]]))
        entries=tree.query(g,predicate='intersects')
        if not len(entries):continue
        polygons_in=b[5] if len(b)>5 else [rings]
        mask=union_all([cuts[q] for q in entries])
        parts=[];diff=0
        for pi in polygons_in:
            geom=make_valid(Polygon(read(pi[0]),[read(h)for h in pi[1:]]))
            after=geom.difference(mask)
            diff+=geom.area-after.area
            for poly in polygons(set_precision(after.simplify(.063),.1)):
                if poly.area>.3:parts.append(packed(poly))
        if diff<.085:continue
        b[5:]=[parts];changes+=1
    print('Open lower floors at bridge and tunnel portals',changes)

def generate(data):
    lo,top,hi,bottom=data['bounds']
    area=box(lo,top,hi,bottom)
    pids={v[0] for v in data['buildings'] if v[0]}
    ways={tuple(p):idx for idx,(k,_,_,_,_,p) in enumerate(data['roads']) if k<10}
    districts=[];stops=[];signs=[];directions={};look={};outlets=[];rows=[];racks=[]
    bins=[];recycling=[];post=[];charging=[];atm=[];bollards=[];art=[]
    eligible={'bank','pharmacy','cinema','post_office','theatre','arts_centre','library','clinic','dentist','fuel','doctors'}
    leisure={'hotel','hostel','guest_house'}
    trade={'clothes','shoes','books','variety_store','perfumery','cosmetics','fabric','jewelry','mobile_phone',
        'boutique','sports','hairdresser','optician','beauty','chemist','furniture','hardware','electronics',
        'interior_decoration','doityourself','florist','confectionery','travel_agency','outdoor',
        'laundry','copyshop','computer','car','car_repair','pet','stationery','musical_instrument','car_parts',
        'watch','toys','department_store','houseware','tyres','photo','gift','second_hand','clocks'}
    for raw in open('.cache/data.jsonl',encoding='utf8'):
        k,i,t,p=json.loads(raw)
        name=t.get('name','')
        if k=='r' and t.get('admin_level')=='8' and name:
            for rings in p:
                g=make_valid(Polygon(rings[0],rings[1:])).intersection(area).simplify(.91)
                for q in polygons(g):
                    if q.area>50:districts.append([name.removeprefix('Braga (').removesuffix(')') if name.startswith('Braga (') else name,
                        [flatten(r.coords[:-1])for r in [q.exterior,*q.interiors]]])
        if 'building' in t and i in pids:
            shape=t.get('roof:shape','')
            roof=color(t.get('roof:colour',t.get('building:roof:colour','')))
            facade=color(t.get('building:colour',''))
            mat=t.get('building:material','')
            if shape or roof or facade or mat:look[i]=[shape,roof,facade,mat]
        a=p if k=='w' else p[0][0] if k=='r' else [p]
        x,z=[(max(v)+min(v))/2 for v in zip(*a)]
        if x<lo-10 or x>hi+10 or z<top-10 or z>bottom+10:continue
        X,Z=round(x*10),round(z*10)
        if t.get('amenity')=='bicycle_parking' and t.get('access','yes') in ('yes','public') and t.get('indoor')!='yes':
            count=t.get('capacity','')
            racks.append([X,Z,min(60,int(count)) if count.isdigit() else 4,t.get('covered')=='yes'])
        if k=='n':
            h=t.get('highway')
            if h=='bus_stop':
                flags=sum(1<<j for j,v in enumerate(['shelter','bench','bin','lit','passenger_information_display']) if t.get(v)=='yes')
                stops.append([X,Z,name,t.get('ref',''),flags])
            elif h in ('give_way','stop','motorway_junction','traffic_mirror'):
                signs.append([X,Z,h,t.get('ref',''),t.get('direction','')])
            amenity=t.get('amenity','')
            if amenity=='waste_basket':bins.append([X,Z])
            elif amenity=='recycling':recycling.append([X,Z])
            elif amenity=='post_box':post.append([X,Z])
            elif amenity=='charging_station':charging.append([X,Z])
            elif amenity=='atm':atm.append([X,Z])
            if t.get('barrier') in ('bollard','block','lift_gate'):bollards.append([X,Z])
            if t.get('tourism')=='artwork' or t.get('historic') in ('memorial','monument'):
                art.append([X,Z,name])
        if k=='w':
            if t.get('natural')=='tree_row' and len(p)>1:
                l=LineString(p)
                n=max(1,min(250,round(l.length/8.9)))
                for j in range(n+1):
                    pt=l.interpolate(j/n,normalized=True)
                    rows.extend([round(pt.x*10),round(pt.y*10)])
            h=t.get('highway')
            if h and ('destination'in t or 'destination:forward'in t or 'destination:lanes'in t):
                q=tuple(flatten(p[::-1] if t.get('oneway')=='-1' else p))
                if q in ways:
                    direction=t.get('destination',t.get('destination:forward',''))
                    shields=t.get('destination:ref',t.get('destination:ref:to',''))
                    directions[ways[q]]=[direction,shields,t.get('destination:lanes','')]
        # Non-food shops, public services and hotels are architectural details.
        if not name or len(name)>70:continue
        if t.get('shop') in trade or t.get('amenity') in eligible or t.get('tourism') in leisure:
            category=t.get('shop',t.get('amenity',t.get('tourism')))
            outlets.append([X,Z,name,category,t.get('addr:street',''),i if 'building' in t and i in pids else 0])
    result=dict(stops=stops,signs=signs,racks=racks,districts=districts,look=look,directions=directions,outlets=outlets,rows=rows,
        bins=bins,recycling=recycling,post=post,charging=charging,atm=atm,bollards=bollards,art=art)
    print({k:len(v) for k,v in result.items()})
    return result

if __name__=='__main__':
    data=json.loads(gzip.decompress(CITY.read_bytes()))
    data['streetscape']=generate(data)
    portals(data)
    compressed=gzip.compress(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=7,mtime=0)
    CITY.write_bytes(compressed)
    print('Packed',len(compressed),'bytes')

