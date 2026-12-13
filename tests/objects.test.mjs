import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {addresses} from '../src/scenery/addresses.js';
import {collideVehicles,strikeProps,vehicleMass} from '../src/vehicles/placement.js';
import {Batch} from '../src/render/geometry.js';
import {bench} from '../src/scenery/props.js';
import {Traffic} from '../src/vehicles/traffic.js';
import {MODELS} from '../src/vehicles/models.js';

addresses(w);

const car=(spec,x,z,a=0,speed=0)=>({
  spec,root:{visible:true},x,z,a,speed,kx:0,kz:0,y:0
});

test('street trees, benches, bins, signs and shelters gain solid colliders',()=>{
  const kinds={};
  for(const o of w.propsByKey.values())kinds[o.kind]=(kinds[o.kind]||0)+1;
  for(const kind of ['tree','lamp','bench','bin','bollard','shelter','sign','recycling'])
    assert.ok(kinds[kind]>0,kind+' colliders');
  assert.ok(kinds.tree>10000,'tree cover');
  const benchProp=[...w.propsByKey.values()].find(o=>o.kind==='bench');
  assert.ok(benchProp);
  assert.equal(w.propDestroyed('bench',benchProp.x,benchProp.z),false);
  assert.ok(w.blocked(benchProp.x,benchProp.z,.3),'a bench stops a walker');
  assert.ok(w.blocked(benchProp.x,benchProp.z,.86),'a bench stops a car');
  const top=w.walkTop(benchProp.x,benchProp.z,null);
  assert.equal(top.c,benchProp,'the bench is the support under its own centre');
  assert.ok(Math.abs(top.y-benchProp.standY)<.001,'the bench seat is the standing height');
});

test('a bin is untouched at walking pace and destroyed by a moving car',()=>{
  const x=20000,z=20000;
  const slow=w.addPropObject('bin',x,0,z);
  const crawler=car(MODELS[1],x,z+2.2,0,.12);
  assert.equal(strikeProps(w,crawler,.12,x,z+2.2,0).length,0);
  assert.equal(w.propDestroyed('bin',x,z),false);
  assert.equal(slow.active,true);
  const fast=car(MODELS[1],x,z+2,0,7);
  const hit=strikeProps(w,fast,7,x,z+2,0);
  assert.equal(hit.length,1);
  assert.ok(hit.loss<1,'the car loses a little momentum');
  assert.equal(hit[0],slow);
  assert.equal(w.propDestroyed('bin',x,z),true);
  assert.equal(slow.active,false);
});

test('stone benches use the generic collider and standable surface',()=>{
  const x=2000,z=280,y=w.floor(x,z),o=w.addPropObject('stoneBench',x,y,z);
  assert.ok(o);
  assert.ok(w.blocked(x,z,.3),'the stone seat stops a walker');
  const top=w.walkTop(x,z,null);
  assert.equal(top.c,o);
  assert.ok(Math.abs(top.y-(y+.49))<.001);
  const long=w.addPropObject('stoneStepSeat',x+3,y,z);
  assert.ok(long);
  assert.ok(w.blocked(x+3,z,.3));
  assert.ok(Math.abs(w.walkTop(x+3,z,null).y-(y+.512))<.001);
});

test('a bench closes a lane at speed but falls to a direct car strike',()=>{
  const x=21000,z=21000;
  const benchProp=w.addPropObject('bench',x,0,z,{a:.4});
  const fast=car(MODELS[2],x,z+2.4,0,8);
  const hit=strikeProps(w,fast,8,x,z+2.4,0);
  assert.equal(hit.length,1);
  assert.equal(hit[0],benchProp);
  assert.equal(w.propDestroyed('bench',x,z),true);
});

test('vehicle collisions transfer momentum according to mass',()=>{
  const light=car(MODELS[1],0,0,0,12);
  const heavy=car(MODELS[9],0,-3.5,Math.PI,0);
  assert.ok(vehicleMass(heavy)>vehicleMass(light)*5);
  const hit=collideVehicles(light,heavy);
  assert.ok(hit&&hit.impact>8);
  assert.ok(light.speed<2,'the hatchback loses most of its speed');
  assert.ok(Math.abs(heavy.speed)<2,'the bus barely swings back');
  assert.ok(light.z-heavy.z>4.6,'the pair is pushed apart');

  const bus=car(MODELS[9],0,0,0,8);
  const parked=car(MODELS[1],0,-3.2,0,0);
  collideVehicles(bus,parked);
  assert.ok(bus.speed>7,'the heavy bus keeps its way');
  assert.ok(parked.speed>4,'the light car is launched forward');
});

test('the ambient traffic resolver shares the mass-aware response',()=>{
  const player=car(MODELS[1],0,0,0,10);
  const other=car(MODELS[2],0,-3.6,Math.PI,0);
  other.pose=()=>{};
  let bumps=0;
  const traffic=Object.assign(Object.create(Traffic.prototype),{
    w:{},driver:{car:player,events:{bump(){bumps++},cue(){}},position:{x:0,z:0}},
    cars:[other],impactCooldown:0,
  });
  traffic.resolveContacts(1/60);
  assert.ok(player.speed<4,'the player car is slowed by the heavier saloon');
  assert.ok(other.speed<0,'the saloon is pushed backwards');
  assert.ok(bumps>0,'the impact is reported for sound and rumble');
});

test('a rebuilt batch omits a destroyed bench without disturbing its neighbours',()=>{
  // The blocked set is the same persistent destruction index the world uses.
  const blocked=new Set(['bench@20,40']);
  const intact=new Batch();
  intact.blockedProps=blocked;
  bench(intact,0,0,0);
  assert.equal(intact.props.length,1,'an intact bench is still recorded');
  assert.ok(intact.tex.length>0,'and drawn');
  const destroyed=new Batch();
  destroyed.blockedProps=blocked;
  bench(destroyed,1,0,2);
  assert.equal(destroyed.props?.length||0,0,'the destroyed bench is skipped');
  assert.equal(destroyed.tex.length,0,'and its geometry is omitted');
});
