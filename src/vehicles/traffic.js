import {atNova,floorNo,fixtures as novaFixtures,A as novaAngle,levels as novaLevels,xy as novaXY} from '../world/sites/nova.js';
import {startBus,busGoal,driveBus,rejoinBus} from './citybus.js';
import {AIRFIELD,HELIPAD} from './flight.js';
import {cycleStands} from '../scenery/stands.js';
import {streetSignals,signalState} from '../scenery/roadpaint.js';
import {parkingBay} from '../scenery/parking.js';
import {Walker} from '../game/actors.js';
import {Crowd} from '../game/crowd.js';
import {activityFactor} from '../settings/activity.js';
import {Vehicle} from './vehicles.js';
import {CarBatch} from './carBatch.js';
import {gentleRide} from './models.js';
import {fits,collideVehicles,constrainVehicle,impacts,strikeProps,vehicleMass} from './placement.js';
import {disposeVehicle} from '../game/drive.js';
import {oriented,otherEnd} from '../world/navigation.js';
import {mix,clamp,smoothstep,rng,dist2,distance,dSegment2,angDif,angDamp,damp,approach,heading,choose,hash,mod} from '../core/math.js';
import {onSteps} from '../world/sites/hills.js';
import {A,xy,nearMinho,local} from '../world/sites/minhocenter.js';
import {counters,diners,passages} from '../world/sites/minhoRetail.js';
import {A as parqueAngle,xy as parqueXY,UPPER,nearParque} from '../world/sites/bragaParque.js';
import {diners as parqueDiners,fixtures as parqueFixtures} from '../world/sites/bragaRetail.js';

// Keep the previous representation in the overlap. Using the outer radius
// to restore a skeleton would flip the same walker back and forth every frame.
export function distantWalker(walker,distanceSquared,threshold){
  const limit=threshold+(walker.far?-3:4);
  return !walker.dining&&distanceSquared>limit*limit;
}

const trafficColors=[0xf1eddf,0x243b52,0x8e3540,0x1a7281,0x494e58,0xb7c0c6,0xdfb865,0x4168a7,0xa9aea2,0x6a735d,0x353942,0xf0f0ef];
const carRoad=r=>!r.gated&&!r.track&&r.kind<=4&&r.style!==2&&r.width>2.91;
export const majorRoad=r=>carRoad(r)&&r.width>=6&&
  (r.kind<=2||r.lanes>=3||/^Avenida /i.test(r.name));
const walkRoad=r=>!r.gated&&!r.track&&!r.underground&&r.kind>=2&&r.kind<=9&&r.kind!==5;
const driveSpeed=[18.2,12.36,9.3,7.36,4.87];
function walkLane(edge,from,bias=1){
  const r=edge.road;
  if(r.walkOffset)return from===edge.a?r.walkOffset:-r.walkOffset;
  return r.kind>=6?Math.min(r.width*.282,1.56)*bias:r.width*.5+.617;
}
function lane(r){
  if(r.trafficOffset)return r.trafficOffset;
  if(r.flags&1)return r.lanes>1?r.width*(.5-.5/r.lanes)-.033:0;
  return Math.min(1.966,Math.max(0,(r.width-2.606)*.387));
}
function pathPoint(s,from,t,offset){
  const a=oriented(s,from),end=otherEnd(s,from);
  return {x:mix(from.x,end.x,t)+Math.cos(a)*offset,z:mix(from.z,end.z,t)+Math.sin(a)*offset,a};
}
function atHome(p){return dist2(p.x,p.z,-379,-24)<32*32}
function avoidSite(x,z,car=false){
  return onSteps(x,z,2)||(Math.abs(x+406)<105&&Math.abs(z+1388)<96)||
    (Math.abs(x-369)<64&&Math.abs(z-1237)<96)||
    (car&&dist2(x,z,-377,-25)<14*14);
}
function pickNext(obj,walker){
  const {segment:d,to:node,r}=obj;
  let best=-1,next;
  for(let edge of node.edges){
    const road=edge.road;
    if(edge===d||(walker?!walkRoad(road):!carRoad(road)))continue;
    if(!walker&&edge.b===node&&(road.flags&1))continue;
    let a=oriented(edge,node);
    let angle=Math.abs(angDif(obj.a,a));
    if(angle>(walker?2.846:2.069))continue;
    const bonus=road===d.road||road.name&&road.name===d.road.name?.91:0;
    // At a roundabout the usual straight-ahead bonus can outweigh every
    // possible random draw for the exit, trapping traffic on the ring.
    let score=!walker&&d.road.roundabout?r():2.24-angle+bonus+r()*1.477;
    if(walker&&road.kind>=6)score+=1.51;
    if(score>best){best=score;next=edge}
  }
  if(!next&&walker)next=d;
  if(!next)return false;
  nextLeg(obj,next,node,walker);
  return true;
}
function nextLeg(obj,edge,from,walker){
  obj.segment=edge;obj.to=otherEnd(edge,from);
  const a=oriented(edge,from);
  const offset=walker?walkLane(edge,from,obj.bias):lane(edge.road);
  obj.target={x:obj.to.x+Math.cos(a)*offset,z:obj.to.z+Math.sin(a)*offset};
}
function rejoinRoad(w,v){
  if(!w.segments)return;
  let best=null,bestScore=Infinity;
  for(const s of w.segments.query(v.x,v.z,24)){
    const road=s.road;
    if(!carRoad(road))continue;
    if(v.level===null?road.underground:road.passage!==v.level)continue;
    const dist=Math.sqrt(dSegment2(v.x,v.z,s.ax,s.az,s.bx,s.bz));
    const ends=(road.flags&1)?[s.a]:[s.a,s.b];
    for(const from of ends){
      const ang=Math.abs(angDif(v.a,oriented(s,from)));
      const score=dist+ang*2.4;
      if(score<bestScore){bestScore=score;best={s,from}}
    }
  }
  if(best)nextLeg(v,best.s,best.from,false);
}
function nearAny(list,x,z,d,omit=null){
  return list.some(v=>v!==omit&&v.root.visible&&dist2(x,z,v.x,v.z)<d*d&&(!omit||Math.abs(omit.y-v.y)<2.57));
}
// A small pedestrian-only loop in the two galleries. It reuses the crowd
// pool, avoidance and path following without creating roads on the roof.
function galleryWalks(){
  const edges=[],road={kind:8,width:2.6};
  const line=v=>passages.map(u=>{
    const [x,z]=xy(u,v);
    return {x,z,edges:[]};
  });
  const connect=(a,b)=>{
    const edge={a,b,road,dir:heading(b.x-a.x,b.z-a.z)};
    a.edges.push(edge);b.edges.push(edge);edges.push(edge);
  };
  const front=line(-16.9),back=line(-44.1);
  for(let i=0;i<front.length;i++){
    connect(front[i],back[i]);
    if(i){connect(front[i-1],front[i]);connect(back[i-1],back[i])}
  }
  return edges;
}
const mallWalks=galleryWalks();
// Separate polylines leave the escalator landings and food queues open.
function galleryPaths(passage,lines,project=parqueXY){
  const edges=[],road={kind:8,width:1.35,passage,nova:project===novaXY};
  for(const line of lines){
    let a;
    for(const [u,v] of line){
      const [x,z]=project(u,v),b={x,z,edges:[]};
      if(a){
        const edge={a,b,road,dir:heading(x-a.x,z-a.z)};
        a.edges.push(edge);b.edges.push(edge);edges.push(edge);
      }
      a=b;
    }
  }
  return edges;
}
export const shoppers=[
  ...galleryPaths(null,[
    [[8,1.3],[25,1.3],[39,1.3],[39,17],[39,32],[56,32],[73,32],[85,32]],
    [[9,-6.8],[24,-6.8],[37.1,-6.8],[37.1,-26],[39,-48],[39,-67]],
    [[87.9,53],[87.9,26],[87.9,0],[87.9,-25],[87.9,-51],[87,-74]],
    [[46,-77],[46,-92],[46,-107]],[[42,-142],[42,-157],[42,-173],[63,-173],[85,-173]]
  ]),
  ...galleryPaths(UPPER,[
    [[29.4,-65],[29.4,-43],[29.4,-20],[29.4,0],[29.4,15],[46.3,15],[46.3,2]],
    [[46,-8],[46,-31],[46,-53],[46,-71]],
    [[62,-190],[62,-173],[62,-152],[62,-133],[79,-133]],
    [[82,-172],[82,-155],[82,-139],[82,-120],[82,-106]],
    [[60.3,-130],[60.3,-112],[60.3,-97],[79,-97],[96,-97],[119,-97],[130,-97],[130,-81],[146,-81]]
  ])
];
// Staff stand behind the public counter, within its solid footprint.
const novaStaff=novaFixtures[2].filter(f=>f.kind==='food').map(f=>{
  const [x,z]=novaXY(f.u-.86*Math.sin(f.a),f.v+.86*Math.cos(f.a));
  return {x,z,a:novaAngle+f.a+Math.PI,level:novaLevels[2]};
});
export const novaShoppers=[
  [
    [[8,-26],[8,-35],[-3,-35],[-3,-45]],
    [[-61,-30],[-61,-48],[-61,-64],[-61,-77]],
    [[-47,-75],[-33,-75],[-16,-75]],
    [[25,-33],[44,-33],[64,-33],[85,-33],[105,-33],[126,-33]],
    [[34,-33],[34,-48],[34,-65],[34,-78]],
    [[-40,-46],[-27,-46],[-23,-46]]
  ],[
    [[-95,-35],[-78,-35],[-72,-31],[-62,-31],[-40,-31],[-21,-31],[-6,-31]],
    [[-93,-78],[-77,-78],[-60,-78],[-41,-78],[-22,-78],[-8,-78]],
    [[-94,-35],[-94,-51],[-94,-64],[-94,-78]],
    [[-13,-75],[-13,-58],[-13,-42],[-13,-34]],
    [[33.8,-75],[33.8,-61],[33.8,-45],[33.8,-35]],
    [[-11,-38],[2,-38],[2,-46]]
  ],[
    [[-93,-68],[-93,-55],[-89,-45],[-86,-34]],
    [[-80,-46],[-62,-46],[-45,-46],[-25,-46]],
    [[-77,-32],[-58,-32],[-39,-32],[-23,-32]],
    [[-78,-64],[-65,-64],[-55,-64]],
    [[-19,-74],[-19,-59],[-19,-44],[-19,-34]],
    [[-10,-50],[-10,-60],[-10,-68]]
  ]
].map((lines,l)=>galleryPaths(novaLevels[l],lines,novaXY));
const parqueGuests=[
  ...parqueDiners.map(({u,v,a})=>({u,v,a:parqueAngle+a,dining:true})),
  ...parqueFixtures[1].filter(f=>f.kind==='kitchen').map(({u,v,d,a})=>
    ({u:u-(d/2-1.42)*Math.sin(a),v:v+(d/2-1.42)*Math.cos(a),a:parqueAngle+a+Math.PI,dining:false}))
];

// Cache each agent's shadow-casting meshes once so shadow culling by distance
// or flight altitude touches the scene graph only when the state flips.
export function setCastShadow(entry,root,on){
  const next=!!on;
  if(entry._castShadow===next)return;
  if(!entry._shadowMeshes){
    const list=[];
    root.traverse(o=>{if(o.isMesh&&o.castShadow)list.push(o);});
    entry._shadowMeshes=list;
  }
  entry._castShadow=next;
  for(const m of entry._shadowMeshes)m.castShadow=next;
}
export function walkerSimInterval(far,d){
  return far?1/15:d>15?1/30:1/60;
}
function steerAround(v,ax,az,r,du,dv,state){
  const x=v.x-ax,z=v.z-az;
  if(x>=r||x<=-r||z>=r||z<=-r)return;
  const ds=x*x+z*z;
  if(ds>=r*r||ds<.0001)return;
  if(x*du+z*dv<.038){
    const side=x*(-dv)+z*du>0?1:-1;
    state.dir+=side*Math.max(.27,1-Math.sqrt(ds)/r)*1.97;
    if(ds<.719)state.speed=0;
  }
}
const _steer={dir:0,speed:0};
export function effectiveProxyAt(base,agl=0,driveSpeed=0){
  const airScale=agl>16?1-smoothstep(16,32,agl):1;
  const driveScale=driveSpeed>10?1-smoothstep(10,24,driveSpeed)*.35:1;
  return Math.max(8,base*Math.min(airScale,driveScale));
}

// Ambient agents reuse a small local pool and join the same street graph
// used by the route planner. Distant agents are recycled beyond the player.
export class Traffic{
  constructor(game){
    this.game=game;
    this.w=game.w;this.scene=game.scene;this.mat=game.mat.main;
    this.cityCars=[];this.campusCars=[];this.avenueCars=[];this.cars=this.cityCars;this.people=[];
    this.r=rng(646078);
    this.driver=game.driver;
    this.impactCooldown=0;
    this.crowd=new Crowd(this.game.mat.main);
    this.scene.add(this.crowd.group);
    this.carBatch=new CarBatch(this.game.mat.vehicle||this.mat);
    this.scene.add(this.carBatch.group);
    this.reset();
  }
  reset(){
    for(let v of [...this.people,...this.cars])v.root.visible=false;
    this.crowd.clear();
    this.carBatch.clear();
    const low=this.game.data.low;
    const compact=low&&(this.game.software||this.game.data.distance===0);
    const activity=activityFactor(this.game.data.activity);
    const base=compact?{cars:14,people:10}:low?{cars:24,people:20}:{cars:40,people:48};
    this.activity=activity;
    // Keep the campus fleet separate from Braga's bikes, buses and trade-ins.
    // Standard has 96 marked-bay cars and four drivers across the whole park.
    const campus=this.w.region==='tecmaia';
    this.cars=campus?this.campusCars:this.cityCars;
    this.countCars=Math.round((campus?100:base.cars)*activity);
    this.extraCount=campus?0:Math.round(base.cars*.5*activity);
    this.countPeople=Math.round(base.people*activity);
    this.streetCars=campus?this.countCars:Math.max(0,this.countCars-Math.min(8,Math.round(this.countCars*.28)));
    // Pedestrians are rendered as full skeletons nearby and instanced
    // silhouettes beyond the proxy distance. Low-detail profiles keep a
    // shorter ring so streaming and skinning stay within their budget.
    this.walkFar=compact?76:low?96:125;
    this.walkHide=this.walkFar+(compact?12:low?16:25);
    this.walkQuery=this.walkHide+8;
    this.proxyAt=compact?17:low?22:30;
    this.last=null;this.cooldown=0;this.impactCooldown=0;
    for(let i=0;i<this.people.length;i++){
      const p=this.people[i];
      p.poseTime=0;p.needPose=false;p.far=false;p.fade=1;p.spawnFade=1;p.simDt=(i%8)*.008;
      p.body.pivot.visible=true;p.body.shadow.visible=true;
      if(p.body.root){p.body.root.matrixAutoUpdate=true;p.body.root.matrixWorldAutoUpdate=true;p.body.root.matrixWorldNeedsUpdate=true;}
    }
    if(!this.activity){this.driver.external=[];return}
    const carModels=[1,2,1,1,3,2,0,1,2,1,1,2,3,1,2,1,0,1,1,2,2];
    const specialModels=[6,7,5,8,9,6,7,5];
    while(this.cars.length<this.countCars){
      const i=this.cars.length;
      const model=campus?i%4:i<this.streetCars?carModels[i%carModels.length]:specialModels[(i-this.streetCars)%specialModels.length];
      const instanced=i<this.streetCars&&model>=0&&model<=3;
      const v=new Vehicle(this.game.mat.vehicle||this.mat,model,trafficColors[(i*5+2)%trafficColors.length],false,instanced);
      v.r=rng(1337+i*563);v.traffic=true;v.parked=campus?i%25!==0:i%2===0||i>=this.streetCars;
      v.root.visible=false;this.scene.add(v.root);this.cars.push(v);
    }
    // Keep the normal neighbourhood pool intact. Extra cars only spawn on
    // major roads and in their mapped parking rows.
    if(this.extraCount){
      while(this.avenueCars.length<this.extraCount){
        const i=this.avenueCars.length;
        const v=new Vehicle(this.game.mat.vehicle||this.mat,i%4,trafficColors[(i*7+1)%trafficColors.length],false,true);
        v.r=rng(73129+i*563);v.traffic=true;v.parked=i%5>=3;
        v.root.visible=false;this.scene.add(v.root);this.avenueCars.push(v);
      }
      this.cars=this.cityCars.slice(0,this.countCars).concat(this.avenueCars.slice(0,this.extraCount));
    }
    while(this.people.length<this.countPeople){
      let i=this.people.length;
      const body=new Walker(this.mat,false,63371+i*323);
      const root=body.root;
      root.visible=false;this.scene.add(root);
      const person={body,root,r:rng(i*617+932),simDt:(i%8)*.008};
      person.proxyVariant=this.crowd.variant(body);
      this.people.push(person);
    }
    this.driver.external=this.cars.slice(0,this.countCars+this.extraCount);
    const p=this.driver.position;
    if(atHome(p))this.archCrowd();
    this.fill(p,true);
    this.carBatch.update(this.cars,p.x,p.z,(this.game.city?.agl||0)<=20);
  }
  archCrowd(){
    const poses=[
      [-376.39,-27.652,2.65,0],[-375.94,-26.822,-.5,0],
      [-371.63,-23.233,1.409,1.07],[-353.46,-29.137,-1.729,1.178],
      [-342.188,-29.429,1.469,.921]
    ];
    // A fast-travel destination can fall inside the pair at the arch.
    // Leave the pair to the regular spawn pool if either mark is occupied.
    const arrival=this.driver.position;
    const occupied=poses.some(([x,z,,speed])=>!speed&&dist2(x,z,arrival.x,arrival.z)<1);
    for(let i=0;i<poses.length&&i<this.people.length;i++){
      let [x,z,a,speed]=poses[i],p=this.people[i];
      if(occupied&&!speed)continue;
      Object.assign(p,{x,z,a,speed,cruise:speed,stuck:0,bias:.862,idle:0,stationary:!speed,dining:false,seen:0,fade:1,spawnFade:1});
      let near=this.w.nearestRoad(x,z,{minKind:6,maxKind:6,limit:8});
      if(!near)continue;
      let s=near.segment;
      if(speed)nextLeg(p,s,Math.abs(angDif(a,s.dir))<1.6?s.a:s.b,true);
      p.proxyY=this.w.floor(x,z)+.019;
      this.setFar?.(p,false);
      p.body.place(x,p.proxyY,z,a);
      p.body.pose?.(0,speed);
      p.root.visible=true;
    }
  }
  exchange(v,old) {
    // The old car stays where it was parked, including its paint and model.
    let index=this.cars.indexOf(v);
    if(index<0)return;
    old.r=v.r;old.parked=true;old.traffic=true;old.wait=0;old.stuck=0;old.knocked=0;old.needsRejoin=false;
    this.cars[index]=old;
    if(this.extraCount){
      if(index<this.countCars)this.cityCars[index]=old;
      else this.avenueCars[index-this.countCars]=old;
    }
    disposeVehicle(v);
  }
  cycleBay(v,p,initial){
    const w=this.w;
    const available=cycleStands(w).query(p.x,p.z,124);
    let at=null,best=Infinity;
    for(const {slot} of available){
      if(!slot)continue;
      const d=distance(slot,p);
      if(d<(initial?4.7:32)||d>134||d>best)continue;
      if(distance(slot,this.driver.car)<3.1||nearAny(this.cars,slot.x,slot.z,1.235,v))continue;
      if(!fits(w,v.spec,slot.x,slot.z,slot.a,this.cars))continue;
      const score=d*(1+.217*v.r());
      if(score>=best)continue;
      best=score;at=slot;
    }
    return at;
  }
  spawnView(){
    const cam=this.game?.camera;
    if(!cam)return null;
    const e=cam.matrixWorld.elements;
    const fx=-e[8],fz=-e[10],len=Math.hypot(fx,fz);
    if(len<1e-4)return null;
    return {x:cam.position.x,z:cam.position.z,fx:fx/len,fz:fz/len};
  }
  inFront(view,x,z){
    if(!view)return false;
    const dx=x-view.x,dz=z-view.z,len=Math.hypot(dx,dz);
    return len>1e-3&&(dx*view.fx+dz*view.fz)/len>.42;
  }
  spawnCar(v,edges,p,initial,view=null,avenues=null){
    const r=v.r,w=this.w;
    if(v.spec.bus){
      if(this.driver.car.spec.bus)return;
      return startBus(w,v,p,initial,q=>distance(q,p)>3.96&&distance(q,this.driver.car)>Math.max(6.39,4.14+this.driver.car.spec.len*.5)&&!nearAny(this.cars,q.x,q.z,7.6));
    }
    if(v.spec.flight){
      if(this.driver.car.spec.flight)return;
      const pad=[AIRFIELD,HELIPAD].find(q=>distance(q,p)<166&&distance(q,this.driver.car)>(this.driver.car.spec.bike?3.62:5.72));
      if(!pad||nearAny(this.cars,pad.x,pad.z,6.293,v))return;
      v.set(pad.x,pad.z,pad.a,w);v.root.visible=true;return;
    }
    const agl=this.game?.city?.agl||0;
    if(v.spec.bike&&v.spec.kind!=='motorcycle'&&(initial||agl<=24)){
      const at=this.cycleBay(v,p,initial);
      if(at){
        v.set(at.x,at.z,at.a,w);v.root.visible=true;v.stuck=0;v.wait=0;v.passive=0;v.knocked=0;v.needsRejoin=false;
        return;
      }
    }
    if(v.parked&&(initial||agl<=24)){
      const space=parkingBay(w,p,v,[this.driver.car,...this.cars],avenues);
      if(space&&(initial||distance(p,space)>(this.inFront(view,space.x,space.z)?88:41.5))){
        v.set(space.x,space.z,space.a,w,space.level);v.root.visible=true;
        v.stuck=0;v.wait=0;v.passive=0;v.speed=0;v.knocked=0;v.needsRejoin=false;
        return;
      }
    }
    // Full campus rows should never spill onto pavements or crossings.
    if((avenues||w.region==='tecmaia')&&v.parked)return;
    let fallback=null;
    for(let m=0;m<18&&edges.length;m++){
      let s=choose(r,edges),road=s.road;
      if(v.parked&&(road.noParking||road.passage!==undefined||road.kind<2||s.len<6.7||road.width<4.27))continue;
      let from=road.flags&1||r()>.5?s.a:s.b;
      let offset=v.parked?road.width/2+(v.spec.bike?.718:.427):lane(road);
      let q=pathPoint(s,from,.13+r()*.735,offset);
      let d=distance(p,q);
      if(d<(initial?(v.parked?13:19):54)||d>171.5||avoidSite(q.x,q.z,true))continue;
      if(distance(q,this.driver.car)<7.96)continue;
      if(avenues){
        if(this.cars.some(c=>c.root.visible&&dist2(c.x,c.z,q.x,q.z)<(c.parked?3.2:10)**2))continue;
      }else if(nearAny(this.cars,q.x,q.z,v.parked?7.46:12.42))continue;
      const crossing=w.infra.routes[road.passage];
      const layer=crossing&&w.infra.pick(q.x,q.z,road.passage);
      if(!layer){
        if(!fits(w,v.spec,q.x,q.z,q.a,avenues?this.cars:[])||w.infra.openCut(q.x,q.z))continue;
        if(w.blocked(q.x+Math.sin(q.a)*3.558,q.z-Math.cos(q.a)*3.558,.985))continue;
      }
      const pick={s,road,from,q,layer,d};
      if(!initial&&d<108&&this.inFront(view,q.x,q.z)){
        if(!fallback||d>fallback.d)fallback=pick;
        continue;
      }
      fallback=pick;break;
    }
    if(!fallback)return;
    const {s,road,from,q,layer}=fallback;
    v.set(q.x,q.z,q.a,w,layer?road.passage:undefined);v.root.visible=true;
    v.stuck=0;v.wait=0;v.passive=0;v.knocked=0;v.needsRejoin=false;
    v.cruise=.75+r()*.347;
    v.speed=v.parked?0:driveSpeed[road.kind]*v.cruise*.667;
    nextLeg(v,s,from,false);
  }
  spawnPerson(v,edges,p,initial,view=null){
    let r=v.r,w=this.w,fallback=null;
    const farEdge=Math.max(this.proxyAt+8,this.walkFar*.68);
    for(let m=0;m<16&&edges.length;m++){
      let s=choose(r,edges),road=s.road,from=r()>.5?s.a:s.b;
      let bias=.15+r()*.931;
      const q=pathPoint(s,from,.067+r()*.855,walkLane(s,from,bias)),d=distance(p,q);
      if(d<(initial?8.6:34.1)||d>this.walkFar||avoidSite(q.x,q.z))continue;
      if(atHome(p)&&dist2(q.x,q.z,-375,-25)<17*17)continue;
      if(w.blocked(q.x,q.z,.423,0,true,road.passage)||w.water(q.x,q.z)||w.infra.openCut(q.x,q.z))continue;
      if(nearAny(this.people,q.x,q.z,2.83)||nearAny(this.cars,q.x,q.z,3.8)||distance(q,this.driver.car)<3.14)continue;
      const pick={s,road,from,q,bias,d};
      if(!initial&&d<farEdge&&this.inFront(view,q.x,q.z)){
        if(!fallback||d>fallback.d)fallback=pick;
        continue;
      }
      fallback=pick;break;
    }
    if(!fallback)return;
    const {s,road,from,q,bias}=fallback;
    const speed=.872+r()*.74;
    Object.assign(v,{...q,level:w.infra.spawn(q.x,q.z,road.passage),speed,cruise:speed,stuck:0,bias,idle:0,stationary:false,dining:false,seen:0});
    nextLeg(v,s,from,true);
    v.proxyY=w.floor(q.x,q.z,v.level)+.018;
    const cam=this.game?.camera?.position;
    const d2=cam?(q.x-cam.x)**2+(v.proxyY-cam.y)**2+(q.z-cam.z)**2:0;
    v.far=false;
    v.spawnFade=initial?1:0;
    v.fade=v.spawnFade;
    this.setFar(v,distantWalker(v,d2,this.proxyAt));
    v.body.place(q.x,v.proxyY,q.z,q.a);
    if(!v.far)v.body.pose?.(0,speed);
    v.root.visible=true;
  }
  fill(p,initial=false){
    const agl=this.game?.city?.agl||0;
    this.last={x:p.x,z:p.z};this.cooldown=agl>20?3.5:1.752;
    const view=initial?null:this.spawnView();
    const edges=this.w.segments.query(p.x,p.z,164);
    let driving=[],walking=[],closeWalk=[],closeDrive=[];
    for(let s of edges){
      if(s.len<2.8)continue;
      let d=dist2(p.x,p.z,(s.ax+s.bx)/2,(s.az+s.bz)/2);
      if(carRoad(s.road)&&s.len>4.5){
        driving.push(s);
        if(d<78*78)closeDrive.push(s);
      }
      if(walkRoad(s.road)&&d<this.walkQuery*this.walkQuery){
        walking.push(s);
        if(d<52*52&&s.road.kind>=6)closeWalk.push(s);
      }
    }
    for(let i=0;i<this.countCars;i++){
      const v=this.cars[i];
      if(!v||v.root.visible)continue;
      const pool=initial&&closeDrive.length>4&&i<6?closeDrive:driving;
      this.spawnCar(v,pool,p,initial,view);
    }
    if(this.extraCount){
      const major=driving.filter(s=>majorRoad(s.road));
      const avenues=new Set(major.map(s=>s.road.name).filter(Boolean));
      for(let i=0;i<this.extraCount&&major.length;i++){
        const v=this.cars[this.countCars+i];
        if(!v.root.visible)this.spawnCar(v,major,p,initial,view,avenues);
      }
    }
    const mall=this.w.minho&&nearMinho(p.x,p.z)&&distance(p,{x:2002,z:1017})<124;
    const parque=this.w.parque&&nearParque(p.x,p.z);
    const nova=atNova(this.w,p),floor=floorNo(p.level);
    const nearby=nova&&novaShoppers[floor].filter(s=>distance(p,s.a)<31||distance(p,s.b)<31);
    const staff=nova&&floor===2&&novaStaff.filter(q=>distance(p,q)<this.walkFar);
    if(staff)staff.sort((a,b)=>distance(a,p)-distance(b,p));
    const cam=this.game?.camera?.position;
    for(let j=0;j<this.countPeople;j++){
      const v=this.people[j];
      if(staff&&j%4===0){
        const q=staff[j/4];
        if(q&&(!v.root.visible||distance(v,p)>36)&&!this.people.some(a=>a.root.visible&&a.stationary&&distance(a,q)<1)){
          Object.assign(v,q,{stationary:true,dining:false,speed:0,proxyY:this.w.floor(q.x,q.z,q.level)+.02,far:false,spawnFade:initial?1:0,fade:initial?1:0});
          const d2=cam?(q.x-cam.x)**2+(v.proxyY-cam.y)**2+(q.z-cam.z)**2:0;
          this.setFar(v,distantWalker(v,d2,this.proxyAt));
          v.body.place(q.x,v.proxyY,q.z,q.a);
          if(!v.far)v.body.pose?.(0,0);
          v.root.visible=true;
        }
        if(v.root.visible&&v.stationary)continue;
      }
      const guest=parque&&parqueGuests[j];
      if(guest||mall&&j<counters.length+diners.length){
        const dining=guest?guest.dining:j>=counters.length,q=guest||(dining?diners[j-counters.length]:counters[j]);
        const a=guest?guest.a:A+q.a+(dining?0:Math.PI),level=guest?UPPER:null;
        const [x,z]=guest?parqueXY(q.u,q.v):dining?xy(q.u,q.v):xy(q.u+1.24*Math.sin(q.a)+(q.checkouts?1.26:0),q.v-1.24*Math.cos(q.a));
        if(dist2(p.x,p.z,x,z)<(this.walkFar-4)**2){
          if(!v.root.visible||!v.stationary&&distance(v,p)>32){
            Object.assign(v,{x,z,a,stationary:true,dining,level,speed:0,proxyY:this.w.floor(x,z,level)+.02,far:false,spawnFade:initial?1:0,fade:initial?1:0});
            const d2=cam?(x-cam.x)**2+(v.proxyY-cam.y)**2+(z-cam.z)**2:0;
            this.setFar(v,distantWalker(v,d2,this.proxyAt));
            v.body.place(x,v.proxyY,z,a);v.root.visible=true;
            if(dining)v.body.sit(0);
            else if(!v.far)v.body.pose?.(0,0);
          }
          continue;
        }
      }
      if(nova&&j%5!==0){
        const target=j%4?floor:(floor+1)%3;
        if(v.root.visible&&distance(v,p)>36&&(!v.segment?.road.nova||v.level!==novaLevels[target]))v.root.visible=false;
        if(v.root.visible)continue;
        const paths=initial&&target===floor&&j%2&&nearby.length?nearby:novaShoppers[target];
        this.spawnPerson(v,paths,p,initial,view);
        if(v.root.visible)continue;
      }
      if(v.root.visible)continue;
      if(parque&&j%4!==0){
        this.spawnPerson(v,shoppers,p,initial,view);
        if(v.root.visible)continue;
      }
      if(mall&&j%3!==0){
        this.spawnPerson(v,mallWalks,p,initial||local(p.x,p.z)[1]>0,view);
        if(v.root.visible)continue;
      }
      this.spawnPerson(v,initial&&j<10&&closeWalk.length?closeWalk:walking,p,initial,view);
    }
  }
  drive(v,p,dt,pose=true){
    const w=this.w;
    const bus=v.spec.bus&&v.service;
    if(v.parked&&!bus){
      if(v.speed||v.kx||v.kz||v.spin)this.coast(v,dt,pose);
      else v.braking=false;
      return;
    }
    if(v.knocked>0)v.knocked=Math.max(0,v.knocked-dt);
    const skidding=v.knocked>0||Math.hypot(v.kx||0,v.kz||0)>.22||Math.abs(v.spin||0)>.12||v.speed<-.1;
    if(skidding){
      if(bus){
        v.doorsOpen=false;
        if(v.service.stopTime>0){
          v.service.stopTime=Math.max(0,v.service.stopTime-dt);
          if(v.service.stopTime===0)v.service.to++;
        }
      }
      this.coast(v,dt,pose);
      v.needsRejoin=true;
      return;
    }
    if(v.needsRejoin){
      v.needsRejoin=false;
      if(bus)rejoinBus(v);
      else rejoinRoad(w,v);
    }
    let desired,d,bend,road,target,follow=true;
    if(bus){
      ({target,road}=busGoal(v,dt));
    }else{
      if(v.wait>0)v.wait-=dt;
      d=distance(v,v.target);
      if(d<Math.max(.523,v.speed*.107)){
        follow=pickNext(v,false);d=distance(v,v.target);
      }
      road=v.segment.road;
      desired=heading(v.target.x-v.x,v.target.z-v.z);
      bend=Math.abs(angDif(v.a,desired));
      target=driveSpeed[road.kind]*v.cruise*(1-.646*smoothstep(.15,1.14,bend));
    }
    const dx=Math.sin(v.a),dz=-Math.cos(v.a);
    const gap=(x,z,r,clear)=>{
      const u=x-v.x,f=z-v.z;
      const ahead=u*dx+f*dz;
      if(ahead<0||ahead>24||Math.abs(u*dz-f*dx)>r)return;
      target=Math.min(target,Math.max(0,(ahead-clear-(bus?1.716:0))*1.174));
    };
    for(let a of this.cars)if(a!==v&&a.root.visible&&Math.abs(v.y-a.y)<2.57)gap(a.x,a.z,bus?1.994:1.841,a.spec.bus?7.175:5.48);
    const sameFloor=Math.abs(this.driver.car.y-v.y)<2.57;
    if(sameFloor)gap(this.driver.car.x,this.driver.car.z,2.242,this.driver.car.spec.bus?7.232:5.65);
    const nearPlayer=!this.driver.driving&&this.driver.support!==v&&p.y+this.driver.jump<v.y+v.spec.roof-.05&&p.y+this.driver.jump>v.y-1.85;
    if(nearPlayer)gap(p.x,p.z,1.812,3.803);
    for(let v2 of this.people)if(v2.root.visible&&Math.abs(v2.root.position.y-v.y)<2.12)gap(v2.x,v2.z,1.328,3.074);
    let signalWait=false;
    if(!bus&&!road.roundabout&&v.to.giveWay&&d<14&&d>3.5){
      for(const other of this.cars){
        if(!other.root.visible||other.parked||!other.segment?.road.roundabout)continue;
        const x=v.to.x-other.x,z=v.to.z-other.z;
        if(x*x+z*z>10**2||x*Math.sin(other.a)-z*Math.cos(other.a)<-2)continue;
        target=Math.min(target,Math.max(0,(d-5.8)*1.5));
        signalWait=true;
        break;
      }
    }
    for(const light of streetSignals(w)){
      if(dist2(v.x,v.z,light.x,light.z)>30**2||light.sin*dx-light.cos*dz<.894)continue;
      if(road!==light.road&&(!light.road.name||light.road.name!==road.name))continue;
      const X=light.x-v.x,Z=light.z-v.z,away=X*dx+Z*dz,side=-X*dz+Z*dx;
      const phase=signalState(light,this.game.t);
      if(away<1.6||Math.abs(side)>light.half+.311||phase===2||phase===1&&away<v.speed*.412+3.06)continue;
      signalWait=true;
      target=Math.min(target,Math.max(0,(away-v.spec.len*.5-.871)*1.871));
    }
    if(bus){
      driveBus(v,w,dt,target,signalWait,pose);
      v._dirty=true;
      const struck=strikeProps(w,v,Math.abs(v.speed));
      if(struck.loss<1)v.speed*=struck.loss;
      if(v.stuck>8.5&&distance(p,v)>73)v.root.visible=false;
      return;
    }
    if(!follow||v.wait>0||bend>2.79)target=0;
    let braking=target<v.speed-.45;
    v.speed=approach(v.speed,target,(braking?12.4:3.214)*dt);
    const turnRate=6.248*clamp(Math.abs(v.speed)/1.8,0,1);
    let a=angDamp(v.a,desired,turnRate,dt)+(v.spin||0)*dt;
    v.spin=approach(damp(v.spin||0,0,3.2,dt),0,2.4*dt);
    let step=Math.min(d,v.speed*dt);
    let x=v.x+Math.sin(a)*step+(v.kx||0)*dt,z=v.z-Math.cos(a)*step+(v.kz||0)*dt;
    const layer=w.infra.move(v,x,z,v.spec.w*.49,a);
    x=layer.x;z=layer.z;
    const struck=strikeProps(w,v,Math.hypot(v.speed,v.kx||0,v.kz||0),x,z,a);
    if(struck.loss<1)v.speed*=struck.loss;
    const walkerAhead=nearPlayer&&dist2(x,z,p.x,p.z)<2.956**2&&((p.x-v.x)*dx+(p.z-v.z)*dz>-.2);
    if(walkerAhead||avoidSite(x,z,true)||
       !(Math.abs(layer.delta)>1.05)&&(w.blocked(x,z,v.spec.w*.48,0,true,layer.level)||
         w.blocked(x+Math.sin(a)*1.488,z-Math.cos(a)*1.488,.947,0,true,layer.level)||w.water(x,z))){
      v.speed=0;braking=true;v.kx=v.kz=0;
    }else{
      v.steer=clamp(angDif(v.a,a)*3,-1,1);
      v.x=x;v.z=z;v.a=a;v.level=layer.level;
    }
    const km=Math.hypot(v.kx||0,v.kz||0);
    if(km>0){
      const nextK=approach(km*Math.exp(-2.4*dt),0,8*dt);
      const s=nextK/km;
      v.kx*=s;v.kz*=s;
    }
    v.braking=braking;v._dirty=true;
    if(pose)v.pose(w,dt,braking);
    v.stuck=v.speed<.14&&!signalWait?v.stuck+dt:0;
    if(v.stuck>4.239&&distance(v,p)>36.31)v.root.visible=false;
  }
  // A parked, abandoned, or recently struck vehicle slides and rotates under
  // its true world-space momentum, slowed by tyre scrub in its own wheel frame.
  coast(v,dt,pose=true){
    const w=this.w;
    const fx0=Math.sin(v.a),fz0=-Math.cos(v.a);
    let vx=fx0*(v.speed||0)+(v.kx||0);
    let vz=fz0*(v.speed||0)+(v.kz||0);
    let spin=v.spin||0;
    const prevX=v.x,prevZ=v.z,prevA=v.a;
    let a=prevA+spin*dt;
    const nx=prevX+vx*dt,nz=prevZ+vz*dt;
    const totalSpeed=Math.hypot(vx,vz);
    if(v.level===undefined)v.level=w.infra.spawn(prevX,prevZ);
    const layer=w.infra.move(v,nx,nz,v.spec.w*.49,gentleRide(v.spec)?undefined:a);
    const sx=layer.x,sz=layer.z;
    const struck=strikeProps(w,v,totalSpeed,sx,sz,a);
    if(struck.loss<1){vx*=struck.loss;vz*=struck.loss;spin*=struck.loss}
    let res=impacts(w,v,sx,sz,a,[],false,layer);
    if(layer.wall){
      const wx=sx-nx,wz=sz-nz,wl=Math.hypot(wx,wz);
      if(wl>1e-5){
        const ux=wx/wl,uz=wz/wl,into=vx*ux+vz*uz;
        if(into<0){vx-=1.15*into*ux;vz-=1.15*into*uz;spin*=.5}
      }
    }
    if(res.hit){
      const wx=res.x-sx,wz=res.z-sz,wl=Math.hypot(wx,wz);
      if(wl>1e-5){
        const ux=wx/wl,uz=wz/wl,into=vx*ux+vz*uz;
        if(into<0){
          const tx=-uz,tz=ux,along=vx*tx+vz*tz;
          vx=tx*along*.78-ux*into*.15;
          vz=tz*along*.78-uz*into*.15;
          spin*=.45;
        }
      }
      if(res.depth>.43||impacts(w,v,res.x,res.z,a,[],true,layer)){
        res=impacts(w,v,sx,sz,prevA,[],false,layer);
        a=prevA;spin=0;
        if(res.depth>.36||impacts(w,v,res.x,res.z,a,[],true,layer)){
          res={x:prevX,z:prevZ};vx=0;vz=0;spin=0;
        }
      }
    }
    if(layer.level===null&&(w.water(res.x,res.z)||onSteps(res.x,res.z,1.3))){
      res={x:prevX,z:prevZ};vx=0;vz=0;spin=0;a=prevA;
    }
    w.keepInBounds(res,2.5);
    v.x=res.x;v.z=res.z;v.a=a;v.level=layer.level;
    const fx=Math.sin(a),fz=-Math.cos(a),rx=Math.cos(a),rz=Math.sin(a);
    let vFwd=vx*fx+vz*fz,vLat=vx*rx+vz*rz;
    const heavy=v.spec.bus,bike=v.spec.bike;
    const fwdDrag=bike?5.8:v.parked?(heavy?5.6:5.2):(heavy?4.8:4.4);
    const latDrag=bike?8.2:heavy?9.2:10.2;
    vFwd=approach(vFwd,0,fwdDrag*dt);
    vLat=approach(vLat,0,latDrag*dt);
    spin=approach(spin*Math.exp(-1.6*dt),0,2.4*dt);
    if(Math.abs(vFwd)<.02&&Math.abs(vLat)<.02&&Math.abs(spin)<.02){
      vFwd=0;vLat=0;spin=0;
    }
    v.speed=vFwd;v.kx=vLat*rx;v.kz=vLat*rz;v.spin=spin;
    if(v.spec.flight&&!v.airborne)v.y=v.groundY=w.floor(v.x,v.z,null);
    v.braking=true;v._dirty=true;
    if(pose)v.pose(w,dt,true);
  }
  // The player's car and the ambient cars share one mass-aware contact solver.
  // Multiple iterations propagate chains (such as parking rows or wall-pinned
  // cars) and clamp displaced bodies against solid architecture.
  resolveContacts(dt,pose=true){
    const w=this.w,car=this.driver.car,events=this.driver.events||{};
    const active=this.cars.filter(v=>v.root.visible);
    const touched=new Set();
    let anyHit=false;
    const settle=(a,b)=>{
      const prevAx=a.x,prevAz=a.z,prevBx=b.x,prevBz=b.z;
      const hit=collideVehicles(a,b);
      if(!hit)return;
      anyHit=true;
      constrainVehicle(w,a,prevAx,prevAz);
      constrainVehicle(w,b,prevBx,prevBz);
      const light=Math.min(vehicleMass(a),vehicleMass(b));
      const strength=clamp(hit.impact*light/900+2,0,28);
      const here=this.driver.position;
      if(hit.impact>1.6&&this.impactCooldown<=0&&dist2(hit.x,hit.z,here.x,here.z)<70*70){
        this.impactCooldown=.24;
        events.bump?.(strength);
        if(hit.impact>5.5)events.cue?.('crash');
      }
      const dur=hit.impact>.35?clamp(.55+hit.impact*.14,.55,2.4):.45;
      for(const v of [a,b]){
        touched.add(v);
        v._dirty=true;
        if(v!==car){
          v.wait=Math.max(v.wait||0,.55);
          if(!v.parked||(v.spec.bus&&v.service)){
            v.knocked=Math.max(v.knocked||0,dur);
          }
        }
      }
    };
    for(let iter=0;iter<4;iter++){
      anyHit=false;
      for(const v of active)settle(car,v);
      for(let i=0;i<active.length;i++){
        const a=active[i];
        for(let j=i+1;j<active.length;j++){
          const b=active[j];
          const reach=(a.spec.len+b.spec.len)*.5+2.5;
          if(dist2(a.x,a.z,b.x,b.z)>reach*reach)continue;
          settle(a,b);
        }
      }
      if(!anyHit)break;
    }
    if(pose){
      for(const v of touched)if(v!==car)v.pose?.(w,dt,true);
    }
  }
  stepVehicles(p,dt){
    this.impactCooldown-=dt;
    if(!this.driver.driving&&this.driver.car){
      const c=this.driver.car;
      if(c.root?.visible&&(c.speed||c.kx||c.kz||c.spin))this.coast(c,dt,false);
    }
    for(let a of this.cars)if(a.root.visible){
      if(!(a.parked&&this.w.region==='tecmaia')&&dist2(p.x,p.z,a.x,a.z)>199*199)a.root.visible=false;
      else this.drive(a,p,dt,false);
    }
    this.resolveContacts(dt,false);
  }
  poseVehicles(dt){
    const w=this.w;
    for(let a of this.cars)if(a.root.visible&&a._dirty){
      a._dirty=false;
      a.pose(w,dt,!!a.braking);
    }
    if(!this.driver.driving&&this.driver.car?._dirty){
      this.driver.car._dirty=false;
      this.driver.car.pose(w,dt,true);
    }
  }
  setFar(v,far){
    const next=!!far;
    if(v.far&&!next){v.poseTime=0;v.needPose=true}
    v.far=next;
    v.body.pivot.visible=!next;
    v.body.shadow.visible=!next;
    // Freeze scene-graph matrix traversal for hidden far-pedestrian skeletons;
    // instanced crowd proxies render them instead.
    if(v.body.root){
      v.body.root.matrixAutoUpdate=!next;
      v.body.root.matrixWorldAutoUpdate=!next;
      if(!next)v.body.root.matrixWorldNeedsUpdate=true;
    }
  }
  walk(v,p,dt,t){
    const w=this.w,d=distance(v,p);
    if(d>this.walkHide){v.root.visible=false;return}
    v.spawnFade=Math.min(1,(v.spawnFade??1)+dt*2.4);
    v.fade=v.spawnFade*(1-smoothstep(this.walkFar-8,this.walkHide,d));
    if(!v.stationary){
      const simStep=walkerSimInterval(v.far,d);
      v.simDt=(v.simDt||0)+dt;
      if(v.simDt>=simStep){
        const stepDt=Math.min(v.simDt,.12);
        v.simDt=0;
        if(distance(v,v.target)<.334){
          if(!pickNext(v,true))v.idle=1.717;
          else if(v.r()<.047)v.idle=1.272+v.r()*3.88;
        }
        v.idle=Math.max(0,v.idle-stepDt);
        const dx=v.target.x-v.x,dz=v.target.z-v.z;
        const dir0=heading(dx,dz);
        const du=Math.sin(dir0),dv=-Math.cos(dir0);
        _steer.dir=dir0;
        _steer.speed=v.idle>0?0:v.cruise;
        steerAround(v,p.x,p.z,2.163,du,dv,_steer);
        const people=this.people,cars=this.cars;
        for(let i=0;i<people.length;i++){
          const a=people[i];
          if(a!==v&&a.root.visible)steerAround(v,a.x,a.z,1.154,du,dv,_steer);
        }
        for(let i=0;i<cars.length;i++){
          const a=cars[i];
          if(a.root.visible)steerAround(v,a.x,a.z,3.361,du,dv,_steer);
        }
        const dc=this.driver.car;
        steerAround(v,dc.x,dc.z,3.575,du,dv,_steer);
        v.a=angDamp(v.a,_steer.dir,6.343,stepDt);
        v.speed=damp(v.speed,_steer.speed,8,stepDt);
        const step=stepDt*v.speed;
        let q={x:v.x+Math.sin(v.a)*step,z:v.z-Math.cos(v.a)*step};
        q=w.infra.move(v,q.x,q.z,.32);
        if(!(Math.abs(q.delta)>1.05))w.pushOut(q,.324);
        if(!avoidSite(q.x,q.z)&&!w.water(q.x,q.z)&&!this.driver.intersectsCar(q.x,q.z,.394)&&distance(q,p)>.721){
          v.x=q.x;v.z=q.z;v.level=q.level;
        }else v.speed=0;
        v.stuck=v.speed<.22&&v.idle<=0?v.stuck+stepDt:Math.max(0,v.stuck-stepDt*.3);
        v.seen+=stepDt;
        if(v.stuck>1.3||v.seen>14&&distance(v,v.target)>12){
          nextLeg(v,v.segment,v.to,true);
          v.stuck=0;v.seen=0;
        }
        v.proxyY=w.floor(v.x,v.z,v.level)+.025;
      }else if(v.speed>.01){
        // Keep motion visually smooth between staggered spatial-query ticks.
        v.x+=Math.sin(v.a)*dt*v.speed;
        v.z-=Math.cos(v.a)*dt*v.speed;
      }
    }else if(v.proxyY===undefined){
      v.proxyY=w.floor(v.x,v.z,v.level)+.025;
    }
    if(v.far){
      const body=v.body;
      if(v.stationary){
        body.blend=damp(body.blend||0,0,15,dt);
      }else{
        const vel=Math.abs(v.speed);
        const stride=.82+.36*Math.min(vel,2.78);
        body.phase=mod((body.phase||0)+vel*dt/(stride*(body.root?.scale?.y||1)),1);
        body.blend=damp(body.blend||0,smoothstep(.03,1.08,vel),15,dt);
      }
    }else{
      v.body.place(v.x,v.proxyY,v.z,v.a);
      // Movement, collisions and placement still run smoothly.
      // Mid-range joints can reuse their pose at 30 Hz without visible stepping.
      const interval=(this.game.data.low?d>11:d>14)?1/30:0;
      v.poseTime=(v.poseTime||0)+dt;
      if(!v.needPose&&v.poseTime<interval)return;
      v.needPose=false;
      if(v.dining)v.body.sit(v.poseTime);
      else v.body.pose(v.poseTime,v.speed);
      v.poseTime=0;
      if(v.stationary){
        const time=v.body.time;
        v.body.arms[1].elbow.rotation.x=.675+Math.sin(time*2.7)*.422;
        v.body.arms[1].arm.rotation.z=.174+.085*Math.cos(time*2.7);
        v.body.head.rotation.x=.087*Math.sin(time*3.553);
      }
    }
  }
  update(p,dt,t,stepped=false){
    if(!this.activity)return;
    this.cooldown-=dt;
    if(!stepped){
      const n=Math.max(1,Math.ceil(dt*60));
      for(let i=0;i<n;i++)this.stepVehicles(p,dt/n);
      this.poseVehicles(dt);
    }
    const cam=this.game.camera.position;
    const agl=this.game.city?.agl||0;
    const elevation=this.game.data.low?Math.max(0,agl):0;
    const groundShadows=agl<=20;
    for(let a of this.cars)if(a.root.visible){
      const d2=dist2(cam.x,cam.z,a.x,a.z);
      if(!a.instancedCar)setCastShadow(a,a.root,groundShadows&&d2<42*42);
      const showBlob=groundShadows&&d2<48*48;
      if(a.shadow&&!a.spec.flight)a.shadow.visible=showBlob;
      if(a.instancedCar){
        // Distant instanced cars have no visible child meshes under root; skip
        // scene-graph matrixWorld traversal when their shadow blob is hidden.
        a.root.matrixAutoUpdate=showBlob;
        a.root.matrixWorldAutoUpdate=showBlob;
        if(showBlob)a.root.matrixWorldNeedsUpdate=true;
      }
    }
    this.carBatch.update(this.cars,cam.x,cam.z,groundShadows);
    // In flight or fast driving, hand distant pedestrians to the 4-draw-call
    // instanced crowd proxies instead of skinning dozens of shadow meshes.
    const driveSpeed=this.driver.driving?Math.abs(this.driver.car?.speed||0):0;
    const proxyAt=effectiveProxyAt(this.proxyAt,agl,driveSpeed);
    for(let a of this.people)if(a.root.visible){
      const dy=cam.y-(a.proxyY??a.body.root.position.y);
      const d=dist2(cam.x,cam.z,a.x,a.z)+Math.max(dy*dy,elevation*elevation);
      this.setFar(a,distantWalker(a,d,proxyAt));
      if(!a.far)setCastShadow(a,a.body.pivot,groundShadows&&d<18*18);
      a.body.detail?.(a.far?Infinity:d,this.game.data.low);
      this.walk(a,p,dt,t);
    }
    const refillDist=agl>20?55:23;
    if(!this.last||this.cooldown<=0||distance(p,this.last)>refillDist)this.fill(p);
    this.crowd.update(this.people);
  }
}

