import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../src/render/geometry.js';
import {rng} from '../src/core/math.js';
import {retailProfile,retailSign} from '../src/scenery/retailAssets.js';
import {merchandiseProfile,merchandise,stock,wallBay,productFor} from '../src/scenery/merchandise.js';
import {units as nova} from '../src/world/sites/nova.js';
import {units as minho} from '../src/world/sites/minhoRetail.js';
import {floors as parque} from '../src/world/sites/bragaRetail.js';

test('branch names use the same chain profile without collapsing different concepts',()=>{
  const malls=[nova.flat(),minho,parque.flat()];
  for(const [a,b] of [['JD Sports','JD'],['Opticália','Opticalia'],['KIKO Milano','KIKO'],
    ["Levi's",'Levi’s'],['Flying Tiger','Flying Tiger Copenhagen'],['Pull & Bear','PULL&BEAR'],
    ['Pandora','PANDORA'],['Parfois','PARFOIS'],['Worten','worten']]){
    const profile=retailProfile(a);
    assert.ok(profile,a);
    assert.equal(profile,retailProfile(b));
    assert.ok(malls.filter(units=>units.some(q=>retailProfile(q.name)===profile)).length>=2,a);
  }
  assert.notEqual(retailProfile('SACOOR'),retailProfile('Sacoor Blue'));
  assert.notEqual(retailProfile('Cinemas NOS'),retailProfile('NOS'));
  const profile=retailProfile('Pandora'),light=new Batch(),dark=new Batch();
  retailSign(light,profile,8,4.31,.4);
  retailSign(dark,profile,8,4.31,.4,{ink:0x101010});
  assert.deepEqual(light.p,dark.p);
  assert.notDeepEqual(light.c,dark.c);
});

test('chains select distinct products from the same category and support type-only shops',()=>{
  for(const [name,items] of [['PARFOIS',['bags','purse','jewels']],['Vilanova',['bags','purse','optics']],
    ['PANDORA',['jewels','ring']],['JD',['shoes','shoes','cap']],['TIFFOSI',['denim','folded']],
    ['worten',['tech','phone','laptop']],['SEPHORA',['beauty','lipstick']]]){
    const profile=merchandiseProfile(name);
    assert.deepEqual(items.map((_,i)=>productFor(profile,i)),items);
  }
  assert.equal(merchandiseProfile('ECCO').type,'shoes');
  assert.equal(merchandiseProfile('Optivisão','optics').type,'optics');
  assert.equal(retailProfile('Optivisão'),undefined);
});

test('shared stock fits window, island and wall bays in each mall',()=>{
  const rand=rng(413);
  for(const q of [...nova.flat(),...minho,...parque.flat()]){
    const profile=merchandiseProfile(q.name,q.kind,q.color??0x333333);
    if(!profile||['washroom','play','clinic','parcels','beds'].includes(profile.type))continue;
    for(const [w,d,draw] of [[.8,.46,merchandise],[1.05,2.4,stock],[3.6,.72,null]]){
      const b=new Batch();
      if(draw)draw(b,{profile,w,d},rand);
      else wallBay(b,profile,w,d,rand);
      assert.ok(b.index.length&&b.p.every(Number.isFinite),q.name);
      for(let i=0;i<b.p.length;i+=3){
        if(Math.abs(b.p[i])>w/2+.05||Math.abs(b.p[i+2])>d/2+.05||b.p[i+1]<-.01||b.p[i+1]>3.2)
          assert.fail(q.name+' '+w+' x '+d+' at '+b.p.slice(i,i+3));
      }
    }
  }
});
