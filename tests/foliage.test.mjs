import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {world} from './world.mjs';
import {Scenery,tree,orangeTree} from '../src/scenery/props.js';
import {Batch} from '../src/render/geometry.js';
import {S} from '../src/render/surfaces.js';
import {foliageMaterials} from '../src/scenery/foliageScene.js';

test('park trees retain species, position and a single flight obstacle across detail changes',()=>{
  const scenery=new Scenery(new T.Scene(),world,{main:new T.MeshLambertMaterial()});
  function sample(x,z,compact){
    scenery.update(x,z,compact,true,compact);
    const result=new Map();
    for(const [name,t] of Object.entries(scenery.types)){
      if(!t.detail)continue;
      assert.ok(t.geo.boundingBox.containsBox(t.detail.geo.boundingBox));
      for(const m of t.instances){
        const key=m.elements.slice(12,15).join('|');
        assert.ok(!result.has(key));
        result.set(key,[name,...m.elements]);
      }
      for(const m of t.detail.instances)assert.ok(t.instances.includes(m));
    }
    return result;
  }
  const old=sample(448,993,false),next=sample(503,1002,true);
  let shared=0;
  for(const [k,v] of old)if(next.has(k)){
    assert.deepEqual(next.get(k),v);
    shared++;
  }
  assert.ok(shared>35,'expected shared tree cover in Parque da Ponte, saw '+shared);
});

test('street and orchard meshes use both foliage masks and have finite geometry',()=>{
  for(const build of [b=>tree(b,31),b=>orangeTree(b,1,1,1,27,1,true)]){
    const b=new Batch();build(b);
    for(const layer of [S.sprig,S.leaves])assert.ok(b.tex.some(t=>(t&127)===layer));
    for(const a of [b.p,b.n,b.uv])assert.ok(a.every(Number.isFinite));
  }
});

test('grass fades completely before the 9 m streaming step cutoff',()=>{
  const base=new T.MeshLambertMaterial();
  base.customProgramCacheKey=()=>'prop-test';
  const f=foliageMaterials(base);
  for(const extent of [16,24]){
    f.grassRange(extent);
    const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <clipping_planes_fragment>'};
    f.grass.onBeforeCompile(shader);
    const [start,end]=shader.uniforms.leafDistances.value.toArray();
    assert.ok(start>0&&start<end);
    assert.ok(end<=extent-9,`grass fade end ${end} must finish before 9 m step cutoff ${extent-9}`);
    assert.ok(shader.fragmentShader.includes('if(noise>=treeCoverage)discard;'));
  }
});
