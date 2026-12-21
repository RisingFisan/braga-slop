"""Construct distinct street, pavement and path meshes for the whole game.

Road centre lines are widened, joined across OSM way boundaries, and subtracted
from the pavements, including at intersections. Store polygon contours so the
client can conform the tops and kerb faces to the terrain at each detail level.
Local units are centimetres from the north-west corner of each 96 m cell.
"""
from pathlib import Path
import math, json, gzip, struct, base64, time, subprocess, collections
from shapely import box, Point, Polygon, LineString, union_all, STRtree, orient_polygons, set_precision
from shapely.ops import substring
from shapely.errors import GEOSException
from hydrology import polys
import portopaving

CITY=Path('assets/city.json.gz')
TILE=96
ASPHALT,SETTS,GRAVEL,PAVEMENT,PATH,BIKE,PRECINCT,STEPS,CARPARK,SQUARE,CHANNEL,KERB,CONCRETE,WOOD=range(14)
# The last two internal layers carry a delayed intersection and the holes.
CUT=20
HIGHWAY=21
APRON=22
GREEN=23
INSET=24
TABLE=25
order=(ASPHALT,SETTS,GRAVEL,CONCRETE,STEPS,BIKE,PRECINCT,PAVEMENT,WOOD,PATH,SQUARE,CARPARK)
def ring(p,scale=.1):
    return [(x*scale,z*scale) for x,z in zip(p[::2],p[1::2])]
def geo(p,scale=.1):
    g=Polygon(ring(p[0],scale),[ring(r,scale) for r in p[1:]])
    return g if g.is_valid else g.buffer(0)
def merge(items):
    if len(items)==1:return items[0]
    return union_all(items)

def parking_rows():
    script=("import {parkingRings} from './src/scenery/streetparking.js';"
            "process.stdout.write(JSON.stringify(parkingRings()))")
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',script]))

def crosswalks(data,add):
    # The source contains simple crossing points. Use a single measurement
    # table for the stop-line width, the paint and the physical ramp on both
    # sides. Keep routing nodes intact when a zebra crosses a fork.
    script=("import {crossingProfiles} from './src/world/paving.js';"
            "process.stdout.write(JSON.stringify(crossingProfiles))")
    survey=json.loads(subprocess.check_output(['node','--input-type=module','-e',script]))
    points=data['points']
    marked={(x,z) for k,x,z in zip(*[iter(points)]*3) if k==3}
    # Kerb returns traced in a frame across each crossing. Each tuple
    # gives the negative and positive approaches as (distance from the
    # crossing, left edge, right edge) in metres. The joins reach inside
    # the existing lanes, including each arm of the roundabout exits.
    # Keys are the original X in decimetres, unique among these nodes.
    mouths={
        15659:(6,-2.84,1.22,5,-1.34,2.77),
        16461:(5,-3.73,2.79,5,-3.71,2.77),
        17225:(6,-2.23,1.11,5,-3.75,2.61),
        21373:(8,-.25,5.87,8,-6.66,6.12),
        22390:(8,.69,3.54,8,-4.88,1.65),
        18188:(6,-2.28,1.12,6,-3.68,-.08),
        18303:(5,-.69,2.64,5,-1.66,1.67),
        -4813:(6,-9.39,-3.92,4,-7.12,6.09),
        -2677:(8,6.28,10.43,4,-8.51,7.02),
        -2418:(8,-10.51,-7.17,4,-8.18,9.43),
        713:(7,-3.86,1.41,4,-5.88,6.07),
        4132:(4,-1.48,1.97,9,-2.27,1.01),
        -7212:(4.4,-7.15,4.52,8,-3.59,2.76),
        -7259:(7,-3.06,5.37,11,-2.14,4.47),
        -10251:(7,-2.41,4.23,4.38,-7.08,4.09),
        -10610:(4.37,-4.39,4.68,6,-3.13,3.53),
        -10512:(4.41,-4.81,4.62,8,-3.66,2.83),
        -10336:(8,-2.91,.73,7,-4.16,.11),
        -10948:(8,-4.09,4.21,7.5,-4.73,4.37),
        -11077:(9,-2.09,2.01,8,-2.11,1.96),
        -11357:(6,-4.61,8.72,7.71,-9.31,-3.44),
        -11571:(7,1.51,10.92,6,-9.05,-1.27),
    }
    for X,Z,x,z,angle,half,*surface in survey:
        key=round(X*10),round(Z*10)
        if key not in marked:
            points.extend((3,*key))
            marked.add(key)
        c,s=math.cos(angle),math.sin(angle)
        def at(u,v):
            return x+c*u-s*v,z+s*u+c*v
        if len(surface)>2 and surface[2]:
            # Clip a raised sett table to the existing road, including its
            # gutter. Keep the two pavement edges at their original height.
            run=surface[1]*.5
            add(TABLE,Polygon([at(u,v) for u,v in
                [(-half-.1,-run),(half+.1,-run),(half+.1,run),(-half-.1,run)]]))
            continue
        # The fitted opening is straight across the markings and rolls
        # back gradually into the street. Keep the end of the paint and
        # the tactile slabs clear of the corner radius.
        run=(surface[1] if len(surface)>1 else 3.016)*.5+.056
        a,left,right,b,far_left,far_right=mouths[key[0]]
        def flank(side,near,far):
            edge=side*(half+.012)
            def curve(u,v,f):
                return at(edge+(u-edge)*f*f*(2-f),math.copysign(run+(abs(v)-run)*f,v))
            return ([curve(near,-a,n*.25) for n in range(4,-1,-1)]+
                    [curve(far,b,n*.25) for n in range(5)])
        deck=Polygon(flank(-1,left,far_left)+flank(1,right,far_right)[::-1])
        add(surface[0] if surface else ASPHALT,deck)
        add(HIGHWAY,deck)
        add(PAVEMENT,deck.buffer(2.168,quad_segs=3))
        # Two narrow façades on Santa Cruz and the side drive off São
        # Vítor leave little room for their receiving kerb. Recess just
        # its landing. The side drive has a shorter, 2.04 m zebra.
        if key[0] in (15659,16461,17225):
            # Keep the adjacent setts of São Victor-o-Velho intact.
            approach={15659:run,16461:2.27,17225:3.994}[key[0]]
            outer=-half-(5.27 if key[0]==15659 else 1.65)
            tab=Polygon([at(outer,-approach),at(outer,2.48 if key[0]==15659 else 3.994),
                         at(-half,run),at(-half,-run)])
            add(INSET,tab)
            add(PAVEMENT,tab)
    # Connect the landings to Santa Cruz and to the rail-side footway
    # and parking islands in Ferreiros. Street decks retain priority.
    add(PAVEMENT,LineString([(1568.61,-534.94),(1567.91,-547.3)]).buffer(1.37,quad_segs=3))
    for outline in (
        [(-1085.23,1770.45),(-1097.57,1790.33),(-1118.75,1777.32),(-1106.82,1757.97)],
        [(-1121.42,1828.29),(-1156.74,1883.78),(-1161.18,1878.43),(-1138.74,1836.07),
         (-1139.62,1825.71)],
        [(-1135.62,1825.09),(-1141.36,1839.65),(-1155.38,1864.14),
         (-1160.84,1866.87),(-1146.69,1836.11),(-1138.85,1823.09)]
    ):
        add(PAVEMENT,Polygon(outline).buffer(.48,quad_segs=3))
    # Close the short gap behind the last parking row. The site beside
    # the railway is fenced beyond this point.
    add(PAVEMENT,LineString([(-1138.07,1820.67),(-1141.58,1825.1),
                              (-1143.64,1834.98)]).buffer(1.66,quad_segs=3))

def parking_walks(data):
    # Rua do Sol Nascente in Ferreiros. Three separately mapped footways
    # run through occupied parking strips. Move their affected vertices to
    # the outer footway centre, 6.18 m left of the mapped street centre.
    # Keys and values use the city's integer decimetres. This also keeps
    # the walking graph and pavement mesh aligned across repeated builds.
    steps={
        # Keep the school footway behind the parallel bays on Rua Irmãos Sousa.
        (18690,8374):(18690,8369), (19048,8432):(19048,8427),
        (-14481,26834):(-14488,26826), (-14462,26826):(-14474,26813),
        (-14284,26669):(-14297,26655), (-14112,26509):(-14121,26499),
        (-14105,26496):(-14111,26490),
        (-14014,26412):(-14020,26406), (-14000,26405):(-14009,26396),
        (-13817,26239):(-13829,26226), (-13647,26084):(-13661,26069),
        (-13640,26070):(-13651,26059),
        (-13208,25677):(-13210,25674), (-13534,25976):(-13545,25963),
        (-13545,25980):(-13553,25971)
    }
    for kind,_,_,_,_,coords in data['roads']:
        if kind!=8:continue
        for i in range(0,len(coords),2):
            q=steps.get((coords[i],coords[i+1]))
            if q:coords[i:i+2]=q

def contours(data,edges):
    parking_walks(data)
    shapes=[]
    kinds=[]
    def add(k,g):
        if g.is_empty or g.area<.032:return
        if not g.is_valid:g=g.buffer(0)
        shapes.append(g)
        kinds.append(k)
    crosswalks(data,add)
    crossings=STRtree([g for g,k in zip(shapes,kinds) if k==HIGHWAY])
    bays=[(surface,Polygon(points)) for surface,points in parking_rows()]
    bay_index=STRtree([g for _,g in bays])
    aprons=[]
    for k,p in data['areas']:
        if k not in (0,3,6,7,8):continue
        g=geo(p)
        if k==6:
            # A mapped strip can be wider than the usable row or extend
            # through a crossing. Fill the remnants behind the new kerb so
            # there are no isolated asphalt patches in the footway. Preserve
            # car parks that merely touch a row or have their own aisles.
            overlap=sum(g.intersection(bays[i][1]).area for i in bay_index.query(g))
            narrow=2*g.area<6.2*g.length
            # The Universidade strip continues south across the service drive.
            # Keep its unassessed end as mapped car park.
            if p[0][:2]==[26387,-13571]:add(CARPARK,g)
            elif narrow and overlap>g.area*.1:aprons.append(g)
            else:add(CARPARK,g)
        else:add(SQUARE if k==0 else GREEN,g)
    if aprons:
        # Join the paired strips at the ends of narrow traffic islands.
        islands=merge(aprons).buffer(.74,quad_segs=2).buffer(-.59,quad_segs=2)
        for g in polys(islands):add(PAVEMENT,g)
    # Cut surveyed parking pockets into the raised pavement. Uniting each
    # opening with its street moves the kerb and gutter to the outer edge.
    for surface,bay in bays:
        add(surface,bay)
        add(HIGHWAY,bay)
        add(PAVEMENT,bay.buffer(.35,quad_segs=2))
        # Where an access lane lacks an OSM sidewalk, continue to the
        # nearest shops behind the new kerb. APRON respects mapped lawns,
        # squares, bike lanes, paths and adjoining car parks.
        add(APRON,bay.buffer(1.55,quad_segs=2))
    # After the storefront survey, extend each forecourt to its doorway.
    # The final difference operation clips this against street polygons,
    # crossings, marked green areas and other walking/cycling surfaces.
    for s in data.get('businesses',[])+data.get('services',[]):
        if s['kind']=='fuel':continue
        if s.get('hub') or s['width']<1.6:continue
        X,Z,A=s['tx'],s['tz'],s['a']
        W=.5*s['width']+.376
        large=s['kind']=='supermarket' and s['width']>=9
        d=6.9 if large else 4.051 if not s.get('compact') else 2.98
        def pos(u,v):
            return X+math.cos(A)*u-math.sin(A)*v,Z+math.sin(A)*u+math.cos(A)*v
        apron=Polygon([pos(-W,-.18),pos(W,-.18),pos(W,d-.582),pos(W-.571,d),
                       pos(-W+.571,d),pos(-W,d-.582)])
        add(APRON,apron)
    # Fuel aprons use a separate poured-concrete deck. Clip around higher
    # priority streets, cycle lanes and footways as with other paved areas.
    for p in data.get('forecourts',[]):
        add(CONCRETE,geo(p,.01))
    # Independent water bodies clip roads where there is no real bridge.
    for i,j,kind,level,x,z,p in data['water']:
        add(CUT,geo(p,.01))
    for p in edges['cuts']:add(CUT,Polygon(p).buffer(.018,quad_segs=1))
    cut_polys=[Polygon(p).buffer(.05,quad_segs=1) for p in edges['cuts']]
    cut_tree=STRtree(cut_polys)
    # Do not lay low-detail service paths over the modelled stair flights.
    add(CUT,Polygon([(3856,-513),(3890,-518),(3894,-500),(3859,-494)]))
    add(CUT,Polygon([(3904,-519),(3929,-523),(3932,-507),(3907,-502)]))
    # The Hospital de Braga emergency podium carries its own elevated roof deck;
    # clip ground-level paving cleanly at its exterior walls.
    for b in data['buildings']:
        if b[0]==418994277:add(CUT,geo(b[4]))
    under=set(edges['ground'])
    tunnel_ends=set()
    for idx,(kind,width,style,flags,n,coords) in enumerate(data['roads']):
        if flags&4 and idx not in under and len(coords)>=4:
            tunnel_ends.add((coords[0],coords[1]))
            tunnel_ends.add((coords[-2],coords[-1]))
    # Infill depends on the paving layer. Ignore its previous output on a
    # repeat build to keep the residential footway estimates reproducible.
    n=len(data['buildings'])-data.get('infill',{}).get('count',0)
    known_houses=STRtree([geo(b[4]) for b in data['buildings'][:n] if b[1] not in (3,4,7)])
    for idx,(kind,width,style,flags,n,coords) in enumerate(data['roads']):
        if kind>=10 or flags&6 and idx not in under:continue
        # OSM w160389857 represents the island at Santos da Cunha. Its
        # highway=primary describes its parent road, not an extra carriageway.
        if kind==1 and width==76 and coords[:2]==[-5779,8688] and coords[:2]==coords[-2:]:continue
        # Hospital de Braga north viaduct approaches are elevated above the bank.
        if coords==[21720,-21113,21656,-21014]:continue
        if coords[:4]==[21896,-20862,21904,-20912]:coords=coords[2:]
        line=LineString(ring(coords))
        if line.length<.05:continue
        name=data['names'][n]
        lanes,forward,sides,surface,tag,*_=data['streets'].get(str(idx),[0]*9)
        L,R=sides%4,sides//4
        radius=width*.05
        lod=3 if kind<=3 else 2
        start_portal=(coords[0],coords[1]) in tunnel_ends
        end_portal=(coords[-2],coords[-1]) in tunnel_ends
        flat_buffer=None
        if start_portal or end_portal:
            s0,s1=0.0,line.length
            if start_portal and len(cut_tree.query(Point(coords[0]*.1,coords[1]*.1).buffer(.6),predicate='intersects'))>0:
                s0=min(.45,max(0.0,line.length-.15))
            if end_portal and len(cut_tree.query(Point(coords[-2]*.1,coords[-2]*.1).buffer(.6),predicate='intersects'))>0:
                s1=max(s0+.15,line.length-.45)
            trimmed=substring(line,s0,s1) if (s0>0 or s1<line.length) and s1>s0+.05 else line
            def flat_buffer(r,tr=trimmed,sp=start_portal,ep=end_portal,q=lod,c=coords):
                g=tr.buffer(r,quad_segs=q,join_style='round',cap_style='flat')
                if not sp:g=g.union(Point(c[0]*.1,c[1]*.1).buffer(r,quad_segs=q))
                if not ep:g=g.union(Point(c[-2]*.1,c[-1]*.1).buffer(r,quad_segs=q))
                return g
        if kind<6:
            k=GRAVEL if style==2 else SETTS if style==1 else CONCRETE if surface==4 else ASPHALT
            if kind==5 and surface in (1,4):k=ASPHALT
        elif kind==9:k=STEPS
        elif kind==7:k=BIKE
        elif kind==6:k=GRAVEL if style==2 else PRECINCT
        elif surface==7:k=WOOD
        # Untagged continuations of the João Paulo II sidewalk under the deck.
        elif tag&36 or coords[:4] in ([15647,-3022,15636,-3063],[15568,-3207,15547,-3231]):k=PAVEMENT
        elif style==2:k=GRAVEL
        else:k=PATH
        base=flat_buffer(radius) if flat_buffer else line.buffer(radius,quad_segs=lod,join_style='round')
        if name=='Rua da Universidade' and coords==[26395,-14205,26506,-14619]:
            # The right-hand edge drains directly against the garden walls.
            # Keep the campus kerb and the two traffic lanes in place.
            base=base.union(substring(line,3.2,40.5).buffer(3.79,single_sided=True))
            # Sett apron at the garage entrance, area:highway 365700621.
            add(SETTS,Polygon([(2662.3,-1466.3),(2674.3,-1465),(2673.6,-1461.4),
                               (2654.2,-1459.7),(2655,-1463.3),(2655.8,-1466.7),
                               (2660.4,-1466.5),(2661.4,-1466.4)]))
        if name=='Rua Cidade do Porto':
            base=portopaving.margins(idx,line,base,add,PAVEMENT,APRON)
        if kind<=3 and k not in (GRAVEL,SETTS):
            # Thin channel at the stone/asphalt seam, clipped to public roads.
            add(HIGHWAY,base)
        elif kind<=4 and k in (SETTS,CONCRETE,ASPHALT):
            # Keep each bay mouth flush with its service lane. In particular,
            # the unmarked granite on Sol Nascente has no seam in the road.
            if (any(bays[i][0]==k for i in bay_index.query(base,predicate='intersects'))
                or len(crossings.query(base,predicate='intersects'))):
                add(HIGHWAY,base)
        add(k,base)
        if name=='Rua da Universidade' and coords[2:6]==[26212,-12795,26356,-13615]:
            # Continue the east walk around the Rua de Barros corner to the
            # apartment frontage and behind the two parallel spaces.
            add(PAVEMENT,Polygon([(2641,-1380),(2647,-1383),(2648,-1398),
                                  (2651.6,-1415.3),(2642,-1416)]))
            # The setts continue between pairs of bays, through the trees
            # and driveway mouths. The raised walk runs behind the whole row.
            frontage=substring(LineString(list(line.coords)[1:3]),4.8,78.5)
            strip=frontage.buffer(radius+5.13,single_sided=True)
            add(SETTS,strip)
            add(HIGHWAY,strip)
            add(PAVEMENT,frontage.buffer(radius+7.25,single_sided=True))
            # Keep the mapped trunks between parked cars. Without tree pits
            # the furniture pass moves them off the setts into the footway.
            for kind_id,x,z in zip(*[iter(data['points'])]*3):
                if kind_id!=0 or not (26200<x<26500 and -13600<z<-12800):continue
                tree=Point(x*.1,z*.1)
                if strip.contains(tree):add(CUT,tree.buffer(.49,quad_segs=3))
        if kind==3 and name=='Rua do Sol Nascente' and line.bounds[0]<-1400:
            # Join the garden walls, side streets and unmarked sett bays.
            add(PAVEMENT,line.buffer(-7.12,single_sided=True,join_style='round'))
        if kind==2 and name=='Rua Nova de Santa Cruz' and 2082<line.bounds[0]<2083:
            # The continuous tiled Peões galleries run behind the ordinary
            # kerb strip. Preserve the lawn at the roundabout and add short
            # links across it from two side doors to the perimeter footway.
            add(APRON,line.buffer(10.63,quad_segs=2))
            add(PAVEMENT,LineString([(2235.2,-881.2),(2239.9,-885.3)]).buffer(.81,quad_segs=2))
            add(PAVEMENT,LineString([(2237.3,-872.7),(2243.2,-877.6)]).buffer(.81,quad_segs=2))
        if kind==2 and name=='Rua Nova de Santa Cruz' and flags&1:
            # OSM w1097492311 is 1.30 m wide but the separately mapped line
            # drifts into the car envelope east of Fábrica do Pêlo. Restore the
            # full contraflow strip on the north (negative-Z) kerb. The normal
            # asphalt precedence still clips it at the street intersections.
            add(BIKE,line.buffer(-(radius+1.30),single_sided=True,join_style='round'))
            add(PAVEMENT,line.buffer(-(radius+3.16),single_sided=True,join_style='round'))
        if not (1<=kind<=3) or flags&32 or style==2:continue
        mid=line.interpolate(.5,normalized=True)
        core=(-710<mid.x<850 and -736<mid.y<690)
        urban=core or (-1790<mid.x<3180 and -2160<mid.y<1660)
        use_default=not(tag&8) and (core or
                    len(known_houses.query(mid,predicate='dwithin',distance=49 if urban else 25))>=2)
        avenue=name.startswith('Avenida ') and not tag&8
        wide_avenue=avenue and urban and not flags&8
        def walk(v,right):
            if v==2 or v==0 and not use_default:return 0
            if v==0 and flags&8 and not right:return 0
            if v==0 and flags&1 and kind<=2 and not right and not core:return 0
            # A separate mapped sidewalk supplies its own width. Fill only the
            # narrow gap from the kerb to the inner edge of that walkway.
            if v==3:return 1.94 if wide_avenue else 1.52 if urban else .83
            if kind==3:return 1.68 if urban else 1.385
            if name in ('Avenida da Liberdade','Avenida Central','Avenida da República',
                        'Avenida de São Vicente','Avenida 31 de Janeiro'):return 2.77
            return 2.094 if urban else 1.61
        left,right=walk(L,False),walk(R,True)
        if (urban and (name or kind<=2)) and (left or right):
            # Cover frontage strips between mapped footway lines and the
            # railings/shopfronts. Respect separately mapped lawns and gardens.
            apron=5.1 if wide_avenue else 3.28 if core or kind<3 else 2.45
            if name in ('Avenida 31 de Janeiro','Avenida da Liberdade','Avenida Central'):apron=6.17
            elif name in ('Rua Irmãos Sousa','Rua Doutor Egídio Guimarães','Rua Francisco Mendes',
                          'Rua Luís Manuel da Silva','Rua Engenheiro Villalobos','Praceta Sebastião Alba'):
                # Fill from the kerb and parking bays to the apartment storefronts
                # and entrances; mapped lawns and gardens still clip APRON.
                apron=9.2
            for side,w in [(-1,left),(1,right)]:
                if w>0:add(APRON,line.buffer(side*(radius+apron),quad_segs=2,single_sided=True))
        if left==right and left>0:
            add(PAVEMENT,flat_buffer(radius+left) if flat_buffer else line.buffer(radius+left,quad_segs=lod))
        else:
            # Positive single-sided buffers go to the right in +Z-south space.
            for side,w in [(-1,left),(1,right)]:
                if w>0:add(PAVEMENT,line.buffer(side*(radius+w),quad_segs=lod,single_sided=True))
    portopaving.forecourts(add,APRON,CARPARK,CONCRETE,bay_index)
    # Close the taper between the ring's kerbside strip and the separately
    # mapped footway at the north end of the João Paulo II crossing.
    add(PAVEMENT,Polygon([(1553.5,-321.4),(1554.9,-322.1),(1556.8,-320.7),
                          (1560,-316.3),(1559.3,-315),(1556,-318)]))
    # A mapped pedestrian island and its footways describe one raised slab.
    # Resolve before tiling so a cell boundary cannot split the material.
    walks=STRtree([g for g,k in zip(shapes,kinds) if k==PAVEMENT])
    for i,(g,k) in enumerate(zip(shapes,kinds)):
        if k!=SQUARE or g.area>250:continue
        if any(g.intersection(walks.geometries[j]).area>1 for j in walks.query(g)):
            kinds[i]=PAVEMENT
    return shapes,kinds

def encode_part(store,k,g,x,z):
    # A polygon has a type byte, a one-byte ring count and little-endian pairs.
    # Ring and tile counts are derived from the packed length.
    g=orient_polygons(g)
    rings=[]
    for r in [g.exterior,*g.interiors]:
        points=[]
        for u,v in r.coords[:-1]:
            q=(max(0,min(TILE*100,round((u-x)*100))),max(0,min(TILE*100,round((v-z)*100))))
            if not points or q!=points[-1]:points.append(q)
        if len(points)>1 and points[0]==points[-1]:points.pop()
        if len(points)<3:
            if not rings:return 0
            continue
        rings.append(points)
    store.extend(struct.pack('<BB',k,len(rings)))
    for r in rings:
        store.extend(struct.pack('<H',len(r)))
        store.extend(struct.pack('<'+'HH'*len(r),*(v for p in r for v in p)))
    return sum(map(len,rings))

def tile(i,j,idx,shapes,kinds,precision=False):
    x,z=i*TILE,j*TILE
    outer=box(x-.56,z-.56,x+TILE+.56,z+TILE+.56)
    inner=box(x,z,x+TILE,z+TILE)
    grouped=collections.defaultdict(list)
    for q in idx:
        part=shapes[q]
        if precision:part=set_precision(part,.025)
        g=part.intersection(outer)
        if g.is_empty or g.area<.002:continue
        grouped[kinds[q]].append(g)
    united={k:merge(m) for k,m in grouped.items()}
    if not any(k in united for k in order):return []
    shapes_out=[]
    if INSET in united:
        for k in (ASPHALT,HIGHWAY,BIKE):
            if k in united:united[k]=united[k].difference(united[INSET])
    if APRON in united:
        a=united[APRON]
        for k in (GREEN,CARPARK,SQUARE,BIKE,PATH):
            if k in united:a=a.difference(united[k])
        if not a.is_empty:united[PAVEMENT]=a if PAVEMENT not in united else a.union(united[PAVEMENT])
    taken=united.get(CUT)
    # Praça Paulo Vidal has a planted centre with a perimeter walk.
    if j==6 and i in (18,19) and PAVEMENT in united:
        lawn=Polygon([(1786,596),(1825,596),(1826,611),(1791,620)]).buffer(1.05)
        united[PAVEMENT]=united[PAVEMENT].difference(lawn)
    if HIGHWAY in united and PAVEMENT in united:
        # Keep the kerb cap at least a full stone wide on tighter bends.
        road=united[HIGHWAY]
        kerb=road.buffer(.209,quad_segs=2).intersection(united[PAVEMENT])
        if not kerb.is_empty:united[KERB]=kerb
        margin=road.difference(road.buffer(-.133,quad_segs=2))
        if TABLE in united:
            # Split the wearing course and gutter at the same vertices as
            # the asphalt before centimetre rounding, keeping the joint closed.
            deck=united[TABLE]
            united[TABLE]=merge([part.intersection(deck) for part in (margin,road.difference(margin))])
        if not margin.is_empty:united[CHANNEL]=margin
    for kind in (TABLE,CHANNEL,ASPHALT,SETTS,STEPS,BIKE,CONCRETE,GRAVEL,PRECINCT,KERB,PAVEMENT,WOOD,PATH,SQUARE,CARPARK):
        if kind not in united:continue
        piece=united[kind]
        if taken is not None:piece=piece.difference(taken)
        if piece.is_empty or piece.area<.005:continue
        clipped=piece.intersection(inner)
        if not clipped.is_empty:
            for g in polys(clipped):
                if g.area>.081:shapes_out.append((SETTS if kind==TABLE else kind,g))
        src=united[kind]
        if kind not in (CHANNEL,KERB):
            taken=src if taken is None else taken.union(src)
        elif kind==KERB:united[PAVEMENT]=united[PAVEMENT].difference(src)
        else:
            for k in (ASPHALT,CONCRETE):
                if k in united:united[k]=united[k].difference(src)
            taken=src if taken is None else taken.union(src)
    return shapes_out

def generate(data):
    start=time.monotonic()
    edges=json.loads(subprocess.check_output(['node','tools/cuts.mjs']))
    shapes,kinds=contours(data,edges)
    tree=STRtree(shapes)
    print('Road and footpath buffers',len(shapes),'in',round(time.monotonic()-start,1),'s',flush=True)
    lo,top,hi,bottom=data['bounds']
    result=[]
    sizes=collections.Counter()
    count=0
    for i in range(math.floor(lo/TILE)-1,math.ceil(hi/TILE)+1):
        for j in range(math.floor(top/TILE)-1,math.ceil(bottom/TILE)+1):
            x,z=i*TILE,j*TILE
            which=tree.query(box(x-.59,z-.59,x+TILE+.59,z+TILE+.59))
            if not len(which):continue
            try:items=tile(i,j,which,shapes,kinds)
            except GEOSException:items=tile(i,j,which,shapes,kinds,True)
            store=bytearray()
            for k,g in items:
                count+=encode_part(store,k,g,x,z)
                sizes[k]+=g.area
            if store:result.append([i,j,base64.b64encode(store).decode('ascii')])
        if i%20==0:print('Paved cells',i,len(result),round(time.monotonic()-start,1),'s',flush=True)
    print('Pavement area, km²',{k:round(sizes[k]*.000001,3) for k in sorted(sizes)})
    print('Paved cells',len(result),'vertices',count,'took',round(time.monotonic()-start,1),'s')
    return result

if __name__=='__main__':
    data=json.loads(gzip.decompress(CITY.read_bytes()))
    data['paving']=generate(data)
    compressed=gzip.compress(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=7,mtime=0)
    CITY.write_bytes(compressed)
    print('Packed',len(compressed),'bytes')

