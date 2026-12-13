import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,router,obstruction,place} from './world.mjs';
import {HOME} from '../src/game/drive.js';
import {findParking} from '../src/vehicles/placement.js';
import {registerEnterprise} from '../src/landmarks/enterprise.js';
import {industrialPoint, factoryBay} from '../src/scenery/factoryParking.js';
import {Batch} from '../src/render/geometry.js';

test('Max Grundig has separate Aptiv, FEHST and Bosch premises with finite geometry',()=>{
  const sites=[];
  registerEnterprise(w,(x,z,r,fn)=>{if(x<0)sites.push(fn)},()=>{});
  assert.ok(sites.length>=21);
  for(const id of [533483954,939549119,533483942,533483968,1482157362,1482157358]){
    const h=w.byId.get(id);
    assert.ok(h.special&&!h.roof&&h.height>7);
  }
  for(const fn of sites){
    const b=new Batch();fn(b,w);
    assert.ok(b.index.length>0&&b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite));
  }
});
test('Both visitors’ approaches stay open and parked cars fit under the photovoltaic rows',()=>{
  for(const [u,v] of [[-12.7,80.8],[373,81]]){
    const [x,z]=industrialPoint(u,v),p={x,z};
    const walk=router.route(HOME,p,false),car=router.route(findParking(w,place('se')),findParking(w,p),true);
    assert.ok(walk.length>10&&car.length>10);
    assert.equal(obstruction(walk,false,.22),null);
    assert.equal(obstruction(car,true,.22),null);
    assert.ok(Math.hypot(walk.at(-1).x-x,walk.at(-1).z-z)<.15);
  }
  const [x,z]=industrialPoint(-7.6,36);
  const bay=factoryBay(w,{x,z},{r:()=>.08},[]);
  assert.ok(bay&&!w.blocked(bay.x,bay.z,.97));
});

