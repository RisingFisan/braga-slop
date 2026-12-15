import {test} from 'node:test';
import assert from 'node:assert/strict';
import {places,router,world as w,obstruction,simulatedCar} from './world.mjs';
import {A,xy,local,entries,walks,walkSpeed,ramp,deckY,drop,GARAGE,inCentre,sheltered} from '../src/world/sites/minhocenter.js';
import {units,passages,checkouts,kiosks} from '../src/world/sites/minhoRetail.js';
import {foodIndex,approach,atOrderScreen} from '../src/world/food.js';
import {moveCar,Driver} from '../src/game/drive.js';
import {MODELS} from '../src/vehicles/models.js';
import {fits,findParking} from '../src/vehicles/placement.js';

const food=foodIndex(w,places),stops=food.hubs.get('minho');
function point(u,v,level=null){
  const [x,z]=xy(u,v);
  return {x,z,level,y:w.floor(x,z,level)};
}
function walk(u,v,level,angle,frames,forward=1){
  const a=A+angle;
  const d=Object.assign(Object.create(Driver.prototype),{
    w,car:{root:{visible:false}},walker:{place(){},pose(){}},external:[],events:{},
    p:{...point(u,v,level),a},vx:0,vz:0,jump:0,vy:0,step:0,walked:0
  });
  for(let i=0;i<frames;i++){
    const y=d.p.y;
    d.foot(1/60,{forward,sprint:true},a);
    assert.ok(Math.abs(y-d.p.y)<.22,'abrupt change of floor');
  }
  return d.p;
}
test('both canopies open into the same gallery, with a continuous floor in either direction',()=>{
  for(const [u] of entries){
    const inside=walk(u,18,null,0,222);
    assert.ok(inCentre(w,inside.x,inside.z)&&sheltered(w,inside));
    assert.ok(local(inside.x,inside.z)[1]<-6);
    const outside=walk(u,-8,null,Math.PI,222);
    assert.ok(!inCentre(w,outside.x,outside.z)&&!sheltered(w,outside));
    assert.ok(local(outside.x,outside.z)[1]>16);
    assert.equal(inside.y,outside.y);
  }
  for(const u of passages)assert.equal(obstruction([point(u,-17),point(u,-44.3)],false,.1),null);
  for(const q of units){
    const at=v=>point(q.u-v*Math.sin(q.a),q.v+v*Math.cos(q.a));
    const till=at(3-q.d);
    assert.equal(obstruction([at(1),till],false,.1),null,q.name);
    for(const [u] of entries){
      const outside=point(u,16);
      assert.equal(obstruction(router.route(outside,till),false,.12),null,'enter '+q.name);
      assert.equal(obstruction(router.route(till,outside),false,.12),null,'leave '+q.name);
    }
  }
});

test('each inclined walkway joins P −1 to the shops and can be walked both ways',()=>{
  for(const [i,{base,top,mid,door,v,hand}] of walks.entries())for(const side of [-.94,.94]){
    const lane=v+side,heading=-hand*Math.PI/2;
    const up=walk(base+hand*2,lane,GARAGE,heading,249);
    const down=walk(top-hand*2,lane,null,-heading,249);
    assert.ok(Math.abs(local(up.x,up.z)[0]-entries[i][0])<8);
    assert.ok((local(down.x,down.z)[0]-base)*hand>0);
    assert.equal(up.level,null);
    assert.equal(up.y,deckY);
    assert.equal(down.level,GARAGE);
    assert.equal(down.y,deckY-drop);
    assert.equal(w.infra.spawn(down.x,down.z,down.level),GARAGE);
    assert.equal(w.infra.spawn(down.x,down.z,null),null);
    const standing=walk(mid,lane,GARAGE,heading,120,0);
    assert.ok(Math.abs(local(standing.x,standing.z)[0]-mid-Math.sign(side)*2*walkSpeed)<.001);
    assert.equal(w.infra.spawn(...xy(door,lane),GARAGE),GARAGE);
    assert.equal(w.floor(...xy(door,lane)),deckY);
    assert.ok(router.lineClear(point(door,5,GARAGE),point(door,lane,GARAGE),.31,Infinity));
  }
});

test('a support on one floor cannot block the other floor',()=>{
  const column=xy(-7.5,23),shuttle=xy(22.5,35);
  assert.ok(w.blocked(...column,.31,0,true,GARAGE));
  assert.ok(!w.blocked(...column,.31));
  assert.ok(!w.blocked(...shuttle,.31,0,true,GARAGE));
  assert.ok(w.blocked(...shuttle,.31));
});

function drive(u,v,level,angle,metres,model=0){
  const car=Object.assign(simulatedCar(MODELS[model]),point(u,v,level),{a:A+angle});
  for(let i=0;i<600&&car.mileage<metres;i++){
    const y=car.y;
    moveCar(w,car,{forward:1,back:0,turn:0,brake:0},[],1/60);
    assert.ok(Math.abs(y-car.y)<.1,'vehicle jumped between decks');
  }
  return car;
}
test('street portals and the two-way ramp work for cars and vans, with clearance limits',()=>{
  for(const model of [0,3]){
    const into=drive(-42,28,null,Math.PI/2,42,model);
    assert.ok(into.mileage>=42&&into.level===GARAGE&&sheltered(w,into));
    const out=drive(-6,19,GARAGE,-Math.PI/2,34,model);
    assert.ok(out.mileage>=34&&out.level===null);
    const down=drive(ramp.u-1.6,55,null,Math.PI,48,model);
    assert.ok(down.mileage>=48&&down.level===GARAGE&&down.y===deckY-drop);
    const up=drive(ramp.u+1.6,101,GARAGE,0,47,model);
    assert.ok(up.mileage>=47&&up.level===null&&up.y===deckY);
    const bay=findParking(w,into,into.spec);
    assert.equal(bay.level,GARAGE);
    assert.ok(fits(w,into.spec,bay.x,bay.z,bay.a,[],bay.level));
  }
  const bus=MODELS.findIndex(m=>m.bus);
  assert.ok(drive(-42,28,null,Math.PI/2,35,bus).mileage<12);
  assert.ok(drive(ramp.u,50,null,Math.PI,35,bus).mileage<9);
});

test('guide reaches every counter from either door and from the far ends of Continente',()=>{
  assert.equal(stops.length,9);
  for(const shop of stops){
    assert.ok(shop.inWorld&&inCentre(w,shop.x,shop.z));
    for(const start of [point(0,18),point(117.46,18),point(-28,-126.5),point(130,-127)]){
      assert.equal(obstruction(router.route(start,shop),false,.12),null,shop.name);
    }
    const bay=findParking(w,shop);
    assert.ok(!inCentre(w,bay.x,bay.z)&&bay.level===null);
  }
  for(const [i,start] of [point(-9,27,GARAGE),point(126,104,GARAGE)].entries())for(const up of [true,false]){
    const {top,v,hand}=walks[i];
    const path=up?router.route(start,stops[1]):router.route(stops[1],start);
    const landing=path.find(p=>p.level===GARAGE&&Math.abs(local(p.x,p.z)[0]-top)<.01);
    assert.ok(landing);
    assert.equal(Math.sign(local(landing.x,landing.z)[1]-v),up?-hand:hand);
    for(let i=1;i<path.length;i++)assert.ok(router.lineClear(path[i-1],path[i],.31,Infinity));
  }
});

test('all tills and self-order screens work only from the shopping floor',()=>{
  for(const {u,v,a} of [...kiosks,...checkouts.map(u=>({u,v:-51.64,a:0}))]){
    const p=point(u-Math.sin(a),v+Math.cos(a));
    const shop=approach(w,food,{p,yaw:A+a});
    assert.equal(shop?.name,a?"McDonald's":'Continente');
    assert.equal(atOrderScreen(shop,p),!!a);
    assert.ok(!w.blocked(p.x,p.z,.34));
    assert.equal(approach(w,food,{p:{...p,level:GARAGE,y:deckY-drop},yaw:A+a}),null);
  }
});
