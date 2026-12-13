import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {world as w} from './world.mjs';
import {TILE,cellKey} from '../src/world/spatial.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {Aerial,coverageIndex,coverageTexture} from '../src/city/aerial.js';
import {Skyline} from '../src/city/skyline.js';

w.flightSites=setupLandmarks(w);

test('the aerial mask covers every surveyed building without aliasing landmark slots',()=>{
  const tex=coverageTexture(),indices=new Map();
  for(const h of w.allBuildings){
    const i=Math.floor(h.x/TILE),j=Math.floor(h.z/TILE),k=coverageIndex(i,j);
    assert.ok(k>=w.flightSites.length&&k<tex.image.data.length);
    assert.equal(indices.get(k)??cellKey(i,j),cellKey(i,j));
    indices.set(k,cellKey(i,j));
  }
});

test('each street chunk takes over only when its mesh has arrived',()=>{
  const scene=new T.Scene(),sky=new Skyline(scene,w,true);
  const x=-3,z=1,key=cellKey(x,z),tiles=new Map();
  const index=coverageIndex(x,z),mask=sky.cover.image.data;
  sky.update(-202,114,true,false,0);
  sky.sync(tiles);
  assert.equal(mask[index],0);
  tiles.set(key,{userData:{lod:3}});
  sky.sync(tiles);
  assert.equal(mask[index],125);
  const version=sky.cover.version;
  sky.sync(tiles);
  assert.equal(sky.cover.version,version);
  tiles.set(key,{userData:{lod:1}});
  sky.sync(tiles);
  assert.equal(mask[index],255);
  tiles.clear();sky.sync(tiles);
  assert.equal(mask[index],0);
  assert.equal(sky.air.tiles.size,0);
});

// Geometry and resource ownership can be checked in Node without rasterising
// the terrain. The browser uses the normal CanvasRenderingContext2D.
function canvas(t){
  const before=globalThis.document;
  const methods='beginPath moveTo lineTo closePath fill stroke setLineDash save restore translate rotate fillRect roundRect strokeRect arc ellipse setTransform';
  const g=Object.fromEntries(methods.split(' ').map(k=>[k,()=>{}]));
  globalThis.document={createElement(type){
    assert.equal(type,'canvas');
    return {getContext:()=>g};
  }};
  t.after(()=>{if(before)globalThis.document=before;else delete globalThis.document});
}
function finish(a){
  const budget=a.pending.length+2;
  for(let i=0;a.pending.length;i++){
    assert.ok(i<budget,'all jobs should finish');
    a.stream();
  }
}

test('airborne district stream swaps in real landmark silhouettes and releases resources on landing',t=>{
  canvas(t);
  const scene=new T.Scene(),cover=coverageTexture(),valley=new T.Texture();
  const a=new Aerial(scene,w,cover,valley),data=cover.image.data;
  let sharedFreed=false;
  valley.addEventListener('dispose',()=>sharedFreed=true);
  a.request(-34,204,true,true,0);
  assert.equal(a.pending.length,0);
  a.request(-34,204,true,true,144);
  a.stream();
  assert.equal(a.tiles.size,1);
  assert.ok([...a.tiles.values()][0].precise);
  finish(a);a.mark(data);
  assert.ok(a.tiles.size<85);
  assert.ok([...a.tiles.values()].some(t=>t.forest?.count>32));
  assert.ok([...a.tiles.values()].some(t=>t.far));
  assert.equal(data[coverageIndex(-1,1)],46);
  const partial=[...a.tiles.values()].find(t=>t.roofs?.userData.active&&t.roofs.userData.active!==0xffff);
  assert.ok(partial,'a distant district should hand over one street cell at a time');
  const district=a.tiles.get(cellKey(-1,0)),roofs=district.roofs;
  const {h,key,start}=roofs.userData.fronts[0],uv=roofs.geometry.attributes.uv.array;
  const owner=uv[start],street={userData:{lod:2,cx:h.minX-149,cz:h.z}},tiles=new Map([[key,street]]);
  a.mark(data,tiles);
  assert.equal(uv[start],-owner);
  street.userData.cx=h.x;
  a.mark(data,tiles);
  assert.equal(uv[start],owner);
  const se=w.flightSites.find(s=>s.x===-180&&s.z===9);
  const proxy=a.features.get(se);
  assert.ok(proxy?.visible);
  assert.equal(data[w.flightSites.indexOf(se)],255);
  se.mesh={visible:true};
  a.mark(data);
  assert.equal(proxy.visible,false);
  delete se.mesh;
  a.mark(data);
  assert.equal(proxy.visible,true);
  a.uniforms.daylight.value=.05;a.stream();
  assert.ok(a.lamps?.geometry.attributes.position.count>200);
  a.uniforms.daylight.value=1;a.stream();
  assert.equal(a.lamps.visible,false);
  const tile=[...a.tiles.values()].find(t=>t.forest&&t.roofs);
  const resources=[tile.ground.geometry,tile.ground.material,tile.ground.material.map,
    tile.roofs.geometry,tile.forest,proxy.geometry,a.lamps.material,a.lamps.geometry];
  const disposed=new Set();
  for(const obj of resources)obj.addEventListener('dispose',()=>disposed.add(obj));
  a.request(-34,204,true,true,0);
  assert.equal(a.pending.length,0);
  assert.equal(a.tiles.size,0);
  assert.equal(a.features.size,0);
  assert.equal(scene.children.length,0);
  assert.equal(disposed.size,resources.length);
  assert.equal(sharedFreed,false);
});

test('Cávado water stays a separate mesh at the surveyed waterline through a detail change',t=>{
  canvas(t);
  const scene=new T.Scene(),a=new Aerial(scene,w,coverageTexture(),new T.Texture());
  const x=-3292,z=-4940;
  a.request(x,z,true,true,86);
  a.stream();
  const id=cellKey(Math.floor(x/(TILE*4)),Math.floor(z/(TILE*4)));
  const tile=a.tiles.get(id),water=tile.water;
  assert.ok(water?.isMesh&&water!==tile.ground);
  const pos=water.geometry.attributes.position,y=w.hydro.at(x,z).y;
  assert.ok(Number.isFinite(y));
  assert.ok(Array.from({length:pos.count},(_,i)=>pos.getY(i)).some(h=>Math.abs(h-y)<.01));
  const map=tile.ground.material.map;
  let disposed=false;
  map.addEventListener('dispose',()=>disposed=true);
  a.request(x+1170,z,true,true,225);
  finish(a);
  assert.equal(a.tiles.get(id).water,water);
  assert.ok(disposed);
  assert.ok(a.tiles.get(id).far);
  a.request(x+1170,z,true,true,0);
  assert.equal(scene.children.length,0);
});

