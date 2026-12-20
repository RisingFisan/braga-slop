import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,places,place} from './world.mjs';
import {foodIndex,approach} from '../src/world/food.js';
import {Language} from '../src/ui/language.js';
import {Gazetteer} from '../src/ui/gazetteer.js';
import {nextCustomer} from '../src/game/visits.js';
import {Jobs} from '../src/jobs/jobs.js';
import {profile} from '../src/progress/profile.js';
import {contracts} from '../src/jobs/contracts.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {addresses} from '../src/scenery/addresses.js';

const food=foodIndex(w,places);
const data=profile(null);
const dir=new Gazetteer(w,places,new Language(data,places,contracts(places,w)));
test('food, cafés and groceries are separate from discoveries and searchable in either language',()=>{
  const src=place('arco'),seen=new Set();
  for(const name of ['food','cafes','groceries']){
    const list=dir.search('',src,name);
    assert.ok(list.length>=100);
    for(const entry of list){
      assert.equal(dir.find(entry.id),entry);
      assert.equal(entry.group,name);
      assert.ok(!seen.has(entry.id)&&!place(entry.id));
      seen.add(entry.id);
    }
  }
  assert.equal(seen.size,w.businesses.length);
  for(const [text,match] of [['McDonalds','McDonald'],['Pingo Doce Braga Shopping','Pingo Doce'],
    ['Tibias','Tíbias'],['Belga','Taberna Belga'],['Continente Nova Arcada','Continente']]){
    assert.ok(dir.search(text,src)[0]?.name.includes(match),text);
  }
  assert.ok(dir.search('supermercado',src).length>55);
  assert.ok(dir.search('restaurant',src,'food').length>250);
  assert.ok(food.hubs.get('bragaparque').length>=25);
});
test('every selected business can be entered at its public door, including shared entrances',()=>{
  for(const shop of food.stops){
    const {x,z,a}=shop,level=w.infra.spawn(x,z,shop.level);
    const point={...(level===null?w.openAt(x,z,.5):{x,z}),level,y:w.floor(x,z,level)};
    assert.ok(!w.blocked(point.x,point.z,.31,0,true,level),shop.id);
    assert.equal(approach(w,food,{p:point,yaw:a},shop.id),shop,shop.id);
    assert.equal(approach(w,food,{p:point,yaw:a,driving:true},shop.id),null);
    assert.ok(food.doors.get(shop.door).includes(shop));
  }
});
test('delivery offers persist from counter to customer and do not replace active passengers',()=>{
  const d=profile(null),j=new Jobs(w,places,d,{});
  const shop=dir.find('food-n1251308210');
  const customer=nextCustomer(shop,places,0);
  assert.ok(j.order(shop,customer));
  assert.equal(j.step.kind,'deliver');
  assert.equal(j.step.point,customer);
  assert.ok(!j.order(shop,customer));
  const resumed=new Jobs(w,places,JSON.parse(JSON.stringify(d)),{});
  assert.equal(resumed.active.steps[0].place,shop);
  assert.equal(resumed.step.place,customer);
  assert.ok(resumed.interact({position:customer,driving:false}));
  assert.ok(resumed.data.done.takeaway===1&&resumed.data.cash>=58);
  resumed.start('match');
  assert.ok(resumed.interact({driving:true,position:resumed.step.point,car:{speed:0}}));
  assert.ok(!resumed.order(shop,customer));
});
test('the street scene has named avenues, TUB shelters, roundabout signs and retail fronts',()=>{
  setupLandmarks(w);storefronts(w);addresses(w);
  const items=Array.from(w.furniture.cells.values()).flat();
  const names=new Set(Array.from(w.addresses.cells.values()).flat().map(x=>x.ref.name));
  for(const n of ['Avenida Miguel Torga','Avenida António Macedo','Circular Norte de Braga','Avenida 31 de Janeiro',
    'Avenida da Liberdade','Avenida Padre Júlio Fragata','Avenida Central','Rua dos Chãos','Avenida Robert Smith',
    'Rua do Souto','Circular Sul de Braga','Avenida Frei Bartolomeu dos Mártires']){
    assert.ok(names.has(n),n);
  }
  assert.ok(items.filter(q=>q.shelter).length>300);
  assert.ok(items.filter(q=>q.kind==='bus').length>1000);
  assert.ok(items.filter(q=>q.kind==='tree').length>4400);
  assert.ok(items.filter(q=>q.roundabout).length>80);
  assert.ok(items.some(q=>q.kind==='give_way'&&!q.roundabout));
  assert.ok(w.signedOutlets.length>430);
  assert.ok(!w.signedOutlets.some(o=>o.name.toLowerCase()==='closed'));
});
