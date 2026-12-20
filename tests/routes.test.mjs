import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,places,place,router,obstruction} from './world.mjs';
import {contracts} from '../src/jobs/contracts.js';
import {HOME,HOME_CAR} from '../src/game/drive.js';
import {fits,findParking} from '../src/vehicles/placement.js';
import {MODELS,CARS} from '../src/vehicles/models.js';
import {distance} from '../src/core/math.js';
import {totalLength} from '../src/world/navigation.js';

function verify(a,b,drive=false,spacing=.28,clearSegs=null) {
  const name=[drive?'car':'foot',a.id||'start',b.id].join(' / ');
  const path=router.route(a,b,drive);
  assert.ok(path.length>=2,name+' returned an empty route');
  assert.ok(distance(a,path[0])<.001&&distance(b,path.at(-1))<.001,name+' has a missing endpoint');
  assert.ok(totalLength(path)+.001>=distance(a,b),name+' has an invalid length');
  let hit=null;
  if(clearSegs){
    for(let i=1;i<path.length;i++){
      const u=path[i-1],v=path[i];
      const k=u._nid!==undefined&&v._nid!==undefined&&v.level===undefined
        ?u._nid*131072+v._nid
        :`${u.x},${u.z},${v.x},${v.z},${v.level??''}`;
      if(clearSegs.has(k))continue;
      hit=obstruction([u,v],drive,spacing);
      if(hit)break;
      clearSegs.add(k);
    }
  }else hit=obstruction(path,drive,spacing);
  assert.equal(hit,null,name+' cuts through a wall or water');
}
test('Rua Irmãos Sousa one-way arms keep the legal car loop and two-way walking routes',()=>{
  function check(){
    for(const id of [5089,5090]){
      const {p,flags}=w.roads.find(r=>r.index===id);
      assert.ok(flags&1);
      const a={x:p[0],z:p[1]},b={x:p.at(-2),z:p.at(-1)};
      const forward=router.route(a,b,true),reverse=router.route(b,a,true);
      assert.ok(totalLength(forward)<65);
      assert.ok(totalLength(reverse)>200,'wrong-way shortcut on '+id);
      assert.equal(obstruction(reverse,true,.28),null);
      for(const [s,t] of [[a,b],[b,a]]){
        verify(s,t,false);
        assert.ok(totalLength(router.route(s,t,false))<65);
      }
    }
  }
  check();
  router.withBatch(check);
});
test('world data has full coverage and all landmark sites have usable entrances',()=>{
  assert.ok(places.length>=102);
  assert.equal(new Set(places.map(p=>p.id)).size,places.length);
  assert.equal(new Set(places.map(p=>p.name)).size,places.length);
  assert.ok(w.roads.length>=21000&&w.names.length>=2800&&w.allBuildings.length>=56000);
  assert.ok(w.nodesList.length>110000);
  for(const p of places){
    assert.ok(p.x>w.bounds[0]&&p.x<w.bounds[2]&&p.z>w.bounds[1]&&p.z<w.bounds[3],p.name);
    assert.ok(Number.isFinite(w.floor(p.x,p.z))&&Number.isFinite(p.a),p.name);
    assert.ok(!w.blocked(p.x,p.z,.47)&&!w.water(p.x,p.z),p.name);
    for(const spec of MODELS){
      const car=findParking(w,p,spec);
      assert.ok(fits(w,spec,car.x,car.z,car.a),p.name+' / '+spec.name);
    }
  }
});
test('all routes out from Porta Nova have clearance at most every 28 cm',()=>{
  for(const p of places){
    verify(HOME,p);
    verify(HOME_CAR,{...findParking(w,p,MODELS[0]),id:p.id},true);
  }
});
test('driving jobs start on a usable grid facing the first leg',()=>{
  for(const job of contracts(places,w).filter(j=>j.steps[0].kind==='drive')){
    const start=job.steps[0].point;
    for(const spec of CARS)assert.ok(fits(w,spec,start.x,start.z,start.a),job.name+' / '+spec.name);
    const aim=router.route(start,job.steps[1].point,true).find(q=>distance(start,q)>7);
    assert.ok(aim,job.name);
    const ahead=(aim.x-start.x)*Math.sin(start.a)-(aim.z-start.z)*Math.cos(start.a);
    assert.ok(ahead/distance(start,aim)>.72,job.name+' starts facing away from the first leg');
  }
});
test('every job leg has a clear route between its interaction points',()=>{
  for(const job of contracts(places,w)){
    if(job.id==='sky'){
      // Airborne legs have a dedicated flight test. The pilot can walk
      // or drive to the departure terminal.
      verify(HOME,job.steps[0].point);
      continue;
    }
    const drive=job.steps[0].kind==='drive'||!!job.route;
    for(let k=1;k<job.steps.length;k++)verify(job.steps[k-1].point,job.steps[k].point,drive);
  }
});
test('regressions on the narrow passage by Rua de Janes and the bends near São Victor',()=>{
  for(const [a,b] of [['coimbras','keep'],['santiago','brasileira'],['bragaparque','picoto'],['hospital','falperra']]){
    verify({...findParking(w,place(a)),id:a},{...findParking(w,place(b)),id:b},true,.16);
  }
});
if(process.env.CHECK_ALL_ROUTES)test('all ordered pairs of landmarks',()=>{
  router.withBatch(()=>{
    for(const drive of [false,true]){
      const sites=drive?places.map(a=>({...findParking(w,a),id:a.id})):places;
      const clearSegs=new Set();
      for(const a of sites)for(const b of sites)if(a!==b)verify(a,b,drive,1.21,clearSegs);
    }
  });
});
