import * as T from 'three';
import {damp} from '../src/core/math.js';
import {Gym} from '../src/interiors/gyms.js';
import {Vehicle} from '../src/vehicles/vehicles.js';
import {CYCLES,MODELS} from '../src/vehicles/models.js';
import {poseCycle} from '../src/vehicles/cycles.js';
import {rideCycle,dismountCycle} from '../src/vehicles/cycleposes.js';
import {Football} from '../src/game/football.js';
import {penaltyField} from '../src/world/sites/pitches.js';

// Use the controllers that actually place the limbs. Sampling the walk
// cycle alone misses the last joint adjustments in each activity.
export function sequences(){
  const mat={main:new T.MeshLambertMaterial()},world={floor:()=>0};
  const target={id:Object.keys(penaltyField)[0],x:0,z:0};
  const gym=new Gym(mat,{name:'Fitness UP Braga Parque',kind:'gym',id:'club'});
  const vehicles=CYCLES.map(spec=>new Vehicle(mat.main,MODELS.indexOf(spec),0x226666,true));
  const football=new Football({jobs:{step:{kind:'kick',point:target},target},driver:{p:{}},mat,w:world,
    scene:new T.Scene(),camera:new T.PerspectiveCamera(),input:{clear(){}},audio:{cue(){}},
    hud:{renderHints(){},el:{toast:{},discovery:{}}}});
  const slope={p:{x:0,y:0,z:0,a:0},w:{floor:(x,z)=>.16*x-.31*z}};
  return function* frames(w,n){
    const dt=1/n;
    w.blend=0;w.pose(0,0);
    yield 'idle';
    for(const [name,speed] of [['walk',1.8],['street-walk',2.73],['jog',3.4],['run',6.25],['street-run',6.98],['slope',5.4]]){
      w.blend=1;
      for(let i=0;i<n;i++){
        w.phase=i/n;
        w.pose(0,speed,false,0,name==='slope'?slope:null);
        yield name;
      }
    }
    for(let i=1;i<=n;i++){
      const t=i/n;
      w.pose(dt,5.4,i<n,4*.56*t*(1-t));
      yield 'jump';
    }
    for(const name of ['vault','mantle']){
      for(let i=0;i<=n;i++){w[name](dt,i/n);yield name}
      w.pose(dt,2);yield 'land';
    }
    w.sit(dt);yield 'sit';
    for(let i=0;i<n;i++){w.hover(dt,i*22/n);yield 'hover'}
    for(const speed of [0,2.95])for(let i=0;i<n;i++){
      w.swim(2*Math.PI*dt/4.52/(speed?1:.65),speed,2);
      yield speed?'swim':'tread';
    }
    w.pose(dt,2);yield 'exitWater';
    for(const m of gym.machines){
      for(let i=0;i<n;i++){
        gym.exercise(m,w,{},dt,2*Math.PI*i/n,1);
        yield 'gym-'+m.id;
      }
      gym.exercise(null,w,{});yield 'release';
    }
    for(const v of vehicles){
      Object.assign(v.cycle,{phase:0,shuffle:0,motion:0,reverse:0,effort:0,standing:0,sag:0,compression:0});
      v.roll=0;v.ridden=true;v.pedalling=true;
      for(let i=0;i<n;i++){
        v.speed=v.spec.top*(i<n/4?0:i<n*.75?.6:-.05);
        v.sprinting=i>=n*.5;
        v.steer=Math.sin(Math.PI*2*i/n);
        poseCycle(v,world,dt);rideCycle(v,w,dt);
        yield v.spec.kind;
      }
      if(v.spec.kind==='bicycle'){
        v.speed=v.spec.top*.7;
        for(const sprint of [false,true]){
          v.sprinting=sprint;
          poseCycle(v,world,2);
          for(let i=0;i<n;i++){
            v.cycle.phase=2*Math.PI*i/n;
            poseCycle(v,world,0);rideCycle(v,w,dt);
            yield sprint?'sprint':'pedal';
          }
        }
      }
      dismountCycle(w);yield 'dismount';
    }
    football.g.driver.walker=w;football.setup();football.command('use');
    for(let i=0;i<n;i++){football.update(dt,{});yield 'kick'}
    w.phase=0;w.blend=0;w.pose(0,0);
    let speed=0;
    for(let i=0;i<n;i++){
      const target=i<n/3?2.73:i<2*n/3?6.98:0;
      speed=damp(speed,target,target?13.5:18,dt);
      w.pose(dt,speed);
      yield 'start-run-stop';
    }
  };
}
