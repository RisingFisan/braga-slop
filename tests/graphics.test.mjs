import test from 'node:test';
import assert from 'node:assert/strict';
import {PRESETS,RENDER_SCALES,graphicsDefaults,graphicsPreset,applyGraphicsPreset} from '../src/settings/graphics.js';
import {profile,save} from '../src/progress/profile.js';

test('graphics presets cover the intended detail, resolution, shadow and effect levels',()=>{
  assert.deepEqual(graphicsDefaults(false),PRESETS.high);
  assert.deepEqual(graphicsDefaults(true),PRESETS.low);
  assert.deepEqual(RENDER_SCALES,[1,.85,.7,.55]);
  const data={...PRESETS.high};
  assert.equal(graphicsPreset(data),'high');
  data.effects=false;
  assert.equal(graphicsPreset(data),'custom');
  assert.equal(applyGraphicsPreset(data,'balanced'),true);
  assert.deepEqual(data,{...PRESETS.balanced});
  assert.equal(graphicsPreset(data),'balanced');
  assert.equal(applyGraphicsPreset(data,'missing'),false);
});

test('old saves keep their lighting look and malformed graphics values are clamped',()=>{
  const storeValue={data:null};
  const store={getItem:()=>storeValue.data,setItem:(key,value)=>storeValue.data=value};
  const full=profile(null,false);
  const old={...full,low:true};
  delete old.renderScale;delete old.shadows;delete old.effects;
  storeValue.data=JSON.stringify(old);
  const migrated=profile(store);
  assert.deepEqual([migrated.renderScale,migrated.shadows,migrated.effects],[1,true,false]);
  old.low=false;old.renderScale=.123;old.shadows='yes';old.effects=null;
  storeValue.data=JSON.stringify(old);
  const repaired=profile(store);
  assert.deepEqual([repaired.renderScale,repaired.shadows,repaired.effects],[1,true,true]);
});

test('old presets restore texture quality and custom overrides persist independently',()=>{
  for(const [id,settings] of Object.entries(PRESETS)){
    const old={...profile(null,false),...settings};
    delete old.textures;
    const store={getItem:()=>JSON.stringify(old)};
    assert.equal(graphicsPreset(profile(store)),id);
    old.textures=(settings.textures+1)%4;
    assert.equal(profile(store).textures,old.textures);
    assert.equal(graphicsPreset(profile(store)),'custom');
  }
});

test('graphics choices survive a save round trip',()=>{
  let raw;
  const store={getItem:()=>raw,setItem:(key,value)=>raw=value};
  const data=profile(store,false);
  applyGraphicsPreset(data,'low');
  assert.equal(save(data,store),true);
  const loaded=profile(store,false);
  assert.deepEqual([loaded.low,loaded.renderScale,loaded.shadows,loaded.effects],[true,.7,false,false]);
  assert.equal(graphicsPreset(loaded),'low');
});

import {ADVANCED,adaptScale,pixelCap,recommendation,PRESET_ORDER} from '../src/settings/graphics.js';
import {PostFX} from '../src/render/post.js';

test('five presets survive migration, do not overwrite gameplay, and reject unsafe keys',()=>{
  assert.deepEqual(PRESET_ORDER,['potato','low','balanced','high','ultra']);
  for(const id of PRESET_ORDER){
    let raw;
    const store={getItem:()=>raw,setItem:(key,value)=>raw=value};
    const data=profile(store);
    data.activity='busy';
    applyGraphicsPreset(data,id);
    save(data,store);
    const restored=profile(store);
    assert.equal(graphicsPreset(restored),id);
    assert.equal(restored.activity,'busy');
    for(const key of Object.keys(ADVANCED)){
      raw=JSON.stringify({...data,[key]:-4});
      const v=profile(store)[key];
      assert.ok(Number.isInteger(v)&&v>=0&&v<ADVANCED[key].length-1);
    }
  }
  assert.equal(applyGraphicsPreset({},'__proto__'),false);
});
test('resolution budgets, timing dead band and capability recommendations',()=>{
  assert.equal(pixelCap(PRESETS.ultra,false,false),3840);
  assert.ok(pixelCap(PRESETS.low,false,false)*.7>=1600);
  assert.equal(pixelCap(PRESETS.low,true,true),542);
  assert.ok(adaptScale(.7,.7,24,60)<.7);
  assert.equal(adaptScale(.7,.7,16.67,60),.7);
  assert.ok(adaptScale(.6,.7,16.67,60)>.6);
  assert.equal(adaptScale(.7,.7,5,60),.7);
  assert.equal(adaptScale(.65,1,44,60),.65);
  assert.equal(recommendation(8,true,false),'potato');
  assert.equal(recommendation(8,false,true),'low');
  assert.equal(recommendation(18,false,false),'balanced');
});
test('changing post quality releases history and disabling effects frees render targets',()=>{
  const post=new PostFX({capabilities:{isWebGL2:true},getContext:()=>({getExtension:()=>true})});
  post.configure(PRESETS.ultra);post.setEnabled(true);
  post.inputScale=.7;post.ensureOutput(1280,720);
  assert.equal(post.sceneTarget.width,896);
  assert.equal(post.history.width,1280);
  let freed=false;
  post.history.addEventListener('dispose',()=>{freed=true});
  post.configure(PRESETS.high);
  assert.ok(freed);
  post.ensureOutput(1280,720);
  assert.equal(post.history,null);
  post.setEnabled(false);
  assert.equal(post.bloomTargets.length,0);
  assert.equal(post.sceneTarget,null);
  post.dispose();
});
