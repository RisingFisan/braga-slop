import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cellKey,TILE} from '../src/world/spatial.js';
import {StreamView,ranges,cells,detail} from '../src/city/streaming.js';
import {prepare,buildSteps,commit} from '../src/city/streamTiles.js';
import {distantWalls,Handover,closeShell} from '../src/city/streamBlend.js';
import {wallScreen,behind} from '../src/city/streamVisibility.js';
import {Batch,disposeObject} from '../src/render/geometry.js';
import {pavingSteps,pavingTile} from '../src/scenery/streets.js';
import {house} from '../src/scenery/houses.js';
import {S} from '../src/render/surfaces.js';
import {world} from './world.mjs';

const cameraAt=(x,z,a=0)=>{
  const c=new T.PerspectiveCamera(64,16/9,.065,6200);
  c.position.set(x,2,z);c.rotation.set(0,-a,0,'YXZ');
  c.updateMatrixWorld(true);
  return c;
};
test('street cells are predicted along travel while free-look only reorders work',()=>{
  const v=new StreamView(),profile=ranges(true,true),camera=cameraAt(31,43,Math.PI*.5);
  for(let i=0;i<30;i++)v.sample(31+i*1.93,43,0,camera,.05);
  assert.ok(v.aheadX-v.x>28&&v.speed>36);
  assert.ok(v.sees(111,2,43,3)&&!v.sees(-200,2,43,3));
  assert.ok(v.priority(108,79,true)<v.priority(108,108,false));
  assert.ok(v.priority(8,8,false)<v.priority(39,31,true));
  for(const low of [false,true])for(const compact of [false,true]){
    const limits=ranges(low,compact);
    for(let i=0;i<limits.length;i++){
      const n=limits[i];
      assert.equal(detail(n+6,i,limits),i);
      assert.equal(detail(n+6,-1,limits),i+1);
    }
    const jobs=[...cells(v,limits,new Map(),world)];
    const here=cellKey(Math.floor(v.x/TILE),Math.floor(v.z/TILE));
    assert.equal(jobs.find(j=>j.id===here).lod,0);
    assert.ok(jobs.length<(compact?50:138));
  }
  v.sample(1474,2617,40,camera,.05,true);
  const lowRange=ranges(true,false);
  assert.equal([...cells(v,lowRange,new Map(),world,true)].find(j=>j.d===0).lod,1);
  assert.equal([...cells(v,lowRange,new Map(),world,false)].find(j=>j.d===0).lod,0);
  v.sample(1474,2617,154,camera,.05,true);
  assert.equal(v.speed,0);
  assert.equal(v.x,v.aheadX);
  const local=[...cells(v,profile,new Map(),world)].find(j=>j.d===0);
  assert.equal(local.lod,2,'keep a paved centre throughout high flight');
});

test('incremental intersection batches match synchronous geometry and stay private until ready',()=>{
  const floor=new T.Mesh(new T.PlaneGeometry(96,96,32,32).rotateX(-Math.PI/2),new T.MeshLambertMaterial());
  const common=[world,{main:floor.material}],tail=[0,0,0,floor];
  const direct=new T.Group(),progressive=new T.Group();
  pavingTile(...common,direct,...tail);
  const steps=pavingSteps(...common,progressive,...tail);
  let count=0;
  while(!steps.next().done){
    count++;
    assert.equal(progressive.children.length,0);
  }
  assert.ok(count>4);
  assert.equal(direct.children.length,progressive.children.length);
  assert.ok(direct.children.length>0);
  for(let i=0;i<direct.children.length;i++){
    const a=direct.children[i].geometry,b=progressive.children[i].geometry;
    assert.deepEqual(a.index.array,b.index.array);
    for(const k in a.attributes)assert.deepEqual(a.attributes[k].array,b.attributes[k].array);
  }
  disposeObject(direct);disposeObject(progressive);
});

function flatCity(t){
  const before=globalThis.document;
  const g=new Proxy({},{get:()=>()=>{}});
  globalThis.document={createElement(type){
    assert.equal(type,'canvas');
    return {getContext:()=>g};
  }};
  t.after(()=>{if(before)globalThis.document=before;else delete globalThis.document});
  const levels=[],x=4*TILE,z=17*TILE;
  const front={x:x+16,z:z+23,minX:x+12,maxX:x+20,minZ:z+19,maxZ:z+27,store:true};
  front.exteriorModel=(b,w,h,level,low,compact,base)=>{
    assert.equal(h,front);assert.equal(base,house);assert.ok(low&&compact);
    levels.push(level);
    b.box(h.x,5,h.z,8,10,8,0xcca166);
  };
  const buildings={at:()=>[front],query:()=>[]};
  const empty={query:()=>[],cell:()=>null};
  const w={height:()=>0,segments:empty,points:empty,areas:empty,hydro:empty,buildings,
    infra:{parts:()=>null,drawCuts(){},clipBases(){}},paving:{cell:()=>({parts:[]})}};
  const main=new T.MeshLambertMaterial(),materials={main,terrain:map=>new T.MeshLambertMaterial({map})};
  const scene=new T.Scene(),blend=new Handover(scene,main);
  const city={world:w,low:true,compact:true,agl:0,levels:ranges(true,true),tiles:new Map(),view:new StreamView(),scene,materials,blend};
  const id=cellKey(4,17);
  const job=(dx,lod=0)=>{
    city.view.sample(x+dx,z+23,city.agl,null,.05,true);
    const j={id,tx:4,tz:17,lod};
    return prepare(city,j)?j:null;
  };
  const build=j=>{for(const _ of buildSteps(city,j)){}commit(city,j);return city.tiles.get(id)};
  return {city,levels,job,build,id};
}

test('approaching a custom shop reuses paved ground and preserves the previous scene during construction',t=>{
  const {city,levels,job,build,id}=flatCity(t);
  const first=build(job(82));
  const {surface}=first.userData;
  assert.equal(levels[0],1);
  let released=0,images=0;
  surface.children[0].geometry.addEventListener('dispose',()=>released++);
  surface.children[0].material.map.addEventListener('dispose',()=>images++);
  assert.equal(job(75),null);
  const j=job(3),work=buildSteps(city,j);
  assert.equal(work.next().done,false);
  assert.equal(first.parent,city.scene);
  assert.equal(city.tiles.get(id),first);
  assert.equal(j.group.parent,null);
  while(!work.next().done){}
  commit(city,j);
  assert.equal(first.parent,null);
  assert.equal(city.tiles.get(id).userData.surface,surface);
  assert.equal(released+images,0);
  assert.deepEqual(levels,[1,0]);
  const onward=build(job(-62,1));
  assert.equal(onward.userData.surface,surface);
  assert.equal(images,1);
  assert.equal(released,0);
  const distant=build(job(-177,2));
  assert.equal(released,1);
  assert.notEqual(distant.userData.surface,surface);
  disposeObject(distant);
});


test('wall occlusion never removes a batch poking over a roof or past a corner',()=>{
  const eye=new T.Vector3(0,1.71,5);
  const wall=wallScreen(eye,-3,0,3,0,0,6);
  assert.ok(wall);
  assert.equal(wallScreen(eye,3,0,-3,0,0,6),undefined);
  const box=(x,y,z)=>new T.Box3(new T.Vector3(x-2,0,z-2),new T.Vector3(x+2,y,z+2));
  assert.equal(behind([wall],eye,box(0,8,-17)),true);
  assert.equal(behind([wall],eye,box(0,28,-17)),false);
  assert.equal(behind([wall],eye,box(10,8,-17)),false);
  assert.equal(behind([wall],eye,box(0,2,2)),false);
});

test('far window coordinates mark only blank walls, keeping roof and existing glazing intact',()=>{
  const b=new Batch();
  b.panel(0,4,.2,6,6,0xffffff,6);
  const before=b.uv.slice(),start=b.tex.length;
  b.panel(0,4,0,6,8,0xffdddd);
  b.face([-1,8,1],[1,8,1],[1,8,-1],[-1,8,-1],0xeeccaa);
  const roof=b.uv.slice(-8);
  distantWalls(b,start,{height:8,floors:2,ground:0,type:1});
  assert.deepEqual(b.uv.slice(0,8),before);
  assert.deepEqual(b.uv.slice(-8),roof);
  assert.equal(b.uv[start*2+1],512);
  assert.equal(b.uv[start*2+5],514);
});

test('detail handoff releases old geometry exactly once and keeps shared material ownership',()=>{
  const scene=new T.Scene(),mat=new T.MeshLambertMaterial();
  const b=new Batch();b.box(0,2,-11,2,4,2,0xffffff);
  const old=b.mesh(mat),next=b.mesh(mat);
  scene.add(old,next);
  const view=new StreamView(),blend=new Handover(scene,mat);
  let oldDisposed=0,unexpected=0;
  old.geometry.addEventListener('dispose',()=>oldDisposed++);
  next.geometry.addEventListener('dispose',()=>unexpected++);
  mat.addEventListener('dispose',()=>unexpected++);
  view.sample(0,0,0,cameraAt(0,0));
  view.sample(0,-1,0,cameraAt(0,-1),.05);
  blend.tick(view,.05,false,false);
  assert.equal(blend.change([old],[next]),true);
  assert.ok(old.visible&&next.visible);
  assert.notEqual(old.material,mat);
  assert.notEqual(old.material,next.material);
  for(let i=0;i<30;i++)blend.tick(view,.016,false,false);
  assert.equal(oldDisposed,1);
  assert.equal(unexpected,0);
  assert.equal(blend.items.size,0);
  assert.equal(old.parent,null);
  assert.equal(next.parent,scene);
  assert.equal(next.material,mat);
  blend.tick(view,.05,true,false);
  assert.equal(blend.change([next],[]),false);
});


test('software house shells retain roof faces above and fabric panels on both sides',()=>{
  const b=new Batch();
  b.face([-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1],0xcc4141,S.roof);
  b.tri([-1,1,-1],[1,1,-1],[.6,2,1],0xcc4141,S.roof);
  b.panel(0,4,.2,2,2,0xffffff,S.flag);
  closeShell(b);
  let flags=0;
  for(let i=0;i<b.index.length;i+=3){
    const p=b.index[i];
    if(b.tex[p]===S.flag){flags++;continue}
    const a=new T.Vector3().fromArray(b.p,p*3);
    const v=new T.Vector3().fromArray(b.p,b.index[i+1]*3);
    const f=new T.Vector3().fromArray(b.p,b.index[i+2]*3);
    assert.ok(v.sub(a).cross(f.sub(a)).y>0);
    assert.ok(b.n[p*3+1]>0);
  }
  assert.equal(flags,4);
});


import {shape,prepareFootprints} from '../src/city/footprints.js';

test('skyline footprint fallback preserves centre, dimensions and orientation without a worker',()=>{
  const ring=[10,20,20,20,20,24,10,24];
  const [x,z,width,depth,a]=shape(ring);
  assert.deepEqual([x,z,a],[15,22,0]);
  assert.ok(Math.abs(width-9.36)<1e-6&&Math.abs(depth-3.692)<1e-6);
  if(typeof Worker==='undefined')assert.equal(prepareFootprints([]),null);
});

test('flight streaming coarsens tile partitioning, paving masks and street clutter, then restores on descent',t=>{
  const {city,job}=flatCity(t);
  city.low=false;city.compact=false;city.levels=ranges(false,false);
  city.agl=0;
  const ground0=job(0,0);
  assert.equal(ground0.next.pitch,48);
  assert.equal(ground0.next.res,1536);
  assert.equal(ground0.next.surfaceLevel,0);
  assert.equal(ground0.next.skipStreet,false);

  city.agl=38;
  const air1=job(0,1);
  assert.equal(air1.next.pitch,TILE,'flight tiles should merge into single whole-tile batches');
  assert.equal(air1.next.res,384,'flight ground masks should halve resolution');
  assert.equal(air1.next.surfaceLevel,2,'flight above 34 m should skip fine kerb/crosswalk surfaces');
  assert.equal(air1.next.skipStreet,true,'flight lod >= 1 should omit street-level storefronts/clutter');
  assert.equal(air1.next.street,null);
});

test('street clutter casts shadows only on lod 0 tiles, not distant lod 1 tiles',t=>{
  const {city,job}=flatCity(t);
  city.agl=0;
  city.world.stores={at:()=>[],query:()=>[]};
  city.world.stands={at:()=>[{x:10,z:10,a:0,i:0}]};
  city.world.addresses={at:()=>[]};
  city.world.furniture={at:()=>[]};
  city.world.streetParking={at:()=>[]};
  city.world.floor=()=>0;
  city.world.segments={at:()=>[],query:()=>[]};
  city.world.paving={cell:()=>({parts:[],ramps:[]}),typeAt:()=>0};
  const run=lod=>{
    const j=job(0,lod);
    for(const _ of buildSteps(city,j)){}
    return j.next.street;
  };
  const s0=run(0),s1=run(1);
  assert.ok(s0,'lod 0 tile with a stand should produce a street mesh');
  assert.ok(s1,'lod 1 tile with a stand should still render its street mesh');
  assert.equal(s0.castShadow,true,'lod 0 street clutter should cast shadows');
  assert.equal(s1.castShadow,false,'lod 1 street clutter (100-205 m) should not cast shadows');
});
