import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world,places,place,simulatedCar} from './world.mjs';
import {Jobs} from '../src/jobs/jobs.js';
import {profile,save,SAVE_KEY} from '../src/progress/profile.js';
import {CASH_LIMIT,credit,spend} from '../src/progress/balance.js';
import {Album,ALBUM_KEY} from '../src/progress/album.js';
import {MODELS} from '../src/vehicles/models.js';
import {heading} from '../src/core/math.js';

class MemoryStore {
  values=new Map();
  setItem(k,v){this.values.set(k,v)}
  getItem(k){return this.values.get(k)??null}
}
function fixture(){
  const data=profile(null),events={},jobs=new Jobs(world,places,data,events);
  const driver={
    car:simulatedCar(MODELS[0]),driving:false,p:null,
    get position(){return this.driving?this.car:this.p},
    updateCamera(){},enter(){this.driving=true}
  };
  return {jobs,data,events,driver};
}

test('complete all jobs, passing through the same interaction and reward logic as the game',()=>{
  const {jobs,data,events,driver}=fixture();
  const finished=[],photos=[],kicks=[];
  let rides=0,passengers=0;
  events.finish=(job,pay)=>finished.push([job.id,pay]);
  events.photo=p=>photos.push(p.id);
  events.ride=()=>rides++;
  events.penalty=p=>kicks.push(p);
  events.board=()=>passengers++;
  events.visit=p=>{assert.equal(p,jobs.step.place);jobs.advance()};
  assert.equal(jobs.list.length,18);
  let cash=0;
  for(const job of jobs.list){
    jobs.start(job.id);
    for(const [index,s] of job.steps.entries()){
      assert.equal(jobs.step,s);
      assert.equal(data.stage,index);
      if(s.kind==='lap'){
        const {course}=jobs.lap;
        jobs.update(3.1,driver);
        for(let meter=0;meter<course.length&&jobs.racing;meter+=3){
          Object.assign(driver.car,course.at(meter));
          jobs.update(.108,driver);
        }
        if(jobs.racing){Object.assign(driver.car,course.at(0));jobs.update(.1,driver)}
        continue;
      }
      if(s.kind==='cycleGate'){
        driver.driving=true;driver.car=simulatedCar(MODELS[6]);
        Object.assign(driver.car,s.point);jobs.update(.1,driver);continue;
      }
      if(s.kind==='fly'||s.kind==='land'){
        driver.driving=true;driver.car=simulatedCar(MODELS[8]);
        Object.assign(driver.car,s.point,{airborne:s.kind==='fly',pad:s.kind==='land'});
        jobs.update(.1,driver);continue;
      }
      driver.driving=s.kind==='drive'||s.kind==='gate'||s.kind==='bus';
      if(driver.driving)driver.car=simulatedCar(MODELS[s.kind==='bus'?9:0]);
      if(driver.driving)driver.car.set(s.point.x,s.point.z,s.point.a);
      else {
        driver.p={...s.point};
        driver.yaw=heading(s.place.tx-s.point.x,s.place.tz-s.point.z);
      }
      if(s.kind==='gate')jobs.update(.1,driver);
      else{
        assert.equal(jobs.canAct(driver)?.action,s.action);
        assert.equal(jobs.interact(driver),true);
        // The penalty event opens the set piece. Only a scored shot advances it.
        if(s.kind==='kick'){assert.equal(jobs.step,s);jobs.advance()}
      }
    }
    const pay=job.pay+(job.par?80:0);
    cash+=pay;
    assert.equal(jobs.active,null,job.name);
    assert.deepEqual(finished.at(-1),[job.id,pay]);
    assert.equal(data.done[job.id],1);
  }
  assert.equal(finished.length,jobs.list.length);assert.deepEqual(kicks,['primeiro','stadium']);
  assert.equal(photos.length,8);assert.equal(rides,1);assert.equal(passengers,2);
  assert.ok(data.cash>=cash);
});
test('a taxi needs a stopped car, and a waypoint cannot replace a passenger route',()=>{
  const {jobs,driver}=fixture();jobs.start('match');
  driver.p=jobs.step.point;
  assert.equal(jobs.interact(driver),false);
  driver.driving=true;Object.assign(driver.car,driver.p,{speed:9});
  assert.equal(jobs.interact(driver),false);
  driver.car.speed=0;
  assert.ok(jobs.interact(driver));assert.equal(jobs.locked,true);
  jobs.route(place('garden'));
  assert.equal(jobs.target,jobs.step.point);assert.equal(jobs.pin,null);
});
test('photography aligns a turned camera before capturing and rewards replays once',()=>{
  const {jobs,data,events,driver}=fixture();
  let shots=0;events.photo=()=>shots++;
  for(let i=0;i<2;i++){
    jobs.start('angles');
    for(let s of jobs.active.steps){
      driver.p={...s.place};driver.yaw=s.place.a+Math.PI;
      assert.equal(jobs.canAct(driver).align,true);
      assert.ok(jobs.interact(driver));assert.equal(s,jobs.step);
      assert.ok(jobs.interact(driver));
    }
  }
  assert.equal(shots,6);assert.equal(data.cash,155+93);assert.equal(data.done.angles,2);
  assert.equal(jobs.interact(driver),false);
});
test('all discoveries are counted once, including the tenth-stop bonus',()=>{
  const {jobs,data,driver}=fixture();
  for(let i=0;i<2;i++)for(const p of places){
    driver.p=p;jobs.update(.5,driver);
  }
  assert.equal(jobs.visits.size,places.length);
  assert.equal(data.cash,(places.length-1)*5+50*Math.floor(places.length/10));
});
test('profile restores a partial job, car and options, with safe fallback when storage is disabled',()=>{
  const store=new MemoryStore();
  const s=profile(store);
  Object.assign(s,{active:'gardener',stage:1,cash:483,model:3,cars:[...s.cars,3],visits:['market'],paint:5,activity:'busy',muted:true});
  assert.ok(save(s,store));
  const restored=profile(store);
  assert.deepEqual(s,restored);
  const jobs=new Jobs(world,places,restored,{});
  assert.equal(jobs.step.place.id,'municipio');
  store.setItem(SAVE_KEY,'invalid');
  assert.equal(profile(store).active,'courier');
  const denied={getItem(){throw Error()},setItem(){throw Error()}};
  assert.equal(profile(denied,true).low,true);assert.equal(save(s,denied),false);
});
test('the old traffic switch migrates to a street activity level',()=>{
  const store=new MemoryStore();
  const s={...profile(),traffic:false};
  delete s.activity;
  assert.ok(save(s,store));
  const restored=profile(store);
  assert.equal(restored.activity,'off');
  assert.equal('traffic' in restored,false);
  store.setItem(SAVE_KEY,JSON.stringify({...profile(),activity:'rush',traffic:true}));
  assert.equal(profile(store).activity,'standard');
});
test('an unavailable job or invalid stage cannot strand a restored player on a locked trip',()=>{
  for(const [active,stage,expected] of [['old-trip',1,null],['lap',2,'lap'],['match',-1,'match']]){
    const store=new MemoryStore();
    save({...profile(),active,stage,elapsed:12,lapDistance:50,done:{lap:'x',match:1},best:{lap:-1}},store);
    const data=profile(store),jobs=new Jobs(world,places,data,{});
    assert.deepEqual([data.active,data.stage,data.elapsed,data.lapDistance,jobs.locked],[expected,0,0,0,false]);
    assert.deepEqual(data.done,{match:1});
    assert.deepEqual(data.best,{});
  }
});
test('invalid payments have no effect and the receipt reflects the actual credit',()=>{
  const data={cash:20};
  for(const n of [NaN,Infinity,-2,1.25,'4',Number.MAX_SAFE_INTEGER+1]){
    assert.equal(credit(data,n),0);
    assert.equal(spend(data,n),false);
    assert.equal(data.cash,20);
  }
  assert.equal(spend(data,21),false);
  assert.ok(spend(data,20));
  assert.equal(data.cash,0);
  assert.ok(spend(data,0));
  assert.equal(credit(data,Number.MAX_SAFE_INTEGER),CASH_LIMIT);
  assert.equal(data.cash,CASH_LIMIT);
});
test('a timed replay at the wallet cap records only the paid bonus and saves atomically',()=>{
  const {jobs,data,events}=fixture();
  jobs.start('sprint');
  data.done.sprint=1;
  data.cash=CASH_LIMIT-135;
  data.stage=jobs.active.steps.length-1;
  data.elapsed=jobs.active.par;
  const store=new MemoryStore();
  let receipt;
  events.finish=(job,pay,time,bonus)=>{
    receipt={pay,time,bonus};
    save(data,store);
  };
  jobs.advance();
  const restored=profile(store);
  assert.deepEqual(receipt,{pay:135,time:480,bonus:3});
  assert.deepEqual([restored.active,restored.stage,restored.done.sprint,restored.best.sprint],[null,0,2,480]);
  assert.equal(restored.cash,CASH_LIMIT);
});
test('postcard storage is separate and bounded, even with no persistent space',()=>{
  const store=new MemoryStore(),album=new Album(store);
  const card=i=>({name:'Cartão '+i,url:'data:image/jpeg;base64,AAAA'});
  for(let i=0;i<22;i++)album.insert(card(i));
  assert.equal(album.items.length,12);
  assert.deepEqual(new Album(store).items.at(0),card(21));
  assert.equal(store.getItem(SAVE_KEY),null);
  store.setItem(ALBUM_KEY,'[{"name":"bad","url":"not an image"}]');
  assert.equal(new Album(store).items.length,0);
  const unavailable=new Album({setItem(){throw Error()}});
  unavailable.insert(card(3));
  assert.equal(unavailable.saved,false);assert.equal(unavailable.items.length,1);
});
