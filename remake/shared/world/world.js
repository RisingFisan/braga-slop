import {mall,ikea,nearNova,novaGrade,novaBounds,novaFloor,inNova,floorNo} from './sites/nova.js';
import {solNascenteBounds} from './sites/solnascentePlots.js';
import {imaculadaBounds} from './sites/imaculadaBounds.js';
import {schoolBoundary,eastStepFloor} from './sites/irmaos.js';
import {universityBounds,universityRoad} from './sites/universidade.js';
import {celeirosBounds,celeirosRoad,celeirosTrees} from './sites/celeiros.js';
import {gardenPath,circoReturn,circoFloor,primorStep,primorFloor} from './sites/liberdade.js';
import {picotoBounds} from './sites/picoto.js';
import {eaves} from './sites/rooftops.js';
import {radicalDeck,radicalGround} from './sites/radical.js';
import {platformFloor,railRoof,railLines} from './sites/rail.js';
import {rodoviaDeck} from './sites/rodovia.js';
import {Paving,attributes} from './paving.js';
import {Structures} from './infrastructure/structures.js';
import {liberdadeDeck} from './sites/liberdadeBridge.js';
import {smithGround,smithTrees} from './sites/robertSmith.js';
import {arealGround,arealTrees} from './sites/areal.js';
import {rodoviaTrees} from './sites/rodovia.js';
import {Hydrology} from './hydrology.js';
import {bridgeBounds,crossing,pradoWaterline,onBridge} from './sites/prado.js';
import {inclineHeight,railXY,INCLINE} from './sites/incline.js';
import {minhoCollisions,nearMinho,minhoGrade,minhoFloor,id as minhoId,GARAGE} from './sites/minhocenter.js';
import {withMinhoTenants} from './sites/minhoRetail.js';
import {id as parqueId,nearParque,parqueGrade,parqueFloor,parqueBounds,UPPER} from './sites/bragaParque.js';
import {santaBarbara,pracetaFloor} from './sites/santaBarbara.js';
import {outbound,shuttleCollisions} from './sites/shuttle.js';
import {marketCollisions} from './sites/market.js';
import {fountainBounds} from './sites/republica.js';
import {MUNICIPAL,MAIO,fieldXY,localField} from './sites/pitches.js';
import {localHill,terraceHeight} from './sites/hills.js';
import {fences,fenceHeight} from './sites/parque.js';
import {TILE,Spatial,cellKey,keyFor,inCentre,cityLevel} from './spatial.js';
import {canonicalProp,propKey,makeProp,worldPropRecords} from './objects.js';
import {frame,hash,mix,clamp,smoothstep,rng,dist2,inside,extents,dSegment2,nearest,rect,heading} from '../core/math.js';

function unpackRing(p) {
  for(let i=0;i<p.length;i++)p[i]/=10;
  return p;
}
// Low solids can carry a walker. Heights are tested in integer centimetres so
// the bound can be model checked with the rest of the spatial keys.
export const TOP_MAX_CM=250;
export const topHeight=heightCm=>heightCm>0?heightCm<TOP_MAX_CM+1?1:0:0;
const plazaIds=new Set([121022493,219034582,17396393,363528975,160393061,1343853591,827832127,1330426024]); // stadium, Santiago gate, roof structures
export class World{
  constructor(data,elevation) {
    this.buildings=new Spatial();
    this.areas=new Spatial();
    this.segments=new Spatial();
    this.points=new Spatial();
    this.colliders=new Spatial();
    this.tops=new Spatial();
    this.objects=new Spatial();
    this.propsByKey=new Map();
    this.destroyedProps=new Set();
    this.objectsBuilt=null;
    this.onDestroy=null;
    this.byId=new Map();
    this.nodes=new Map();
    this.nodesList=[];
    this.roads=[];
    this.allBuildings=[];
    this.allAreas=[];
    if(data)this.loadSnapshot(data,elevation);
  }
  // Both the packed city and hand-built maps use the same spatial indexes,
  // routing graph and collision queries. Only Braga needs the snapshot decoder.
  loadSnapshot(data,elevation){
    this.region='braga';
    this.bounds=data.bounds;
    this.elevation=elevation;
    for(let i=0;i<elevation.length;i++)if(i%769)elevation[i]+=elevation[i-1];
    this.names=data.names;
    this.businesses=withMinhoTenants(data.businesses||[]);
    this.services=data.services||[];
    const canopies=new Set(this.services.flatMap(s=>s.coverIndices||[]));
    const survey=data.streetscape||{};
    this.districts=(survey.districts||[]).map(([name,p])=>{
      const rings=p.map(unpackRing);
      return {name,rings,...extents(rings[0])};
    });
    this.outlets=survey.outlets||[];
    this.streetSigns=new Spatial();
    this.stops=[];
    this.transit=data.transit;
    this.racks=(survey.racks||[]).map(([X,Z,count,covered])=>({x:X*.1,z:Z*.1,count,covered}));
    this.streetBins=(survey.bins||[]).map(([X,Z])=>({x:X*.1,z:Z*.1}));
    this.streetRecycling=(survey.recycling||[]).map(([X,Z])=>({x:X*.1,z:Z*.1}));
    this.streetPost=(survey.post||[]).map(([X,Z])=>({x:X*.1,z:Z*.1}));
    this.streetCharging=(survey.charging||[]).map(([X,Z])=>({x:X*.1,z:Z*.1}));
    this.streetAtm=(survey.atm||[]).map(([X,Z])=>({x:X*.1,z:Z*.1}));
    this.streetBollards=(survey.bollards||[]).map(([X,Z])=>({x:X*.1,z:Z*.1}));
    this.streetArt=(survey.art||[]).map(([X,Z])=>({x:X*.1,z:Z*.1}));
    const busMap=new Map();
    // OSM 9836230086 has highway=platform;bus_stop, missed by the original extract.
    const platforms=[...(data.transit?.platforms||[])];
    if(data.transit&&!platforms.some(p=>p[3]==='397'))platforms.push([11278,7201,'Porfírio Silva','397',8]);
    for(const [X,Z] of platforms)data.points.push(4,X,Z);
    for(const [X,Z,name,ref,flags] of (survey.stops||[]).concat(platforms)){
      busMap.set(keyFor(X/10,Z/10),{name,ref,shelter:!!(flags&1),bench:!!(flags&2),bin:!!(flags&4),lit:!!(flags&8),live:!!(flags&16)});
    }
    for(const [X,Z,kind,ref,dir] of survey.signs||[]){
      const x=X/10,z=Z/10;
      this.streetSigns.add({x,z,kind,ref,dir,minX:x,minZ:z,maxX:x,maxZ:z},x,z);
    }
    this.flatSpots=[];
    this.flatGrid=new Spatial();
    this.hospitalDeck=this.rawHeight(2092.6,-2057.1)+16.25;
    for(const [x,z,r,fade] of [
      [-361,-26,14,24],[-198,9,23,38],[146,-156,39,66],[-236,-122,37,43],
      [-76,-155,34,32],[114,88,41,46],[185,179,19,29],[306,-135,23,35],
      [-396,-135,24,28],[-322,-214,19,28],[4608,910,60,74],[-4506,-585,65,57],[-4547,-627,41,38],[-270,-4306,29,25],[-386,414,31,34],[-555,5181,10,19],[-762,138,33,45],[-220.13,-470.92,61,24],[266,-220,18,18],[263.3,-270,38,19],[-184,410,19,30],[2069,-2014,36,37],[2114,-1933,45,65],[2082,-1856,45,50],[-1543,-4112,68,39],
      [3108,3111,35,38],[-1152,-1152,28,43],[367,1237,122,55],[-437,10,26,32],[245,-175,22,25],[408,1009,65,41],[491.8,937.3,9,15],[328,1082,16,13],[386.6,1085.9,6.5,8],[2346.9,-1126.4,29,39],[2233.5,-989.1,13,22],[1973,-1516,56,89],[1514.9,-803.3,18,40],[-436,-3226,15,32],[-489,-3141,58,56],
    ]){
      const spot=[x,z,r,fade,this.rawHeight(x,z)],outer=r+fade;
      this.flatSpots.push(spot);
      this.flatGrid.add(spot,x-outer,z-outer,x+outer,z+outer);
    }
    for(let [id,type,floors,h,p,base] of data.buildings){
      const rings=p.map(unpackRing);
      const b=extents(rings[0]);
      const {x,z}=b;
      const seed=hash(x*11,z*11),r=rng(seed);
      const centre=inCentre(x,z);
      const size=Math.sqrt((b.maxX-b.minX)*(b.maxZ-b.minZ));
      const keepFloors=!!floors||!!h;
      if(!floors){
        if(h) floors=clamp(Math.round(h/32),1,19);
        else if(type===4||size<4)floors=1;
        else if(type===5)floors=size>14?4:2;
        else if(type===7)floors=1;
        else if(type===3)floors=r()>.5?2:1;
        else if(centre)floors=2+Math.floor(r()*2.5);
        else if(type===2 || (size>17&&type===0&&cityLevel(x,z)<2100))floors=3+Math.floor(r()*4);
        else floors=1+Math.floor(r()*2.5);
      }
      // The supplemental layer uses one hex digit per footprint. Unknowns keep
      // the block fallback, with the original random stream for roof details.
      if(!keepFloors&&data.levelEstimates){
        const n=parseInt(data.levelEstimates[this.allBuildings.length],16);
        if(n)floors=n;
      }
      const roof=type!==3&&type!==7&&type!==4&&floors<6&&(centre||r()>.15);
      Object.assign(b,{id,type,rings,floors,seed,centre,roof,size,
        height:h?h*.1:(type===7?1.1:type===3?4.7*floors+.5:floors*(centre?3.23:3.05)+.34),
        ground:this.height(x,z),special:false});
      if(id){
        // OSM occasionally repeats an id for a main footprint and a small
        // fragment of the same feature. Keep the larger footprint canonical so
        // landmarks build on the real block rather than the fragment.
        const prior=this.byId.get(id);
        if(!prior||b.size>prior.size)this.byId.set(id,b);
      }
      if(survey.look?.[id]){
        const [shape,roof,colour,material]=survey.look[id];
        b.exterior={shape,roof,colour,material};
        if(shape)b.roof=!['flat','skillion'].includes(shape);
      }
      this.allBuildings.push(b);
      // The João Paulo II flyover was also detected as a house on the
      // roundabout. Retain its packed index for level and business lookups.
      if(!id&&dist2(x,z,1532.8,-292.45)<.12){
        b.special=true;b.roof=false;b.height=0;
        continue;
      }
      this.buildings.add(b,b.minX,b.minZ,b.maxX,b.maxZ);
      const minhoCanopy=!id&&x>1945&&x<1996&&z>909&&z<1101&&[
        [1984.35,1084.9],[1980.2,1055.35],[1971.5,976.65],[1962.8,937.9],
      ].some(([u,v])=>dist2(x,z,u,v)<.17);
      // Walkable station shelters and aerial detections of eaves at
      // Primavera and Bosch have no floor-level perimeter walls.
      if(canopies.has(this.allBuildings.length-1)||id===1328298663||id===1328309880||id===1328309881||
          !id&&(eaves(x,z)||dist2(x,z,1914.15,878.65)<.12||dist2(x,z,1933.15,888.1)<.12||
          // The Ferreiros Bxpress cover is already modelled with pumps.
          // Two detections at Burger King are the patio shade and sign.
          dist2(x,z,-1147.05,1859.9)<.24||dist2(x,z,-1085.6,1721.9)<.18||
          dist2(x,z,-1085.2,1689.65)<.16||dist2(x,z,-996.7,1726.5)<.2||railRoof(x,z))){
        b.special=true;b.roof=false;b.height=0;b.canopy=true;
      }
      else if(id===418994277){b.special=true;this.hospitalPad=b}
      else if(id===mall||id===ikea||minhoCanopy||id===minhoId||id===parqueId)b.special=true;
      else if(plazaIds.has(id)||id===11244034&&b.size>22)b.special=true;
      else if(base){
        b.parts=base.map(poly=>poly.map(unpackRing));
        b.floors=Math.max(2,b.floors);
        b.height=Math.max(b.height,7.8);
        for(let polygon of b.parts)this.collider(polygon,b.height);
      }else this.collider(b.rings,b.height);
    }
    for(let [kind,q] of data.areas) {
      const rings=q.map(unpackRing);
      const a={kind,rings,...extents(rings[0])};
      this.areas.add(a,a.minX,a.minZ,a.maxX,a.maxZ);
      this.allAreas.push(a);
    }
    for(let i=0;i<data.points.length;i+=3) {
      let kind=data.points[i],x=data.points[i+1]*.1,z=data.points[i+2]*.1;
      const pt={kind,x,z,minX:x,minZ:z,maxX:x,maxZ:z};
      if(kind===4){
        pt.stop=busMap.get(keyFor(x,z))||{};
        this.stops.push(pt);
      }
      this.points.add(pt,x,z);
    }
    for(const [kind,x,z] of smithTrees)this.points.add({kind,x,z,minX:x,minZ:z,maxX:x,maxZ:z},x,z);
    for(const [kind,x,z] of arealTrees)this.points.add({kind,x,z,minX:x,minZ:z,maxX:x,maxZ:z},x,z);
    for(const [x,z,treeScale,crownScale] of rodoviaTrees)
      this.points.add({kind:crownScale?1:0,x,z,treeScale,crownScale,minX:x,minZ:z,maxX:x,maxZ:z},x,z);
    for(const [kind,x,z] of celeirosTrees)this.points.add({kind,x,z,minX:x,minZ:z,maxX:x,maxZ:z},x,z);
    for(let [kind,width,style,flags,n,p] of data.roads){
      const road={kind,width:width*.1,style,flags,name:this.names[n],p:unpackRing(p),index:this.roads.length};
      if(kind===6&&road.name==='Avenida da Liberdade')gardenPath(road.p);
      attributes(road,data.streets?.[road.index]);
      universityRoad(road);
      celeirosRoad(road);
      // The paired western approaches retain both lanes up to the loops.
      if(road.name==='Avenida Robert Smith'&&road.width===3.6&&
        (road.p[0]===1691.3||road.p[0]===1755.5))road.width=6.8;
      road.underground=!!(flags&4);
      road.meta=data.meta?.[road.index];
      if(survey.directions?.[road.index])road.destination=survey.directions[road.index];
      road.track=!!(flags&32);
      // OSM 160389857 is the outline of a grass island at Santos da Cunha.
      // It also carries highway=primary. Its kerb even shares a vertex with
      // the underpass, so inserting it as a through road creates a false turn.
      // Preserve the record index referenced by the rest of the packed map.
      if(!road.name&&kind===1&&p.length===62&&p[0]===-577.9&&p[1]===868.8){
        road.island=true;
        this.roads.push(road);
        continue;
      }
      this.addRoad(road);
    }
    this.hydro=new Hydrology(this,data.water);
    this.infra=new Structures(this);
    this.paving=new Paving(this,data.paving);
    this.circo=circoReturn(this);
    this.primor=primorStep(this);
    this.praceta=santaBarbara(this);
    for(let s of this.businesses){
      if(!s.compact||!s.depth)continue;
      this.solid(s.tx+Math.sin(s.a)*s.depth*.5,s.tz-Math.cos(s.a)*s.depth*.5,s.width,s.depth,s.a,3.4);
    }
    for(const s of this.services)if(s.kind==='fuel'){
      const at=frame(s.canopyX,s.canopyZ,s.canopyA);
      for(const [u,v] of s.pumps)this.solid(...at(u,v),1.16,2.1,s.canopyA,2.773);
    }
    this.addLandmarkBounds();
    // The high-level emergency entrance is on top of a podium. Keep
    // protective walls along its exact outline, leaving only the two
    // north viaduct mouths open.
    const deck=frame(2092.6,-2057.1,.621);
    const padRing=this.hospitalPad?.rings[0];
    if(padRing){
      const cs=Math.cos(.621),sn=Math.sin(.621);
      const toUV=(x,z)=>{const X=x-2092.6,Z=z+2057.1;return [X*cs+Z*sn,-X*sn+Z*cs]};
      const edgeWall=(ax,az,bx,bz)=>{
        const len=Math.hypot(bx-ax,bz-az);
        if(len>.1)this.solid((ax+bx)*.5,(az+bz)*.5,len+.24,.42,Math.atan2(bz-az,bx-ax),1.31).vaultY=this.hospitalDeck+1.31;
      };
      for(let i=0;i<padRing.length;i+=2){
        const j=(i+2)%padRing.length;
        const ax=padRing[i],az=padRing[i+1],bx=padRing[j],bz=padRing[j+1];
        const [au,av]=toUV(ax,az),[bu,bv]=toUV(bx,bz);
        if(av<-58&&bv<-58&&bu-au>40){
          for(const [u0,u1] of [[au,30.8],[37.2,58.6],[65.0,bu]]){
            edgeWall(...deck(u0,(av+bv)*.5),...deck(u1,(av+bv)*.5));
          }
        }else edgeWall(ax,az,bx,bz);
      }
    }
    const [ex,ez]=deck(19.51,11.2);
    this.solid(ex,ez,6.06,38.0,.621,5.08);
    // The street below a zebra crossing already has a surface and painted
    // bars. Link the surveyed footways across it for walkers and cycle routes
    // without adding a second elevated strip across the vehicle lanes.
    this.crosswalks=[];
    for(const source of data.crosswalks||[]){
      const p=unpackRing(source);
      const road={kind:8,width:1.8,style:0,flags:0,name:'',p,crossing:true,index:-1-this.crosswalks.length};
      this.crosswalks.push(road);
      for(let i=2;i<p.length;i+=2){
        const ax=p[i-2],az=p[i-1],bx=p[i],bz=p[i+1];
        const a=this.nodes.get(keyFor(ax,az)),b=this.nodes.get(keyFor(bx,bz));
        if(!a||!b||a===b||a.edges.some(e=>e.a===b||e.b===b))continue;
        const edge={road,ax,az,bx,bz,a,b,len:Math.hypot(bx-ax,bz-az),dir:heading(bx-ax,bz-az)};
        a.edges.push(edge);b.edges.push(edge);
      }
    }
    this.markNetwork(false);this.markNetwork(true);
    const rows=survey.rows||[];
    for(let i=0;i<rows.length;i+=2){
      const x=rows[i]*.1,z=rows[i+1]*.1;
      if(this.points.query(x,z,3.8).some(q=>q.kind===0||q.kind===1))continue;
      if(this.blocked(x,z,.49))continue;
      const road=this.nearestRoad(x,z,{maxKind:4,limit:8});
      if(road&&road.dist<road.road.width*.5+.37)continue;
      this.points.add({kind:0,x,z,minX:x,minZ:z,maxX:x,maxZ:z},x,z);
    }
  }
  addRoad(road){
    const {p,kind}=road;
    road.index=this.roads.length;
    this.roads.push(road);
    let prev=null;
    for(let i=0;i<p.length;i+=2){
      let x=p[i],z=p[i+1],node;
      if(kind<10){
        const key=keyFor(x,z);
        node=this.nodes.get(key);
        if(!node){
          node={index:this.nodesList.length,x,z,edges:[],drivable:false};
          this.nodes.set(key,node);
          this.nodesList.push(node);
        }
        if(kind<=5)node.drivable=true;
      }
      if(i>0) {
        let ax=p[i-2],az=p[i-1];
        const len=Math.hypot(x-ax,z-az);
        if(len>.04) {
          let seg={road,ax,az,bx:x,bz:z,len,a:prev,b:node,dir:heading(x-ax,z-az),
            minX:Math.min(ax,x),maxX:Math.max(ax,x),minZ:Math.min(az,z),maxZ:Math.max(az,z)};
          this.segments.add(seg,seg.minX,seg.minZ,seg.maxX,seg.maxZ);
          if(node){
            prev.edges.push(seg);
            node.edges.push(seg);
          }
        }
      }
      prev=node;
    }
  }
  // Start and destination links must lead to the connected street network.
  // Some mapped courtyards, stairs and service spurs form small islands.
  markNetwork(drive,start=this.nearestRoad(25,-30,{maxKind:3,limit:185})?.segment.a){
    const tag=drive?'carLink':'footLink';
    if(!start)return;
    const stack=[start];start[tag]=true;
    while(stack.length){
      const n=stack.pop();
      for(let edge of n.edges){
        const {road:r}=edge;
        if(r.gated||(drive?r.kind>5:r.kind===0||r.underground&&r.kind<6))continue;
        const to=n===edge.b?edge.a:edge.b;
        if(!to[tag]){to[tag]=true;stack.push(to)}
      }
    }
  }
  rawHeight(x,z){
    let u=clamp(x/24+384,0,767.999),v=clamp(z/24+384,0,767.999);
    let i=(u|0)+769*(v|0),tx=u-(u|0),tz=v-(v|0),h=this.elevation;
    return mix(mix(h[i],h[i+1],tx),mix(h[i+769],h[i+770],tx),tz)*.1-185;
  }
  height(x,z){
    let y=this.rawHeight(x,z);
    const spots=this.flatGrid?.cells.get(cellKey(Math.floor(x/TILE),Math.floor(z/TILE)));
    if(spots)for(let k=0;k<spots.length;k++){
      const a=spots[k],u=x-a[0],v=z-a[1],r=a[2]+a[3];
      if(u*u+v*v>r*r)continue;
      y=mix(a[4],y,smoothstep(a[2],r,Math.sqrt(u*u+v*v)));
    }
    if(x>1969&&x<2340&&z<-1897&&z>-2240){
      const X=x-2092.6,Z=z+2057.1;
      const u=X*.813297+Z*.58185,v=-X*.58185+Z*.813297;
      // Lower the peripheral road corridor passing beneath the two north
      // hospital viaducts while keeping the upper north road, pedestrian
      // underpass and surrounding buildings on smooth natural terrain.
      const depth=mix(3.8,6.7,smoothstep(26,62,u));
      const uWeight=smoothstep(8,32,u)*(1-smoothstep(64,152,u));
      const vNorth=1-smoothstep(0,9.2,-74-v);
      const vSouth=1-smoothstep(0,34,v+63);
      y-=depth*uWeight*vNorth*vSouth;
    }
    if(x>-640 && x<-175 && z>-1610 && z<-1140) {
      const [u,v]=localField(MUNICIPAL,x,z);
      y=mix(-70.8,y,smoothstep(0,73,Math.max(Math.abs(u)-93,Math.abs(v)-87)));
    }
    if(x>3780 && x<4110 && z>-645 && z<-395){
      const {u,v}=localHill(x,z);
      const factor=smoothstep(0,36,Math.max(Math.abs(u)-(v>74?41:10),-v-6,v-177));
      const stair=179+clamp(v,0,35)*.60+clamp(v-49,0,21)*.60;
      const base=stair+clamp(v-70,0,8)*.16;
      y=mix(base,y,factor);
    }
    if(x>768&&x<1035&&z>1217&&z<1485)y=mix(110.3,y,smoothstep(18,127,Math.hypot(x-901.7,z-1348.2)));
    if(z<-4833&&x<-2840)y=pradoWaterline(x,z,y);
    // The 24 m elevation grid spans both sides of the short railway cutting
    // by Rua do Cruzeiro. Restore the low track bed between the abutments.
    if(x<-965&&x>-1060&&z>764&&z<1210){
      const offset=Math.abs(x+1004.03+(z-952)*.1133);
      const bed=-30.507+(z-843)*.01176;
      const cut=smoothstep(764,842,z)*(1-smoothstep(1145,1210,z));
      y=mix(y,Math.min(y,bed),cut*(1-smoothstep(4.49,6.34,offset)));
    }
    if(x>-328&&x<-275&&z>495&&z<558)y=radicalGround(x,z,y);
    const minho=nearMinho(x,z);
    if(minho)y=minhoGrade(x,z,y);
    if(nearNova(x,z))y=novaGrade(x,z,y);
    if(nearParque(x,z))y=parqueGrade(x,z,y);
    if(x>1604&&x<1895&&z>800&&z<1082)return smithGround(x,z,y);
    if(x>600&&x<1400&&z>-1430&&z<-1240)return arealGround(x,z,y);
    if(minho)return y;
    return inclineHeight(x,z,y);
  }
  onHospitalDeck(x,z){
    const b=this.hospitalPad;
    return !!b&&x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ&&inside(x,z,b.rings);
  }
  // Standing height follows the switchback flights rather than the hillside.
  floor(x,z,level){
    if((level==null&&inNova(this,x,z))||(floorNo(level)&&nearNova(x,z)))return novaFloor(x,z,level);
    if(this.parque&&nearParque(x,z)&&(level==null||level===UPPER||level===GARAGE)){
      const y=parqueFloor(this,x,z,level);
      if(y!==undefined)return y;
    }
    if(this.minho&&nearMinho(x,z)){
      const y=minhoFloor(this,x,z,level);
      if(y!==undefined)return y;
    }
    const deck=liberdadeDeck(x,z);
    if(deck&&(level==null||this.infra?.routes[level]?.liberdadeDeck))return this.height(x,z)+deck.delta;
    if(this.infra&&level!==null){
      const road=level===undefined?this.infra.visible(x,z):this.infra.pick(x,z,level,2.4,true);
      if(road)return road.y;
    }
    if(x>1926&&x<1935&&z>857&&z<863&&level==null){
      const step=eastStepFloor(x,z);
      if(step!==undefined)return step;
    }
    if(this.primor&&level==null&&x>208&&x<215&&z> -5&&z<2){
      const step=primorFloor(this.primor,x,z);
      if(step!==undefined)return step;
    }
    if(this.circo&&level==null&&x>223&&x<236&&z>37&&z<55){
      const step=circoFloor(this.circo,x,z);
      if(step!==undefined)return step;
    }
    if(this.onHospitalDeck(x,z))return this.hospitalDeck;
    if(z<-4975&&x<-3107){const deck=crossing(this,x,z);if(deck!==null)return deck}
    if(x>3850&&x<3935&&z>-534&&z<-480) {
      return terraceHeight(x,z)??this.height(x,z);
    }
    const base=this.height(x,z);
    const surface=this.paving?this.paving.height(x,z,base):base;
    if(x>12&&x<35&&z>=-162&&z<-133&&this.praceta)return pracetaFloor(this.praceta,x,z,surface);
    if(x< -1287&&x> -1476&&z>2049&&z<2195)return platformFloor(x,z,base,surface);
    if(x>-328&&x<-275&&z>495&&z<558)return radicalDeck(x,z,surface);
    if(x>1596&&x<1644&&z>-187&&z<-122)return rodoviaDeck(x,z,surface);
    return surface;
  }
  // Landmark registration can replace estimated heights on existing bodies.
  rebuildTops(){
    this.tops=new Spatial();
    for(const index of [this.colliders,this.objects]){
      const seen=new Set();
      for(const cell of index.cells.values())for(const c of cell){
        if(!topHeight(Math.round(c.height*100))||seen.has(c))continue;
        seen.add(c);
        this.tops.add(c,c.minX,c.minZ,c.maxX,c.maxZ);
      }
    }
  }
  // Highest low solid whose footprint contains the point. The foot controller
  // uses this to stand and walk on walls, planters, low roofs and similar.
  walkTop(x,z,level=null,max=2.5){
    if(level===GARAGE)return null;
    let best=null;
    const base=this.floor(x,z,level),limit=Math.round(max*100);
    const tops=this.nova?.[level]??(level===UPPER?this.parque:this.tops);
    for(const c of tops?tops.query(x,z,.34):[]){
      if(level===UPPER&&(c.rail||c.vaultY!=null))continue;
      if(c.active===false)continue;
      const cm=Math.round(c.height*100);
      if(!topHeight(cm)||cm>limit)continue;
      if(x<c.minX||x>c.maxX||z<c.minZ||z>c.maxZ)continue;
      if(!inside(x,z,c.rings))continue;
      const y=Number.isFinite(c.standY)?c.standY:base+c.height;
      if(!best||y>best.y)best={y,c};
    }
    return best;
  }
  collider(rings,height=20){
    const c={rings,height,...extents(rings[0])};
    this.colliders.add(c,c.minX,c.minZ,c.maxX,c.maxZ);
    // Low solids can carry the player on their top surface. Keep a separate
    // index so the foot controller does not scan every building each step.
    if(topHeight(Math.round(height*100)))this.tops.add(c,c.minX,c.minZ,c.maxX,c.maxZ);
    return c;
  }
  solid(x,z,w,d,a=0,height=20){
    const c=this.collider([rect(x,z,w,d,a)],height);
    // Narrow, continuous barriers also need a vault when they're below
    // mantle height. Don't treat posts, kerbs or broad platforms as rails.
    if(Math.min(w,d)<=.3&&Math.max(w,d)>=1.2&&height>=.6&&height<=2.5)c.rail=true;
    return c;
  }
  // Street furniture is indexed separately from architecture. Its records come
  // from the deterministic furniture survey (and from streamed artwork batches)
  // so walking, traffic and the player all meet the same physical objects.
  addPropObject(kind,x,y,z,opts={}){
    const canonical=canonicalProp(kind);
    if(!canonical)return null;
    const key=propKey(canonical,x,z);
    if(this.destroyedProps.has(key))return null;
    const prior=this.propsByKey.get(key);
    if(prior)return prior;
    const obj=makeProp(canonical,x,Number.isFinite(y)?y:this.floor(x,z,null),z,opts);
    if(!obj)return null;
    this.propsByKey.set(key,obj);
    this.objects.add(obj,obj.minX,obj.minZ,obj.maxX,obj.maxZ);
    if(topHeight(Math.round(obj.height*100)))this.tops.add(obj,obj.minX,obj.minZ,obj.maxX,obj.maxZ);
    return obj;
  }
  buildObjects(){
    if(this.objectsBuilt===this.furniture)return 0;
    this.objectsBuilt=this.furniture;
    let added=0;
    for(const [kind,x,y,z,opts] of worldPropRecords(this)){
      if(this.addPropObject(kind,x,y,z,opts))added++;
    }
    return added;
  }
  propDestroyed(kind,x,z){
    return this.destroyedProps.has(propKey(canonicalProp(kind)||kind,x,z));
  }
  destroyProp(obj,context=null){
    if(!obj||obj.destroyed)return false;
    obj.destroyed=true;obj.active=false;
    this.destroyedProps.add(obj.key);
    if(obj.kind==='bench'&&this.benches)
      this.benches=this.benches.filter(b=>b.key?b.key!==obj.key:dist2(b.x,b.z,obj.x,obj.z)>.04);
    this.onDestroy?.(obj,context);
    return true;
  }
  addLandmarkBounds(){
    schoolBoundary(this);
    universityBounds(this);
    celeirosBounds(this);
    imaculadaBounds(this);
    solNascenteBounds(this);
    picotoBounds(this);
    this.solid(491.8,937.3,7.88,7.88,-.131,6.42);
    this.solid(387.6,1083.9,3.8,10.6,-.317,1.08);
    // Parque da Ponte boundary fences, grotto retaining wall and the
    // yellow east-shore pavilion (meshes in landmarks/parks.js).
    for(const f of fences){
      const h=fenceHeight[f.type];
      for(let i=1;i<f.pts.length;i++){
        const [ax,az]=f.pts[i-1],[bx,bz]=f.pts[i];
        const len=Math.hypot(bx-ax,bz-az);
        if(len>.1)this.solid((ax+bx)*.5,(az+bz)*.5,len+.35,.45,Math.atan2(bz-az,bx-ax),h);
      }
    }
    this.solid(371,1099.2,51,.7,0,1.35);
    this.solid(366,1099,13,4,0,3.2);
    this.solid(360.1,1072,1.1,1.1,-.75,3.7);
    this.solid(356.9,1075,1.1,1.1,-.75,3.7);
    this.solid(494.7,1081.7,.9,.9,-.3,4.4);
    this.solid(492.9,1076,.9,.9,-.3,4.4);
    this.solid(487.1,1084.1,.9,.9,-.3,4.4);
    this.solid(485.3,1078.3,.9,.9,-.3,4.4);
    this.solid(479,996,14,5.2,.12,3.0);
    this.solid(246.75,-181.79,7.88,7.88,-.11,6.42);
    this.solid(-437.39,9.79,5.46,5.46,-.361,3.54);
    this.solid(407.8,-173.6,2.54,2.673,-.11,9.2);
    this.solid(3925.1,-536.6,2.38,1.45,.956,2.22);
    this.solid(2232.23,-991.46,13.383,.648,-.04,3.154);
    this.solid(2141.55,-1064.2,2.281,1.211,-1.843,8.388);
    this.solid(2343.076,-1125.6,6.798,6.798,-.156,.335);
    bridgeBounds(this);
    marketCollisions(this);
    minhoCollisions(this);
    parqueBounds(this);
    novaBounds(this);
    shuttleCollisions(this,outbound);
    for(let k of [-1,1]){
      this.solid(...railXY(88.2,k*3.952),144,.173,INCLINE.a,1.52);
      this.solid(...railXY(208.2,k*3.952),48,.173,INCLINE.a,1.52);
    }
    this.solid(-129.72,218.61,11.48,18.19,-.398,21);
    this.solid(-118.866,207.194,5.23,5.08,-.398,9.7);
    this.solid(263.39,-269,5.47,5.42,0,3.45);
    this.solid(265.68,-220.96,21.08,26.8,-.033,13);
    this.solid(-777.1,214.6,2.95,101.2,.356,4);
    // Each line has one train waiting at its departure platform. Align
    // individual cars to the curve so the platform stays unobstructed.
    for(const line of railLines(this)){
      const s=line.index?line.braga:line.ferreiros;
      for(let j=0;j<4;j++){
        const p=line.at(s+(j-1.5)*16.7);
        const box=this.solid(p.x,p.z,3.148,16.84,p.a,4.264);
        box.train=true;
      }
    }
    for(let k of [-1,1]){
      this.solid(-361+k*.14,-26.85+k*2.85,2.4,1.52,-.04,13);

      this.solid(...fieldXY(MUNICIPAL,67*k,0),46,127,MUNICIPAL.a,36);
      this.solid(...fieldXY(MAIO,59*k,0),23.1,185,MAIO.a,14);
    }
    this.solid(...fieldXY(MUNICIPAL,0,76.4),186,12.7,MUNICIPAL.a,32);
    for(let i=0;i<20;i++){
      const a=(i+.5)*Math.PI/20;
      this.solid(...fieldXY(MAIO,59.15*Math.cos(a),57.84+59.15*Math.sin(a)),22.42,10.26,MAIO.a+a,16);
    }
    this.solid(-385.98,413.82,20.78,25.9,-.288,1.52);
    this.solid(-555,5181,8.52,8.14,-.931,2);
    this.solid(111,76,4.28,4.28,0,2.2);
    this.solid(-75,-152,4.2,4.2,0,3);
    this.solid(-112,-79,4.9,4.9,0,4);
    this.solid(-236,-122,6,6,0,4);
    fountainBounds(this);
  }
  keepInBounds(p,pad=1) {
    p.x=clamp(p.x,this.bounds[0]+pad,this.bounds[2]-pad);
    p.z=clamp(p.z,this.bounds[1]+pad,this.bounds[3]-pad);
    return p;
  }
  /** Resolve a circle against the nearest edge of each solid, including holes. */
  pushOut(p,r,altitude=0,early=false,withObjects=true,skip=null){
    let hits=0;
    const special=this.nova?.[p.level]??(p.level===UPPER?this.parque:p.level===GARAGE?(nearParque(p.x,p.z)?this.parque?.parking:this.minho):null);
    const indexes=special?[special]:withObjects?[this.colliders,this.objects]:[this.colliders];
    for(let iter=0;iter<3;iter++){
      let moved=false;
      for(const index of indexes){
        for(let c of index.query(p.x,p.z,r+.03)){
          if(c.active===false||c.height<altitude||c===skip)continue;
          let best=Infinity,dx=0,dz=0;
          for(let q of c.rings){
            for(let i=0,j=q.length-2;i<q.length;j=i,i+=2){
              const ax=q[j],az=q[j+1],vx=q[i]-ax,vz=q[i+1]-az;
              const t=clamp(((p.x-ax)*vx+(p.z-az)*vz)/(vx*vx+vz*vz||1),0,1);
              let u=p.x-ax-vx*t,v=p.z-az-vz*t,ds=u*u+v*v;
              if(ds<best){best=ds;dx=u;dz=v}
            }
          }
          let within=inside(p.x,p.z,c.rings);
          if(within||best<r*r){
            if(early)return true;
            if(best<1e-12){dx=.0001;dz=0;best=1e-8}
            const force=(within?-1:1)*(r+.001)/Math.sqrt(best)-1;
            p.x+=dx*force;p.z+=dz*force;
            hits++;moved=true;
          }
        }
      }
      if(!moved)break;
    }
    return hits;
  }
  blocked(x,z,r=.32,y=0,withObjects=true,level=null){return !!this.pushOut({x,z,level},r,y,true,withObjects)}
  // Clip the chase camera before walls. Short samples avoid numerical issues at corners.
  clearance(x,z,X,Z,alt,level=null) {
    const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/.21));
    const index=this.nova?.[level]??(level===UPPER&&this.parque?this.parque:level===GARAGE&&nearParque(x,z)&&this.parque?this.parque.parking:level===GARAGE&&this.minho?this.minho:this.colliders);
    let cols=index.query((x+X)/2,(z+Z)/2,Math.abs(X-x)*.5+.22,Math.abs(Z-z)*.5+.22);
    for(let i=1;i<=n;i++){
      const t=i/n,px=mix(x,X,t),pz=mix(z,Z,t);
      for(let c of cols){
        if(px<c.minX||px>c.maxX||pz<c.minZ||pz>c.maxZ||c.height<alt)continue;
        if(inside(px,pz,c.rings))return Math.max(.02,(i-1.8)/n);
      }
    }
    return 1;
  }
  nearestRoad(x,z,{maxKind=9,minKind=0,limit=110,named=false,excludeDirt=false}={}){
    let best=limit*limit,found=null;
    for(let s of this.segments.query(x,z,limit)){
      let road=s.road;
      if(road.underground||road.kind>maxKind||road.kind<minKind||(named&&!road.name)||(excludeDirt&&road.style===2))continue;
      let d=dSegment2(x,z,s.ax,s.az,s.bx,s.bz);
      if(d<best){best=d;found=s}
    }
    if(!found)return null;
    return {...nearest(x,z,found.ax,found.az,found.bx,found.bz),segment:found,road:found.road,dist:Math.sqrt(best)};
  }
  openAt(x,z,r=.55,limit=44){
    if(!this.blocked(x,z,r))return {x,z};
    for(let d=.65;d<limit;d+=.65){
      for(let a=0;a<6.28;a+=Math.min(.6,.9/d)){
        const X=x+d*Math.cos(a),Z=z+d*Math.sin(a);
        if(!this.blocked(X,Z,r))return {x:X,z:Z};
      }
    }
    return {x,z};
  }
  water(x,z) {
    if(onBridge(x,z)||liberdadeDeck(x,z))return false;
    // At the Five Senses fountain the stone landing covers the mapped water.
    if(x>3854&&x<3858&&z>-507&&z<-499)return false;
    if(this.hydro.at(x,z))return !this.hydro.clearance(x,z);
    for(let a of this.areas.at(Math.floor(x/TILE),Math.floor(z/TILE))) {
      if(a.kind===9&&inside(x,z,a.rings)){
        let road=this.nearestRoad(x,z,{limit:12});
        if(road && road.dist<=road.road.width*.5+.35)return false;
        return true;
      }
    }
    return false;
  }
}
