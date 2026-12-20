import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,place,simulatedCar} from './world.mjs';
import {Driver,moveCar} from '../src/game/drive.js';
import {Visits} from '../src/game/visits.js';
import {MODELS,CARS} from '../src/vehicles/models.js';
import {localHill,hillPoint,HILL_ANGLE} from '../src/world/sites/hills.js';
import {pradoXY,PRADO} from '../src/world/sites/prado.js';
import {angDif,heading,clamp,distance} from '../src/core/math.js';
import {CircuitLap} from '../src/jobs/circuit.js';
import {PenaltyShot} from '../src/game/football.js';

function pedestrian(start) {
  return Object.assign(Object.create(Driver.prototype),{
    w,car:{root:{visible:false}},walker:{place(){},pose(){}},external:[],events:{},
    p:{...start,y:w.floor(start.x,start.z)},vx:0,vz:0,jump:0,vy:0,step:0,walked:0,pitch:.1
  });
}
test('street and indoor footstep sounds follow the current pose on the same frame',()=>{
  const start=place('primeiro'),input={forward:1,sprint:true};
  for(const inside of [false,true]){
    const d=pedestrian(start),cues=[];
    let frame=0;
    d.yaw=start.a;
    d.walker.root={};
    d.walker.pose=function(){this.footfall=frame===8||frame===26};
    d.events.step=()=>cues.push(frame);
    const visits=Object.assign(Object.create(Visits.prototype),{
      g:{driver:d,audio:{cue(name){if(name==='foot')cues.push(frame)}}},
      player:{x:0,z:0,a:0,jump:0},activities:{},vx:0,vz:0,
      room:{move:(x,z,dx,dz)=>({x:x+dx,z:z+dz}),camera(){return true},update(){}}
    });
    for(;frame<40;frame++){
      if(inside)visits.update(1/60,input);
      else d.foot(1/60,input,start.a);
    }
    assert.deepEqual(cues,[8,26]);
  }
});

test('walk, sprint and jump move naturally and land at the terrain height',()=>{
  const start=place('primeiro'),d=pedestrian(start);
  for(const sprint of [0,1]){
    let before=d.walked;
    for(let i=0;i<60;i++)d.foot(1/60,{forward:1,sprint},start.a);
    assert.ok(Math.abs((d.walked-before)-(sprint?6.98:2.73))<.5);
  }
  let max=0;
  for(let i=0;i<90;i++){d.foot(1/60,{jump:i===0},start.a);max=Math.max(max,d.jump)}
  assert.ok(max>.55&&max<.8);
  assert.equal(d.jump,0);assert.equal(d.p.y,w.floor(d.p.x,d.p.z));
});
test('standing jumps follow the same ballistic arc across frame rates',()=>{
  for(const fps of [15,30,60,144]){
    const d=pedestrian(place('primeiro'));
    let apex=0,frames=0;
    do{
      d.foot(1/fps,{jump:frames===0},0);
      apex=Math.max(apex,d.jump);
      frames++;
    }while(d.jump&&frames<fps);
    assert.ok(Math.abs(apex-.58)<.01);
    assert.ok(Math.abs(frames/fps-.688)<1/fps+.003);
    assert.equal(d.vy,0);
  }
});
test('both directions of the Bom Jesus staircase are continuous across frame rates',()=>{
  for(const dir of [1,-1])for(const fps of [15,30,60,144]){
    const [x,z]=hillPoint(0,81);
    const start=dir===1?place('stairs'):{x,z,a:HILL_ANGLE+Math.PI};
    const d=pedestrian(start);
    let elapsed=0;
    for(;elapsed<36;elapsed+=1/fps){
      const h=d.p.y;
      d.foot(1/fps,{forward:1,sprint:1},start.a);
      assert.ok(Math.abs(d.p.y-h)<.25,'discontinuous stair at '+fps+' fps');
      let {v}=localHill(d.p.x,d.p.z);
      if(dir===1?v>=74:v<=-5)break;
    }
    assert.ok(elapsed>=28&&elapsed<31,'climb or descent failed at '+fps+' fps');
  }
});
test('drive through Torre de Santiago and Arco da Porta Nova both ways',()=>{
  for(const [a,b] of [
    [[-116,225.1],[-125.5,206.2]],[[-373,-25.6],[-355,-27.5]]
  ])for(const [start,end] of [[a,b],[b,a]]){
    const c=simulatedCar(MODELS[0]);
    c.set(...start,heading(end[0]-start[0],end[1]-start[1]));
    c.speed=6.9;
    for(let i=0;i<152;i++)moveCar(w,c,{forward:.27,back:0,turn:0,brake:0},[],1/60,{});
    assert.ok(distance(c,{x:start[0],z:start[1]})>24);
  }
});
test('a van can cross the Cávado over the Prado deck in both directions',()=>{
  for(const dir of [-1,1]){
    const c=simulatedCar(MODELS[3]);
    c.set(...pradoXY(-99*dir,0),PRADO.a+dir*Math.PI/2);
    for(let i=0;i<2000&&c.mileage<201;i++){
      const last=w.floor(c.x,c.z);
      moveCar(w,c,{forward:c.speed<10?1:0,back:0,turn:0,brake:0},[],1/60,{});
      assert.ok(!w.water(c.x,c.z));
      assert.ok(Math.abs(w.floor(c.x,c.z)-last)<.25);
    }
    assert.ok(c.mileage>=201);
  }
});
test('a direct drive into the façade stops and reverse frees the car',()=>{
  const c=simulatedCar(MODELS[0]);
  c.set(-380,-24,0);
  const pedal=(forward,back)=>moveCar(w,c,{forward,back,turn:0,brake:0},[],1/90,{});
  for(let i=0;i<220;i++)pedal(1,0);
  assert.ok(c.z< -26&&c.z> -30&&!w.blocked(c.x,c.z,.98));
  const stop=c.z;
  for(let i=0;i<111;i++)pedal(0,1);
  assert.ok(c.z>stop+3&&c.speed<0);
});
test('a clean hot lap is possible in each car using normal input and collision physics',()=>{
  for(const spec of CARS){
    const lap=new CircuitLap(w),c=lap.course,dt=1/60;
    const car=simulatedCar(spec);
    const driver={car,driving:true,updateCamera(){}},data={lapDistance:0,elapsed:0};
    assert.ok(c.length>2800&&c.length<2900);
    lap.begin(driver);
    let finished=false;
    for(let i=0;i<60*160;i++){
      // Pure pursuit aims toward a point ahead on the road, with an
      // earlier speed reduction before the tight bends.
      const u=lap.travel,v=car.speed,look=Math.max(7,6+v*.39);
      const a=c.at(u+look),b=c.at(u+3),d=c.at(u+v*1.25+12),e=c.at(u+v*2+20);
      const desired=heading(a.x-car.x,a.z-car.z);
      const turn=clamp(angDif(car.a,desired)*4.2,-1,1);
      const bend=Math.abs(angDif(b.a,d.a)),bend2=Math.abs(angDif(d.a,e.a));
      const target=Math.min(spec.top,42/(1+bend*1.67),46/(1+bend2*1.2));
      if(!lap.countdown)moveCar(w,car,{forward:v<target?1:0,brake:0,turn,back:v>target+2?1:0},[],dt,{});
      const before=data.elapsed;
      if(lap.tick(dt,driver,data,{})){finished=true;break}
      assert.ok(data.elapsed-before<1,'unexpected recovery for '+spec.name);
    }
    assert.ok(finished&&data.elapsed<145&&car.mileage>2800,spec.name);
  }
});
test('a shortcut costs five seconds and restores the last valid circuit section',()=>{
  const lap=new CircuitLap(w),car=simulatedCar(MODELS[2]);
  const driver={car,driving:true,updateCamera(){}},data={lapDistance:245,elapsed:12};
  lap.begin(driver,245);Object.assign(car,lap.course.at(1664));
  assert.equal(lap.tick(1/60,driver,data,{}),false);
  assert.ok(data.elapsed>=17);assert.equal(data.lapDistance,233);
  assert.ok(distance(car,lap.course.at(233))<.05);
});
test('penalties distinguish a save, a post, a miss and a goal independent of frame rate',()=>{
  for(const fps of [15,60,144])for(const [x,result] of [[0,'Saved'],[3.66,'Off the post'],[-4.2,'Wide'],[2.875,'Goal!']]){
    const shot=new PenaltyShot(x,{x:0,reach:.85});
    for(let i=0;i<fps;i++)shot.update(1/fps);
    assert.equal(shot.result,result);
    if(result==='Goal!')assert.ok(shot.z< -52.5&&shot.z>=-54.5);
  }
});

test('jump the Arcada rim, wade through the basin and step back out',()=>{
  const d=pedestrian({x:170,z:-154.94,a:-Math.PI/2});
  const cues=[];
  d.events.cue=name=>cues.push(name);
  for(let i=0;i<120;i++)d.foot(1/60,{forward:1,jump:i===22},-Math.PI/2);
  assert.ok(d.wading&&!d.swimming&&!d.top);
  assert.ok(Math.abs(w.hydro.surface(d.p.x,d.p.z)-d.p.y-.34)<.01);
  assert.equal(cues.filter(c=>c==='splash').length,1);
  for(let i=0;i<150;i++)d.foot(1/60,{forward:1},Math.PI/2);
  assert.ok(d.p.x>169&&!d.wading&&!d.swimming);
});
test('ornamental pools stay shallow even at the centre',()=>{
  for(const [x,z] of [[-174.6,-273.1],[-91.5,-276.9],[1075,179],[1088,205]]){
    const d=pedestrian({x,z,a:0});
    d.foot(0,{},0);
    assert.ok(d.wading&&!d.swimming);
    const depth=w.hydro.surface(x,z)-d.p.y;
    assert.ok(depth>.15&&depth<.55);
  }
});
test('Parque da Ponte gets deeper away from shore, including across tile cuts',()=>{
  const depth=(x,z)=>w.hydro.depth(w.hydro.swimmable(x,z),x,z);
  assert.ok(depth(439,987.7)<.3);
  assert.ok(depth(438,987.7)>.4&&depth(438,987.7)<1);
  for(const x of [383.9,384,384.1])assert.ok(depth(x,1033)>1.2);
});
test('walk into the Parque da Ponte lake, swim, and return to land',()=>{
  const start=place('park'),d=pedestrian(start);
  for(let i=0;i<258;i++)d.foot(1/60,{forward:1,sprint:1},start.a);
  assert.ok(d.swimming);
  const a=w.hydro.at(d.p.x,d.p.z);
  assert.equal(a.kind,1);
  assert.ok(Math.abs(d.p.y+1.244-a.y)<.06);
  assert.ok(Math.abs(d.p.y-w.floor(d.p.x,d.p.z))>1.3);
  assert.equal(a.y,w.hydro.surface(385.82,1032.71,0),'shared lake level');
  for(let i=0;i<365;i++)d.foot(1/60,{forward:1,sprint:1},start.a+Math.PI);
  assert.ok(!d.swimming&&!d.wading);
  assert.equal(d.p.y,w.floor(d.p.x,d.p.z));
});
test('Rio Este flows below the Ecovia footbridge, with independent swimmer and deck heights',()=>{
  const x=723,z=695,a=w.hydro.at(x,z),d=pedestrian({x,z,a:Math.PI*.5});
  assert.equal(a.kind,2);
  d.swimming=true;
  let passed=false;
  for(let i=0;i<230;i++){
    d.foot(1/60,{forward:1,sprint:1},Math.PI*.5);
    assert.ok(d.swimming);
    if(Math.abs(d.p.x-729.55)<.25){
      const on=w.infra.byOsm.get(506837764).id;
      assert.equal(d.p.level,null);
      assert.ok(w.floor(d.p.x,d.p.z,on)>d.p.y+2.6);
      passed=true;
    }
  }
  assert.ok(passed&&d.p.x>734);
});
test('the Cávado beach has a shallow wading zone before deep water',()=>{
  const d=pedestrian({x:-3331,z:-4874,a:0});
  let kneeDeep=false,deep=false;
  for(let i=0;i<310;i++){
    d.foot(1/60,{forward:1,sprint:1},0);
    if(d.wading)kneeDeep=true;
    if(d.swimming)deep=true;
  }
  assert.ok(kneeDeep&&deep);
  for(let i=0;i<460;i++)d.foot(1/60,{forward:1,sprint:1},Math.PI);
  assert.ok(!d.swimming&&!d.wading);
  assert.ok(d.p.z>-4884);
});

