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
