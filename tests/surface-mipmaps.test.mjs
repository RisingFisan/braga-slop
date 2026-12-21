import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {surfaceArrays,releaseAfterUpload} from '../src/render/surfaceMipmaps.js';
import {S} from '../src/render/surfaces.js';

test('both GPU mip chains share the original pixels and filter sRGB before interpolation',()=>{
  const count=S.display+1,size=4,bytes=size*size*4;
  const data=new Uint8Array(count*bytes);
  for(let i=0;i<count;i++)data.fill(i,i*bytes,(i+1)*bytes);
  const {tiles,tilesHigh}=surfaceArrays(data,size,count,8);
  assert.deepEqual([tiles.image.depth,tilesHigh.image.depth],[49,48]);
  let layer=0;
  for(const t of [tiles,tilesHigh]){
    assert.equal(t.image.data.buffer,data.buffer);
    assert.equal(t.mipmaps.length,0);
    assert.equal(t.generateMipmaps,true);
    assert.equal(t.colorSpace,T.SRGBColorSpace);
    assert.equal(t.minFilter,T.LinearMipmapLinearFilter);
    assert.equal(t.anisotropy,8);
    for(let i=0;i<t.image.depth;i++){
      assert.ok(t.image.data.subarray(i*bytes,(i+1)*bytes).every(v=>v===layer));
      layer++;
    }
    const all=Array.from({length:t.image.depth},(_,i)=>i);
    assert.deepEqual([...t.layerUpdates],all);
    t.clearLayerUpdates();
    t.onUpdate(t);
    assert.deepEqual([...t.layerUpdates],all);
  }
  assert.equal(layer,count);
});

test('a growing atlas cannot silently exceed the tested per-array depth',()=>{
  assert.throws(()=>surfaceArrays(new Uint8Array(99*4),1,99,1),/two-array/);
});

test('surface staging is released and rearmed after partial and repeated context losses',()=>{
  let builds=0;
  const generate=()=>Object.values(surfaceArrays(new Uint8Array(97*4).fill(++builds),1,97,1));
  const textures=generate(),restore=releaseAfterUpload(textures,generate);
  restore();
  assert.equal(builds,1);
  for(const n of [1,2,2]){
    for(const t of textures.slice(0,n)){
      t.clearLayerUpdates();
      t.onUpdate(t);
      assert.equal(t.image.data,null);
      assert.equal(t.layerUpdates.size,t.image.depth);
    }
    const version=textures[0].version;
    restore();
    assert.equal(textures[0].version,version+1);
    assert.equal(textures[0].image.data.buffer,textures[1].image.data.buffer);
    for(const t of textures)assert.equal(t.image.data[0],builds);
  }
  assert.equal(builds,4);
});
