import {floorNo} from '../world/sites/nova.js';
import {credit} from '../progress/balance.js';
import {contracts,delivery} from './contracts.js';
import {settle} from './rewards.js';
import {throughRing} from './tours.js';
import {CircuitLap} from './circuit.js';
import {distance,heading,angDif} from '../core/math.js';
import {gentleRide} from '../vehicles/models.js';
import {GARAGE} from '../world/sites/minhocenter.js';
import {UPPER} from '../world/sites/bragaParque.js';

function stepMessage(kind,timed){
  switch(kind){
    case 'kick':return 'Goal!';
    case 'parcel':case 'counter':return 'Collected';
    case 'photo':return 'Photo captured';
    case 'gate':case 'fly':case 'cycleGate':return 'Checkpoint cleared';
    case 'base':return 'Flight started';
    case 'drive':case 'pedal':if(timed)return 'Time trial started';
  }
  return 'Stop complete';
}

export class Jobs{
  constructor(world,places,data,events){
    this.world=world;
    this.lap=new CircuitLap(world);
    this.list=contracts(places,world,data.order);
    this.places=places;
    this.data=data;this.events=events;
    this.visits=new Set(data.visits);
    this.pin=null;this.elapsedDiff=0;
    const active=this.list.find(j=>j.id===data.active);
    if(active&&Number.isInteger(data.stage)&&data.stage>0&&data.stage<active.steps.length){
      this.active=active;
    }else{
      this.reset(active);
    }
  }
  reset(job=null){
    this.active=job;
    this.pin=null;
    Object.assign(this.data,{active:job?.id??null,stage:0,elapsed:0,lapDistance:0});
  }
  get racing(){return this.active?.id==='lap'&&this.data.stage===1}
  // Contracts belong to Braga. Keep their saved stage while the player
  // explores another map, but don't route to or trigger a distant objective.
  get step(){return this.world.region==='tecmaia'?null:this.active?.steps[this.data.stage]||null}
  get locked(){return this.data.stage>0&&!!(this.active?.par||this.step?.kind==='drive'||this.active?.id==='sky'||this.active?.route)}
  get target(){return this.pin||this.step?.point||null}
  start(id){
    if(id===this.data.active){this.pin=null;this.events.changed?.();return}
    this.reset(this.list.find(job=>job.id===id));
    this.events.changed?.();
    this.events.toast?.(this.active?.icon||'map',this.active?'Job started':'Free roam',this.active?.name||'Explore Braga at your own pace');
  }
  order(from,to){
    const index=this.list.findIndex(job=>job.id==='takeaway');
    if(this.data.stage!==0||index<0)return false;
    const job=delivery(from,to);
    this.data.order={from:from.id,to:to.id};
    this.list[index]=job;
    this.reset(job);
    this.advance();
    return true;
  }
  route(place){
    if(this.locked&&place)return;
    const goal=this.step?.point;
    this.pin=place&&goal&&distance(place,goal)<1?null:place;
    this.events.changed?.();
  }
  onLevel(p,goal){
    if(floorNo(p.level)||floorNo(goal?.level))return p.level===goal?.level;
    if(p.level===UPPER||goal?.level===UPPER)return p.level===goal?.level;
    if(p.spec?.flight&&p.airborne&&p.agl>12&&!goal?.flight)return false;
    if(!Number.isInteger(p.level)||p.level===goal?.level)return true;
    if(p.level===GARAGE)return false;
    const crossing=this.world.infra.pick(p.x,p.z,p.level);
    if(!crossing||Math.abs(crossing.delta)<1.76)return true;
    // A landmark above the tunnel hasn't been visited by driving below it.
    if(crossing.route.tunnel)return false;
    return !!this.world.infra.pick(goal.x,goal.z,p.level,.26,true);
  }
  canAct(driver){
    const s=this.step;
    if(this.racing)return null;
    if(!s||this.pin||driver.ride||driver.flying||distance(driver.position,s.point)>s.radius||!this.onLevel(driver.position,s.point))return null;
    if(s.launch){
      if(driver.driving&&driver.car.airborne)return null;
      if(driver.driving&&Math.abs(driver.car.speed)>1.95)return {message:'Stop to start'};
      return {action:s.action,key:'E',kind:s.kind};
    }
    if(s.auto)return null;
    if(s.kind==='bus'){
      if(!driver.driving||!driver.car.spec.bus)return {message:'Bring the electric bus'};
      const car=driver.car;
      if(Math.abs(car.speed)>.68)return {message:'Stop at the kerb'};
      if(Math.abs(angDif(car.a,s.point.a))>1.3)return {message:'Turn around'};
      return {action:s.action,key:'E',kind:s.kind};
    }
    const vehicle=s.kind==='drive'||s.kind==='gate';
    if(vehicle&&(!driver.driving||driver.car.spec?.bus||driver.car.spec?.flight||driver.car.spec?.bike&&
      (this.active.type==='Taxi'||this.active.id==='lap'||driver.car.spec.kind!=='motorcycle'))){
      return {message:this.active.type==='Taxi'||this.active.id==='lap'?'Arrive in a car':'Arrive by car or motorcycle'};
    }
    if(!vehicle&&driver.driving)return {message:'Exit the car to continue',key:'F'};
    if(vehicle&&s.kind!=='gate'&&Math.abs(driver.car.speed)>1.95)return {message:'Stop the car'};
    if(s.kind==='photo'){
      const d=angDif(driver.yaw,heading(s.place.tx-driver.p.x,s.place.tz-driver.p.z));
      if(Math.abs(d)>.54)return {message:'Face the landmark',turn:d>0?'right':'left',align:true};
    }
    return {action:s.action,key:'E',kind:s.kind};
  }
  interact(driver){
    const state=this.canAct(driver);
    if(state?.align){
      const p=this.step.place;
      driver.yaw=heading(p.tx-driver.p.x,p.tz-driver.p.z);driver.p.a=driver.yaw;driver.pitch=.121;
      return true;
    }
    if(!state?.action)return false;
    const step=this.step;
    if(step.launch){
      const scooter=step.kind==='pedal'&&driver.car.spec.kind==='scooter';
      this.events.dispatch?.(scooter?{...step.launch,model:7}:step.launch);
    }
    if(step.kind==='depot'||step.kind==='bus'){
      driver.car.boardTime=2.18;
      driver.car.busLoad=step.point.number===this.active.steps.length?0:step.point.number;
      driver.car.speed=0;driver.car.doorsOpen=true;
      this.events.doors?.(step.point);
    }
    if(step.kind==='counter'){this.events.visit?.(step.point);return true}
    if(this.active.id==='lap')this.lap.begin(driver);
    if(step.kind==='kick'){this.events.penalty?.(step.place.id);return true}
    if(step.kind==='photo')this.events.photo?.(step.place);
    if(step.kind==='ride')this.events.ride?.();
    if(step.kind==='drive'&&this.data.stage===0&&this.active.type==='Taxi')this.events.board?.();
    this.advance();return true;
  }
  advance(){
    const {data,active:job}=this;
    if(!job)return;
    if(data.stage===job.steps.length-1){
      const {elapsed}=data;
      const {paid,bonus}=settle(job,data);
      // Expose a complete, saveable state even to synchronous event handlers.
      this.reset();
      this.events.finish?.(job,paid,elapsed,bonus);
    }else{
      const previous=this.step;
      data.stage++;
      this.events.toast?.('check',stepMessage(previous.kind,job.par),this.step.goal);
      this.events.cue?.('step');
    }
    this.events.changed?.();
  }
  update(dt,driver) {
    const p=driver.position;
    if(driver.car?.boardTime>0){
      const car=driver.car;
      car.boardTime=Math.max(0,car.boardTime-dt);
      if(!car.boardTime){
        car.doorsOpen=false;
        this.events.cue?.('doors');
      }
    }
    if(this.racing){
      if(this.lap.tick(dt,driver,this.data,this.events))this.advance();
    }else if(this.active?.par&&this.data.stage>0)this.data.elapsed+=dt;
    const step=this.step;
    if(step&&!this.pin&&driver.driving){
      if(step.kind==='gate'&&this.canAct(driver)?.action)this.advance();
      if(step.kind==='cycleGate'&&gentleRide(p.spec)&&distance(p,step.point)<step.radius&&
        (step.point.level==null?this.onLevel(p,step.point):p.level===step.point.level))this.advance();
      if(step.kind==='base'&&p.spec?.flight&&p.airborne&&distance(p,step.point)<step.radius)this.advance();
      if(step.kind==='fly'&&throughRing(p,step))this.advance();
      if(step.kind==='land'&&p.spec?.flight&&p.pad&&!p.airborne&&distance(p,step.point)<step.radius)this.advance();
    }
    this.elapsedDiff-=dt;
    if(this.elapsedDiff>0||driver.ride||driver.flying)return;
    this.elapsedDiff=.24;
    if(this.pin&&distance(this.pin,p)<(driver.driving?8:4)&&this.onLevel(p,this.pin)){
      this.events.toast?.('pin','Waypoint reached',this.pin.name);
      this.pin=null;this.events.cue?.('marker');this.events.changed?.();
    }
    for(let place of this.places){
      const d=distance(place,p);
      if(d>(driver.driving?16:10)||this.visits.has(place.id)||!this.onLevel(p,place))continue;
      this.visits.add(place.id);
      this.data.visits=[...this.visits];
      if(this.visits.size>1){
        const bonus=this.visits.size%10===0?55:5;
        const paid=credit(this.data,bonus);
        this.events.discover?.(place,this.places.filter(p=>this.visits.has(p.id)).length,paid);
      }
      this.events.save?.();
    }
  }
}
