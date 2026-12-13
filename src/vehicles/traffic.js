import {startBus,busGoal,driveBus} from './citybus.js';
import {AIRFIELD,HELIPAD} from './flight.js';
import {cycleStands} from '../scenery/stands.js';
import {streetSignals,signalState} from '../scenery/roadpaint.js';
import {parkingBay} from '../scenery/parking.js';
import {Walker} from '../game/actors.js';
import {Crowd} from '../game/crowd.js';
import {activityFactor} from '../settings/activity.js';
import {Vehicle} from './vehicles.js';
import {fits,collideVehicles,strikeProps,vehicleMass} from './placement.js';
import {disposeVehicle} from '../game/drive.js';
import {oriented,otherEnd} from '../world/navigation.js';
import {mix,clamp,smoothstep,rng,dist2,distance,angDif,angDamp,damp,approach,heading,choose,hash} from '../core/math.js';
import {onSteps} from '../world/sites/hills.js';
import {A,xy,nearMinho,local} from '../world/sites/minhocenter.js';
import {counters,diners,passages} from '../world/sites/minhoRetail.js';

const trafficColors=[0xf1eddf,0x243b52,0x8e3540,0x1a7281,0x494e58,0xb7c0c6,0xdfb865,0x4168a7,0xa9aea2,0x6a735d,0x353942,0xf0f0ef];
const carRoad=r=>!r.track&&r.kind<=4&&r.style!==2&&r.width>2.91;
const walkRoad=r=>!r.track&&!r.underground&&r.kind>=2&&r.kind<=9&&r.kind!==5;
const driveSpeed=[18.2,12.36,9.3,7.36,4.87];
function lane(r,walking,bias=1){
  if(walking)return r.kind>=6?Math.min(r.width*.282,1.56)*bias:r.width*.5+.617;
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
    let score=2.24-angle+bonus+r()*1.477;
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
  const offset=lane(edge.road,walker,obj.bias);
  obj.target={x:obj.to.x+Math.cos(a)*offset,z:obj.to.z+Math.sin(a)*offset};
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

// Ambient agents reuse a small local pool and join the same street graph
// used by the route planner. Distant agents are recycled beyond the player.
export class Traffic{
  constructor(game){
    this.game=game;
    this.w=game.w;this.scene=game.scene;this.mat=game.mat.main;
    this.cars=[];this.people=[];
    this.r=rng(646078);
    this.driver=game.driver;
    this.impactCooldown=0;
    this.crowd=new Crowd(this.game.mat.main);
    this.scene.add(this.crowd.group);
    this.reset();
  }
  reset(){
    for(let v of [...this.people,...this.cars])v.root.visible=false;
    this.crowd.clear();
    const low=this.game.data.low;
    const compact=low&&this.game.software;
    const activity=activityFactor(this.game.data.activity);
    const base=compact?{cars:14,people:10}:low?{cars:24,people:20}:{cars:40,people:48};
    this.activity=activity;
    this.countCars=Math.round(base.cars*activity);
    this.countPeople=Math.round(base.people*activity);
    this.streetCars=Math.max(0,this.countCars-Math.min(8,Math.round(this.countCars*.28)));
    // Pedestrians are rendered as full skeletons nearby and instanced
    // silhouettes beyond the proxy distance. Low-detail profiles keep a
    // shorter ring so streaming and skinning stay within their budget.
    this.walkFar=compact?76:low?96:125;
    this.walkHide=this.walkFar+(compact?12:low?16:25);
    this.walkQuery=this.walkHide+8;
    this.proxyAt=compact?36:low?44:52;
    this.last=null;this.cooldown=0;this.impactCooldown=0;
    for(const p of this.people){
      p.far=false;p.body.pivot.visible=true;p.body.shadow.visible=true;
    }
    if(!this.activity){this.driver.external=[];return}
    const carModels=[1,2,1,1,3,2,0,1,2,1,1,2,3,1,2,1,0,1,1,2,2];
    const specialModels=[6,7,5,8,9,6,7,5];
    while(this.cars.length<this.countCars){
      const i=this.cars.length;
      const model=i<this.streetCars?carModels[i%carModels.length]:specialModels[(i-this.streetCars)%specialModels.length];
      const v=new Vehicle(this.game.mat.vehicle||this.mat,model,trafficColors[(i*5+2)%trafficColors.length],false);
      v.r=rng(1337+i*563);v.traffic=true;v.parked=i%3===0||i>=this.streetCars;
      v.root.visible=false;this.scene.add(v.root);this.cars.push(v);
    }
    while(this.people.length<this.countPeople){
      let i=this.people.length;
      const body=new Walker(this.mat,false,63371+i*323);
      const root=body.root;
      root.visible=false;this.scene.add(root);
      const person={body,root,r:rng(i*617+932)};
      person.proxyVariant=this.crowd.variant(body);
      this.people.push(person);
    }
    this.driver.external=this.cars.slice(0,this.countCars);
    const p=this.driver.position;
    if(atHome(p))this.archCrowd();
    this.fill(p,true);
  }
  archCrowd(){
    const poses=[
      [-376.39,-27.652,2.65,0],[-375.94,-26.822,-.5,0],
      [-371.63,-23.233,1.409,1.07],[-353.46,-29.137,-1.729,1.178],
      [-342.188,-29.429,1.469,.921]
    ];
    for(let i=0;i<poses.length&&i<this.people.length;i++){
      let [x,z,a,speed]=poses[i],p=this.people[i];
      Object.assign(p,{x,z,a,speed,cruise:speed,stuck:0,bias:.862,idle:0,stationary:!speed,dining:false,seen:0});
      let near=this.w.nearestRoad(x,z,{minKind:6,maxKind:6,limit:8});
      if(!near)continue;
      let s=near.segment;
      if(speed)nextLeg(p,s,Math.abs(angDif(a,s.dir))<1.6?s.a:s.b,true);
      p.body.place(x,this.w.floor(x,z)+.019,z,a);p.root.visible=true;
    }
  }
  exchange(v,old) {
    // The old car stays where it was parked, including its paint and model.
    let index=this.cars.indexOf(v);
    if(index<0)return;
    old.r=v.r;old.parked=true;old.traffic=true;old.wait=0;old.stuck=0;
    this.cars[index]=old;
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
  spawnCar(v,edges,p,initial){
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
    if(v.spec.bike&&v.spec.kind!=='motorcycle'){
      const at=this.cycleBay(v,p,initial);
      if(at){
        v.set(at.x,at.z,at.a,w);v.root.visible=true;v.stuck=0;v.wait=0;v.passive=0;
        return;
      }
    }
    if(v.parked){
      const space=parkingBay(w,p,v,[this.driver.car,...this.cars]);
      if(space&&(initial||distance(p,space)>41.5)){
        v.set(space.x,space.z,space.a,w,space.level);v.root.visible=true;
        v.stuck=0;v.wait=0;v.passive=0;v.speed=0;
        return;
      }
    }
    for(let m=0;m<18&&edges.length;m++){
      let s=choose(r,edges),road=s.road;
      if(v.parked&&(road.passage!==undefined||road.kind<2||s.len<6.7||road.width<4.27))continue;
      let from=road.flags&1||r()>.5?s.a:s.b;
      let offset=v.parked?road.width/2+(v.spec.bike?.718:.427):lane(road,false);
      let q=pathPoint(s,from,.13+r()*.735,offset);
      let d=distance(p,q);
      if(d<(initial?(v.parked?13:19):54)||d>171.5||avoidSite(q.x,q.z,true))continue;
      if(nearAny(this.cars,q.x,q.z,v.parked?7.46:12.42)||distance(q,this.driver.car)<7.96)continue;
      const crossing=w.infra.routes[road.passage];
      const layer=crossing&&w.infra.pick(q.x,q.z,road.passage);
      if(!layer){
        if(!fits(w,v.spec,q.x,q.z,q.a)||w.infra.openCut(q.x,q.z))continue;
        if(w.blocked(q.x+Math.sin(q.a)*3.558,q.z-Math.cos(q.a)*3.558,.985))continue;
      }
      v.set(q.x,q.z,q.a,w,layer?road.passage:undefined);v.root.visible=true;
      v.stuck=0;v.wait=0;v.passive=0;
      v.cruise=.75+r()*.347;
      v.speed=v.parked?0:driveSpeed[road.kind]*v.cruise*.667;
      nextLeg(v,s,from,false);
      return;
    }
  }
  spawnPerson(v,edges,p,initial){
    let r=v.r,w=this.w;
    for(let m=0;m<16&&edges.length;m++){
      let s=choose(r,edges),road=s.road,from=r()>.5?s.a:s.b;
      let bias=.15+r()*.931;
      const q=pathPoint(s,from,.067+r()*.855,lane(road,true,bias)),d=distance(p,q);
      if(d<(initial?8.6:34.1)||d>this.walkFar||avoidSite(q.x,q.z))continue;
      if(atHome(p)&&dist2(q.x,q.z,-375,-25)<17*17)continue;
      if(w.blocked(q.x,q.z,.423)||w.water(q.x,q.z)||w.infra.openCut(q.x,q.z))continue;
      if(nearAny(this.people,q.x,q.z,2.83)||nearAny(this.cars,q.x,q.z,3.8)||distance(q,this.driver.car)<3.14)continue;
      const speed=.872+r()*.74;
      Object.assign(v,{...q,level:w.infra.spawn(q.x,q.z,road.passage),speed,cruise:speed,stuck:0,bias,idle:0,stationary:false,dining:false,seen:0});
      nextLeg(v,s,from,true);
      v.proxyY=w.floor(q.x,q.z,v.level)+.018;
      this.setFar(v,distance(q,this.game.camera.position)>this.proxyAt);
      if(!v.far)v.body.place(q.x,v.proxyY,q.z,q.a);
      v.root.visible=true;return;
    }
  }
  fill(p,initial=false){
    this.last={x:p.x,z:p.z};this.cooldown=1.752;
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
      this.spawnCar(v,pool,p,initial);
    }
    const mall=this.w.minho&&nearMinho(p.x,p.z)&&distance(p,{x:2002,z:1017})<124;
    for(let j=0;j<this.countPeople;j++){
      const v=this.people[j];
      if(mall&&j<counters.length+diners.length){
        const dining=j>=counters.length,q=dining?diners[j-counters.length]:counters[j];
        const a=A+q.a+(dining?0:Math.PI);
        const [x,z]=dining?xy(q.u,q.v):xy(q.u+1.24*Math.sin(q.a)+(q.checkouts?1.26:0),q.v-1.24*Math.cos(q.a));
        if(dist2(p.x,p.z,x,z)<(this.walkFar-4)**2){
          if(!v.root.visible||!v.stationary&&distance(v,p)>32){
            Object.assign(v,{x,z,a,stationary:true,dining,level:null,speed:0,proxyY:this.w.floor(x,z)+.02});
            v.body.place(x,v.proxyY,z,a);v.root.visible=true;
            if(dining)v.body.sit(0);
          }
          continue;
        }
      }
      if(v.root.visible)continue;
      if(mall&&j%3!==0){
        this.spawnPerson(v,mallWalks,p,initial||local(p.x,p.z)[1]>0);
        if(v.root.visible)continue;
      }
      this.spawnPerson(v,initial&&j<10&&closeWalk.length?closeWalk:walking,p,initial);
    }
  }
  drive(v,p,dt){
    const w=this.w;
    const bus=v.spec.bus&&v.service;
    if(v.parked&&!bus){
      if(v.speed||v.kx||v.kz||v.spin)this.coast(v,dt);
      return;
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
      driveBus(v,w,dt,target,signalWait);
      const struck=strikeProps(w,v,Math.abs(v.speed));
      if(struck.loss<1)v.speed*=struck.loss;
      if(v.stuck>8.5&&distance(p,v)>73)v.root.visible=false;
      return;
    }
    if(!follow||v.wait>0||bend>2.79)target=0;
    let braking=target<v.speed-.45;
    v.speed=approach(v.speed,target,(braking?12.4:3.214)*dt);
    let a=angDamp(v.a,desired,6.248,dt)+(v.spin||0)*dt;
    v.spin=damp(v.spin||0,0,2.7,dt);
    let step=Math.min(d,v.speed*dt);
    let x=v.x+Math.sin(desired)*step+(v.kx||0)*dt,z=v.z-Math.cos(desired)*step+(v.kz||0)*dt;
    const layer=w.infra.move(v,x,z,v.spec.w*.49,a);
    x=layer.x;z=layer.z;
    const struck=strikeProps(w,v,Math.hypot(v.speed,v.kx||0,v.kz||0),x,z,a);
    if(struck.loss<1)v.speed*=struck.loss;
    const contact=sameFloor&&dist2(x,z,this.driver.car.x,this.driver.car.z)<4.782**2||nearPlayer&&dist2(x,z,p.x,p.z)<2.956**2;
    if(contact||nearAny(this.cars,x,z,3.91,v)||avoidSite(x,z,true)||
       !(Math.abs(layer.delta)>1.05)&&(w.blocked(x,z,v.spec.w*.48,0,true,layer.level)||
         w.blocked(x+Math.sin(a)*1.488,z-Math.cos(a)*1.488,.947,0,true,layer.level)||w.water(x,z))){
      v.speed=0;braking=true;v.kx=v.kz=0;
    }else{
      v.steer=clamp(angDif(v.a,a)*3,-1,1);
      v.x=x;v.z=z;v.a=a;v.level=layer.level;
    }
    const grip=Math.exp(-2.7*dt);
    v.kx=(v.kx||0)*grip;v.kz=(v.kz||0)*grip;
    v.pose(w,dt,braking);
    v.stuck=v.speed<.14&&!signalWait?v.stuck+dt:0;
    if(v.stuck>4.239&&distance(v,p)>36.31)v.root.visible=false;
  }
  // A parked or abandoned car can still be pushed by an impact. It slides on
  // its tyres and settles without rejoining the AI route.
  coast(v,dt){
    const w=this.w,speed=v.speed||0,kx=v.kx||0,kz=v.kz||0;
    let a=v.a+(v.spin||0)*dt;
    let x=v.x+(Math.sin(a)*speed+kx)*dt,z=v.z+(-Math.cos(a)*speed+kz)*dt;
    const layer=w.infra.move(v,x,z,v.spec.w*.49,a);
    x=layer.x;z=layer.z;
    const struck=strikeProps(w,v,Math.hypot(speed,kx,kz),x,z,a);
    if(struck.loss<1)v.speed*=struck.loss;
    if(w.blocked(x,z,v.spec.w*.48,0,true,layer.level)||w.water(x,z)){
      v.speed=0;v.kx=v.kz=0;
    }else{
      v.x=x;v.z=z;v.a=a;v.level=layer.level;
    }
    const grip=Math.exp(-3.2*dt);
    v.kx=(v.kx||0)*grip;v.kz=(v.kz||0)*grip;v.spin*=Math.exp(-2.6*dt);
    v.speed=approach(v.speed,0,dt*6.4);
    v.pose(w,dt,true);
  }
  // The player's car and the ambient cars share one mass-aware contact solver.
  // Two traffic cars involved in the same frame are resolved before the AI
  // moves again, so a heavy bus cannot teleport through a queue of light cars.
  resolveContacts(dt){
    const w=this.w,car=this.driver.car,events=this.driver.events||{};
    const active=this.cars.filter(v=>v.root.visible);
    const settle=(a,b)=>{
      const hit=collideVehicles(a,b);
      if(!hit)return;
      const light=Math.min(vehicleMass(a),vehicleMass(b));
      const strength=clamp(hit.impact*light/900+2,0,28);
      const here=this.driver.position;
      if(hit.impact>1.6&&this.impactCooldown<=0&&dist2(hit.x,hit.z,here.x,here.z)<70*70){
        this.impactCooldown=.24;
        events.bump?.(strength);
        if(hit.impact>5.5)events.cue?.('crash');
      }
      for(const v of [a,b])if(v!==car){
        v.wait=Math.max(v.wait||0,.55);
        v.pose(w,dt,true);
      }
    };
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
  }
  setFar(v,far){
    v.far=!!far;
    v.body.pivot.visible=!v.far;
    v.body.shadow.visible=!v.far;
  }
  walk(v,p,dt,t){
    const w=this.w,d=distance(v,p);
    if(d>this.walkHide){v.root.visible=false;return}
    if(!v.stationary){
      if(distance(v,v.target)<.334){
        if(!pickNext(v,true))v.idle=1.717;
        else if(v.r()<.047)v.idle=1.272+v.r()*3.88;
      }
      v.idle=Math.max(0,v.idle-dt);
      let dx=v.target.x-v.x,dz=v.target.z-v.z,dir=heading(dx,dz);
      let speed=v.idle>0?0:v.cruise;
      const avoid=(a,r)=>{
        let x=v.x-a.x,z=v.z-a.z,ds=x*x+z*z;
        if(ds>=r*r||ds<.0001)return;
        let du=Math.sin(dir),dv=-Math.cos(dir);
        if(x*du+z*dv<.038){
          let side=x*(-dv)+z*du>0?1:-1;
          dir+=side*Math.max(.27,1-Math.sqrt(ds)/r)*1.97;
          if(ds<.719)speed=0;
        }
      };
      avoid(p,2.163);
      for(let a of this.people)if(a!==v&&a.root.visible)avoid(a,1.154);
      for(let a of this.cars)if(a.root.visible)avoid(a,3.361);
      avoid(this.driver.car,3.575);
      v.a=angDamp(v.a,dir,6.343,dt);
      v.speed=damp(v.speed,speed,8,dt);
      let q={x:v.x+Math.sin(v.a)*dt*v.speed,z:v.z-Math.cos(v.a)*dt*v.speed};
      q=w.infra.move(v,q.x,q.z,.32);
      if(!(Math.abs(q.delta)>1.05))w.pushOut(q,.324);
      if(!avoidSite(q.x,q.z)&&!w.water(q.x,q.z)&&!this.driver.intersectsCar(q.x,q.z,.394)&&distance(q,p)>.721){
        v.x=q.x;v.z=q.z;v.level=q.level;
      }else v.speed=0;
      v.stuck=v.speed<.22&&v.idle<=0?v.stuck+dt:Math.max(0,v.stuck-dt*.3);
      v.seen+=dt;
      if(v.stuck>1.3||v.seen>14&&distance(v,v.target)>12){
        nextLeg(v,v.segment,v.to,true);
        v.stuck=0;v.seen=0;
      }
    }
    if(v.far){
      v.proxyY=w.floor(v.x,v.z,v.level)+.025;
    }else{
      v.body.place(v.x,w.floor(v.x,v.z,v.level)+.025,v.z,v.a);
      if(v.dining)v.body.sit(dt);
      else v.body.pose(dt,v.speed);
      if(v.stationary){
        const time=v.body.time;
        v.body.arms[1].elbow.rotation.x=.675+Math.sin(time*2.7)*.422;
        v.body.arms[1].arm.rotation.z=.174+.085*Math.cos(time*2.7);
        v.body.head.rotation.x=.087*Math.sin(time*3.553);
      }
    }
  }
  update(p,dt,t){
    if(!this.activity)return;
    this.cooldown-=dt;this.impactCooldown-=dt;
    for(let a of this.cars)if(a.root.visible){
      if(dist2(p.x,p.z,a.x,a.z)>199*199)a.root.visible=false;
      else this.drive(a,p,dt);
    }
    this.resolveContacts(dt);
    const cam=this.game.camera.position;
    for(let a of this.people)if(a.root.visible){
      const d=dist2(cam.x,cam.z,a.x,a.z);
      this.setFar(a,!a.dining&&(a.far?d>(this.proxyAt+7)**2:d>this.proxyAt**2));
      this.walk(a,p,dt,t);
    }
    if(!this.last||this.cooldown<=0||distance(p,this.last)>23)this.fill(p);
    this.crowd.update(this.people);
  }
}

