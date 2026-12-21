import {floorNo,local as novaLocal,onRun,nearNova,A as novaAngle} from '../world/sites/nova.js';
import {flyCharacter,flyingBoom,finishFlight} from './freeflight.js';
import {carCockpit} from '../vehicles/cockpit/cockpit.js';
import {GARAGE,garageLevel,cameraLevel,carryOnWalk} from '../world/sites/minhocenter.js';
import {GRAVITY,jumpVelocity,vehicleSides,stepOnVehicle} from '../vehicles/platforms.js';
import {onSteps,stairHeading,HILL_ANGLE} from '../world/sites/hills.js';
import {UPPER,carryParque,nearParque,parkingAt,liftLanding,confineFall} from '../world/sites/bragaParque.js';
import {Vehicle} from '../vehicles/vehicles.js';
import {PAINTS,gentleRide} from '../vehicles/models.js';
import {cycleDynamics,rideCycle,dismountCycle} from '../vehicles/cycles.js';
import {buildingRoof,canExitFlight,flightCamera,moveHelicopter} from '../vehicles/flight.js';
import {climbPlan,stepJumpHeight,vaultLift,CLIMB_RADIUS,climbCanStart,climbKeepsTop} from './parkour.js';
import {Walker} from './actors.js';
import {mix,clamp,smoothstep,angDamp,damp,approach,distance,dist2,dSegment2} from '../core/math.js';
import {disposeObject} from '../render/geometry.js';
import {impacts,carOutline,findParking,strikeProps} from '../vehicles/placement.js';

export const HOME={x:-383,z:-23.5,a:1.425};
export const HOME_CAR={x:-380.22,z:-20.58,a:1.257};
const WALK_RADIUS=.307;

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
  a+=(car.spin||0)*dt;
  car.spin=approach(damp(car.spin||0,0,3.2,dt),0,2.8*dt);
  const knockX=car.kx||0,knockZ=car.kz||0;
  let dx=Math.sin(a-car.slide),dz=-Math.cos(a-car.slide);
  let vx=dx*speed+knockX,vz=dz*speed+knockZ;
  const travel=Math.hypot(vx,vz)*dt,x=car.x+vx*dt,z=car.z+vz*dt;
  const struck=strikeProps(w,car,Math.hypot(vx,vz),x,z,a);
  if(struck.loss<1)speed*=struck.loss;
  if(car.level===undefined)car.level=w.infra.spawn(car.x,car.z);
  const roadLayer=w.infra.move(car,x,z,spec.w*.49,gentleRide(spec)?undefined:a);
  const sx=roadLayer.x,sz=roadLayer.z;
  let res=impacts(w,car,sx,sz,a,[],false,roadLayer);
  if(roadLayer.wall){
    const pressure=clamp(Math.hypot(sx-x,sz-z)/Math.max(.06,travel),0,1);
    speed*=1-pressure*.218;
    if(pressure>.571&&Math.abs(speed)>6)callbacks.bump?.(pressure*Math.abs(speed));
  }
  if(res.hit) {
    // Constrain the normal impulse, retaining motion tangential to a wall.
    const impact=clamp((res.depth/Math.max(.0001,travel)),0,1);
    const movingIntoWall=(res.x-x)*vx+(res.z-z)*vz<0;
    if(movingIntoWall){
      if(Math.abs(speed)*impact>2.65)callbacks.bump?.(Math.abs(speed)*impact);
      speed*=1-.96*impact;
      if(impact>.75&&travel>.14)speed=-Math.sign(speed||1)*1.44;
      car.kx=knockX*(1-impact);car.kz=knockZ*(1-impact);
    }
    if(res.depth>.43||impacts(w,car,res.x,res.z,a,[],true,roadLayer)){
      res=impacts(w,car,sx,sz,car.a,[],false,roadLayer);
      a=car.a;
      if(res.depth>.36||impacts(w,car,res.x,res.z,a,[],true,roadLayer)){
        res={x:car.x,z:car.z};speed=0;car.kx=car.kz=0;
      }
    }
  }
  if(roadLayer.level===null&&(w.water(res.x,res.z)||onSteps(res.x,res.z,1.3))){
    res={x:car.x,z:car.z};
    speed=-Math.sign(speed)*.54;
  }
  w.keepInBounds(res,2.5);
  const km=Math.hypot(car.kx||0,car.kz||0);
  if(km>0){
    const nextK=approach(km*Math.exp(-1.8*dt),0,7.5*dt);
    const s=nextK/km;
    car.kx*=s;car.kz*=s;
  }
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
    this.climb=null;this.camGrace=0;this.top=null;
    this.yaw=HOME.a;this.pitch=.012;this.mode=0;this.zoom=1;
    this.swing=0;this.moveDelay=0;this.step=0;this.camD=5.1;this.camRise=2.16;this.collisionD=1;
    this.support=null;this.contact=null;this.swimming=false;this.wading=false;
    this.spawn(0,PAINTS[0].color,HOME_CAR,false);
    this.foot(0,{},0);
    this.updateCamera(0,{},true);
  }
  get position(){return this.driving?this.car:this.p}
  get nearbyLift(){
    if(this.driving||this.ride||this.flying||this.jump||this.vy||this.climb||this.seated)return;
    return liftLanding(this.w,this.p);
  }
  useLift(){
    const landing=this.nearbyLift;
    if(!landing)return false;
    this.vx=this.vz=0;
    this.yaw=landing.a;
    Object.assign(this.p,landing,{y:this.w.floor(landing.x,landing.z,landing.level),v:0});
    this.walker.place(this.p.x,this.p.y,this.p.z,this.p.a);
    this.updateCamera(0,{},true);
    return true;
  }
  get nearbyBench(){
    if(this.driving||this.ride||this.flying||this.swimming||this.wading||this.support||this.jump||this.vy||this.seated)return null;
    const p=this.p;
    let best=null,range=1.45**2;
    for(const b of this.w.benches||[]){
      if(b.checkWalls&&(p.level??null)!==b.level||Math.abs(p.y-b.y)>.48)continue;
      const dx=p.x-b.x,dz=p.z-b.z;
      const u=dx*b.c+dz*b.s,v=dz*b.c-dx*b.s;
      const offset=b.chair?0:clamp(u,-.67,.67),d=(u-offset)**2+v*v;
      if(d>=range)continue;
      if(b.checkWalls?this.w.infra.camera(p,b.x,b.z,1.3)<1:this.w.propDestroyed?.('bench',b.x,b.z))continue;
      range=d;
      best={x:b.x+b.c*offset-b.s*.055,y:b.y,z:b.z+b.s*offset+b.c*.055,a:Math.atan2(-b.s,-b.c),chair:b.chair,cinema:b.cinema};
    }
    return best;
  }
  sit(){
    const seat=this.nearbyBench;
    if(!seat)return false;
    this.climb=null;this.top=null;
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
    if(this.flying)finishFlight(this);
    dismountCycle(this.walker);
    if(this.car)disposeVehicle(this.car);
    this.driving=false;
    this.climb=null;this.camGrace=0;this.top=null;
    let c=this.car=new Vehicle(this.mat.vehicle||this.mat.main,model,color);
    if(!pos)pos=findParking(this.w,this.p,c.spec,this.external,true);
    c.set(pos.x,pos.z,pos.a,this.w,pos.level,pos.altitude??pos.y);this.scene.add(c.root);
    if(driveNow)this.enter(c);
    return c;
  }
  enter(v=this.nearby){
    if(!v||this.ride)return false;
    this.stand();
    if(this.flying)finishFlight(this);
    if(v!==this.car){
      const old=this.car;
      if(this.events.exchangeCar){
        this.events.exchangeCar(v,old);
        this.car=null;
      }
      this.spawn(v.model,v.color,{x:v.x,z:v.z,a:v.a,level:v.level,y:v.y});
    }
    this.support=null;this.contact=null;this.swimming=this.wading=false;this.walker.shadow.visible=true;
    this.climb=null;this.camGrace=0;this.top=null;
    this.driving=true;this.walker.root.visible=!!this.car.spec.bike;
    this.car.rolling=this.car.ridden=this.car.occupied=true;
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
        if(c.level===GARAGE){
          if((!parkingAt(x,z,c.level)&&garageLevel(x,z,c.level)!==GARAGE)||Math.abs(this.w.floor(x,z,c.level)-c.y)>.74||
            this.w.clearance(c.x,c.z,x,z,1,c.level)<1)continue;
        }else if(c.level!==null&&(!zone||zone.dist>zone.width-.28))continue;
        if((zone&&Math.abs(zone.delta)>1.1||!this.w.blocked(x,z,.38,0,true,c.level)&&!this.w.water(x,z))&&!this.intersectsCar(x,z,.31)){
          slot={x,z};break;
        }
      }
      if(slot)break;
    }
    if(!slot&&c.level===GARAGE&&!silent)return false;
    if(!slot)slot=this.w.openAt(c.x+3*Math.cos(c.a),c.z+3*Math.sin(c.a),.4);
    this.driving=false;
    this.climb=null;this.camGrace=0;this.top=null;
    if(c.spec.bus&&c.driver)c.driver.visible=false;
    dismountCycle(this.walker);
    c.speed=c.steer=c.slide=0;c.kx=c.kz=c.spin=0;c.occupied=c.ridden=c.pedalling=c.sprinting=false;
    c.pose(this.w,1);
    this.p={...slot,a:c.a,y:this.w.floor(slot.x,slot.z,c.level),level:c.level,v:0};
    this.walker.root.visible=true;this.walker.place(this.p.x,this.p.y,this.p.z,this.p.a);
    this.yaw=c.a;this.pitch=-.044;
    this.updateCamera(0,{},true);
    if(!silent)this.events.car?.(false,this.car);
    return true;
  }
  intersectsCar(x,z,r=.32,y=this.position.y) {
    for(let v of [this.car,...this.external]){
      if(!v.root.visible||dist2(x,z,v.x,v.z)>24||Math.abs(v.y-y)>2.86)continue;
      let c=carOutline(v);
      if(dSegment2(x,z,c.x,c.z,c.X,c.Z)<(r+c.r)**2)return true;
    }
    return false;
  }
  travel(x,z,a,withCar=true,level) {
    this.stand();
    this.flying=false;this.indoorFlight=false;this.landing=null;
    this.support=null;this.contact=null;this.swimming=this.wading=false;this.walker.shadow.visible=true;
    this.climb=null;this.camGrace=0;this.top=null;
    if(this.driving)this.exit(true);
    const lane=this.w.infra.spawn(x,z,level);
    // A valid walking position tight against furniture must survive a
    // reload. Keep the extra clearance for arrivals with a vehicle.
    const pos=lane!==null?{x,z}:this.w.openAt(x,z,withCar?.5:WALK_RADIUS);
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
    if(this.flying)finishFlight(this);
    this.climb=null;this.camGrace=0;this.top=null;
    let p=this.position;
    const path=this.w.infra.routes[p.level];
    const q=path&&!path.walk&&this.w.infra.pick(p.x,p.z,p.level,.32,true);
    if(q&&!this.car.spec.flight){
      const back=!(q.s.a.road.flags&1)&&Math.cos(p.a-q.dir)<0;
      this.car.set(q.x,q.z,q.dir+(back?Math.PI:0),this.w,q.route.id);
    }else{
      const slot=findParking(this.w,p,this.car.spec,this.external,true);
      this.car.set(slot.x,slot.z,slot.a,this.w,slot.level);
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
    this.mode=this.mode===1?0:1;
    this.pitch=this.mode===1?(this.driving&&(this.car.spec.bike||this.car.spec.bus)?-.235:0):this.driving?this.car.spec.flight?-.24:-.14:-.05;
    this.collisionD=1;
    this.updateCamera(0,{},true);
  }
  foot(dt,input,angle){
    const p=this.p,w=this.w;
    if(this.climb)return this.climbStep(dt);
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
    if(this.wading)speed=Math.min(speed,mix(2.4,1.52,smoothstep(.15,1.1,this.immersion)));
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
    if(input.jump&&climbCanStart(this.climb?1:0,air?1:0,this.swimming?1:0)){
      const plan=!this.support&&!this.top?.floors&&climbPlan(w,p.x,p.z,a,p.level,
        (x,z,y)=>this.intersectsCar(x,z,CLIMB_RADIUS,y),
        this.vx*Math.sin(a)-this.vz*Math.cos(a),this.top);
      if(plan){this.startClimb(plan,a);return this.climbStep(0)}
      const stepHeight=this.support?0:stepJumpHeight(w,p,a);
      this.vy=Math.max(jumpVelocity(this,a,speed),Math.sqrt(2*GRAVITY*stepHeight));
      if(this.wading&&w.hydro.at(p.x,p.z)?.rim)this.wading=false;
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
    if(p.level===GARAGE&&!air&&!this.support)carryOnWalk(p,next,dt);
    if(p.level!==GARAGE&&w.parque&&nearParque(p.x,p.z)&&!air&&!this.support)carryParque(p,next,dt);
    if(w.nova&&nearNova(p.x,p.z)&&!air&&!this.support){
      const [u,v]=novaLocal(p.x,p.z),q=onRun(u,v,floorNo(p.level));
      if(q&&!q.stairs){
        const d=Math.sign(v-q.v)*.62*dt;
        next.x+=d*Math.cos(novaAngle);
        next.z+=d*Math.sin(novaAngle);
      }
    }
    vehicleSides(this,next,feet,previous);
    const parque=w.parque&&nearParque(p.x,p.z);
    if(parque)confineFall(p,next,this.jump);
    const layer=this.swimming||this.wading?null:w.infra.move(p,next.x,next.z,.308);
    if(layer){next.x=layer.x;next.z=layer.z;next.level=layer.level}
    const rooftop=this.top?.floors?buildingRoof(w,next.x,next.z):null;
    const solidNext=rooftop||w.walkTop?.(next.x,next.z,layer?.level??null)||null;
    const high=Math.max(feet,previous);
    // Ignore the solid the feet are standing on or about to land on so the
    // body can cross its top edge without being pushed sideways.
    // A wader can step up onto the coping from inside the basin.
    const exitRim=this.wading?w.hydro.at(p.x,p.z)?.rim:null;
    const skipTop=this.top||exitRim||(solidNext&&high>=solidNext.y-.03?solidNext.c:null);
    // Bent knees give the soles extra clearance over low obstacles.
    const tuck=air?.36*smoothstep(0,.44,this.jump):0;
    if(!layer||layer.level===null||Math.abs(layer.delta)<1.02)w.pushOut(next,WALK_RADIUS,Math.max(0,feet+tuck-w.floor(next.x,next.z,layer?.level??null)+.002),false,true,skipTop);
    w.keepInBounds(next);
    const water=layer?.q?false:w.water(next.x,next.z),body=w.hydro.swimmable(next.x,next.z);
    const enterWater=body&&(water||this.swimming||this.wading);
    if(!water||enterWater){
      p.x=next.x;p.z=next.z;
      p.level=layer?.level??null;
    }
    if(enterWater){
      const y=w.hydro.level(body,p.x,p.z);
      if(feet<=y+.059&&this.vy<=0||this.swimming||this.wading||dt===0){
        const depth=w.hydro.depth(body,p.x,p.z);
        // Separate thresholds prevent pose flicker along the drop-off.
        const shallow=depth<(this.swimming?1.04:1.14);
        this.immersion=Math.min(1.244,depth);
        const fresh=!this.swimming&&!this.wading;
        if(fresh)this.events.cue?.('splash');
        this.swimming=!shallow;this.wading=shallow;
        this.jump=0;this.vy=0;this.contact=this.support=this.top=null;
        const target=y-this.immersion;
        p.y=dt===0?target:damp(Math.max(y-1.48,Math.min(p.y,y+.18)),target,14,dt);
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
    if(leaving){this.swimming=this.wading=false;this.vy=0;this.top=null;this.events.cue?.('stroke')}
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
      p.y=base;this.jump=Math.max(0,feet-base);this.support=null;this.contact=null;this.top=null;
    }else{
      const top=(this.top?.floors&&buildingRoof(w,p.x,p.z))||w.walkTop?.(p.x,p.z,p.level)||null;
      const near=!!top&&Math.abs(top.y-p.y)<=.56;
      const above=!!top&&Math.max(feet,previous)>=top.y-.03&&top.y>=p.y-.56;
      const solid=top&&(near||above)?top:null;
      const off=!!this.top&&!solid;
      stepOnVehicle(this,solid?Math.max(base,solid.y):base,feet,previous,(air&&!leaving)||off);
      if(this.support)this.top=null;
      else this.top=solid&&(this.jump===0||solid.c.floors)?solid.c:null;
      if(w.lower&&p.level!=null)this.jump=Math.min(this.jump,Math.max(0,w.infra.ceiling(p.x,p.z,p.level,p.y)-p.y-1.8));
      if(layer?.q?.s.bore||p.level===GARAGE||parque||floorNo(p.level)){
        const max=p.level===GARAGE||parque||floorNo(p.level)?Math.max(0,w.infra.ceiling(p.x,p.z,p.level,p.y)-p.y-1.8):
          (layer.q.route.walk?2.54:4.513)-1.86;
        if(this.jump>max){this.jump=max;this.vy=Math.min(this.vy,0)}
      }
    }
    const moved=Math.hypot(p.x-beforeX,p.z-beforeZ);
    p.v=dt>0?moved/dt:0;
    this.walked+=moved;
    this.walker.place(p.x,p.y+.024,p.z,p.a);
    this.walker.pose(dt,Math.min(p.v,7.5),this.jump>.047||this.vy>1,this.jump,this.top||this.support||enterWater?null:this);
    if(this.walker.footfall&&!air)this.events.step?.(p.v);
  }
  startClimb(plan,a){
    const fall=plan.kind==='mantle';
    this.climb={...plan,t:0,u:0,
      duration:clamp(fall ? .42+.2*plan.height+.05*plan.span : .34+.16*plan.height+.07*plan.span,fall ? .62 : .52,1.1)};
    this.camGrace=plan.height<2.05?1.6:0;
    this.climbSpeed=Math.hypot(this.vx,this.vz);
    this.p.a=a;
    this.vx=this.vz=this.vy=0;
    this.jump=0;
    this.support=this.contact=this.top=null;
    this.airVx=this.airVz=0;
    if(fall&&this.walker.shadow)this.walker.shadow.visible=false;
    this.events.jump?.();
  }
  // Follow a vault arc or climb the face of a thick solid. Ordinary steering
  // resumes as soon as the feet touch the far side or its top.
  climbStep(dt){
    const c=this.climb,p=this.p;
    if(!c)return;
    const next=Math.min(1,c.t+dt/c.duration);
    const u=smoothstep(0,1,next);
    const x=c.x+c.dx*c.span*u,z=c.z+c.dz*c.span*u;
    p.x=x;p.z=z;
    let moved;
    if(c.kind==='mantle'){
      p.y=mix(c.start,c.end.ground,smoothstep(0,.82,u));
      this.jump=0;
      this.vx=this.vz=this.vy=0;
      moved=c.span*(u-(c.u||0));
      p.v=dt>0?moved/dt:0;this.walked+=moved;
      c.t=next;c.u=u;
      this.walker.place(x,p.y+.024,z,p.a);
      this.walker.mantle?.(dt,u);
      if(c.t>=1){
        p.x=c.end.x;p.z=c.end.z;p.level=c.end.level;p.y=c.end.ground;
        p.v=0;this.jump=0;this.climb=null;this.step=0;
        this.top=climbKeepsTop(c.kind==='mantle'?1:0)?c.end.c:null;
        this.walker.place(p.x,p.y+.024,p.z,p.a);
        if(this.walker.shadow)this.walker.shadow.visible=true;
        this.events.land?.();
      }
      return;
    }
    // Keep the arc on the takeoff plane across a ledge, then let normal
    // airborne movement handle the remaining fall to the lower floor.
    p.y=c.drop?c.start:mix(c.start,c.end.ground,smoothstep(c.last/c.span,1,u));
    this.jump=vaultLift(c,u);
    this.vx=this.vz=this.vy=0;
    moved=c.span*(u-(c.u||0));
    p.v=dt>0?moved/dt:0;this.walked+=moved;
    c.t=next;c.u=u;
    this.walker.place(x,p.y+.024,z,p.a);
    this.walker.vault?.(dt,u,this.jump);
    if(c.t>=1){
      p.x=c.end.x;p.z=c.end.z;p.level=c.end.level;p.y=c.end.ground;
      p.v=0;this.jump=c.drop?c.start-p.y:0;this.climb=null;this.step=0;
      this.top=c.end.platform??null;
      const speed=Math.min(this.climbSpeed||0,6.98*(this.runSpeed||1));
      this.vx=Math.sin(p.a)*speed;this.vz=-Math.cos(p.a)*speed;
      this.walker.place(p.x,p.y+this.jump+.024,p.z,p.a);
      if(!c.drop)this.events.land?.();
    }
  }
  update(dt,input,traffic=null) {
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
        const speed=Math.abs(car.speed||0)+Math.hypot(car.kx||0,car.kz||0);
        const n=clamp(Math.ceil(dt*Math.max(90,speed*4.5)),1,12);
        const stepDt=dt/n;
        for(let i=0;i<n;i++){
          moveCar(this.w,car,input,this.external,stepDt,this.events);
          if(traffic?.activity)traffic.stepVehicles(car,stepDt);
        }
        if(traffic?.activity)traffic.poseVehicles(dt);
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
    if(this.camGrace>0)this.camGrace=Math.max(0,this.camGrace-dt);
    const first=this.mode===1;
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
        this.pitch=damp(this.pitch,first?-.035:-.24,2.946,dt);
      }
      flightCamera(w,p,camera,this.yaw,this.pitch,this.mode,this.zoom,dt,snap);
      return;
    }
    if(driving&&this.moveDelay<0&&speed>.23){
      this.yaw=angDamp(this.yaw,p.a,first?16:6.8+motion*1.6,dt);
      const view=this.mode===1&&!p.spec.kind?0:
        (cockpit||bus&&first?-.235:first?-.026:bus?-.185:bike?-.133:-.146)+p.root.rotation.x*.74;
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
      let d=(bus?9.32+motion*1.1:bike?4.29+motion*1.29:driving?7.02+motion*1.54:4.3)*this.zoom;
      const up=bus?4.12:bike?2.26+motion*.538:2.97+motion*.41;
      // Orbit the walker's chest in both zoom modes, including when the boom folds.
      const slope=Math.tan(this.pitch);
      const orbit=Math.cos(this.pitch);
      d*=orbit;
      // A climb lifts the eye point above the low wall and lands just beyond
      // it. Hold the boom at its pre-climb length briefly instead of folding
      // it in, without pushing the camera through a wall behind the player.
      const boom=this.flying||this.top?.floors?flyingBoom(this,d,p.x-si*d,p.z+co*d,y-slope*d):
        w.infra.camera(p,p.x-si*d,p.z+co*d,driving?1.37:1.15);
      const free=this.climb||this.camGrace>0?this.collisionD:boom;
      this.collisionD=free<this.collisionD||snap?free:damp(this.collisionD,free,7.35,dt);
      const D=Math.max(.31,this.collisionD*d);
      const x=p.x-si*D,z=p.z+co*D;
      const want=driving?mix(y,p.y+up-Math.sin(this.pitch+.146)*d,this.collisionD):y-slope*D;
      const road=Number.isInteger(p.level)&&w.infra.pick(x,z,p.level,.45,true);
      const level=w.minho?cameraLevel(p,x,z):p.level;
      const ground=road?road.y:this.swimming?w.hydro.surface(x,z,w.floor(x,z,null)):w.floor(x,z,w.lower||level===GARAGE||level===UPPER||floorNo(level)?level:null);
      const roof=road?w.infra.tunnelLimit(road):Infinity;
      let ceiling=this.top?.floors||this.flying&&!this.indoorFlight?Infinity:Math.min(roof,w.infra.ceiling(x,z,level,ground));
      if(this.swimming||this.wading){
        ceiling=Math.min(ceiling,w.infra.ceiling(p.x,p.z,null,p.y),w.infra.ceiling(x,z,null,ground-.75));
      }
      // When the boom folds against a side wall, clear the bodywork even
      // for high-roof vans and buses. Limit the lift to the near end.
      const tucked=driving&&!bike&&D<p.spec.len*.58+.3;
      const high=Math.min(ceiling,tucked?Math.max(want,p.y+p.spec.roof+.36):want);
      this.camRise=clamp(snap?high:damp(this.camRise,high,driving?13:this.flying?28:19,dt),ground+.43,ceiling);
      if(tucked)this.camRise=Math.min(ceiling,Math.max(this.camRise,p.y+p.spec.roof+.25));
      camera.position.set(x,this.camRise,z);
      if((!driving||bike)&&D<.78)this.walker.root.visible=false;
    }
    let pitch=this.pitch;
    if(driving&&!first)pitch-=Math.max(0,camera.position.y-p.y-1.6)*(1-this.collisionD)*.16;
    camera.rotation.order='YXZ';
    camera.rotation.set(pitch,-aim,bike?p.roll*(first?.38:.067):driving?-.012*p.steer*motion:0);
  }
}
