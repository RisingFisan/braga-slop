import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Crowd} from '../src/game/crowd.js';
import {outdoorLights} from '../src/render/lampGrid.js';

function person(overrides={}){
  return {
    root:{visible:true},
    body:{root:{scale:{x:1}},pivot:{visible:false},shadow:{visible:false},phase:.25,blend:1},
    far:true,x:1,z:2,a:.4,proxyY:.02,proxyVariant:0,speed:1.2,fade:.75,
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

test('crowd proxies preserve exact per-walker dyes, stride phase, fade, proportions and bounded draw calls',()=>{
  const lampGrid={value:null},headlights={value:new T.Vector4()};
  const mat=Object.assign(new T.MeshLambertMaterial({vertexColors:true}),{
    _uniforms:{lampGrid,daylight:{value:1},outdoor:{value:1},headlights,travelDir:{value:new T.Vector3()}},
  });
  const crowd=new Crowd(mat,8);
  assert.ok(crowd.meshes.length<=4,'distant crowd should use at most 4 instanced draw calls');
  for(const mesh of crowd.meshes){
    const box=new T.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
    assert.ok(box.max.y>=1.70&&box.max.y<=1.78,`proxy height ${box.max.y} must match people.bin.gz (~1.75 m)`);
    // Guard against WebGL2's 16-slot MAX_VERTEX_ATTRIBS floor (instanceMatrix uses 4 slots).
    const slots=Object.keys(mesh.geometry.attributes).length+4;
    assert.ok(slots<=12,`proxy uses ${slots} vertex attribute slots (must stay safely <= 12)`);
  }
  const walker={
    root:{scale:{x:1}},pivot:{visible:false},shadow:{visible:false},phase:.375,blend:.9,
    colors:{
      skin:0x412822,shirt:0x7c2231,pants:0x283649,hair:0x19191b,shoe:0xf7edd9,
      cut:4,dress:true,short:true,skirt:false,shorts:false,hat:0xf9ac23,bag:0x52603c,socks:0xfaf6ee,frame:1,
    },
  };
  const variant=crowd.variant(walker);
  assert.equal(variant,2,'dress with hat should select the dress + compact head silhouette');
  const moving=person({body:walker,proxyVariant:variant,speed:1.4,fade:.6});
  const still=person({body:{...walker,blend:0},proxyVariant:variant,stationary:true,speed:0,fade:1});
  crowd.update([moving,still]);
  const attrs=crowd.meshes[variant].userData.attrs;
  assert.deepEqual(Array.from(attrs.iDyeA.array.slice(0,4)),[0x412822,0x7c2231,0x283649,0xfaf6ee]);
  assert.deepEqual(Array.from(attrs.iDyeB.array.slice(0,4)),[0xf9ac23,0xf7edd9,0x52603c,1|2|4|8|16|32|64]);
  assert.ok(Math.abs(attrs.iAnim.array[0]-.375*Math.PI*2)<1e-5);
  assert.ok(attrs.iAnim.array[1]>.2,'moving proxy should animate stride');
  assert.ok(Math.abs(attrs.iAnim.array[2]-.6)<1e-5,'proxy should forward dither fade');
  assert.equal(attrs.iAnim.array[5],0,'stationary proxy should have zero stride');
  const shader={...T.ShaderLib.standard,uniforms:{}};
  crowd.material.onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes('crowdHex('));
  assert.ok(shader.fragmentShader.includes('if(_cf>=vFade)discard;'));
  assert.ok(shader.fragmentShader.includes(outdoorLights(true)));
});
