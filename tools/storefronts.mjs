// The same footprints, colliders and pedestrian network as the playable city.
// Run by businesses.py after packing the OSM data, with one JSON job on stdin.
import {readFileSync} from 'node:fs';
import {readSnapshot} from './snapshot.mjs';
import {World} from '../src/world/world.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {clamp,dist2,frame,inside,nearest,dSegment2} from '../src/core/math.js';
import {Router} from '../src/world/navigation.js';
import {PAVEMENT,PATH,BIKE,PRECINCT,CARPARK,SQUARE,ASPHALT,CONCRETE,SETTS,CHANNEL,KERB} from '../src/world/paving.js';
import {streetParking} from '../src/scenery/streetparking.js';

const {entries,doors}=JSON.parse(readFileSync(0,'utf8'));
const {city,elevation}=readSnapshot();
// A previous directory may have registered its own kiosk colliders.
// Supplementary roofs are fitted *around* existing shops by infill.py.
// They must not become storefronts themselves when rebuilding the directory.
delete city.businesses;
if(city.infill?.count)city.buildings.length-=city.infill.count;
const world=new World(city,elevation);
setupLandmarks(world);
const index=new Map(world.allBuildings.map((b,index)=>[b,index]));
const router=new Router(world);
// Shop visit points must stay clear of marked kerbside parking spaces.
const kerbParking=streetParking(world);
const round=(x,n=3)=>Number(x.toFixed(n));
const walk=new Set([PAVEMENT,PATH,PRECINCT,SQUARE]);
const road=new Set([ASPHALT,CONCRETE,SETTS,CHANNEL]);
const debug=process.env.BUSINESS_INSPECT;
const open=(x,z,r=.64)=>!world.blocked(x,z,r)&&!world.water(x,z)&&!world.infra.openCut(x,z);
const normalise=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/\b(rua|avenida|largo|travessa|estrada|av|r|da|do|de|dos|das)\b/g,'').replace(/\W/g,'');
const opening=(street,building,X,Z,a,u,v,offset=2.78)=>{
  const [tx,tz]=frame(X,Z,a)(u,v);
  return {street,building,tx,tz,a,offset};
};

// On buildings with custom scenery the reachable side of the door can be
// several metres away from the raw footprint. Keep all tenants of a centre
// together and clear its entrance. Two cafés have opposite ends of the Arcade.
const shared={
  nova:()=>opening('Avenida de Lamas',827832125,-434.1,-3225.7,2.573,7.23,-20.71),
  bragaparque:()=>opening('Quinta dos Congregados',1415223190,1518.76,-803.7,1.48624,3.85,-5.483),
  minho:()=>opening('Avenida Robert Smith',41680182,1972.2,960.2,1.4246,0,0,2.98),
  brasileira:()=>opening('Rua do Souto',108252055,117.74,-94.757,2.944,0,.293),
  arcada:b=>opening('Praça da República',167193931,126.27,-165.35,-2.172,
    b.id==='n1250319473'?-17.8785:17.8785,.197,2.71),
  market:()=>opening('Praça do Comércio',121022493,-209.56,-437.12,-.302,0,2.84),
  station:()=>opening('Largo da Estação',570465035,-755.53,123.82,-2.786,0,.38),
  hortas:()=>opening('Campo das Hortas',552449978,-406.35,-3.74,Math.PI/2-.45,0,2.589),
  forum:()=>opening('Avenida Dr. Francisco Pires Gonçalves',19915703,224.8,906.24,2.873,0,.96),
  circo:()=>opening('Avenida da Liberdade',108153358,223.204,24.75,-1.967,0,.63),
  diogo:()=>opening('Rua dos Bombeiros Voluntários',0,-196.19,409.39,1.219,0,.777),
  gnr:()=>opening('Praça Conde de Agrolongo',16344195,-118.06,-365.44,1.52,0,.54),
  nogueira:()=>opening('Avenida Central',219034582,266.11,-207.83,-.0333,0,.7),
};

function useHub(row){
  const {tx,tz,a,building,street,offset}=shared[row.hub](row);
  for(let d=offset;d<18;d+=.25){
    const [x,z]=frame(tx,tz,a)(0,d);
    if(open(x,z,.81))return {...row,tx,tz,x,z,a,building,street,width:0};
  }
  throw Error('Inaccessible public entrance '+row.hub);
}

// A named carriageway can have a separate unnamed footway along its edge.
// Search both, then score the sight line from the actual door out to each.
function streets(x,z,r=64,acceptLocal=false){
  return world.segments.query(x,z,r).filter(e=>(e.a?.footLink||e.road.kind===4&&e.a?.carLink||acceptLocal&&e.road.name&&e.road.kind>=6)&&e.road.kind<10&&e.road.kind!==0
    &&!e.road.underground&&!(e.road.info&128)&&!e.road.track&&!(e.road.flags&2));
}
function nearWay(x,z,name,ways){
  let best=Infinity,street='';
  for(const s of ways){
    if(!s.road.name)continue;
    const d=Math.sqrt(dSegment2(x,z,s.ax,s.az,s.bx,s.bz));
    const score=d+(s.road.kind===7?48:0)+(s.road.kind>6?4:0)
      -(name&&normalise(s.road.name)===name?15:0);
    if(score<best){best=score;street=s.road.name}
  }
  return street;
}

function publicApproach(row,ways,tx,tz,cos,sin,nx,nz){
  const name=normalise(row.street);
  const hits=[];
  for(const s of ways){
    const {x,z}=nearest(tx,tz,s.ax,s.az,s.bx,s.bz);
    const dx=x-tx,dz=z-tz;
    const ahead=dx*nx+dz*nz;
    if(ahead<.51)continue;
    const d=Math.hypot(dx,dz),arc=ahead/d;
    const foot=s.road.kind>=6;
    const roadName=normalise(s.road.name);
    const matches=!!name&&name===roadName;
    const continuous=(s.road.kind===4||s.road.kind===5)&&!s.road.name;
    const score=(1-arc)*8+Math.max(0,d-s.road.width*.5)*.51+(continuous?2:0)+(!s.a.footLink?7:0)
      -(foot?1.8:0)-(matches?5.4:0)-(roadName?1.5:0);
    hits.push({score,x,z,s});
  }
  if(!hits.length)return null;
  hits.sort((a,b)=>a.score-b.score);
  const start={x:tx+nx*.53,z:tz+nz*.53};
  let best=null,street=null;
  for(let hit of hits){
    if(best&&(street||hit.score>best.score+14))break;
    if(!router.lineClear(start,hit,.36,95))continue;
    if(!best)best=hit;
    if(hit.s.road.name&&hit.s.road.kind!==7)street=hit.s.road.name;
  }
  if(!best)return null;
  return {score:best.score,street};
}

function landing(tx,tz,nx,nz,avoid=[]){
  let best=null;
  for(let d of [2.67,2.23,1.94,1.68,3.04,3.43]){
    let x=tx+nx*d,z=tz+nz*d;
    if(!open(x,z,.62))continue;
    const k=world.paving.typeAt(x,z);
    const score=Math.abs(d-2.67)+(walk.has(k)?-2:k===CARPARK?-.47:road.has(k)?5.62:k===KERB?3.11:k===BIKE?3:0);
    if(best&&score>=best.score)continue;
    if(avoid.some(p=>dist2(p.x,p.z,x,z)<2.06**2))continue;
    if(!router.lineClear({x,z},{x:tx+nx*.485,z:tz+nz*.485},.352,8))continue;
    best={x,z,score};
  }
  return best;
}

// The continuous shopfront on Cândido de Oliveira is on its southern
// public pavement. A separate narrow strip along the covered passage is
// the outer edge of the arcade rather than a second ground-floor shop.
const streetFront={
  n2808100904:[155156565,1,0],
  n2808100905:[155156572,0,8],
  'shop-pingo-braga-shopping':[121590171,0,32],
  n512536488:[466224153,0,0],
  w108153355:[108153355,0,26],
  'shop-vouga':[587026553,0,0],  // Praça Conde de Agrolongo, next to APE
};
// Satellite wings extend a few street faces beyond their OSM outlines.
// Select them by location, independent of the order of the packed features.
const annex={
  n1675021487:[136.95,-323.6,2],    // Rua dos Chãos, matching the address rather than the courtyard pin
  n8322874081:[398.65,-1207.4,6],     // Taberna Holandesa
  n1461824701:[2224.8,-913.25,20],   // Taberna Londrina, Gualtar
  n1492499116:[2224.8,-913.25,26],   // Montalegrense
  n10067284277:[2224.8,-913.25,26],  // Terminal Café
  n10067284278:[2224.8,-913.25,26],  // 100 Montaditos
};
function annexMatches(row,building){
  const pos=annex[row.id];
  return pos&&!building.id&&dist2(building.x,building.z,pos[0],pos[1])<.091;
}
function spans(row,building){
  const list=[];
  for(const [part,rings] of (building.parts||[building.rings]).entries()){
    const ring=rings[0];
    // Footprint winding decides which side of a ring edge is outdoors.
    let det=0;
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)det+=ring[j]*ring[i+1]-ring[i]*ring[j+1];
    const orient=det<0?-1:1;
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const forced=streetFront[row.id];
      if(forced&&(building.id!==forced[0]||part!==forced[1]||i!==forced[2]))continue;
      if(annexMatches(row,building)&&i!==annex[row.id][2])continue;
      const ax=ring[i],az=ring[i+1],bx=ring[j],bz=ring[j+1];
      const length=Math.hypot(bx-ax,bz-az);
      if(length<2.66)continue;
      const cos=(bx-ax)/length,sin=(bz-az)/length;
      // Outward normal for the footprint winding. Clockwise rings flip it.
      const nx=-sin*orient,nz=cos*orient;
      const projected=(row.osmX-ax)*cos+(row.osmZ-az)*sin;
      const d=Math.sqrt(dSegment2(row.osmX,row.osmZ,ax,az,bx,bz));
      const bIndex=index.get(building),edge=i;
      list.push({ax,az,bx,bz,length,cos,sin,nx,nz,projected,d,bIndex,edge,
        part:building.parts?part:undefined,key:[bIndex,part,edge].join('/'),building});
    }
  }
  return list;
}
function targetWidth(row,length){
  let aim=row.kind==='supermarket'?15.4:row.kind==='restaurant'?9.5:
    row.kind==='fast_food'?9.28:row.kind==='convenience'?7.53:7.09;
  if(row.id.startsWith('w')&&row.brand)aim=Math.max(aim,12.58);
  return Math.min(length-.46,aim);
}

function exposed(span,pos,max){
  // Trim the occupied wall interval at abutting buildings and recessed sides.
  const {ax,az,cos,sin,nx,nz}=span;
  let half=max*.5;
  const n=Math.ceil(half/.189);
  for(let sign of [-1,1]){
    for(let i=0;i<=n;i++){
      const d=i*half/n;
      const u=pos+sign*d,x=ax+u*cos,z=az+u*sin;
      if(world.blocked(x+nx*.397,z+nz*.397,.276)||world.blocked(x+nx*.925,z+nz*.925,.32)){
        half=d-.232;
        break;
      }
    }
  }
  return half*2;
}

function wallCandidates(row,wayList,span,base,doors,avoid,limits){
  const {ax,az,bx,bz,length,cos,sin,nx,nz,projected,bIndex,edge,part,building}=span;
  const samples=new Set();
  const aim=targetWidth(row,length);
  const add=pos=>samples.add(clamp(pos,1.305,length-1.305));
  add(clamp(projected,aim*.5+.207,length-aim*.5-.207));
  add(length/2);
  if(length>8.5){
    add(projected);
    if(length>13){
      for(const d of [aim*.5+1,length-aim*.5-1])add(d);
    }
    for(const segment of limits){
      add(segment.lo-.264-aim*.5);
      add(segment.hi+.264+aim*.5);
      add(segment.lo-1.6);
      add(segment.hi+1.6);
    }
  }
  const openings=doors.filter(([x,z])=>dSegment2(x,z,ax,az,bx,bz)<.75**2);
  for(const [x,z] of openings)add((x-ax)*cos+(z-az)*sin);
  const result=[];
  for(const pos of samples){
    let left=.183,right=length-.183;
    for(const occupied of limits){
      if(pos<=occupied.lo)right=Math.min(right,occupied.lo-.187);
      else left=Math.max(left,occupied.hi+.187);
    }
    const max=Math.min(aim,(right-pos)*2,(pos-left)*2);
    if(max<2.24)continue;
    const tx=ax+pos*cos,tz=az+pos*sin;
    if(!open(tx+nx*.573,tz+nz*.573,.419))continue;
    const stand=landing(tx,tz,nx,nz,avoid);
    if(!stand||kerbParking.query(stand.x,stand.z,4.6).length)continue;
    const width=exposed(span,pos,max);
    if(width<2.202)continue;
    const approach=publicApproach(row,wayList,tx,tz,cos,sin,nx,nz);
    if(!approach)continue;
    const delta=Math.hypot(tx-row.osmX,tz-row.osmZ);
    const clearance=building.ground+building.height-world.height(tx,tz);
    if(clearance<2.52)continue;
    const curb=world.paving.typeAt(tx+nx*.86,tz+nz*.86);
    // Mapped shop doors are a stronger clue on detached stores than on a
    // mixed-use block where the mapped door may lead to upstairs apartments.
    let bonus=0;
    for(const [x,z,type] of openings){
      let d=Math.hypot(x-tx,z-tz),reward=type==='shop'?15.67:type==='main'?11.76:6.91;
      if(row.kind!=='supermarket'&&row.id.startsWith('n')&&type==='yes')reward*=.38;
      bonus=Math.max(bonus,reward-Math.min(d*1.41,26));
    }
    const name=approach.street||nearWay(tx,tz,normalise(row.street),wayList);
    const widthCost=(aim-width)*.294+Math.max(0,4.32-width)*2.514;
    const score=base+delta*(row.id.startsWith('n')?.847:.36)+approach.score+stand.score
      +widthCost+(road.has(curb)?3.52:0)+(clearance<3.19?3.67:0)-bonus;
    result.push({score,span,pos,name,x:stand.x,z:stand.z,tx,tz,a:Math.atan2(-nx,nz),
      width,bIndex,edge,part,building:building.id});
  }
  return result;
}


// Prefer the actual tagged building (or the footprint containing the point).
// The nearest other footprint can be across the road or a rear garage.
function nearbyBuildings(row){
  const {osmX:x,osmZ:z}=row;
  const list=[];
  for(const building of world.buildings.query(x,z,annex[row.id]?48:24)){
    // The central pavilion and BragaShopping's supermarket leave one
    // specific door face free for the regular shopfront renderer.
    if(building.special&&streetFront[row.id]?.[0]!==building.id)continue;
    if(building.type>=4||building.size<3)continue;
    const tagged=row.id!=='w0'&&(row.id==='w'+building.id||row.id==='r'+building.id);
    const contains=inside(x,z,building.rings);
    const segments=spans(row,building);
    if(!segments.length)continue;
    const closest=Math.min(...segments.map(q=>q.d));
    if(!tagged&&!contains&&closest>22&&!annexMatches(row,building))continue;
    const base=annexMatches(row,building)?-88:tagged?-74:contains?-30:closest*1.438+(building.id?0:1.04);
    list.push({building,base,contains,tagged,segments,closest});
  }
  return list.sort((a,b)=>a.base-b.base);
}

const occupied=new Map(),placed=[];
function placeBuilding(row){
  // The mapped courtyard here sits behind missing street frontage.
  if(row.id==='shop-mini-sport')return null;
  const {osmX:x,osmZ:z}=row;
  const buildings=nearbyBuildings(row);
  const localWays=streets(x,z,94);
  const localDoors=doors.filter(([a,b])=>dist2(x,z,a,b)<80**2);
  const avoid=placed.filter(p=>dist2(p.x,p.z,x,z)<89**2);
  const options=[];
  for(const b of buildings){
    if(options.length&&b.base>Math.min(...options.map(v=>v.score))+19)break;
    for(const s of b.segments){
      if(!b.tagged&&!b.contains&&s.d>Math.min(26,b.closest+10.55)&&!annexMatches(row,b.building))continue;
      options.push(...wallCandidates(row,localWays,s,b.base,localDoors,avoid,occupied.get(s.key)||[]));
    }
  }
  if(!options.length)return null;
  options.sort((a,b)=>a.score-b.score);
  const best=options[0];
  if(debug&&new RegExp(debug,'i').test(row.name+' '+row.id)){
    console.error(row,options.slice(0,5).map(b=>[b.building,b.bIndex,b.edge,b.name,round(b.score,1),round(b.tx,1),round(b.tz,1),round(b.width,1)]));
  }
  const {span,pos,name,score,...q}=best;
  // A directory panel is more honest than moving a shop behind a different
  // block. Keep a tight limit unless a tagged footprint encloses the OSM pin.
  if(score>32||score>17&&Math.hypot(q.tx-x,q.tz-z)>18)return null;
  if(!occupied.has(span.key))occupied.set(span.key,[]);
  occupied.get(span.key).push({lo:pos-q.width*.5,hi:pos+q.width*.5});
  const street=row.street||name||nearWay(q.x,q.z,'',streets(q.x,q.z,260));
  return {...row,...q,street};
}

// A named point in an area missing building coverage can support a small
// kiosk. A freestanding sign by the public approach is the fallback where
// another structure, greenery or a road leaves insufficient space.
function kiosk(entry,row){
  const {tx,tz,a}=entry,point=frame(tx,tz,a),base=world.height(tx,tz);
  const props=world.points.query(tx,tz,13);
  const areas=world.areas.query(tx,tz,13).filter(q=>[1,2,3,7,8,9].includes(q.kind));
  const others=placed.filter(q=>dist2(tx,tz,q.tx,q.tz)<17**2||dist2(tx,tz,q.x,q.z)<17**2);
  const square=world.paving.typeAt(tx,tz)===SQUARE;
  const sizes=row.street==='Rua de São Vicente'?[[5.38,4.76],[4.92,4.06],[4.42,3.77],[3.58,2.88]]:
    square?[[4.15,3.35],[3.62,2.77],[3.06,2.59]]:
    [[7.87,6.17],[6.88,5.64],[5.49,4.76],[4.92,4.06],[4.42,3.77],[3.96,3.14],[3.57,2.87],[3.06,2.59]];
  const routes=streets(tx,tz,16,true);
  for(const [width,depth] of sizes){
    const unoccupied=([x,z],v)=>{
      if(!open(x,z,.434)||Math.abs(world.height(x,z)-base)>.836)return false;
      const k=world.paving.typeAt(x,z);
      if(k!==-1&&k!==SQUARE&&(v<-.691||k!==PAVEMENT))return false;
      if(props.some(q=>dist2(q.x,q.z,x,z)<.69**2))return false;
      if(areas.some(q=>inside(x,z,q.rings)))return false;
      if(routes.some(s=>dSegment2(x,z,s.ax,s.az,s.bx,s.bz)<(s.road.width*.5+.369)**2))return false;
      for(const q of others){
        if(dist2(q.x,q.z,x,z)<2.06**2)return false;
        const u=(x-q.tx)*Math.cos(q.a)+(z-q.tz)*Math.sin(q.a);
        const d=(z-q.tz)*Math.cos(q.a)-(x-q.tx)*Math.sin(q.a);
        if(d>-(q.depth||.2)-.76&&d<1.46&&Math.abs(u)<q.width*.5+.645)return false;
      }
      return true;
    };
    const n=Math.ceil(width/.469),m=Math.ceil(depth/.469);
    let ok=true;
    for(let i=0;i<=n&&ok;i++)for(let j=0;j<=m&&ok;j++){
      const v=-j/m*depth;
      ok=unoccupied(point((i/n-.5)*width,v),v);
    }
    if(ok)return {...entry,width,depth,compact:true};
  }
  return entry;
}

function directory(row){
  const {osmX:x,osmZ:z}=row,ways=streets(x,z,126,true);
  const results=[];
  for(const way of ways){
    const p=nearest(x,z,way.ax,way.az,way.bx,way.bz);
    if(dist2(p.x,p.z,x,z)>87**2)continue;
    const dx=Math.cos(way.dir),dz=Math.sin(way.dir);
    const near=(x-p.x)*dx+(z-p.z)*dz>0?1:-1;
    for(const side of [near,-near]){
      const a=way.dir+(side===1?Math.PI/2:-Math.PI/2);
      const project=(offset,along)=>[p.x+dx*offset*side+dz*along,p.z+dz*offset*side-dx*along];
      const half=way.road.width*.5;
      // The esplanade at Bom Jesus is set back from the car park.
      const offsets=row.id==='w670686268'?[6.46,7.13,8.14,3.46]:
        row.street==='Rua de São Vicente'?[3.46]:[2.42,1.191,3.46];
      for(const inset of offsets){
        const d=half+inset;
        const [tx,tz]=project(d,0);
        const offset=way.road.kind>=6?1.87:Math.min(1.913,d-half+.182);
        const [X,Z]=project(d-offset,0);
        if(!open(tx,tz,.731)||!open(X,Z,.718)||kerbParking.query(X,Z,4.6).length)continue;
        if(!router.lineClear({x:tx,z:tz},p,.41,18))continue;
        if(placed.some(q=>dist2(tx,tz,q.tx,q.tz)<3.22**2||dist2(X,Z,q.x,q.z)<2.091**2))continue;
        const vacant=world.paving.typeAt(tx,tz),landing=world.paving.typeAt(X,Z);
        const score=Math.hypot(tx-x,tz-z)+(road.has(vacant)?12:0)
          +(road.has(landing)?5.58:0)+(side===near?0:5.11)+(walk.has(landing)?-1.6:0);
        results.push({tx,tz,x:X,z:Z,a,width:1.273,building:0,proxy:true,score,
          street:row.street||way.road.name||nearWay(tx,tz,'',ways)});
      }
    }
  }
  if(!results.length)throw Error('No safe position for '+row.id+' '+row.name);
  results.sort((a,b)=>a.score-b.score);
  let best=null;
  for(let {score,...q} of results){
    if(best&&score>=best.score+7.13)break;
    const site=kiosk(q,row);
    const value=score-(site.compact?3.7+.36*site.width:0);
    if(!best||value<best.score)best={score:value,site};
  }
  const q=best.site;
  q.street||=nearWay(q.tx,q.tz,'',streets(q.tx,q.tz,320));
  return {...row,...q};
}

const priority=b=>b.hub?0:b.id.startsWith('w')?1:b.kind==='supermarket'?2:b.brand?3:4;
const order=new Map(entries.map(({id},i)=>[id,i]));
entries.sort((a,b)=>priority(a)-priority(b));
for(let b of entries){
  const chosen=b.hub?useHub(b):placeBuilding(b);
  if(chosen)placed.push(chosen);
}
const ids=new Set(placed.map(b=>b.id));
for(let b of entries)if(!ids.has(b.id))placed.push(directory(b));
for(let b of placed){
  if(!b.street)b.street=nearWay(b.x,b.z,'',streets(b.x,b.z,610));
  if(!b.street)throw Error('Missing street for '+b.id);
  for(const k of ['x','z','tx','tz','width','a'])b[k]=round(b[k],k==='a'?6:3);
}
placed.sort((a,b)=>order.get(a.id)-order.get(b.id));
process.stdout.write(JSON.stringify(placed));

