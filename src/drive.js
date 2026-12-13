import {flyCharacter,flyingBoom,setFlying} from './freeflight.js';
import {carCockpit} from './cockpit.js';
import {beachSlope} from './prado.js';
import {GRAVITY,jumpVelocity,vehicleSides,stepOnVehicle} from './platforms.js';
import {onSteps,stairHeading,HILL_ANGLE} from './hills.js';
import * as T from 'three';
import {Vehicle,MODELS,PAINTS,gentleRide} from './vehicles.js';
import {cycleDynamics,rideCycle,dismountCycle} from './cycles.js';
import {canExitFlight,flightSurface,flightCamera,findLanding,moveHelicopter} from './flight.js';
import {Walker} from './actors.js';
import {mix,mod,clamp,smoothstep,TAU,DEG,angDif,angDamp,damp,approach,rng,distance,dist2,heading,nearest,dSegment2} from './math.js';
import {disposeObject} from './geometry.js';

export const HOME={x:-383,z:-23.5,a:1.425};
export const HOME_CAR={x:-380.22,z:-20.58,a:1.257};

// Bench-local X runs along the slats; +Z points away from the backrest.
function pushBenches(benches,p,feet){
  for(const b of benches){
    if(feet>b.y+1.04||feet<b.y-1.75)continue;
    const dx=p.x-b.x,dz=p.z-b.z;
    const u=dx*b.c+dz*b.s,v=dz*b.c-dx*b.s;
    const side=.97+.307-Math.abs(u),end=.31+.307-Math.abs(v);
    if(side<=0||end<=0)continue;
    if(side<end){
      const shift=u<0?-side:side;
      p.x+=b.c*shift;p.z+=b.s*shift;
    }else{
      const shift=v<0?-end:end;
      p.x-=b.s*shift;p.z+=b.c*shift;
    }
  }
}

export function carOutline(car,x=car.x,z=car.z,a=car.a){
  const r=car.spec.w*.487;
  let l=car.spec.len*.5-r,dx=Math.sin(a)*l,dz=-Math.cos(a)*l;
  return {x:x-dx,z:z-dz,X:x+dx,Z:z+dz,r};
}
function impacts(w,car,x,z,a,obstacles,check=false,layer=null) {
  let obj=carOutline(car,x,z,a),r=obj.r;
  let offsetX=0,offsetZ=0,hit=null;
  for(let f of car.spec.bus?[.5,.25,.75,0,1]:[.5,0,1]){
    let cx=mix(obj.x,obj.X,f),cz=mix(obj.z,obj.Z,f);
    let p={x:cx+offsetX,z:cz+offsetZ};
    if(!(layer&&Math.abs(layer.delta)>1.05)&&w.pushOut(p,r,0,check)){
      if(check)return true;
      hit=w;
    }
    for(let v of obstacles){
      if(v===car||!v.root?.visible||dist2(v.x,v.z,p.x,p.z)>24||Math.abs((layer?.y??car.y)-v.y)>2.58)continue;
      let c=carOutline(v);
      let q=nearest(p.x,p.z,c.x,c.z,c.X,c.Z);
      let dx=p.x-q.x,dz=p.z-q.z;
      let d=Math.hypot(dx,dz);
      if(d<r+c.r){
        if(check)return true;
        const t=(r+c.r+.02)/(d||.001);
        p.x=q.x+dx*t;p.z=q.z+dz*t;
        hit=v;
      }
    }
    offsetX=p.x-cx;offsetZ=p.z-cz;
  }
  if(check)return false;
  return {x:x+offsetX,z:z+offsetZ,hit,depth:Math.hypot(offsetX,offsetZ)};
}
export function fits(w,spec,x,z,a,vehicles=[]){
  if(spec.flight)return flightSurface(w,x,z,a,vehicles).landable;
  return !onSteps(x,z,2)&&!impacts(w,{spec},x,z,a,vehicles,true)&&!w.water(x,z);
}
export function findParking(w,pos,spec=MODELS[0],vehicles=[],offRoad=false,clearView=false) {
  if(spec.flight)return findLanding(w,pos,vehicles);
  // A cycle or scooter can be picked up on a footway. Keep its narrow
  // wheelbase close to the rider at both ends of a trip.
  if(gentleRide(spec)&&!w.infra.openCut(pos.x,pos.z)){
    const a=pos.a??0;
    for(const d of [2.28,3.54,4.38])for(const offset of [1.32,-1.32,2.26,-2.26,.621,-.621]){
      const x=pos.x+d*Math.sin(a+offset),z=pos.z-d*Math.cos(a+offset);
      if(!w.infra.openCut(x,z)&&fits(w,spec,x,z,a,vehicles)&&w.clearance(pos.x,pos.z,x,z,1.08)>.982){
        return {x,z,a};
      }
    }
  }
  for(let radius of [35,111,270,720]){
    let spots=[];
    for(let s of w.segments.query(pos.x,pos.z,radius)){
      let road=s.road;
      if((!offRoad&&!s.a?.carLink)||road.underground||road.kind>(offRoad?6:5)||road.kind===0||road.width<2.8)continue;
      let q=nearest(pos.x,pos.z,s.ax,s.az,s.bx,s.bz);
      if(distance(q,pos)>radius)continue;
      const penalty=road.track?14:road.kind===5?9:road.kind===6?8:road.flags&4?34:0;
      let a=s.dir;
      if(!(road.flags&1)&&pos.a!==undefined&&Math.abs(angDif(a,pos.a))>Math.PI/2)a+=Math.PI;
      const samples=clearView?[0,-4.75,4.75,-8.25,8.25]:[0];
      for(let length of samples)for(let d of [Math.min(road.width*.32,(road.width-spec.w)*.5),0]){
        const t=q.t+length/s.len;
        if(t<0||t>1)continue;
        let x=mix(s.ax,s.bx,t)+Math.cos(a)*d,z=mix(s.az,s.bz,t)+Math.sin(a)*d;
        let delta=distance({x,z},pos);
        const dir=pos.a===undefined?0:Math.abs(angDif(a,pos.a));
        let cost=Math.abs(delta-3.8)+dir*1.6+penalty+(d===0?2:0)+(s.len<6?1:0);
        if(clearView){
          // Leave a through lane for buses at the public stops. A parked
          // car in front of the doors can otherwise block every departure.
          for(const q of w.loadingZones||[]){
            const u=x-q.x,v=z-q.z;
            if(Math.abs(u)>21||Math.abs(v)>21)continue;
            const along=u*Math.sin(q.a)-v*Math.cos(q.a);
            const across=u*Math.cos(q.a)+v*Math.sin(q.a);
            if(Math.abs(across)<2.45&&along>-11&&along<20)cost+=42;
          }
          const forward=(x-pos.x)*Math.sin(pos.a)-(z-pos.z)*Math.cos(pos.a);
          const side=Math.abs((x-pos.x)*Math.cos(pos.a)+(z-pos.z)*Math.sin(pos.a));
          const extent=Math.abs(Math.sin(a-pos.a))*spec.len*.5+spec.w*.51;
          cost+=Math.max(0,Math.min(5,Math.max(0,forward)*.39)+extent+1.18-side)*5.1+(delta<2.97?14:0);
          if(forward<0&&forward>-8.6&&side<extent+.9)cost+=31;
        }
        spots.push({x,z,a,cost});
      }
    }
    spots.sort((a,b)=>a.cost-b.cost);
    for(let p of spots){
      if(fits(w,spec,p.x,p.z,p.a,vehicles))return p;
    }
  }
  return {...w.openAt(pos.x,pos.z,2.4),a:pos.a??0};
}

function carDynamics(car,input,dt){
  const spec=car.spec,brake=input.back>0&&car.speed>.7,handbrake=input.brake>0;
  let turn=input.turn,drive=input.forward-input.back;
  let speed=car.speed;
  car.steer=approach(car.steer,turn,dt*((turn===0||Math.sign(turn)!==Math.sign(car.steer))?6.7:4.7));
  if(spec.bus){
    // Electric minibus with a longer wheelbase, low-speed steering and a
    // door interlock. Setting off closes the doors before applying torque.
    if(car.boardTime>0||car.doorsOpen||car.doorProgress>.02){
      if(drive>0&&!(car.boardTime>0))car.doorsOpen=false;
      return {a:car.a,speed:0,steer:car.steer,slide:0,braking:true};
    }
    const stopping=handbrake||drive*speed<-.02;
    speed=stopping?approach(speed,0,dt*(handbrake?10.3:8.9)):drive?
      clamp(speed+drive*spec.accel*dt*(1-.397*Math.abs(speed)/spec.top),-5.22,spec.top):
      approach(speed,0,dt*(1.34+.007*speed*speed));
    const rate=clamp(speed*Math.tan(car.steer*.66)/(spec.front+spec.rear),-1.157,1.157);
    return {speed,a:car.a+rate*dt,steer:car.steer,slide:0,braking:stopping};
  }
  if(drive!==0){
    if(speed*drive<-.05)speed=approach(speed,0,dt*19.7);
    else {
      const rate=drive>0?spec.accel:spec.accel*.765;
      const max=drive>0?spec.top:13;
      speed+=dt*(drive*rate*(1-.46*Math.min(Math.abs(speed)/max,1)));
      speed=clamp(speed,-13.1,spec.top);
    }
  }else speed=approach(speed,0,(1.93+speed*speed*.0021)*dt);
  if(handbrake)speed=approach(speed,0,dt*10.86);
  if(car.offroad&&Math.abs(speed)>12)speed=approach(speed,0,dt*12.7);
  const rotate=car.steer*Math.sign(speed)*Math.min(1.95,Math.abs(speed)*.247)/(1+Math.abs(speed)*.017)*(handbrake?1.55:1);
  let a=car.a+rotate*dt;
  car.slide=damp(car.slide,rotate*clamp(Math.abs(speed)/33,0,1)*(handbrake?.51:.122),handbrake?3.7:spec.grip,dt);
  return {a,speed,steer:car.steer,slide:car.slide,braking:brake||handbrake};
}
export function moveCar(w,car,input,nearby,dt,callbacks={}){
  const spec=car.spec;
  if(spec.flight)return moveHelicopter(w,car,input,nearby,dt,callbacks);
  const state=spec.bike?cycleDynamics(car,input,dt):carDynamics(car,input,dt);
  car.steer=state.steer;car.slide=state.slide;
  let {a,speed}=state;
  if(car.reserve)speed=clamp(speed,-3.48,Math.min(7.5,spec.top*.54));
  let dx=Math.sin(a-car.slide),dz=-Math.cos(a-car.slide);
  const travel=speed*dt,x=car.x+dx*travel,z=car.z+dz*travel;
  if(car.level===undefined)car.level=w.infra.spawn(car.x,car.z);
  const roadLayer=w.infra.move(car,x,z,spec.w*.49,gentleRide(spec)?undefined:a);
  const sx=roadLayer.x,sz=roadLayer.z;
  let res=impacts(w,car,sx,sz,a,nearby,false,roadLayer);
  if(roadLayer.wall){
    const pressure=clamp(Math.hypot(sx-x,sz-z)/Math.max(.06,Math.abs(travel)),0,1);
    speed*=1-pressure*.218;
    if(pressure>.571&&Math.abs(speed)>6)callbacks.bump?.(pressure*Math.abs(speed));
  }
  if(res.hit) {
    // Constrain the normal impulse, retaining motion tangential to a wall.
    const impact=clamp((res.depth/Math.max(.0001,Math.abs(travel))),0,1);
    const movingIntoWall=(res.x-x)*dx*Math.sign(speed)+(res.z-z)*dz*Math.sign(speed)<0;
    if(movingIntoWall){
      if(Math.abs(speed)*impact>2.65)callbacks.bump?.(Math.abs(speed)*impact);
      speed*=1-.96*impact;
      if(impact>.75&&Math.abs(travel)>.14)speed=-Math.sign(travel)*1.44;
    }
    if(res.hit!==w&&res.hit.traffic)res.hit.wait=1.5;
    if(res.depth>.43||impacts(w,car,res.x,res.z,a,nearby,true,roadLayer)){
      res=impacts(w,car,sx,sz,car.a,nearby,false,roadLayer);
      a=car.a;
      if(res.depth>.36||impacts(w,car,res.x,res.z,a,nearby,true,roadLayer)){
        res={x:car.x,z:car.z};speed=0;
      }
    }
  }
  if(roadLayer.level===null&&(w.water(res.x,res.z)||onSteps(res.x,res.z,1.3))){
    res={x:car.x,z:car.z};
    speed=-Math.sign(speed)*.54;
  }
  w.keepInBounds(res,2.5);
  car.mileage+=Math.hypot(car.x-res.x,car.z-res.z);
  car.x=res.x;car.z=res.z;car.a=a;car.speed=speed;car.braking=state.braking;
  car.level=roadLayer.level;
  car.y=w.floor(car.x,car.z,car.level);
  car.testTimer=(car.testTimer||0)-dt;
  if(car.testTimer<=0){
    const road=w.nearestRoad(car.x,car.z,{limit:12,maxKind:6});
    car.offroad=car.level===null&&(!road||road.dist>road.road.width*.5+3.33);
    car.testTimer=.18;
  }
}
export function disposeVehicle(v) {
  v.root.traverse(m=>{if(m.isMesh&&m.material.isMeshBasicMaterial)m.material.dispose()});
  disposeObject(v.root);
}
export class Driver {
  constructor(scene,w,mat,camera,events,appearance) {
    this.scene=scene;this.w=w;this.mat=mat;this.camera=camera;this.events=events;
    this.walker=new Walker(mat.main,true,8,appearance);scene.add(this.walker.root);
    this.p={...HOME,y:w.floor(HOME.x,HOME.z),level:null,v:0};
    this.flying=false;this.home=HOME;this.runSpeed=1;
    this.driving=false;this.car=null;this.external=[];
    this.vx=0;this.vz=0;this.vy=0;this.jump=0;this.ride=null;this.walked=0;this.driven=0;
    this.yaw=HOME.a;this.pitch=.012;this.mode=0;this.zoom=1;
    this.swing=0;this.moveDelay=0;this.step=0;this.camD=5.1;this.camRise=2.16;this.collisionD=1;
    this.support=null;this.contact=null;this.swimming=false;this.wading=false;
    this.spawn(0,PAINTS[0].color,HOME_CAR,false);
    this.foot(0,{},0);
    this.updateCamera(0,{},true);
  }
  get position(){return this.driving?this.car:this.p}
  get nearbyBench(){
    if(this.driving||this.ride||this.flying||this.swimming||this.wading||this.support||this.jump||this.vy||this.seated)return null;
    const p=this.p;
    let best=null,range=1.45**2;
    for(const b of this.w.benches||[]){
      if(Math.abs(p.y-b.y)>.48)continue;
      const dx=p.x-b.x,dz=p.z-b.z;
      const u=dx*b.c+dz*b.s,v=dz*b.c-dx*b.s;
      const offset=clamp(u,-.67,.67),d=(u-offset)**2+v*v;
      if(d>=range)continue;
      range=d;
      best={x:b.x+b.c*offset-b.s*.055,y:b.y,z:b.z+b.s*offset+b.c*.055,a:Math.atan2(-b.s,-b.c)};
    }
    return best;
  }
  sit(){
    const seat=this.nearbyBench;
    if(!seat)return false;
    this.vx=this.vz=this.p.v=0;
    this.seated={...this.p};
    this.seatReady=false;
    Object.assign(this.p,seat);
    this.walker.place(seat.x,seat.y,seat.z,seat.a);
    this.walker.sit(0);
    if(this.mode===1)this.yaw=seat.a;
    return true;
  }
  stand(){
    if(!this.seated)return;
    const p=this.p;
    Object.assign(p,this.seated);
    this.seated=null;
    this.walker.place(p.x,p.y+.024,p.z,p.a);
    this.walker.pose(0,0);
  }
  get nearby(){
    if(this.driving||this.ride||this.flying)return null;
    let min=5.35,found=null;
    for(let v of [this.car,...this.external]){
      if(!v.root.visible||Math.abs(v.speed)>2||Math.abs(v.y-this.p.y)>2.86)continue;
      let d=distance(v,this.p);
      if(d<min){min=d;found=v}
    }
    return found;
  }
  spawn(model,color,pos=null,driveNow=false){
    this.stand();
    if(this.flying)setFlying(this,false);
    dismountCycle(this.walker);
    if(this.car)disposeVehicle(this.car);
    this.driving=false;
    let c=this.car=new Vehicle(this.mat.vehicle||this.mat.main,model,color);
    if(!pos)pos=findParking(this.w,this.p,c.spec,this.external,true);
    c.set(pos.x,pos.z,pos.a,this.w,pos.level,pos.altitude??pos.y);this.scene.add(c.root);
    if(driveNow)this.enter(c);
    return c;
  }
  enter(v=this.nearby){
    if(!v||this.ride)return false;
    this.stand();
    if(this.flying)setFlying(this,false);
    if(v!==this.car){
      const old=this.car;
      if(this.events.exchangeCar){
        this.events.exchangeCar(v,old);
        this.car=null;
      }
      this.spawn(v.model,v.color,{x:v.x,z:v.z,a:v.a,level:v.level,y:v.y});
    }
    this.support=null;this.contact=null;this.swimming=this.wading=false;this.walker.shadow.visible=true;
    this.driving=true;this.walker.root.visible=!!this.car.spec.bike;
    if(this.mode===3&&this.car.spec.kind)this.mode=0;
    this.car.ridden=this.car.occupied=true;
    if(this.car.spec.bike){this.car.pose(this.w,1);rideCycle(this.car,this.walker,0)}
    this.vx=0;this.vz=0;this.jump=0;this.vy=0;this.moveDelay=0;
    this.yaw=this.car.a;this.pitch=this.mode===1?(this.car.spec.bike||this.car.spec.bus?-.235:this.car.spec.flight?-.029:0):this.car.spec.flight?-.24:this.car.spec.bike?-.133:-.139;
    this.updateCamera(0,{},true);
    this.events.car?.(true,this.car);
    return true;
  }
  exit(silent=false) {
    if(!this.driving)return;
    const c=this.car;
    if(c.spec.flight&&!silent&&!canExitFlight(c)){
      this.events.toast?.('helicopter','Land before getting out','Hold Space to descend onto a clear, level surface.');
      return false;
    }
    let slot;
    for(let shift of [0,-1.7,1.87,-3.22,3.22]) {
      for(let side of [-1,1]){
        const d=(c.spec.w*.5+.71)*side;
        let x=c.x+Math.cos(c.a)*d+Math.sin(c.a)*shift,z=c.z+Math.sin(c.a)*d-Math.cos(c.a)*shift;
        const zone=c.level===null?null:this.w.infra.pick(x,z,c.level);
        if(c.level!==null&&(!zone||zone.dist>zone.width-.28))continue;
        if((zone&&Math.abs(zone.delta)>1.1||!this.w.blocked(x,z,.38)&&!this.w.water(x,z))&&!this.intersectsCar(x,z,.31)){
          slot={x,z};break;
        }
      }
      if(slot)break;
    }
    if(!slot)slot=this.w.openAt(c.x+3*Math.cos(c.a),c.z+3*Math.sin(c.a),.4);
    this.driving=false;
    if(c.spec.bus&&c.driver)c.driver.visible=false;
    if(this.mode===3)this.mode=0;
    dismountCycle(this.walker);
    c.speed=c.steer=c.slide=0;c.occupied=c.ridden=c.pedalling=c.sprinting=false;
    c.pose(this.w,1);
    this.p={...slot,a:c.a,y:this.w.floor(slot.x,slot.z,c.level),level:c.level,v:0};
    this.walker.root.visible=true;this.walker.place(this.p.x,this.p.y,this.p.z,this.p.a);
    this.yaw=c.a;this.pitch=-.044;
    this.updateCamera(0,{},true);
    if(!silent)this.events.car?.(false,this.car);
    return true;
  }
  intersectsCar(x,z,r=.32) {
    for(let v of [this.car,...this.external]){
      if(!v.root.visible||dist2(x,z,v.x,v.z)>24)continue;
      let c=carOutline(v);
      if(dSegment2(x,z,c.x,c.z,c.X,c.Z)<(r+c.r)**2)return true;
    }
    return false;
  }
  travel(x,z,a,withCar=true,level) {
    this.stand();
    this.flying=false;
    this.support=null;this.contact=null;this.swimming=this.wading=false;this.walker.shadow.visible=true;
    if(this.driving)this.exit(true);
    const lane=this.w.infra.spawn(x,z,level);
    let pos=lane!==null?{x,z}:this.w.openAt(x,z,.5);
    this.p={...pos,a,y:this.w.floor(pos.x,pos.z,lane),level:lane,v:0};
    this.vx=this.vz=this.jump=this.vy=0;
    this.walker.place(pos.x,this.p.y,pos.z,a);
    this.yaw=a;this.pitch=.008;this.mode=0;this.zoom=1;
    if(withCar){
      let slot=findParking(this.w,this.p,this.car.spec,this.external,false,true);
      if(distance(this.p,slot)<1.9){
        slot=findParking(this.w,{x:x+Math.cos(a)*4.7,z:z+Math.sin(a)*4.7,a},this.car.spec,this.external);
      }
      this.car.set(slot.x,slot.z,slot.a,this.w,slot.level,slot.y);
    }
    this.updateCamera(0,{},true);
  }
  recover(){
    if(this.flying)setFlying(this,false);
    let p=this.position;
    const path=this.w.infra.routes[p.level];
    const q=path&&!path.walk&&this.w.infra.pick(p.x,p.z,p.level,.32,true);
    if(q&&!this.car.spec.flight){
      const back=!(q.s.a.road.flags&1)&&Math.cos(p.a-q.dir)<0;
      this.car.set(q.x,q.z,q.dir+(back?Math.PI:0),this.w,q.route.id);
    }else{
      const slot=findParking(this.w,p,this.car.spec,this.external,true);
      this.car.set(slot.x,slot.z,slot.a,this.w);
    }
    if(!this.driving)this.enter(this.car);
    this.pitch=this.car.spec.flight?-.24:-.12;this.yaw=this.car.a;this.moveDelay=0;
    this.updateCamera(0,{},true);
  }
  look(dx,dy){
    this.yaw+=dx;this.pitch=clamp(this.pitch-dy,this.mode===1?-.98:-.73,.91);
    this.moveDelay=2.4;
  }
  cycleCamera(){
    const car=this.driving&&!this.car.spec.kind;
    this.mode=(this.mode+1)%(car?4:3);
    this.pitch=this.mode===3?-.034:this.mode===1?(this.driving&&(this.car.spec.bike||this.car.spec.bus)?-.235:0):this.driving?this.car.spec.flight?(this.mode===2?-.37:-.24):-.14:-.05;
    this.collisionD=1;
    this.updateCamera(0,{},true);
  }
  foot(dt,input,angle){
    const p=this.p,w=this.w;
    const up=(input.forward||0)-(input.back||0),right=input.turn||0;
    if(this.seated){
      // Let the player release the movement key used to approach the seat.
      const moving=Math.hypot(up,right)>=.15;
      if(!moving)this.seatReady=true;
      if(!input.jump&&(!moving||!this.seatReady)){this.walker.sit(dt);return}
      this.stand();
    }
    let speed=(input.sprint?6.98*(this.runSpeed||1)*(this.energy?1.15:1):2.73)*Math.min(1,Math.hypot(up,right));
    if(this.swimming)speed=Math.min(speed,input.sprint?3.29:1.955);
    if(this.wading)speed=Math.min(speed,2.1);
    let a=angle+Math.atan2(right,up);
    const guided=Math.abs(right)<.28&&Math.abs(up)>.3?stairHeading(p,a):null;
    if(guided!==null){
      a=guided;
      const facingUp=Math.cos(angle-HILL_ANGLE)>0;
      this.pitch=damp(this.pitch,facingUp?.115:-.397,5.9,dt);
    }
    const air=this.jump>.01||this.vy!==0;
    // A jump carries the speed it left the ground with. In particular a
    // moving roof must not brake the arc when the stick is released.
    if(air&&speed<.1){
      // coast
    }else{
      const rate=guided!==null?35:air?2.65:speed>0?13.5:18;
      // In the air the input steers relative to the platform's speed, so a
      // jump from a moving roof keeps pace with it while still allowing a
      // deliberate step in any direction.
      const baseX=air?this.airVx||0:0,baseZ=air?this.airVz||0:0;
      this.vx=damp(this.vx,baseX+Math.sin(a)*speed,rate,dt);
      this.vz=damp(this.vz,baseZ-Math.cos(a)*speed,rate,dt);
    }
    if(speed>.1)p.a=angDamp(p.a,a,15.8,dt);
    if(input.jump&&!air&&!this.swimming){
      this.vy=jumpVelocity(this,a,speed);
      const ride=this.support?this.support.speed||0:0;
      this.airVx=this.support?Math.sin(this.support.a)*ride:0;
      this.airVz=this.support?-Math.cos(this.support.a)*ride:0;
      this.vx+=this.airVx;this.vz+=this.airVz;
      this.events.jump?.();
    }
    const previous=p.y+this.jump,feet=previous+dt*(this.vy-.5*GRAVITY*dt);
    this.vy-=GRAVITY*dt;
    let beforeX=p.x,beforeZ=p.z;
    let next={x:p.x+this.vx*dt,z:p.z+this.vz*dt};
    vehicleSides(this,next,feet,previous);
    const layer=this.swimming||this.wading?null:w.infra.move(p,next.x,next.z,.308);
    if(layer){next.x=layer.x;next.z=layer.z}
    if(!layer||layer.level===null||Math.abs(layer.delta)<1.02)w.pushOut(next,.307,Math.max(0,feet-w.floor(next.x,next.z,layer?.level??null)));
    if(w.benches)pushBenches(w.benches,next,feet);
    w.keepInBounds(next);
    const water=layer?.q?false:w.water(next.x,next.z),body=w.hydro.swimmable(next.x,next.z);
    const enterWater=body&&(water||this.swimming||this.wading);
    if(!water||enterWater){
      p.x=next.x;p.z=next.z;
      p.level=layer?.level??null;
    }
    if(enterWater){
      const y=w.hydro.level(body,p.x,p.z);
      const shallow=body.kind===4||body.kind===3&&p.x>-3378&&p.x<-3254&&p.z<-4845&&beachSlope(p.x,p.z)>-2.37;
      if(feet<=y+.059&&this.vy<=0||this.swimming||this.wading||dt===0){
        const fresh=!this.swimming&&!this.wading;
        if(fresh)this.events.cue?.('splash');
        this.swimming=!shallow;this.wading=shallow;
        this.jump=0;this.vy=0;this.contact=this.support=null;
        const target=y-(shallow?.372:1.244);
        p.y=dt===0?target:damp(Math.max(target-.24,Math.min(p.y,y+.18)),target,14,dt);
        const moved=Math.hypot(p.x-beforeX,p.z-beforeZ);
        p.v=dt>0?moved/dt:0;
        this.walked+=moved;this.step+=moved;
        if(this.step>1.543){this.step=0;this.events.cue?.('stroke')}
        this.walker.place(p.x,p.y,p.z,p.a);
        if(this.walker.shadow)this.walker.shadow.visible=false;
        if(shallow)this.walker.pose(dt,p.v,false,0);
        else this.walker.swim?.(dt,p.v);
        return;
      }
    }
    const leaving=this.swimming||this.wading;
    if(leaving){this.swimming=this.wading=false;this.vy=0;this.events.cue?.('stroke')}
    if(this.walker.shadow)this.walker.shadow.visible=true;
    const floor=enterWater?w.hydro.level(body,p.x,p.z):w.floor(p.x,p.z,p.level);
    const rise=floor-p.y;
    if(Math.abs(rise)>.56+this.jump&&dt>0&&onSteps(beforeX,beforeZ,1)){
      p.x=beforeX;p.z=beforeZ;
      // Slide parallel to a parapet instead of freezing on diagonal input.
      let c=Math.cos(HILL_ANGLE),s=Math.sin(HILL_ANGLE);
      let du=(next.x-p.x)*c+(next.z-p.z)*s,X=p.x+c*du,Z=p.z+s*du;
      if(Math.abs(w.floor(X,Z)-p.y)<.56){p.x=X;p.z=Z}
    }
    const base=enterWater?floor:w.floor(p.x,p.z,p.level);
    if(enterWater){
      p.y=base;this.jump=Math.max(0,feet-base);this.support=null;this.contact=null;
    }else{
      stepOnVehicle(this,base,feet,previous,air&&!leaving);
      if(layer?.q?.s.bore){
        const max=(layer.q.route.walk?2.54:4.513)-1.86;
        if(this.jump>max){this.jump=max;this.vy=Math.min(this.vy,0)}
      }
    }
    const moved=Math.hypot(p.x-beforeX,p.z-beforeZ);
    p.v=dt>0?moved/dt:0;
    this.walked+=moved;this.step+=moved;
    if(this.step>(p.v>4?1.74:.86)&&!air){this.step=0;this.events.step?.(p.v)}
    this.walker.place(p.x,p.y+.024,p.z,p.a);
    this.walker.pose(dt,Math.min(p.v,7.5),this.jump>.047||this.vy>1,this.jump);
  }
  update(dt,input) {
    this.moveDelay-=dt;
    if(!this.driving&&input.pan)this.look(input.pan*dt*2.35,0);
    if(this.driving&&input.pan)this.look(input.pan*dt*2.15,0);
    if(input.tilt)this.look(0,-input.tilt*dt*1.43);
    if(this.ride){
      this.walker.root.visible=false;
    }else if(this.driving){
      const {car}=this,start=car.mileage;
      if(car.spec.flight)moveHelicopter(this.w,car,input,this.external,dt,this.events);
      else{
        const n=Math.max(1,Math.ceil(dt*90));
        for(let i=0;i<n;i++)moveCar(this.w,car,input,this.external,dt/n,this.events);
      }
      this.driven+=car.mileage-start;
      car.pose(this.w,dt,car.braking);
      if(car.spec.bike)rideCycle(car,this.walker,dt);
    }else{
      if(this.flying)flyCharacter(this,dt,input);
      else{
        // Keep each boosted step short enough for door frames and car sides.
        const n=Math.max(1,Math.ceil(dt*Math.max(input.sprint?this.runSpeed*8:0,Math.hypot(this.vx,this.vz))/.29));
        for(let i=0;i<n;i++)this.foot(dt/n,i&&input.jump?{...input,jump:false}:input,this.yaw);
      }
    }
    this.updateCamera(dt,input);
  }
  updateCamera(dt,input,snap=false){
    const {camera,w}=this,p=this.position,driving=this.driving;
    const first=this.mode===1||driving&&this.mode===3,far=this.mode===2;
    const speed=Math.abs(p.speed||0);
    const motion=clamp(speed/43,0,1);
    const bike=driving&&p.spec.bike,flight=driving&&p.spec.flight;
    const bus=driving&&p.spec.bus,cockpit=bike&&first;
    if(bus&&p.driver)p.driver.visible=!first;
    // Keep fine road and kerb detail from sharing depth values at altitude.
    const near=(flight||this.flying)&&!first&&p.agl>38?1.15:.065;
    if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
    if(this.walker.torso){
      this.walker.head.visible=this.walker.torso.visible=!cockpit;
      for(const {upper} of this.walker.arms)upper.visible=!cockpit;
    }
    if(flight){
      this.walker.root.visible=false;
      if(this.moveDelay<0&&(speed>.41||Math.abs(p.steer)>.02)){
        this.yaw=angDamp(this.yaw,p.a,first?15:6.16,dt);
        this.pitch=damp(this.pitch,first?-.035:far?-.37:-.24,2.946,dt);
      }
      flightCamera(w,p,camera,this.yaw,this.pitch,this.mode,this.zoom,dt,snap);
      return;
    }
    if(driving&&this.moveDelay<0&&speed>.23){
      this.yaw=angDamp(this.yaw,p.a,first?16:6.8+motion*1.6,dt);
      const view=this.mode===1&&!p.spec.kind?0:
        (cockpit||bus&&first?-.235:first?-.026:far?-.235:bus?-.185:bike?-.133:-.146)+p.root.rotation.x*.74;
      this.pitch=damp(this.pitch,view,3.5,dt);
    }
    if(!this.car.spec.kind&&carCockpit(this.car,driving&&this.mode===1,camera,this.yaw,this.pitch,dt,snap,w,this.external)){
      this.walker.root.visible=false;return;
    }
    const base=cockpit?77:bus&&first?75:driving?64:60;
    const fov=clamp(base+motion*7+(camera.aspect<1?(1-camera.aspect)*29:0)+(camera.aspect>2?1:0),52,85);
    if(Math.abs(fov-camera.fov)>.025){camera.fov=fov;camera.updateProjectionMatrix()}
    const drop=this.seated?.34:0;
    let y=p.y+(driving?1.18:1.30+this.jump*.75-drop),aim=this.yaw;
    let co=Math.cos(aim),si=Math.sin(aim);
    this.walker.root.visible=!this.ride&&(bike||!driving&&!first);
    if(cockpit){
      // A wide, slightly rearward eye point keeps the grips and instrument
      // display in view. The arm joints still follow the steering assembly.
      const offset=p.spec.kind==='motorcycle'?.288:p.spec.kind==='scooter'?.403:.362;
      camera.position.set(0,p.spec.eyeY-.058,p.spec.eyeZ+offset);
      p.body.localToWorld(camera.position);
    }else if(bus&&first){
      camera.position.fromArray(p.spec.eye);p.body.localToWorld(camera.position);
    }else if(first){
      const m=driving?p.spec.len*.45:.085;
      const a=driving?p.a:aim;
      camera.position.set(p.x+m*Math.sin(a),p.y+(driving?p.spec.hood+.49:1.693+this.jump-drop),p.z-m*Math.cos(a));
    }else{
      let d=(bus?(far?13.12:9.32)+motion*1.1:bike?(far?8.21:4.29)+motion*1.29:driving?(far?10.45:7.02)+motion*1.54:far?7.53:5.09)*this.zoom;
      const up=bus?(far?5.837:4.12):bike?(far?3.51:2.26)+motion*.538:driving?(far?4.29:2.97)+motion*.41:(far?2.95:2.17+this.jump*.65)-drop;
      const orbit=Math.cos(this.pitch);
      d*=orbit;
      const free=this.flying?flyingBoom(this,d,p.x-si*d,p.z+co*d,p.y+up-Math.sin(this.pitch)*d):
        w.infra.camera(p,p.x-si*d,p.z+co*d,driving?1.37:1.15);
      this.collisionD=free<this.collisionD||snap?free:damp(this.collisionD,free,7.35,dt);
      const D=Math.max(.31,this.collisionD*d);
      const x=p.x-si*D,z=p.z+co*D;
      const want=mix(y,p.y+up-Math.sin(this.pitch-(driving?-.146:far?-.05:.009))*d,this.collisionD);
      const road=Number.isInteger(p.level)&&w.infra.pick(x,z,p.level,.45,true);
      const ground=road?road.y:this.swimming?w.hydro.surface(x,z,w.floor(x,z,null)):w.floor(x,z,null);
      const roof=road?w.infra.tunnelLimit(road):Infinity;
      let ceiling=this.flying?Infinity:Math.min(roof,w.infra.ceiling(x,z,p.level,ground));
      if(this.swimming||this.wading){
        ceiling=Math.min(ceiling,w.infra.ceiling(p.x,p.z,null,p.y),w.infra.ceiling(x,z,null,ground-.75));
      }
      // When the boom folds against a side wall, clear the bodywork even
      // for high-roof vans and buses. Limit the lift to the near end.
      const tucked=driving&&!bike&&D<p.spec.len*.58+.3;
      const high=Math.min(ceiling,tucked?Math.max(want,p.y+p.spec.roof+.36):want);
      this.camRise=clamp(snap||this.flying?high:damp(this.camRise,high,driving?13:19,dt),ground+.43,ceiling);
      if(tucked)this.camRise=Math.min(ceiling,Math.max(this.camRise,p.y+p.spec.roof+.25));
      camera.position.set(x,this.camRise,z);
      if((!driving||bike)&&D<.78)this.walker.root.visible=false;
    }
    let pitch=this.pitch;
    if(!first)pitch-=Math.max(0,camera.position.y-p.y-1.6)*(1-this.collisionD)*.16;
    camera.rotation.order='YXZ';
    camera.rotation.set(pitch,-aim,bike?p.roll*(first?.38:.067):driving?-.012*p.steer*motion:0);
  }
}
