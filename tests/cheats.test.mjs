import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w,places,place} from './world.mjs';
import {changeBalance,CASH_LIMIT,canFly} from '../src/ui/cheats.js';
import {setFlying,flyCharacter} from '../src/game/freeflight.js';
import {Jobs} from '../src/jobs/jobs.js';
import {profile,save} from '../src/progress/profile.js';
import {flightFloor} from '../src/vehicles/flight.js';
import {HOME} from '../src/game/drive.js';

function person(x=HOME.x,z=HOME.z){
  return {w,p:{x,z,a:0,y:w.floor(x,z)},home:HOME,walker:{shadow:{},place(){},hover(){},pose(){}},
    updateCamera(){},intersectsCar(){return false},jump:0,yaw:HOME.a};
}
test('cash edits are bounded, survive a save and never change job or ownership data',()=>{
  let raw;
  const store={getItem:()=>raw,setItem:(key,json)=>raw=json};
  const data=profile(store),owned=[...data.cars];
  assert.equal(data.runSpeed,1);
  data.runSpeed=2.75;
  assert.ok(changeBalance(data,78001));
  assert.equal(changeBalance(data,NaN),false);
  save(data,store);
  const loaded=profile(store);
  assert.deepEqual([loaded.runSpeed,loaded.cash,loaded.active,loaded.cars],[2.75,78001,'courier',owned]);
  changeBalance(loaded,-250);
  assert.equal(loaded.cash,0);
  changeBalance(loaded,1e10);
  assert.equal(loaded.cash,CASH_LIMIT);
  loaded.runSpeed=-50;save(loaded,store);
  assert.equal(profile(store).runSpeed,1);
});
test('personal flight clears central roofs and can land beyond them, over water or above a tunnel',()=>{
  const d=person();
  assert.ok(setFlying(d,true));
  assert.equal(d.walker.shadow.visible,false);
  for(let i=0;i<350;i++){
    flyCharacter(d,1/30,{forward:1,sprint:true});
    const p=d.p;
    assert.ok(p.y>=flightFloor(w,p.x,p.z)+.4599);
  }
  assert.ok(d.p.v>60);
  for(const [x,z] of [[d.p.x,d.p.z],[434.47,985.37],[-507.3,829],[w.bounds[2]-2,50]]){
    d.p.x=x;d.p.z=z;d.p.y=w.height(x,z)+80;
    setFlying(d,false);
    assert.ok(!w.blocked(d.p.x,d.p.z,.36)&&!w.infra.openCut(d.p.x,d.p.z));
    assert.ok(!w.water(d.p.x,d.p.z)||Number.isInteger(d.p.level));
    assert.equal(d.p.y,w.floor(d.p.x,d.p.z,d.p.level));
    assert.ok(d.walker.shadow.visible);
    setFlying(d,true);
  }
  for(let i=0;i<380;i++)flyCharacter(d,.05,{brake:1,forward:1,sprint:true});
  assert.ok(d.p.agl<=500.001&&d.p.x<w.bounds[2]);
});
test('ordinary seats, indoor visits and scripted rides keep their controls',()=>{
  const g={driver:person(),visits:{},football:{}};
  assert.ok(canFly(g));
  for(let [obj,key] of [[g.driver,'driving'],[g.driver,'ride'],[g.visits,'active'],[g.football,'active']]){
    obj[key]=true;
    assert.ok(!canFly(g));
    obj[key]=false;
  }
});


test('saved balances, discoveries and jobs all respect the same cash limit',()=>{
  const data=profile({getItem:()=>JSON.stringify({...profile(),cash:CASH_LIMIT+5,visits:['arco']})});
  assert.equal(data.cash,CASH_LIMIT);
  let discovery,pay;
  const jobs=new Jobs(w,places,data,{
    discover:(site,n,amount)=>discovery=amount,
    finish:(job,amount)=>pay=amount
  });
  jobs.update(.1,{position:place('hospital')});
  assert.equal(data.cash,CASH_LIMIT);
  assert.equal(discovery,0);
  changeBalance(data,CASH_LIMIT-3);
  data.stage=jobs.active.steps.length-1;
  jobs.advance();
  assert.equal(pay,3);
  assert.equal(data.cash,CASH_LIMIT);
  assert.equal(data.done.courier,1);
});

test('flight instruments count vertical motion and stop at the ceiling',()=>{
  const d=person();
  setFlying(d,true);
  for(let i=0;i<15;i++)flyCharacter(d,.04,{brake:1});
  assert.ok(d.p.airSpeed>9&&d.p.airSpeed<=10);
  d.p.y=w.height(d.p.x,d.p.z)+500;
  flyCharacter(d,.04,{brake:1});
  assert.equal(d.p.airSpeed,0);
  setFlying(d,false);
  assert.equal(d.p.airSpeed,undefined);
});
