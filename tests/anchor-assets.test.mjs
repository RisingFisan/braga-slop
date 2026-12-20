import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rng} from '../src/core/math.js';
import {Batch} from '../src/render/geometry.js';
import {S} from '../src/render/surfaces.js';
import {fixtures} from '../src/world/sites/nova.js';
import {aisle,register,continente,pingoDoce} from '../src/scenery/supermarket.js';
import {electronics,showroom} from '../src/scenery/homeRetail.js';
import {merchandise} from '../src/scenery/merchandise.js';

function within(name,w,d,build){
  const b=new Batch();
  build(b);
  assert.ok(b.index.length&&b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite),name);
  for(let i=0;i<b.p.length;i+=3){
    const x=b.p[i],y=b.p[i+1],z=b.p[i+2];
    if(Math.abs(x)>w/2+.001||Math.abs(z)>d/2+.001||y<-.001||y>5.53)
      assert.fail(name+' at '+[x,y,z]+' outside '+[w,d]);
  }
  assert.ok(!b.tex.includes(S.screen),name+' used the municipal screen');
  return b;
}

test('IKEA room sets fit their original islands and flat packs stay downstairs',()=>{
  const rand=rng(774);
  for(const [l,floor] of fixtures.entries()){
    if(l===2)continue;
    const rooms=floor.filter(q=>q.kind==='room'&&q.name==='IKEA');
    const expected=['living','kitchen','bedroom','dining','office','storage'];
    if(l===0)expected.push('warehouse');
    assert.deepEqual(new Set(rooms.map(q=>q.range)),new Set(expected));
    for(const {range,w,d} of rooms)within(range,w,d,b=>showroom(b,range,rand));
  }
});

test('both Worten island sizes fit and the Mobile window uses text-free devices',()=>{
  const rand=rng(713);
  const ranges=new Set(fixtures[0].filter(f=>f.name==='Worten'&&f.kind==='display').map(f=>f.range));
  assert.deepEqual(ranges,new Set(['tv','devices','washer','oven','fridge']));
  for(const range of ranges)for(const [w,d] of [[1.14,3],[1.55,2.4]]){
    const b=within(range,w,d,b=>electronics(b,w,d,range,rand));
    if(range==='devices'||range==='tv')assert.ok(b.tex.includes(S.display));
  }
  const b=within('Mobile',.62,.46,b=>merchandise(b,{name:'worten',w:.62,d:.46},rand));
  assert.ok(b.tex.includes(S.display));
});

test('shelf stock, fresh food, refrigerator handles and lane lights stay within the fixtures',()=>{
  const rand=rng(987);
  for(const [w,d,accent] of [[1.23,7.8,pingoDoce],[1.55,6,continente],[1.62,14,continente]]){
    for(const kind of ['cold','cartons','cans','drinks','produce','bakery']){
      const b=within(kind,w,d,b=>aisle(b,{w,d},kind,accent,rand));
      if(!['produce','bakery'].includes(kind))assert.ok(b.tex.includes(S.groceries));
    }
  }
  for(const [w,d] of [[1.56,4.52],[1.52,4.6],[2.4,.9],[3.8,.88]])
    within('register',w,d,b=>register(b,w,d,continente,true));
  assert.ok(S.display!==S.groceries&&S.display<S.mirrorGlass);
});
