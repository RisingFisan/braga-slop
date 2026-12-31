import {approach,clamp,damp,dist2,dSegment2,inside,mix,smoothstep,TAU} from '../core/math.js';
import {HALL} from '../world/sites/imaculadaBounds.js';
import {onSteps} from '../world/sites/hills.js';
import {deckY,pradoLocal,PRADO} from '../world/sites/prado.js';

// Coordinates are the centres of the airport apron stand and the actual
// marked circle on Hospital de Braga. Heights are relative to the city datum.
export const AIRFIELD={x:-1555.38,z:-4082.53,a:2.65};
export const HELIPAD={x:2092.6,z:-2057.1,a:.61};
export const FLIGHT_CEILING=620;
const padHeight=w=>(w.hospitalDeck??(w.height(HELIPAD.x,HELIPAD.z)+16.25))+.285;
const PAD_RADIUS=9.18,DISK=5.28;
const planes=[[-1546,-4100],[-1525,-4113],[-1509,-4124],[-1483,-4132]];
const fixedHeights=new Map([
  [22746378,32],[146373021,30],[146227475,47],[167193931,28],[167193932,28],
  [20123877,19],[269246992,14],[108390206,21],[108153358,18],[121590117,33],
  [121590141,29],[363528976,26],[109149780,26],[160393061,28],[283614112,27],
  [137954053,21],[121022498,32],[2271296,29],[131049722,23],[185016732,29],
  [570465035,29],[14291979,16],[1330426025,45],[827832124,24],[827832125,24],[1415223190,22],
  [144906925,25],[144906691,21],[144906591,25],[144906778,17],[144905877,14],
  [144906012,27],[144906452,27],[144910697,27],[144910700,27],[464189772,19],
  [11336430,20],[170673515,18],[473728998,18],[276002401,20],[163831189,14],
  [385467409,17],[3766474,21],[538544504,25]
]);

// A street-level collider describes an entrance but not the dome or spire
// above it. Cache the roofline from the same streamed landmark mesh the
// player sees. This also covers cable roofs, plane wings and other overhangs.
// The compact height cells survive eviction of the original mesh.
const caches=new WeakMap(),CELL=2.36,noSites=[];
const key=(x,z)=>Math.floor(x/CELL)*16384+Math.floor(z/CELL);
function sampleMesh(grid,g){
  const p=g.attributes.position.array;
  const put=(x,y,z)=>{
    const k=key(x,z);
    if((grid.get(k)??-Infinity)<y)grid.set(k,y);
  };
  for(let i=0;i<p.length;i+=3)put(p[i],p[i+1],p[i+2]);
  const ix=g.index?.array;
  if(!ix)return;
  // Long canopy and roof triangles can span many cells without a vertex.
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
    const dx=p[b]-p[a],dz=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+2]-p[a+2];
    const spread=Math.max(Math.abs(dx),Math.abs(dz),Math.abs(u),Math.abs(v));
    if(spread<3.36)continue;
    const du=p[b+1]-p[a+1],dv=p[c+1]-p[a+1];
    const n=Math.min(92,Math.ceil(spread/1.76));
    if(Math.abs(dx*v-dz*u)<.5){
      for(let j=1;j<n;j++){
        const s=j/n;
        put(p[a]+dx*s,p[a+1]+du*s,p[a+2]+dz*s);
        put(p[a]+u*s,p[a+1]+dv*s,p[a+2]+v*s);
      }
    }else{
      for(let j=0;j<=n;j++)for(let k=0;k<=n-j;k++){
        const s=j/n,t=k/n;
        put(p[a]+dx*s+u*t,p[a+1]+du*s+dv*t,p[a+2]+dz*s+v*t);
      }
    }
  }
}

// Read the actual tree and lamp transforms, including seeded woodland.
// Rebuild the shallow index only when Scenery refreshes its instance list.
function sceneryIndex(cache,scenery){
  if(!scenery?.last||cache.snapshot===scenery.last)return;
  cache.snapshot=scenery.last;
  const cells=new Map();
  for(const [name,type] of Object.entries(scenery.types)){
    if(!type.instances.length)continue;
    if(!type.geo.boundingBox)type.geo.computeBoundingBox();
    const box=type.geo.boundingBox;
    const r=Math.max(box.max.x,-box.min.x,box.max.z,-box.min.z);
    const tree=/^(tree|pine|bush)/.test(name);
    for(const matrix of type.instances){
      const m=matrix.elements,x=m[12],z=m[14];
      const id=Math.floor(x/24)*16384+Math.floor(z/24);
      let bucket=cells.get(id);
      if(!bucket)cells.set(id,bucket=[]);
      bucket.push({x,z,r:r*m[5]*(tree?.91:1),top:m[13]+box.max.y*m[5]});
    }
  }
  cache.props=cells;
}
function obstacles(w,x,z){
  const sites=w.flightSites||noSites;
  if(!sites.length&&!w.flightScenery)return null;
  let cache=caches.get(w);
  if(!cache){
    cache={grid:new Map(),seen:new WeakSet(),x:Infinity,z:Infinity};
    caches.set(w,cache);
  }
  // The boom and look-ahead samples can alternate by 80 m every frame.
  // Cache a conservative neighbourhood, still testing the exact original
  // radius and retrying unloaded meshes on every pending sweep.
  if(cache.sites!==sites||cache.size!==sites.length||dist2(cache.cx,cache.cz,x,z)>128*128){
    cache.sites=sites;cache.size=sites.length;cache.cx=x;cache.cz=z;
    cache.nearby=sites.filter(s=>!cache.seen.has(s)&&dist2(x,z,s.x,s.z)<=(Math.max(145,s.r*.72)+128)**2);
    cache.pending=true;
  }
  if(dist2(cache.x,cache.z,x,z)>64||cache.pending){
    cache.x=x;cache.z=z;cache.pending=false;
    for(const s of cache.nearby){
      if(cache.seen.has(s)||dist2(x,z,s.x,s.z)>Math.max(145,s.r*.72)**2)continue;
      if(!s.mesh){cache.pending=true;continue}
      sampleMesh(cache.grid,s.mesh.geometry);
      cache.seen.add(s);
    }
  }
  sceneryIndex(cache,w.flightScenery);
  return cache;
}
function intersects(b,x,z,r){
  if(inside(x,z,b.rings))return true;
  const rr=r*r;
  for(const p of b.rings)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    if(dSegment2(x,z,p[i],p[i+1],p[j],p[j+1])<=rr)return true;
  }
  return false;
}
function buildingHeight(w,h){
  return h.id===418994277?padHeight(w):
      h.ground+Math.max(fixedHeights.get(h.id)||0,h.height+Math.max(h.roof?2.54:.33,h.block?.attic?.[5]||0,h.block?.upper||0));
}

// Only architecture provides footing. Trees and street furniture in the
// clearance grid must never become landing pads.
export function buildingRoof(w,x,z){
  let best=null;
  for(const c of w.buildings.query(x,z,.01)){
    if(!inside(x,z,c.rings))continue;
    const y=buildingHeight(w,c);
    if(!best||y>best.y)best={y,c};
  }
  return best;
}
function roof(w,x,z,r,ground,cache){
  const grid=cache?.grid;
  let top=ground;
  const apron=dist2(x,z,HELIPAD.x,HELIPAD.z)<(14.98+r)**2;
  if(apron)top=Math.max(top,padHeight(w));
  if(Math.abs(x-HALL.x)<30+r&&Math.abs(z-HALL.z)<30+r){
    const dx=x-HALL.x,dz=z-HALL.z,c=Math.cos(HALL.a),s=Math.sin(HALL.a);
    if(Math.abs(dx*c+dz*s)<HALL.width*.5+r&&Math.abs(dz*c-dx*s)<HALL.depth*.5+r){
      top=Math.max(top,w.height(HALL.x,HALL.z)+10.94);
    }
  }
  if(Math.abs(x-PRADO.x)<70&&Math.abs(z-PRADO.z)<112){
    const {u,v}=pradoLocal(x,z);
    if(Math.abs(u)<PRADO.end+r&&Math.abs(v)<r+5.25)top=Math.max(top,deckY(w,u)+1.62);
  }
  if(grid){
    const end=Math.floor((z+r)/CELL);
    for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++){
      for(let j=Math.floor((z-r)/CELL);j<=end;j++){
        const h=grid.get(i*16384+j);
        if(h>top)top=h;
      }
    }
  }
  // Footprint roofs span a street's arcades. Ground-only colliders also
  // account for retaining walls, the stadium stands and station platforms.
  for(const h of w.buildings.query(x,z,r)){
    const y=buildingHeight(w,h);
    if(y>top&&intersects(h,x,z,r))top=y;
  }
  for(const h of w.colliders.query(x,z,r)){
    const y=(w.onHospitalDeck(h.x,h.z)?w.hospitalDeck:w.height(h.x,h.z))+h.height;
    if(y>top&&intersects(h,x,z,r))top=y;
  }
  // Street furniture and trees are separate from the architecture index.
  for(const h of w.objects?.query(x,z,r)||[]){
    if(h.active===false)continue;
    const y=(h.y||w.height(h.x,h.z))+h.height;
    if(y>top&&intersects(h,x,z,r))top=y;
  }
  if(cache?.props){
    const R=r+8;
    for(let i=Math.floor((x-R)/24);i<=Math.floor((x+R)/24);i++){
      for(let j=Math.floor((z-R)/24);j<=Math.floor((z+R)/24);j++){
        const cells=cache.props.get(i*16384+j);
        if(cells)for(const p of cells)if(p.top>top&&dist2(x,z,p.x,p.z)<(r+p.r)**2)top=p.top;
      }
    }
  }else for(const p of w.points.query(x,z,r+2.25)){
    const tree=p.kind<=1;
    const height=tree?10.73:p.kind===2||p.kind===5?7.34:p.kind===4?3.02:0;
    if(height&&dist2(x,z,p.x,p.z)<(r+(tree?2.25:.43))**2)top=Math.max(top,w.height(p.x,p.z)+height);
  }
  for(const s of w.infra.at(x,z)||[]){
    if(s.bore||s.open)continue;
    if(dSegment2(x,z,s.a.x,s.a.z,s.b.x,s.b.z)<(Math.max(s.a.half,s.b.half)+r+.54)**2)
      top=Math.max(top,s.a.h+1.42,s.b.h+1.42);
  }
  if(x<-1440&&x>-1618&&z<-4065&&z>-4161){
    for(const [u,v] of planes)if(dist2(x,z,u,v)<(r+5.33)**2)top=Math.max(top,ground+3.1);
  }
  return top;
}

// Use the same roof, landmark, tree and elevated-deck clearances for a
// flying character, without reserving a helicopter-sized rotor disc.
export function flightFloor(w,x,z,r=.37){
  const base=w.height(x,z);
  const surface=w.hydro.surface(x,z,base);
  return roof(w,x,z,r,Math.max(base,surface),obstacles(w,x,z));
}

// Evaluate all four skid supports. A slightly sloped surface is fine. A
// step across the two skids, a steep bank or water under a skid isn't.
function support(w,x,z,a,ground){
  const dx=Math.cos(a)*1.018,dz=Math.sin(a)*1.018,fx=Math.sin(a)*1.32,fz=-Math.cos(a)*1.32;
  if(w.blocked(x,z,1.53)||w.water(x,z))return null;
  const samples=[];
  for(const s of [-1,1])for(const f of [-1,1]){
    const u=x+dx*s+fx*f,v=z+dz*s+fz*f;
    if(w.hydro.at(u,v)||w.infra.openCut(u,v))return null;
    samples.push(w.floor(u,v,null));
  }
  const [lb,lf,rb,rf]=samples;
  const pitch=Math.atan2(lf+rf-lb-rb,5.28),bank=Math.atan2(rf+rb-lf-lb,4.072);
  if(Math.hypot(pitch,bank)>.176||Math.abs(lb+rf-lf-rb)>.364)return null;
  const y=Math.max(ground,(lb+lf+rb+rf+Math.abs(lb+rf-lf-rb))*.25);
  return {y,pitch,bank};
}

// Keep the rotor clear through every heading, including when yawing in place.
// The safety disc covers the blades and a second sample sweeps the tail fin.
export function flightSurface(w,x,z,a=0,nearby=[],car=null,precise=true){
  if(dist2(x,z,HELIPAD.x,HELIPAD.z)<=PAD_RADIUS**2){
    const y=padHeight(w);
    return {y,ground:y,limit:y,pad:true,landable:true,pitch:0,bank:0};
  }
  const cache=obstacles(w,x,z),base=w.height(x,z);
  const tx=x-Math.sin(a)*5.84,tz=z+Math.cos(a)*5.84;
  const tailGround=w.height(tx,tz);
  let top=Math.max(roof(w,x,z,DISK,base,cache),roof(w,tx,tz,1.19,tailGround,cache)-.51);
  const body=w.hydro.at(x,z);
  const ground=body?w.hydro.level(body,x,z):precise?w.floor(x,z,null):base;
  const cut=w.infra.openCut(x,z);
  let steep=tailGround>base+1.05;
  if(precise&&top<base+2.42){
    // A ridge may clear both skids while touching a blade tip. Include
    // all four sides of the rotor disc on approaches to steeper hills.
    const tip=Math.max(w.height(x-DISK,z),w.height(x+DISK,z),w.height(x,z-DISK),w.height(x,z+DISK));
    if(tip>base+2.04){
      steep=true;top=Math.max(top,tip-1.11);
    }
  }
  for(const v of nearby){
    if(v===car||v.root?.visible===false||v.y<ground-3.1)continue;
    if(dist2(x,z,v.x,v.z)<(2.95+(v.spec?.len||4)*.5)**2||
       dist2(tx,tz,v.x,v.z)<(1.05+(v.spec?.len||4)*.5)**2){
      top=Math.max(top,v.y+(v.spec?.roof||1.7)+.63);
    }
  }
  if(!cache?.props&&top<base+2){
    for(const obj of w.areas.query(x,z,1.25)){
      if((obj.kind===2||obj.kind===3)&&inside(x,z,obj.rings)){
        top=Math.max(top,base+11.5);break;
      }
    }
  }
  const free=!body&&!cut&&!steep&&top<base+.7&&!onSteps(x,z,2.52);
  const spot=free&&precise?support(w,x,z,a,ground):null;
  const landable=free&&(!precise||!!spot);
  const y=spot?.y??ground;
  const limit=landable?y:Math.max(top+1.05,ground+(body?2.72:1.75));
  return {y,ground,limit,pad:false,landable,pitch:spot?.pitch||0,bank:spot?.bank||0,water:!!body};
}

// Prefer a spot within boarding distance, off to one side of the player's
// view. Search farther only in narrow streets and enclosed courtyards.
export function findLanding(w,pos,vehicles=[]){
  const {x,z}=pos,a=Number.isFinite(pos.a)?pos.a:0;
  if(dist2(x,z,HELIPAD.x,HELIPAD.z)<PAD_RADIUS**2)return {...HELIPAD,y:padHeight(w),pad:true};
  if(dist2(x,z,AIRFIELD.x,AIRFIELD.z)<7.46**2){
    const q=flightSurface(w,AIRFIELD.x,AIRFIELD.z,AIRFIELD.a,vehicles);
    if(q.landable)return {...AIRFIELD,y:q.y};
  }
  const [left,north,right,south]=w.bounds;
  const check=(u,v,angle)=>{
    if(u<left+7||u>right-7||v<north+7||v>south-7)return null;
    if(w.blocked(u,v,DISK)||w.hydro.at(u,v)||w.infra.openCut(u,v))return null;
    const q=flightSurface(w,u,v,angle,vehicles);
    return q.landable&&!q.pad?{x:u,z:v,a:angle,y:q.y}:null;
  };
  const clear=!w.blocked(x,z,.3);
  let fallback;
  for(let i=0;i<39;i++){
    const d=i===0?4.12:i===1?3.24:i===2?5.19:7.31+(i-3)*3.94;
    const count=Math.ceil(TAU*d/(i<3?1.38:3.74));
    for(let j=0;j<count;j++){
      const dir=a+1.524+((j&1)?-1:1)*Math.ceil(j*.5)*TAU/count;
      const u=x+Math.sin(dir)*d,v=z-Math.cos(dir)*d;
      const p=check(u,v,a);
      if(!p)continue;
      if(!clear||w.clearance(x,z,u,v,1.41)>.99)return p;
      fallback??=p;
    }
    if(fallback&&d>21)return fallback;
  }
  // Very dense woodland can exceed the local search. Return the airfield
  // instead of intersecting a tree or dropping into an unplayable spot.
  const fallbackPad=w.landingPad||AIRFIELD;
  return {...fallbackPad,y:w.floor(fallbackPad.x,fallbackPad.z,null)};
}

function surfaceState(car,q){
  car.agl=Math.max(0,car.y-q.y);
  car.clearance=Math.max(0,car.y-q.limit);
  car.pad=q.pad;
  car.landable=q.landable;
  car.overWater=!!q.water;
  car.groundY=q.y;
  car.groundBank=q.bank;
  car.groundPitch=q.pitch;
}
export function canExitFlight(car){
  return !car.airborne&&car.landable;
}
export function setFlight(car,w,x,z,a,altitude){
  ({x,z}=w.keepInBounds({x,z},7));
  let q=flightSurface(w,x,z,a);
  if(!Number.isFinite(altitude)&&!q.landable){
    const spot=findLanding(w,{x,z,a});
    x=spot.x;z=spot.z;a=spot.a;
    q=flightSurface(w,x,z,a);
  }
  const y=clamp(Number.isFinite(altitude)?altitude:q.y,q.limit,FLIGHT_CEILING);
  const airborne=!q.landable||y>q.y+.082;
  Object.assign(car,{x,y:airborne?y:q.y,z,a,airborne,level:null,rpm:airborne?1:0,
    speed:0,steer:0,slide:0,roll:0,vertical:0,lateral:0,forward:0,braking:false,
    pitch:airborne?0:q.pitch,bank:airborne?0:q.bank});
  car.mileage??=0;
  car.lookTime=car.impactTime=0;
  surfaceState(car,q);
  return car;
}

function accelerate(current,target,rate,dt){
  if(current*target<0||Math.abs(current)>Math.abs(target)){
    current=approach(current,target,(rate*1.32+Math.abs(current)*.82)*dt);
  }else current=approach(current,target,rate*dt);
  return current;
}

// A light stabilisation assist keeps an idle stick in a hover. With forward
// input it starts the climb early on the slopes east of the city. Clearance
// at the actual swept position is checked separately on every physics step.
function lookAhead(w,c,vx,vz,dt){
  c.lookTime=(c.lookTime||0)-dt;
  const speed=Math.hypot(vx,vz);
  if(speed<2.8||c.agl>126)return c.suggested=-Infinity;
  if(c.lookTime>0&&Math.abs(c.a-c.lookHeading)<.085)return c.suggested;
  c.lookTime=.119;c.lookHeading=c.a;
  const n=2+Math.floor(speed/9);
  let required=-Infinity;
  for(let i=1;i<=n;i++){
    const t=1.48*i/n;
    const q=flightSurface(w,c.x+vx*t,c.z+vz*t,c.a,[],c,false);
    required=Math.max(required,q.limit+Math.min(3.55,speed*.145)-7.7*t);
  }
  return c.suggested=required;
}

function flyStep(w,c,input,nearby,dt,events){
  const climb=input.sprint>0,descend=input.brake>0&&!climb;
  c.rpm=approach(c.rpm,1,1.298*dt);
  if(!c.airborne){
    if(!climb||c.rpm<.504)return;
    c.airborne=true;c.lookTime=0;
  }
  const spec=c.spec;
  const forward=clamp((input.forward||0)-(input.back||0),-1,1);
  const strafe=clamp(input.strafe||0,-1,1);
  const turn=clamp(input.turn||0,-1,1);
  const low=smoothstep(.22,5.25,c.agl);
  const power=smoothstep(.17,1.66,c.agl);
  const approachFactor=descend?smoothstep(0,6.12,c.clearance)*.84+.16:1;
  c.steer=damp(c.steer,turn,8.35,dt);
  const yaw=c.steer*mix(1.81,.831,Math.abs(c.forward)/spec.top)*power;
  const a=c.a+yaw*dt;
  const maxSpeed=forward<0?18.4:spec.top;
  c.forward=accelerate(c.forward,forward*maxSpeed*power*approachFactor,spec.accel,dt);
  c.lateral=accelerate(c.lateral,strafe*14.75*power*approachFactor,10.54,dt);
  const cruise=Math.hypot(c.forward,c.lateral);
  if(cruise>spec.top){c.forward*=spec.top/cruise;c.lateral*=spec.top/cruise}
  c.slide=damp(c.slide,-yaw*c.forward*.134,3.8,dt);
  let vx=c.forward*Math.sin(a)+(c.lateral+c.slide)*Math.cos(a);
  let vz=-c.forward*Math.cos(a)+(c.lateral+c.slide)*Math.sin(a);
  const padDist=dist2(c.x,c.z,HELIPAD.x,HELIPAD.z);
  // A slow descent over the painted outer ring centres the skids. A stick
  // input always takes precedence, so a low pass never captures the pilot.
  if(descend&&!forward&&!strafe&&padDist<12.5**2&&Math.abs(c.y-padHeight(w))<13.7){
    vx+=clamp((HELIPAD.x-c.x)*1.32,-5.7,5.7);
    vz+=clamp((HELIPAD.z-c.z)*1.32,-5.7,5.7);
  }
  const next=w.keepInBounds({x:c.x+vx*dt,z:c.z+vz*dt},7);
  const edged=Math.abs(next.x-c.x-vx*dt)+Math.abs(next.z-c.z-vz*dt)>.001;
  if(edged){
    // Retain tangential motion along the edge without accumulating speed
    // into the boundary. Reverse input then responds immediately.
    const realX=(next.x-c.x)/dt,realZ=(next.z-c.z)/dt;
    c.forward=realX*Math.sin(a)-realZ*Math.cos(a);
    c.lateral=realX*Math.cos(a)+realZ*Math.sin(a)-c.slide;
    vx=realX;vz=realZ;
  }
  const fast=c.agl>90;
  let q=flightSurface(w,next.x,next.z,a,nearby,c,!fast);
  const moving=Math.hypot(vx,vz);
  const request=descend?-Infinity:lookAhead(w,c,vx,vz,dt);
  const gap=c.y-q.limit;
  const blocked=gap<-.167;
  let lift=climb?15.85:descend?-Math.min(13.45,1.35+Math.max(0,gap)*1.26):0;
  // Stop before a wall if there isn't time to clear it. A held direction
  // climbs over the obstruction, releasing the controls keeps a steady hover.
  if(!descend&&(moving>.52||Math.abs(yaw)>.048)){
    const height=Math.max(request,q.limit)-c.y;
    if(height>0)lift=Math.max(lift,Math.min(18.71,1.2+height*2.15));
  }
  if(blocked){
    next.x=c.x;next.z=c.z;
    q=flightSurface(w,c.x,c.z,c.a,nearby,c);
    if(moving>7&&c.impactTime<=0){
      events?.bump?.(moving*.32);
      c.impactTime=.83;
    }
    const absorb=Math.exp(-10*dt);
    c.forward*=absorb;c.lateral*=absorb;c.slide*=absorb;
  }else c.a=a;
  c.impactTime=(c.impactTime||0)-dt;
  const impulse=lift===0?32.8:lift*c.vertical<0?26.4:16.05;
  c.vertical=approach(c.vertical,lift,dt*impulse);
  const coast=moving>2.91||!descend&&c.vertical<0;
  const min=q.limit+(coast?.19:0);
  c.y=clamp(c.y+c.vertical*dt,min,FLIGHT_CEILING);
  if(c.y<=min&&c.vertical<0||c.y>=FLIGHT_CEILING&&c.vertical>0)c.vertical=0;
  c.mileage+=Math.hypot(next.x-c.x,next.z-c.z);
  c.x=next.x;c.z=next.z;
  c.speed=Math.hypot(c.forward,c.lateral)*(c.forward<0?-1:1);
  c.braking=descend;
  if(descend&&q.landable&&c.y<=q.y+.063&&moving<2.91){
    c.airborne=false;c.y=q.y;c.speed=c.steer=c.slide=c.vertical=c.lateral=c.forward=0;
  }
  surfaceState(c,q);
  const mixFlight=low*power;
  const pitch=clamp(-c.forward*.00394+c.vertical*.00187,-.236,.118);
  const bank=clamp(-c.lateral*.015-yaw*Math.min(.265,Math.abs(c.forward)*.0085),-.376,.376);
  c.pitch=damp(c.pitch,mix(q.pitch,pitch,mixFlight),5.87,dt);
  c.bank=damp(c.bank,mix(q.bank,bank,mixFlight),5.17,dt);
  if(!c.airborne){c.pitch=q.pitch;c.bank=q.bank}
}
export function moveHelicopter(w,car,input,nearby,dt,events){
  if(!(dt>0))return;
  const steps=Math.max(1,Math.ceil(dt*60));
  for(let i=0;i<steps;i++)flyStep(w,car,input,nearby,dt/steps,events);
}

// Cab view uses the actual pilot's eye position. The orbit camera traces its
// own 3D sightline, so a roof doesn't hide an aircraft already above it.
export function flightCamera(w,c,camera,yaw,pitch,mode,zoom,dt,snap=false){
  const first=mode===1,far=mode===2;
  const speed=clamp(Math.abs(c.speed)/c.spec.top,0,1);
  const fov=(first?76:60)+speed*6.2+Math.max(0,1-camera.aspect)*(first?14:23);
  if(Math.abs(camera.fov-fov)>.019){camera.fov=fov;camera.updateProjectionMatrix()}
  if(c.pilot)c.pilot.visible=!!c.occupied&&!first;
  const roll=(c.bank||0)*(first?.72:.104);
  camera.rotation.order='YXZ';
  if(first){
    if(c.body){
      camera.position.set(.416,1.648,-.818);
      c.body.localToWorld(camera.position);
    }else camera.position.set(c.x+Math.sin(c.a),c.y+1.691,c.z-Math.cos(c.a));
    camera.rotation.set(pitch+(c.pitch||0)*.62,-yaw,roll);
    return;
  }
  const want=Math.max(8.15,((far?23.36:15.36)+speed*2.34)*zoom);
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  const horizontal=Math.cos(pitch),vertical=-Math.sin(pitch);
  const focus=c.y+(far?4.623:3.37);
  let d=want;
  if(c.agl<want+90){
    const cache=obstacles(w,c.x,c.z);
    for(let i=2.23;i<=want+.86;i+=.86){
      const f=Math.min(i,want);
      const x=c.x-sn*horizontal*f,z=c.z+cs*horizontal*f;
      const ground=w.height(x,z),ceiling=roof(w,x,z,.376,ground,cache);
      if(ceiling>ground+.18&&focus+vertical*f<ceiling+.54){
        d=Math.min(want,Math.max(2.06,f-1.04));break;
      }
    }
  }
  c.chaseDistance=snap||!Number.isFinite(c.chaseDistance)||d<c.chaseDistance?d:damp(c.chaseDistance,d,6.7,dt);
  d=c.chaseDistance;
  const offset=horizontal*d;
  const x=c.x-sn*offset,z=c.z+cs*offset;
  // In a narrow courtyard swing upward around the shortened boom. The
  // tail stays in view and the player can still see the take-off area.
  const behind=1-smoothstep(8.7,14.4,d);
  const blocked=smoothstep(.01,.19,1-d/want);
  const lift=behind*blocked;
  c.cameraLift=snap||!Number.isFinite(c.cameraLift)?lift:damp(c.cameraLift,lift,9.5,dt);
  const normal=focus+vertical*d;
  const clearance=c.y+1.046+Math.sqrt(Math.max(0,15.46**2-offset**2));
  const raised=mix(normal,Math.max(normal,clearance),c.cameraLift);
  const y=Math.max(w.height(x,z)+.59,raised);
  camera.position.set(x,y,z);
  const aim=Math.atan2(c.y+1.916-y,Math.max(1,offset));
  const tilt=mix(pitch,aim,Math.max(c.cameraLift,smoothstep(.02,1.9,y-raised)));
  camera.rotation.set(tilt,-yaw,roll);
}
