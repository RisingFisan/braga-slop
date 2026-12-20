import {test} from 'node:test';
import assert from 'node:assert/strict';
import {appearance,choices,outfit,swatches,wardrobe} from '../src/game/looks.js';
import {translations} from '../src/ui/portuguese.js';
import {profile,save} from '../src/progress/profile.js';

test('only new and unfinished profiles need initial character setup',()=>{
  let raw;
  const store={getItem:()=>raw,setItem:(_,value)=>raw=value};
  const data=profile(store);
  assert.equal(data.started,false);
  save(data,store);
  assert.equal(profile(store).started,false);
  delete data.started;
  save(data,store);
  assert.equal(profile(store).started,true);
});

test('each appearance choice belongs to exactly one translated character category',()=>{
  const keys=wardrobe.flatMap(([,features])=>features);
  assert.deepEqual(keys.sort(),Object.keys(choices).sort());
  for(const [name] of wardrobe)assert.ok(translations[name],name);
});

test('sheer tights, fishnets and opaque tights keep distinct saved styles and custom dyes',()=>{
  assert.deepEqual(choices.socks[1].slice(4),['Sheer tights','Fishnets','Opaque tights']);
  let raw;
  const store={getItem:()=>raw,setItem:(_,s)=>raw=s};
  for(const socks of [4,5,6]){
    const p=profile(store);
    p.appearance=appearance({socks,dress:1,sockColour:'#2d1234'});
    save(p,store);
    const look=outfit(profile(store).appearance);
    assert.equal(look.socks,socks);
    assert.equal(look.sockColour,0x2d1234);
  }
});

test('short palettes preserve legacy colours and custom dyes survive reload across outfits',()=>{
  const appearanceData={shirt:'#00ab31',pants:'#d4310e',shoe:'#bb03ad',sockColour:'#000004',
    dressColour:'#7f0866',bag:'#000000',hatColour:'#36786a',frameColour:'#b8a985'};
  assert.deepEqual(Object.keys(swatches).sort(),Object.keys(appearanceData).sort());
  for(const [key,indices] of Object.entries(swatches)){
    const old=choices[key][1].length-1;
    assert.ok(indices.length<=8&&indices.every(i=>i<=old));
    assert.equal(appearance({[key]:old})[key],old);
    for(const invalid of ['#fff','green','#abcdgg','123456','#01234567',-1,null,{}]){
      assert.equal(appearance({[key]:invalid})[key],0);
    }
  }
  assert.equal(appearance({skin:'#000000'}).skin,0);
  let raw;
  const store={getItem:()=>raw,setItem:(_,s)=>raw=s};
  const p=profile(store);
  p.appearance=appearance({...appearanceData,socks:5,dress:2});
  save(p,store);
  const saved=profile(store).appearance;
  assert.equal(saved.socks,5);
  const separates=outfit({...saved,dress:0});
  assert.equal(outfit(saved).shirt,0x7f0866);
  assert.equal(separates.pack,0);
  assert.equal(outfit({bag:1}).pack,null);
  for(const key of ['shirt','pants','shoe','sockColour','hatColour','frameColour'])assert.equal(separates[key],parseInt(appearanceData[key].slice(1),16));
});
