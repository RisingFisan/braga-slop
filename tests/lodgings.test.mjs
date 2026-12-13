import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {world as w} from './world.mjs';
import {Batch} from '../src/render/geometry.js';
import {S} from '../src/render/surfaces.js';
import {letterLayers} from '../src/render/lettering.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {threshold} from '../src/landmarks/lodgings/lodgingDetails.js';
import {mountainHotels} from '../src/landmarks/lodgings/lodgingHills.js';
import {storefronts} from '../src/scenery/retail.js';

const hotels=w.services.filter(s=>s.kind==='hotel');
const saved=structuredClone(hotels);
const sites=setupLandmarks(w).filter(site=>site.lodging);
storefronts(w);
const records=new Map(hotels.map(s=>[s.id,s]));
const model=s=>{
  const site=sites.find(p=>p.lodging===s.id),b=new Batch();
  assert.ok(site,s.name);
  site.fn(b,w);
  return b;
};
const material=new T.MeshBasicMaterial({side:T.DoubleSide});
const point=(s,x,y,z)=>new T.Vector3(s.tx+Math.cos(s.a)*x-Math.sin(s.a)*z,
  threshold(w,s)+y,s.tz+Math.sin(s.a)*x+Math.cos(s.a)*z);
const hits=(mesh,origin,direction,far=60)=>new T.Raycaster(origin,direction.normalize(),.0001,far).intersectObject(mesh);

test('the service directory has exactly one model or matching plaque per hotel and motel',()=>{
  assert.deepEqual(hotels,saved);
  assert.ok(hotels.length>=35);
  assert.equal(sites.length,hotels.length);
  assert.equal(sites.filter(p=>records.get(p.lodging).type==='motel').length,1);
  for(const s of hotels){
    const site=sites.find(p=>p.lodging===s.id);
    assert.ok(site,s.name);
    assert.equal(site.x,s.tx);assert.equal(site.z,s.tz);
    const b=model(s);
    assert.ok(b.index.length>0&&b.index.length%3===0,s.name);
    assert.ok(b.index.every(n=>n>=0&&n<b.tex.length),s.name);
    for(const a of [b.p,b.n,b.c,b.uv,b.tex])assert.ok(a.every(Number.isFinite),s.name);
    assert.ok(b.tex.some(t=>t>=60&&t<letterLayers),s.name+' should have lettering');
    assert.ok(b.index.length/3<19000,s.name+' exceeds single-site triangle budget');
    assert.ok(!w.blocked(s.x,s.z,.5),s.name+' approach blocked');
  }
  assert.ok(w.signedOutlets.some(o=>o.name==='Santander'&&Math.hypot(o.tx+70,o.tz+339)<1.02));
});

test('each new pair of door leaves faces the actual approach and the player has a clear sightline',()=>{
  for(const s of hotels){
    if(s.id==='w107971561'||s.dedicated)continue;
    const b=model(s);
    const panes=b.tex.map((kind,i)=>kind===S.shopDoor?i:-1).filter(i=>i>=0);
    assert.equal(panes.length,8,s.name);
    const mesh=b.mesh(material);
    const dir=new T.Vector3(Math.sin(s.a),0,-Math.cos(s.a));
    const eye=point(s,0,1.591,2.38);
    const first=hits(mesh,eye,dir,3.8)[0];
    assert.ok(first&&first.distance>1.559&&first.distance<2.343,s.name);
    const door=first.point.clone().sub(point(s,0,1.591,0));
    assert.ok(Math.abs(door.dot(dir))<.823,s.name);
    const centre=new T.Vector3();
    for(const i of panes)centre.add(new T.Vector3().fromArray(b.p,i*3));
    centre.multiplyScalar(1/panes.length).sub(point(s,0,0,0));
    assert.ok(Math.abs(centre.x*Math.cos(s.a)+centre.z*Math.sin(s.a))<.003,s.name);
    assert.ok(centre.y>1.016&&centre.y<1.967,s.name);
    mesh.geometry.dispose();
  }
});

test('Meliá uses both mapped footprints, a glazed slab and a genuinely open high aperture',()=>{
  const s=records.get('w1445749732'),tower=w.byId.get(833279186);
  assert.ok(tower.special&&w.allBuildings[s.bIndex].special);
  const b=model(s),mesh=b.mesh(material);
  assert.ok(b.tex.filter(n=>n===S.mirrorGlass).length>600);
  const top=tower.ground+tower.height-threshold(w,s);
  const dir=new T.Vector3(-Math.cos(s.a),0,-Math.sin(s.a));
  const across=z=>hits(mesh,point(s,7,top-7.03,z),dir,47);
  assert.equal(across(-4.561).length,0);
  assert.ok(across(-11).length>0&&across(2).length>0);
  mesh.geometry.dispose();
});

test('the four Bom Jesus stair and road approaches use a shared entry datum on sloping terrain',()=>{
  const shapes=new Set();
  for(const [id,p] of Object.entries(mountainHotels)){
    const s=records.get(id),h=w.allBuildings[s.bIndex];
    const b=model(s);
    assert.ok(h.special&&Math.abs(h.height+h.ground-threshold(w,s)-p.H)<.001,s.name);
    assert.ok(b.tex.includes(S.roof)&&b.tex.includes(S.graniteFloor),s.name);
    assert.ok(Math.max(...b.p.filter((_,i)=>i%3===1))>h.height+h.ground+1.6,s.name);
    shapes.add(b.index.length);
  }
  assert.equal(shapes.size,4);
});
