import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {Driver} from '../src/game/drive.js';
import {climbPlan} from '../src/game/parkour.js';

// Synthetic walls on a clear, gently sloping field near the edge of the city.
// Each is far enough from the others that only the wall under test is in range.
const walls=[[1965,2.5],[1990,2.6],[2015,2.0,2],[2040,1.2],[2065,.95]];
for(const [x,height,depth=.35] of walls)w.solid(x,300,12.2,depth,0,height);

function pedestrian(x,z,a=Math.PI){
  return Object.assign(Object.create(Driver.prototype),{
    w,car:{root:{visible:false}},walker:{place(){},pose(){},vault(){},mantle(){}},external:[],events:{},
    p:{x,z,y:w.floor(x,z),a,level:null},vx:0,vz:0,jump:0,vy:0,step:0,walked:0,pitch:.1,yaw:a,
    support:null,contact:null,swimming:false,wading:false,flying:false,driving:false,climb:null,
    camGrace:0,top:null,intersectsCar(){return false}
  });
}
function climb(d,fps=60,startDelay=0){
  let started=false;
  for(let i=0;i<fps*3;i++){
    d.foot(1/fps,{forward:1,jump:i===startDelay},Math.PI);
    if(d.climb){started=true;continue}
    if(started)return true;
  }
  return false;
}
test('a jump against a 2.5 m wall vaults over it at every frame rate',()=>{
  for(const fps of [15,30,60,144]){
    const d=pedestrian(1965,298.9);
    assert.equal(climb(d,fps),true,'no vault at '+fps+' fps');
    assert.equal(d.p.x,1965);
    assert.ok(d.p.z>300.175+.3,'landed short at '+fps+' fps');
    assert.equal(d.jump,0);assert.equal(d.vy,0);assert.equal(d.climb,null);assert.equal(d.top,null);
    assert.ok(Math.abs(d.p.y-w.floor(d.p.x,d.p.z))<1e-9);
  }
});
test('a thick 2 m obstacle is climbed and walked on instead of vaulted',()=>{
  for(const fps of [15,30,60,144]){
    const d=pedestrian(2015,298.2);
    assert.equal(climb(d,fps),true,'no mantle at '+fps+' fps');
    assert.ok(d.top,'did not keep the solid top as support');
    assert.equal(d.p.x,2015);
    assert.ok(Math.abs(d.p.y-w.floor(d.p.x,d.p.z)-2.0)<.001);
    assert.ok(d.p.z>299&&d.p.z<301);
    for(let i=0;i<fps*3;i++)d.foot(1/fps,{forward:1},Math.PI);
    assert.equal(d.top,null,'walked through the far edge without falling at '+fps+' fps');
    assert.ok(Math.abs(d.p.y-w.floor(d.p.x,d.p.z))<1e-9);
    assert.ok(d.p.z>301);
  }
});
test('walls above 2.5 m still block, and low walls use the ordinary jump',()=>{
  const tall=pedestrian(1990,298.9);
  assert.equal(climb(tall),false,'a 2.6 m wall was climbed');
  assert.ok(tall.p.z<299.9,'a 2.6 m wall was crossed');
  for(let i=0;i<120;i++){
    const low=pedestrian(2065,298.9);
    low.foot(1/60,{forward:1,jump:i===0},Math.PI);
    assert.equal(low.climb,null,'a sub-1.1 m wall started a climb');
  }
});
test('the planner chooses vault, mantle or nothing from height and depth',()=>{
  const plan=(x,z=298.9)=>climbPlan(w,x,z,Math.PI,undefined,()=>false);
  assert.equal(plan(1965).kind,'vault');
  assert.equal(plan(1965).height,2.5);
  assert.equal(plan(1990),null);
  assert.equal(plan(2015,298.2).kind,'mantle');
  assert.equal(plan(2040).kind,'vault');
  assert.equal(plan(2040).height,1.2);
  assert.equal(plan(2065),null);
  assert.equal(plan(1965,296.5),null,'a wall beyond arm’s reach was still climbable');
});
