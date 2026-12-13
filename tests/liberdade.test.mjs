import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,places,place} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {Gazetteer} from '../src/ui/gazetteer.js';
import {Batch} from '../src/render/geometry.js';
import {S} from '../src/render/surfaces.js';
import {frame,mix} from '../src/core/math.js';

const sites=setupLandmarks(w);
storefronts(w);
const directory=new Gazetteer(w,places,{text:s=>s});

function render(site){
  const b=new Batch();
  site.fn(b,w);
  assert.ok(b.index.length>0);
  for(const a of [b.p,b.n,b.uv,b.c,b.tex])assert.ok(a.every(Number.isFinite));
  return b;
}

test('the six named buildings have distinct models and clear approaches from map arrivals',()=>{
  const models=new Set();
  for(const [name,id,building,floors] of [
    ['McDonalds Avenida Central','food-w108153355',108153355,2],
    ['McDonalds Gualtar','food-w162695731',162695731,1],
    ['EB1 Fujacal','fujacal',383776702,1],
    ['EB23 André Soares','andresoares',560197455,2],
    ['Forum Braga','forum',19915703,3],
    ['IPCA Braga','ipca',591783411,4],
  ]){
    const p=directory.search(name,place('arco'))[0],h=w.byId.get(building);
    assert.equal(p.id,id);
    assert.ok(h.special&&!h.store,name);
    assert.equal(h.floors,floors,name);
    const site=sites.find(s=>Math.hypot(s.x-h.x,s.z-h.z)<30);
    assert.ok(site&&Math.hypot(site.x-p.x,site.z-p.z)<site.r,name);
    assert.ok(render(site).tex.includes(S.glass),name);
    models.add(site);
    const d=Math.hypot(p.tx-p.x,p.tz-p.z);
    for(let i=0;i<d-.5;i+=.25){
      const x=mix(p.x,p.tx,i/d),z=mix(p.z,p.tz,i/d);
      assert.ok(!w.blocked(x,z,.38)&&!w.water(x,z),name);
    }
  }
  assert.equal(models.size,6);
});

test('the granite seats on Avenida da Liberdade register as stone props',()=>{
  let found=false;
  for(const site of sites){
    const b=render(site);
    if(b.props?.some(p=>p.kind==='stoneBench')){found=true;break}
  }
  assert.ok(found,'no stoneBench prop was recorded');
});

test('authored seats, tables, viewers, play frames and fitness gear register props',()=>{
  const kinds=new Set();
  for(const site of sites)for(const p of render(site).props||[])kinds.add(p.kind);
  for(const kind of ['stoneBench','stoneStepSeat','stoneLowSeat','picnicTable','binoculars','playFrame','fitnessFrame','fitnessBars'])
    assert.ok(kinds.has(kind),kind+' prop was not recorded');
});

test('both sides of Avenida da Liberdade have upper façades from the gardens to the park',()=>{
  const axis=frame(229.74,0,-Math.atan2(.406361,.913721));
  for(let t=-80;t<=880;t+=80){
    const [x,z]=axis(0,t);
    const site=sites.find(s=>Math.hypot(s.x-x,s.z-z)<.1);
    assert.ok(site,'missing section '+t);
    const {p}=render(site),sides=new Set();
    for(let i=0;i<p.length;i+=3){
      const X=p[i],Z=p[i+2],u=(X-229.74)*.913721-Z*.406361;
      if(Math.abs(u)>8&&Math.abs(u)<23&&p[i+1]>w.height(X,Z)+3.5)sides.add(Math.sign(u));
    }
    assert.equal(sides.size,2,'section '+t);
  }
});

test('the Rio Este deck has no interior barriers and keeps the ecovia underneath',()=>{
  const at=frame(555.7,742.4,Math.atan2(-10.9,24.1));
  for(const t of [15,18,21.5,25]){
    let p={level:null};
    for(let u=-11.6;u<13.2;u+=.16){
      const [x,z]=at(u,t);
      p=w.infra.move(p,x,z,.31);
      assert.ok(p.q?.route.liberdadeDeck&&!p.wall&&!w.water(x,z));
      assert.ok(Math.abs(w.floor(x,z,p.level)-p.y)<.01);
    }
    for(const u of [-12.35,13.8])assert.ok(w.infra.move(p,...at(u,t),.31).wall);
  }
  const tunnel=w.infra.byOsm.get(506837762);
  const [x,z]=at(0,20.4);
  const below=w.infra.move({level:tunnel.id},x,z,.31);
  assert.equal(below.level,tunnel.id);
  assert.ok(w.floor(x,z)-w.floor(x,z,below.level)>2.7);
});
