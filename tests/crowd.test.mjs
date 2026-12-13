import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Crowd} from '../src/game/crowd.js';

function person(overrides={}){
  return {
    root:{visible:true},
    body:{root:{scale:{x:1}},pivot:{visible:false},shadow:{visible:false}},
    far:true,x:1,z:2,a:.4,proxyY:.02,proxyVariant:0,
    ...overrides,
  };
}

test('distant walkers draw through shared instanced proxies and clear cleanly',()=>{
  const crowd=new Crowd(new T.MeshLambertMaterial({vertexColors:true}),8);
  const near=person({far:false,proxyVariant:1});
  const far=person({x:12,z:-8,a:1.2,proxyVariant:0});
  crowd.update([near,far]);
  assert.equal(crowd.group.visible,true);
  assert.equal(crowd.meshes[0].count,1);
  assert.equal(crowd.meshes[1].count,0);
  assert.equal(crowd.meshes[2].count,0);
  const matrix=new T.Matrix4();
  crowd.meshes[0].getMatrixAt(0,matrix);
  const position=new T.Vector3().setFromMatrixPosition(matrix);
  assert.ok(Math.abs(position.x-12)<1e-5&&Math.abs(position.y-.02)<1e-5&&Math.abs(position.z+8)<1e-5);
  crowd.clear();
  assert.equal(crowd.group.visible,false);
  assert.ok(crowd.meshes.every(m=>m.count===0&&!m.visible));
});

test('proxy variants follow the walker colours and pose without exceeding the pool',()=>{
  const crowd=new Crowd(new T.MeshLambertMaterial({vertexColors:true}),2);
  const walker={colors:{shirt:0xe76a54,pants:0x48424a,skin:0xe0a47c,hair:0x382520},phase:.2};
  const variant=crowd.variant(walker);
  assert.ok(Number.isInteger(variant)&&variant>=0&&variant<crowd.meshes.length);
  const people=Array.from({length:6},(_,i)=>person({proxyVariant:variant,x:i,z:0}));
  crowd.update(people);
  assert.equal(crowd.meshes[variant].count,2);
});
