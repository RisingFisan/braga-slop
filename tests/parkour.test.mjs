import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {Driver} from '../src/game/drive.js';
import {climbPlan} from '../src/game/parkour.js';
import {A,xy,local,GARAGE,deckY,walks} from '../src/world/sites/minhocenter.js';
import {PRADO,pradoXY} from '../src/world/sites/prado.js';
import {frame} from '../src/core/math.js';
import {picoto} from '../src/world/sites/picoto.js';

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
function vault(x,z,a,level=null){
  const d=pedestrian(x,z,a);
  d.p.level=level;d.p.y=w.floor(x,z,level);
  let landings=0;
  d.events.land=()=>landings++;
  d.foot(1/60,{forward:1,jump:true},a);
  assert.equal(d.climb?.kind,'vault');
  for(let i=0;i<180&&(d.climb||d.jump);i++){
    const feet=d.p.y+d.jump;
    d.foot(1/60,{},a);
    assert.ok(Math.abs(d.p.y+d.jump-feet)<.6,'abrupt change in foot height');
  }
  assert.equal(d.climb,null);
  assert.equal(d.jump,0);
  if(!d.swimming&&!d.wading)assert.equal(landings,1);
  return d;
}
test('all five Picoto railing spans stop walking and vault both ways, leaving the entrance open',()=>{
  const {x,z,a}=picoto,at=frame(x,z,a);
  for(const [u,v,angle] of [[0,-7,0],[-10,-3,-Math.PI/2],[10,-3,Math.PI/2],[-8,7,Math.PI],[8,7,Math.PI]]){
    const facing=a+angle,d=pedestrian(...at(u,v),facing);
    for(let i=0;i<45;i++)d.foot(1/60,{forward:1},facing);
    const [X,Z]=at(u,v);
    const progress=p=>(p.x-X)*Math.sin(facing)-(p.z-Z)*Math.cos(facing);
    assert.ok(progress(d.p)<.8,'walked through the rail');
    const out=vault(d.p.x,d.p.z,facing);
    assert.ok(progress(out.p)>1.2);
    assert.ok(progress(vault(out.p.x,out.p.z,facing+Math.PI).p)<.8);
  }
  assert.equal(w.blocked(...at(0,7.931),.31),false);
  assert.equal(climbPlan(w,...at(0,7),a+Math.PI),null);
});
test('running toward the Picoto overlook can start the jump before reaching the rail',()=>{
  const {x,z,a}=picoto,at=frame(x,z,a);
  const d=pedestrian(...at(0,-5.4),a);
  assert.equal(climbPlan(w,d.p.x,d.p.z,a),null);
  d.vx=6.98*Math.sin(a);d.vz=-6.98*Math.cos(a);
  for(let i=0;i<60;i++)d.foot(1/60,{forward:1,sprint:true,jump:i===0},a);
  assert.ok((d.p.x-x)*Math.sin(a)-(d.p.z-z)*Math.cos(a)>8.3);
});
test('Minho rails allow a vault both ways, a drop to street level and entry to the ramp',()=>{
  const out=vault(...xy(50,123),A+Math.PI);
  assert.ok(local(out.p.x,out.p.z)[1]>124);
  const back=vault(out.p.x,out.p.z,A);
  assert.ok(local(back.p.x,back.p.z)[1]<123.86);
  const street=vault(...xy(-22,70),A-Math.PI/2);
  assert.ok(street.p.y<deckY-4);
  assert.equal(climbPlan(w,street.p.x,street.p.z,A+Math.PI/2),null,'retaining wall from below');
  assert.equal(climbPlan(w,...xy(18,123),A+Math.PI),null,'lamp post');
  assert.equal(climbPlan(w,...xy(50,123),A+Math.PI,null,()=>true),null,'occupied landing');
  const ramp=vault(...xy(4.8,75),A+Math.PI/2);
  assert.equal(ramp.p.level,GARAGE);
  assert.ok(ramp.p.y<deckY-2);
  const belt=vault(...xy(walks[0]-.9,-7),A+Math.PI/2,GARAGE);
  assert.equal(belt.p.level,GARAGE);
  assert.ok(local(belt.p.x,belt.p.z)[0]>walks[0]);
});
test('low rails clear into swimmable water, and passage rails release the bridge level',()=>{
  const river=vault(...pradoXY(0,3.7),PRADO.a+Math.PI);
  assert.ok(river.swimming);
  const route=w.infra.byOsm.get(20320014);
  const p=route.points[Math.floor(route.points.length/2)];
  const d=vault(p.x+p.rx*(p.half-.9),p.z+p.rz*(p.half-.9),Math.atan2(p.rx,-p.rz),route.id);
  assert.equal(d.p.level,null);
  assert.ok(d.p.y<p.h-3);
});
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
