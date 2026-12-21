import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Batch} from '../src/render/geometry.js';
import {Skyline} from '../src/city/skyline.js';
import {City} from '../src/city/city.js';
import {streamBudget,StreamView,cells} from '../src/city/streaming.js';
import {EnvProbe} from '../src/render/envprobe.js';
import {PRESETS,BENCHMARKS,pixelCap,graphicsDevice} from '../src/settings/graphics.js';
import {PostFX} from '../src/render/post.js';

test('round primitives share vertices, close at the poles and keep outward normals under rotation',()=>{
  for(const [kind,draw,count] of [
    ['ellipsoid',b=>b.ell(0,0,0,2,.81,1.3,0xffffff,12,6),62],
    ['taper',b=>b.cyl(0,0,0,.7,1,2.4,0xffffff,16,0,.3,.85),64],
    ['moulding',b=>b.moulding(0,0,0,1.9,.12,.19,0xffffff),32]
  ]){
    const b=new Batch();
    b.in(1,.2,-4,.56,()=>draw(b));
    assert.equal(b.tex.length,count,kind);
    const v=i=>new T.Vector3().fromArray(b.p,i*3);
    const n=i=>new T.Vector3().fromArray(b.n,i*3).divideScalar(127);
    for(let i=0;i<count;i++)assert.ok(Math.abs(n(i).length()-1)<1e-6);
    for(let i=0;i<b.index.length;i+=3){
      const [a,c,d]=b.index.slice(i,i+3);
      const face=v(c).sub(v(a)).cross(v(d).sub(v(a)));
      assert.ok(face.dot(n(a).add(n(c)).add(n(d)))>0,kind+' inverted or collapsed triangle '+i/3);
    }
  }
});

test('over-budget frames yield district generation without starving it',()=>{
  const sky={air:{pending:[1],stream(){this.pending.pop()}},tracked:new Map()};
  const sync=()=>Skyline.prototype.sync.call(sky,new Map(),-1);
  sync();sync();sync();
  assert.equal(sky.air.pending.length,1);
  sync();
  assert.equal(sky.air.pending.length,0);
  for(const low of [false,true]){
    const ground=streamBudget(low,false,0,.016),flight=streamBudget(low,false,45,.016);
    assert.ok(ground>flight&&flight>streamBudget(low,false,45,.08));
    const fast=streamBudget(low,false,45,.007);
    assert.ok(fast<flight&&fast>flight*.7);
    assert.equal(streamBudget(low,false,45,.007,true),flight);
  }
});

test('prediction at high refresh rate still follows actual flight speed',()=>{
  const view=new StreamView();
  for(let i=0;i<500;i++)view.sample(i*.16,0,0,null,.002);
  assert.ok(view.speed>79&&view.speed<=80);
  assert.ok(view.aheadX-view.x>53);
  view.sample(0,0,100,null,.016,true);
  for(const [levels,low] of [[[40,87,156,259],true],[[124,245,404,565],false]]){
    const jobs=[...cells(view,levels,new Map(),{height:()=>0},low)];
    assert.equal(jobs.find(j=>j.d===0).lod,2);
  }
});

test('prefetched sites remain resident under pressure while still on the route',()=>{
  const mesh={visible:false},site={r:330,x:126,z:-105,mesh,used:1};
  const city={view:{distance:()=>361,reach:()=>338},sites:[site],cycle:10,
    agl:0,low:true,bytes:64*1048576,showSite(){}};
  City.prototype.landmarks.call(city,[],0);
  assert.equal(site.used,10);
  assert.equal(site.mesh,mesh);
});

test('preset output limits, float-target fallback and 4K auxiliary buffer budgets',()=>{
  assert.deepEqual(Object.keys(BENCHMARKS),Object.keys(PRESETS));
  for(const [key,[width,height,fps]] of Object.entries(BENCHMARKS)){
    assert.equal(width/height,16/9);
    assert.ok(pixelCap(PRESETS[key],false,false)>=width);
    assert.ok(fps>=30);
  }
  for(const available of [false,true]){
    const post=new PostFX({capabilities:{isWebGL2:true},getContext:()=>({getExtension:()=>available})});
    post.configure(PRESETS.ultra);
    post.setEnabled(true);
    assert.equal(post.enabled,available);
    if(available){
      post.ensureOutput(3840,2160);
      assert.equal(post.aoTargetA.width,1920);
      assert.equal(post.history.width,3840);
      assert.equal(post.sceneTarget.width,3840);
    }
    for(const pass of [post.shaftMat,post.aoMat,post.ssrMat]){
      const src=pass.fragmentShader;
      assert.ok(src.includes('uniform mat4 invProj')&&src.indexOf('uniform mat4 invProj')<src.indexOf('vec3 viewPosFromDepth'));
    }
    post.dispose();
  }
});

test('an integrated GPU starts compact while desktop GPUs retain their effects',()=>{
  for(const name of ['Intel(R) UHD Graphics 620','Intel Iris Xe','AMD Radeon(TM) Graphics','Mali-G78'])
    assert.deepEqual(graphicsDevice(name),{compact:true,software:false});
  assert.deepEqual(graphicsDevice('AMD Radeon RX 6900 XT'),{compact:false,software:false});
  assert.deepEqual(graphicsDevice('SwiftShader'),{compact:true,software:true});
  assert.equal(graphicsDevice('',true).compact,true);
});

test('outdoor probe refresh spreads teleports over six frames and suspends in flight',()=>{
  const probe=new EnvProbe(null,{uniforms:{envStrength:{value:1}}});
  const game={camera:{position:new T.Vector3()},city:{agl:0}},faces=[];
  probe.enabled=true;
  probe.capture=(scene,pos,g,room,i)=>{faces.push(i);if(i===5)probe.hasCaptured=true};
  for(let i=0;i<7;i++)probe.update(game);
  assert.deepEqual(faces,[0,1,2,3,4,5]);
  game.camera.position.x=210;
  probe.update(game);
  assert.equal(faces.at(-1),0);
  game.city.agl=37;
  for(let i=0;i<10;i++)probe.update(game);
  assert.equal(faces.length,7);
  game.city.agl=0;
  probe.update(game);
  assert.equal(faces.at(-1),0);
  assert.equal(faces.length,8);
});
