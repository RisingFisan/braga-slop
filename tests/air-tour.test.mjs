import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w,places,place} from './world.mjs';
import {heading,angDif,distance} from '../src/core/math.js';
import {HELICOPTER as spec} from '../src/vehicles/models.js';
import {AIRFIELD,HELIPAD,canExitFlight,moveHelicopter,setFlight} from '../src/vehicles/flight.js';
import {Jobs} from '../src/jobs/jobs.js';
import {profile} from '../src/progress/profile.js';
import {restartPoint} from '../src/jobs/tours.js';

function tour(){
  const data=profile(null);
  const c={spec,speed:0},driver={car:c,position:place('air'),driving:false};
  const jobs=new Jobs(w,places,data,{dispatch:q=>{
    setFlight(c,w,q.x,q.z,q.a,q.altitude);
    c.occupied=true;
    driver.driving=true;driver.position=c;
  }});
  jobs.start('sky');
  assert.equal(jobs.canAct(driver).action,'Start flight');
  assert.ok(jobs.interact(driver));
  assert.equal(data.stage,1);
  assert.ok(jobs.locked);
  return {jobs,data,driver,c};
}

test('airfield to hospital is flyable using climb, descent, forward and yaw only',()=>{
  const {jobs,data,driver,c}=tour();
  const dt=1/30;
  let time=0;
  while(jobs.active&&time<300){
    const p=jobs.target,d=distance(c,p),altitude=p.y-c.y;
    const turn=angDif(c.a,heading(p.x-c.x,p.z-c.z))-c.steer*.129;
    const pad=p.pad,stopping=.47*c.forward+1;
    const input={
      turn:Math.abs(turn)>.018&&d>4?Math.sign(turn):0,
      forward:Math.abs(turn)<.84&&(!pad||d>Math.max(3,stopping))?1:0,
      sprint:!pad&&altitude>3.74?1:0,
      brake:pad&&d<5||!pad&&altitude< -5?1:0,
    };
    moveHelicopter(w,c,input,[],dt);
    jobs.update(dt,driver);time+=dt;
  }
  assert.equal(data.done.sky,1,JSON.stringify({target:jobs.target?.name,x:c.x,y:c.y,z:c.z,dist:distance(c,HELIPAD),time}));
  assert.ok(canExitFlight(c)&&c.pad);
  assert.ok(c.mileage>8000);
  assert.ok(!jobs.locked);
});
test('wrong height, wrong mode and a fly-over of the pad cannot claim flight rewards',()=>{
  const {jobs,driver,c,data}=tour();
  assert.ok(distance(c,AIRFIELD)<.01);
  const gate=jobs.target;
  setFlight(c,w,gate.x,gate.z,0,gate.y+122);
  jobs.update(1,driver);assert.equal(jobs.target,gate);
  c.y=gate.y;c.spec={};jobs.update(1,driver);assert.equal(jobs.target,gate);
  c.spec=spec;jobs.update(1,driver);assert.equal(data.stage,2);
  while(jobs.step.kind==='fly'){
    const p=jobs.target;
    setFlight(c,w,p.x,p.z,0,p.y);jobs.update(1,driver);
  }
  const restart=restartPoint(jobs.active,data.stage);
  assert.ok(distance(restart,jobs.active.steps.at(-2).point)<.001);
  assert.ok(restart.altitude>100);
  setFlight(c,w,HELIPAD.x,HELIPAD.z,0,jobs.target.y+8);
  jobs.update(1,driver);assert.equal(jobs.step.kind,'land');
  assert.ok(c.pad&&c.airborne);
  assert.ok(!data.done.sky);
});

