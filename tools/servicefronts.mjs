// Called by services.py. Resolve the visit and refuelling points using the
// very same collision world, surveyed paving, bridges and roads as the game.
import {readFileSync} from 'node:fs';
import {readSnapshot} from './snapshot.mjs';
import {World} from '../src/world/world.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {Router} from '../src/world/navigation.js';
import {MODELS} from '../src/vehicles/models.js';
import {fits} from '../src/vehicles/placement.js';
import {clamp,dist2,dSegment2,frame,inside,nearest} from '../src/core/math.js';
import {PAVEMENT,PATH,PRECINCT,CARPARK,SQUARE,ASPHALT,CONCRETE,SETTS,CHANNEL,BIKE,KERB} from '../src/world/paving.js';

const {entries,doors}=JSON.parse(readFileSync(process.argv[2]||0,'utf8'));
const {city,elevation}=readSnapshot();
delete city.services;
const w=new World(city,elevation);
setupLandmarks(w);
const index=new Map(w.allBuildings.map((b,i)=>[b,i]));
const trace=process.env.SERVICE_INSPECT?new RegExp(process.env.SERVICE_INSPECT,'i'):null;
const inspect=row=>trace?.test(row.id+' '+row.name);
const PI=Math.PI,half=PI*.5;
const road=new Set([ASPHALT,SETTS,CHANNEL,CONCRETE]);
const walking=new Set([PAVEMENT,PATH,PRECINCT,SQUARE]);
const clear=(x,z,r=.63)=>!w.blocked(x,z,r)&&!w.water(x,z)&&!w.infra.openCut(x,z);
const normalise=s=>(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
  .replace(/\b(rua|avenida|largo|travessa|estrada|av|r|da|do|de|dos|das)\b/g,'').replace(/\W/g,'');
const distance=(x,z,s)=>Math.sqrt(dSegment2(x,z,s.ax,s.az,s.bx,s.bz));
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const translate=(x,z,a,u,v)=>({x:x+Math.cos(a)*u-Math.sin(a)*v,z:z+Math.sin(a)*u+Math.cos(a)*v});
const round=(x,n=3)=>Number(x.toFixed(n));

// Suppress only the shell identified by the fitted shelter. Nearby shop
// buildings, and their separately playable doors, remain in the collision map.
for(const row of entries)for(const i of row.coverIndices||[]){
  const b=w.allBuildings[i];
  if(!b||w.businesses.some(q=>q.bIndex===i))throw Error('Occupied shelter '+row.id+'/'+i);
  b.special=true;b.height=0;
  for(const body of w.colliders.query(b.x,b.z,1))if(body.rings===b.rings)body.height=-1;
}
const router=new Router(w);
function roads(x,z,r,car=false){
  return w.segments.query(x,z,r).filter(s=>{
    const a=s.road;
    return a.kind>0&&a.kind<10&&!a.underground&&!a.track&&!(a.flags&2)&&!(a.info&128)&&
      (car?s.a.carLink&&a.kind<6:s.a.footLink||a.kind===4&&s.a.carLink);
  });
}
function streetName(row,x,z){
  if(row.street)return row.street;
  let best=Infinity,name='';
  for(const s of w.segments.query(x,z,520)){
    const r=s.road;
    if(!r.name||r.underground||r.track||r.kind===0||r.kind>9||/^(?:A\s*\d+\b|Ecovia\b|Ciclovia\b)/i.test(r.name))continue;
    const cost=distance(x,z,s)+(r.kind===7?84:r.kind>=6?5:0);
    if(cost<best){best=cost;name=r.name}
  }
  return name;
}
function approach(pos,ways,car=false,face){
  const candidates=[];
  for(const s of ways){
    const p=nearest(pos.x,pos.z,s.ax,s.az,s.bx,s.bz);
    const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz);
    const dot=face?(dx*face.nx+dz*face.nz)/Math.max(.01,d):1;
    const r=s.road;
    if(d>110||d>3&&dot<-.36)continue;
    const match=face?.street&&normalise(r.name)===face.street;
    const penalty=car?(r.kind===4?0:4.7):(r.kind>5?-1.43:0);
    const score=(1-dot)*6+Math.max(0,d-r.width*.5)*.51+penalty-(match?6.24:r.name?1.27:0);
    candidates.push({score,p,s});
  }
  candidates.sort((a,b)=>a.score-b.score);
  return candidates.find(v=>router.lineClear(pos,v.p,car?1.14:.36,112));
}

// Pump layout is inferred. There are no dispenser points in the source
// extract. For each roof try both axes and both directions, favouring the
// alignment of a drivable service lane. Keep the vehicle beside the dispenser,
// with a clear approach from the road and space for another car to pass.
const pumpWidth=1.16,pumpDepth=2.1;
function pumpClear(row,base,u,v,margin=0){
  const {at}=base;
  const [x,z]=at(u,v);
  if(!inside(x,z,[row.canopyRing])||!clear(x,z,1.127))return false;
  if(w.businesses.some(b=>dist2(x,z,b.x,b.z)<2.741**2))return false;
  for(const side of [-.54,.54])for(const offset of [-.84,.84]){
    const [a,b]=at(u+side,v+offset);
    if(!clear(a,b,.357)||!inside(a,b,[row.canopyRing]))return false;
  }
  for(const e of base.segments){
    const r=e.road;
    if(r.underground||r.flags&2)continue;
    // Leave through traffic and its verges free. On a service driveway
    // ensure clearance along the navigable axis between the islands.
    const inset=r.kind===4||r.kind===5?Math.min(r.width*.497,1.169+margin):r.width*.5+.197;
    if(distance(x,z,e)>inset+1.385)continue;
    for(const d of [-.578,0,.578]){
      if(distance(...at(u,v+d),e)<inset+.712)return false;
    }
  }
  return true;
}
function standByPump(row,base,u,v,side,drive){
  let best;
  const a=base.A-half*side;
  for(const sign of [side,-side])for(const shift of [1.617,2.095,1.362]){
    const [x,z]=base.at(u+sign*shift,v);
    if(!clear(x,z,.653))continue;
    const route=approach({x,z},base.foot);
    if(!route)continue;
    const delta=Math.hypot(x-drive.x,z-drive.z);
    const k=w.paving.typeAt(x,z);
    const cost=(delta<1.6?3.11:0)+(walkCost(k)*.35)+route.score*.71+Math.abs(shift-1.6);
    if(!best||cost<best.cost)best={x,z,a:angle(sign===side?a:a+PI),cost};
  }
  return best;
}
function chooseFuel(row){
  const {canopyX:X,canopyZ:Z}=row;
  const foot=roads(X,Z,111),ways=roads(X,Z,111,true);
  const segments=w.segments.query(X,Z,57);
  const options=[];
  const attempted=[];
  for(const strict of [true,false]){
    for(let i=0;i<4;i++){
      const W=i%2?row.canopyD:row.canopyW,D=i%2?row.canopyW:row.canopyD;
      const A=angle(row.canopyA+half*i),at=frame(X,Z,A);
      const base={W,D,A,at,segments,foot};
      const columns=new Set([0,-W*.216,W*.216,-W*.303,W*.303]);
      for(let u=-W/2+.92;u<W/2-.91;u+=strict?1.513:.653)columns.add(u);
      const rows=[0,-D*.18,D*.18];
      if(!strict||D>15)rows.push(-D*.308,D*.308);
      for(const u of columns)for(const v of rows){
        if(!pumpClear(row,base,u,v,strict?.635:0))continue;
        for(const side of [1,-1]){
          const lateral=strict?2.731:2.24,carU=u-side*lateral;
          if(Math.abs(carU)>W/2+(strict?.067:1.591))continue;
          const [x,z]=at(carU,v);
          if(!clear(x,z,1.33)||!fits(w,MODELS[0],x,z,A))continue;
          if(strict&&!inside(x,z,[row.canopyRing]))continue;
          if(![-2.14,2.14].every(q=>clear(...at(carU,v+q),1.054)))continue;
          const drive={x,z};
          const route=approach(drive,ways,true);
          if(!route)continue;
          const edge=route.s;
          const direction=Math.cos(A-edge.dir);
          const align=edge.road.flags&1?direction:Math.abs(direction);
          const roadPos=w.paving.typeAt(x,z);
          const far=dist2(x,z,row.osmX,row.osmZ);
          // Keep the entire length of a small passenger car clear on either
          // side of the stop. This also covers reversing out of a cul-de-sac.
          const corridor=[-6.02,-4.04,4.04,6.02].filter(t=>clear(...at(carU,v+t),1.23)).length;
          const score=route.score+.092*Math.sqrt(far)+.227*Math.abs(u)+.165*Math.abs(v)
            +(1-align)*8.72+(walking.has(roadPos)?5:roadPos===CARPARK?-1.6:0)
            -corridor*.82+(edge.road.kind<4&&distance(x,z,edge)<edge.road.width*.5+1?16:0);
          options.push({base,x,z,score,u,v,side,drive,carU});
        }
      }
    }
    options.sort((a,b)=>a.score-b.score);
    let winner;
    for(const q of options){
      if(winner&&q.score>winner.cost+2.704)break;
      const stop=standByPump(row,q.base,q.u,q.v,q.side,q.drive);
      if(!stop)continue;
      const cost=q.score+.698*stop.cost;
      if(!winner||cost<winner.cost)winner={...q,stop,cost};
    }
    if(!winner){attempted.push(options.length);continue}
    const {base,u,v,x:driveX,z:driveZ,stop,carU}=winner;
    const {A:canopyA,W:canopyW,D:canopyD}=base;
    const [tx,tz]=base.at(u,v);
    const pumps=[[u,v]];
    // Additional islands are optional. Never sacrifice door, path or lane
    // clearance for a symmetric array of pumps.
    const step=clamp(canopyW*.375,5.631,7.194);
    for(const dx of [-step,0,step])for(const dz of [0,-5.987,5.987]){
      const U=u+dx,V=v+dz;
      if(!dx&&!dz||Math.abs(U)>base.W*.5-1||Math.abs(V)>base.D*.5-1.277)continue;
      if(Math.abs(U-carU)<2.15||!pumpClear(row,base,U,V,.641))continue;
      if(dist2(...base.at(U,V),stop.x,stop.z)<2.59**2||pumps.length>=6)continue;
      pumps.push([U,V]);
    }
    for(const [a,b] of pumps)w.solid(...base.at(a,b),pumpWidth,pumpDepth,canopyA,2.773);
    const {x,z,a}=stop;
    if(inspect(row))console.error(row.id,'drive',driveX,driveZ,'pumps',pumps,'strict',strict,'score',winner.cost);
    return {...row,canopyA,canopyW,canopyD,pumps,driveX,driveZ,driveA:canopyA,tx,tz,x,z,a,building:0,width:0};
  }
  throw Error('No safe forecourt '+row.id+' '+row.name+' '+attempted);
}

function walkCost(type){
  return walking.has(type)?-1.86:type===CARPARK?-.584:road.has(type)?4.381:type===BIKE||type===KERB?3.819:0;
}


// Explicit anchors for actual hotel entrances and mall tenants. The Meliá
// node describes the whole courtyard parcel, outside the two tower outlines.
const selectors={
  n7010497154:{building:17978905},
  n3839570030:{building:184824979},
  w1353955404:{building:1353955404,edge:14,offset:-6.27},
  w1445749732:{building:104689103},
  w109126901:{building:269278923},
};
function mall(row){
  const entry=w.businesses.find(s=>s.hub===row.hub);
  if(!entry)throw Error('Missing entrance for '+row.hub);
  const {x,z,tx,tz,a,street,building}=entry;
  return {...row,x,z,tx,tz,a,street,building,width:0};
}

const occupied=[...w.businesses];
function availableWidths(x,z,a,length,along,preferred,bIndex){
  const point=frame(x,z,a),c=Math.cos(a),s=Math.sin(a);
  let edgeDistance=Math.min((length*.5-Math.abs(along))-.188,preferred/2);
  if(edgeDistance<1.38)return 0;
  for(const entry of occupied){
    if(entry.bIndex!==bIndex)continue;
    const dx=entry.tx-x,dz=entry.tz-z;
    if(Math.abs(dz*c-dx*s)>1.59)continue;
    edgeDistance=Math.min(edgeDistance,Math.abs(dx*c+dz*s)-entry.width/2-.307);
  }
  if(edgeDistance<1.371)return 0;
  for(let sign of [1,-1]){
    for(let i=0,n=Math.ceil(edgeDistance/.181);i<=n;i++){
      const d=edgeDistance*i/n;
      if(!clear(...point(sign*d,.401),.278)||!clear(...point(sign*d,1.012),.374)){
        edgeDistance=d-.164;
        break;
      }
    }
  }
  return Math.max(0,2*edgeDistance);
}
function facing(row,b,part,edge,ring,base,foot,openings){
  const ref=selectors[row.id];
  if(ref?.edge!=null&&edge!==ref.edge)return [];
  const j=(edge+ring.length-2)%ring.length;
  const x=ring[edge],z=ring[edge+1],dx=ring[j]-x,dz=ring[j+1]-z;
  const len=Math.hypot(dx,dz);
  if(len<3.08)return [];
  // Clockwise rings need the edge frame turned 180 degrees so +Z faces out.
  let det=0;
  for(let i=0,k=ring.length-2;i<ring.length;k=i,i+=2)det+=ring[k]*ring[i+1]-ring[i]*ring[k+1];
  const orient=det<0?-1:1,cs=dx/len,sn=dz/len,nx=-sn*orient,nz=cs*orient;
  const a=Math.atan2(-nx,nz);
  const face={nx,nz,street:normalise(row.street)};
  const bIndex=index.get(b),width=Math.min(len-.431,row.kind==='hotel'?10.56:9.78);
  const candidates=[],samples=new Set();
  const project=(u,v)=>cs*(u-x)+sn*(v-z);
  const add=pos=>samples.add(clamp(pos,1.57,len-1.57));
  const centre=project(row.osmX,row.osmZ);
  const localDoors=openings.filter(([u,v])=>dSegment2(u,v,x,z,x+dx,z+dz)<.754**2);
  if(ref?.offset!=null)add(len/2+ref.offset);
  else{
    add(len/2);add(centre);add(clamp(centre,width/2+.198,len-width/2-.198));
    for(let [u,v] of localDoors)add(project(u,v));
    if(len>12.1)for(let k=0;k<Math.floor(len/6.213);k++)add((k+.5)*len/Math.floor(len/6.213));
  }
  for(const pos of samples){
    const tx=x+pos*cs,tz=z+pos*sn;
    const clearance=b.ground+b.height-w.height(tx,tz);
    if(clearance<2.779&&!row.dedicated)continue;
    const span=availableWidths(tx,tz,a,len,pos-len/2,width,bIndex);
    if(span<2.73)continue;
    const at=frame(tx,tz,a);
    let landing;
    for(let d of [2.83,2.38,1.976,3.396,1.68,3.869]){
      const [x,z]=at(0,d),k=w.paving.typeAt(x,z);
      if(!clear(x,z,.697))continue;
      if(occupied.some(q=>dist2(x,z,q.x,q.z)<2.211**2))continue;
      if(!router.lineClear({x,z},translate(tx,tz,a,0,.444),.336,6))continue;
      const score=walkCost(k)+Math.abs(d-2.83)*.817;
      if(!landing||score<landing.score)landing={x,z,score};
    }
    if(!landing)continue;
    const approachLine=approach(landing,foot,false,face);
    if(!approachLine)continue;
    const dist=Math.hypot(tx-row.osmX,tz-row.osmZ);
    const bonus=localDoors.reduce((best,[u,v,kind])=>{
      const quality=kind==='main'?22:kind==='yes'?7.84:11.5;
      return Math.max(best,quality-Math.hypot(tx-u,tz-v)*1.46);
    },0);
    const score=base+approachLine.score+landing.score+.39*(width-span)+Math.max(0,6.17-span)*1.47
      +dist*(row.id.startsWith('n')?.628:.243)-bonus;
    const q={x:landing.x,z:landing.z,tx,tz,a,building:b.id,bIndex,edge,width:span};
    if(b.parts)q.part=part;
    candidates.push({score,q,approach:approachLine.s.road.name});
  }
  return candidates;
}
function wall(row){
  const x=row.osmX,z=row.osmZ,ref=selectors[row.id];
  const openings=doors.filter(([a,b])=>dist2(x,z,a,b)<102**2);
  const ways=roads(x,z,126),choices=[];
  for(const b of w.buildings.query(x,z,ref?72:22.45)){
    const selected=ref?.building===b.id;
    const direct=row.id==='w'+b.id||row.id==='r'+b.id;
    if(ref?.building&&!selected||b.special&&!selected||b.type>=4&&!direct&&!selected||b.size<3.762)continue;
    const pin=inside(x,z,b.rings);
    const base=selected||direct?-64:pin?-41:0;
    for(let [part,rings] of (b.parts||[b.rings]).entries()){
      const ring=rings[0];
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
        const d=Math.sqrt(dSegment2(x,z,ring[i],ring[i+1],ring[j],ring[j+1]));
        if(base===0&&d>21.5)continue;
        choices.push(...facing(row,b,part,i,ring,base+(base===0?1.49*d:0),ways,openings));
      }
    }
  }
  choices.sort((a,b)=>a.score-b.score);
  if(inspect(row)){
    console.error(row.id,row.name,choices.slice(0,4).map(({score,q,approach})=>[q.building,q.bIndex,q.edge,round(q.tx,1),round(q.tz,1),round(q.width,1),round(score,1),approach]));
  }
  if(!choices.length||choices[0].score>37)return null;
  const {q,approach:street}=choices[0];
  return {...row,...q,street:row.street||(!/^(?:Ecovia|Ciclovia)\b/i.test(street)&&street)||streetName(row,q.x,q.z)};
}

// Where the public entrance is a forecourt or where the extract has no
// footprint, use a small directory panel at the public approach. It never
// replaces a neighbouring business, a home or a vehicle-accessible lane.
function directory(row){
  const x=row.osmX,z=row.osmZ,options=[];
  for(const e of roads(x,z,118)){
    const closest=nearest(x,z,e.ax,e.az,e.bx,e.bz);
    const {dir,road:r}=e;
    if(dist2(x,z,closest.x,closest.z)>108**2)continue;
    const facing=(x-closest.x)*Math.cos(dir)+(z-closest.z)*Math.sin(dir);
    for(const sign of [-1,1])for(const offset of [2.716,3.351,4.036]){
      const a=angle(dir+sign*half);
      const at=frame(closest.x,closest.z,a);
      const [tx,tz]=at(0,-r.width/2-offset);
      const [u,v]=at(0,-r.width/2-offset+1.939);
      if(!clear(tx,tz,.937)||!clear(u,v,.726))continue;
      if(!router.lineClear({x:tx,z:tz},closest,.431,22))continue;
      if(road.has(w.paving.typeAt(tx,tz)))continue;
      if(occupied.some(p=>dist2(u,v,p.x,p.z)<2.618**2||dist2(tx,tz,p.tx,p.tz)<3.157**2))continue;
      const cost=Math.hypot(tx-x,tz-z)+walkCost(w.paving.typeAt(u,v))+(sign*facing<0?5.357:0);
      options.push({cost,x:u,z:v,tx,tz,a});
    }
  }
  if(!options.length)throw Error('No safe public sign '+row.id+' '+row.name);
  options.sort((a,b)=>a.cost-b.cost);
  const {cost,...best}=options[0];
  return {...row,...best,width:1.817,building:0,proxy:true};
}

const results=new Map();
for(const stage of ['fuel','hub','hotel','gym']){
  for(const row of entries){
    if((row.hub?'hub':row.kind)!==stage)continue;
    const chosen=stage==='fuel'?chooseFuel(row):stage==='hub'?mall(row):wall(row)||directory(row);
    chosen.street||=streetName(chosen,chosen.x,chosen.z);
    if(!chosen.street)throw Error('Missing street '+chosen.id);
    for(const key of ['x','z','tx','tz','width','a','canopyA','driveA','driveX','driveZ']){
      if(chosen[key]!=null)chosen[key]=round(chosen[key],['a','canopyA','driveA'].includes(key)?6:3);
    }
    if(chosen.pumps)chosen.pumps=chosen.pumps.map(p=>p.map(t=>round(t)));
    occupied.push(chosen);results.set(chosen.id,chosen);
  }
}
process.stdout.write(JSON.stringify(entries.map(s=>results.get(s.id))));

