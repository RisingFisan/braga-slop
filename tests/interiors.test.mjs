import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {world} from './world.mjs';
import {InteriorSpace} from '../src/interiors/interiorLayout.js';
import {Fittings} from '../src/interiors/interiorObjects.js';
import {architecture} from '../src/interiors/interiorRoom.js';
import {diningFixtures} from '../src/interiors/interiorCafe.js';
import {marketFixtures} from '../src/interiors/interiorShop.js';
import {paving} from '../src/interiors/interiorHeritage.js';
import {clamp,distance,rng,TAU} from '../src/core/math.js';

const rooms=world.businesses.map(s=>new InteriorSpace(s));
const get=name=>rooms.find(r=>r.s.name===name);
function clearance(x,z,f){
  return Math.hypot(x-clamp(x,f.x0,f.x1),z-clamp(z,f.z0,f.z1));
}
function clear(room,point,r=.31){
  const {x,z}=point;
  assert.ok(Math.abs(x)<=room.sizeX-r+.0001,room.s.name);
  assert.ok(Math.abs(z)<=room.sizeZ-r+.0001,room.s.name);
  for(const p of room.parts)assert.ok(clearance(x,z,p)>=r-.00001,room.s.name+' / '+p.kind);
}
function walkTo(room,start,end){
  let p=start;
  for(let i=0;i<180;i++){
    const d=distance(p,end);
    if(d<.00001)return;
    const k=Math.min(1,.125/d);
    p=room.move(p.x,p.z,k*(end.x-p.x),k*(end.z-p.z));
    clear(room,p);
  }
  assert.fail('Could not reach service or exit at '+room.s.name);
}

test('every mapped business has an accessible service counter, staff and a way out',()=>{
  assert.ok(rooms.length>800);
  for(const room of rooms){
    const {spawn,counter,exit,parts,people}=room;
    const staff=people.find(p=>p.type==='staff');
    assert.ok(staff);
    assert.ok(parts.some(p=>p.kind==='service'&&clearance(staff.x,staff.z,p)===0));
    const dx=staff.x-counter.x,dz=staff.z-counter.z;
    assert.ok(dx*Math.sin(counter.a)-dz*Math.cos(counter.a)>1);
    assert.ok(Math.abs(dx*Math.cos(counter.a)+dz*Math.sin(counter.a))<.04);
    assert.ok(distance(spawn,exit)>1.65&&distance(spawn,counter)>1.65);
    clear(room,spawn);
    walkTo(room,spawn,counter);
    walkTo(room,counter,exit);
    walkTo(room,exit,spawn);
  }
});

test('walls and shelves stop fast movement, including diagonal corner slides',()=>{
  const random=rng(64362);
  for(const room of rooms){
    let p=room.spawn;
    for(let i=0;i<27;i++){
      p=room.move(p.x,p.z,(random()-.5)*4,(random()-.5)*4);
      clear(room,p);
    }
    const {counter}=room;
    p=room.move(counter.x,counter.z,Math.sin(counter.a)*12,-Math.cos(counter.a)*12);
    clear(room,p);
    assert.ok(distance(counter,p)<1);
    for(const f of room.parts){
      assert.ok(f.x0>=-room.sizeX&&f.x1<=room.sizeX);
      assert.ok(f.z0>=-room.sizeZ&&f.z1<=room.sizeZ);
    }
  }
});

test('a visit and a street record choose the same layout, and stale saves recover safely',()=>{
  const original=get('Tíbias de Braga'),s=original.s;
  const visit=new InteriorSpace({...s,id:'food-'+s.id,source:s.id});
  assert.deepEqual(original.parts,visit.parts);
  for(const p of visit.parts){
    const restored=visit.move(p.x,p.z,0,0);
    clear(visit,restored);
  }
  clear(visit,visit.move(999,999,0,0));
});

test('shelves have reachable aisles on both sides and produce can be browsed',()=>{
  for(const room of rooms.filter(r=>r.style.market)){
    for(const shelf of room.parts.filter(p=>p.kind==='aisle'||p.kind==='produce')){
      const {x0,x1,z}=shelf;
      for(const x of [x0-.461,x1+.461]){
        const end={x,z};
        clear(room,end);
        if(shelf.kind==='produce'&&!shelf.lane&&shelf.section===undefined)continue;
        // Approach from the cross aisle just short of the checkout.
        const turn={x:room.counter.x,z:-room.sizeZ+3.611},atAisle={x,z:turn.z};
        walkTo(room,room.spawn,turn);
        walkTo(room,turn,atAisle);
        walkTo(room,atAisle,end);
      }
    }
  }
});

test('first-person and orbit views stay inside the room and clear of high shelving',()=>{
  const camera=new T.PerspectiveCamera(60,16/9,.065,6240);
  for(const room of rooms){
    for(const p of [room.spawn,room.exit,room.counter]){
      const first=room.camera(camera,p,p.a||0,-.214,1,1,.016,true);
      assert.equal(first,false);
      assert.ok(camera.position.y>1.5&&camera.position.y<1.78);
      for(let j=0;j<8;j++){
        const yaw=TAU*j/8,pitch=j%2?.593:-.394;
        const show=room.camera(camera,p,yaw,pitch,j%3?0:2,1.39,.06,true);
        const {x,y,z}=camera.position;
        assert.equal(typeof show,'boolean');
        assert.ok(y>.24&&y<room.height-.15,room.s.name);
        assert.ok(Math.abs(x)<room.sizeX-.244&&Math.abs(z)<room.sizeZ-.244,room.s.name);
        for(const f of room.parts)if(y<f.h+.111)
          assert.ok(clearance(x,z,f)>.108,room.s.name+' / '+f.kind);
      }
    }
  }
});

test('landmark cafés, local specialties, chains and independent branches retain their character',()=>{
  assert.equal(get('Tíbias de Braga').style.dish,'tíbias');
  assert.equal(get('SAGA Cookies').style.dish,'cookie');
  assert.equal(get('Taberna Belga').style.dish,'francesinha');
  assert.equal(get('Café Vianna').style.vianna,true);
  assert.ok(get('A Brasileira').parts.some(p=>p.kind==='roaster'));
  assert.ok(get('Mercadona').parts.some(p=>p.kind==='carts'));
  assert.ok(get("McDonald's").parts.some(p=>p.kind==='kiosk'));
  assert.ok(rooms.some(r=>r.style.gelato));
  const belga=rooms.filter(r=>r.style.belga);
  assert.ok(belga.length>1&&belga[0].style.seed!==belga[1].style.seed);
  const a=get('Frigideiras do Cantinho');
  assert.ok(a.dig);
  const geometry=paving(a);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const ray=new T.Raycaster(new T.Vector3(0,1.6,0),new T.Vector3(0,-1,0));
  assert.equal(ray.intersectObject(mesh).length,0);
  ray.ray.origin.x=1.27;
  assert.ok(ray.intersectObject(mesh).length);
  geometry.dispose();mesh.material.dispose();
});

test('representative shop fittings and instanced geometry build finite, valid triangles',()=>{
  const names=['Tíbias de Braga','SAGA Cookies','A Brasileira','Taberna Belga','Frigideiras do Cantinho',
    'Café Vianna','Bira dos Namorados Braga','Mercadona',"McDonald's",'KFC','Pomar Fresco'];
  for(const name of names){
    const room=get(name),b=new Fittings();
    assert.ok(room,name);
    room.daylight=1;
    architecture(b,room);
    for(const p of room.parts)b.in(p.x,0,p.z,p.a,()=>{
      (room.style.market?marketFixtures:diningFixtures)(b,p,room.style,room.height);
    });
    assert.ok(b.index.length>600);
    assert.ok(b.glass.index.length>0);
    for(const {shape,list} of b.copies.values()){
      assert.ok(list.every(m=>m.elements.every(Number.isFinite)));
      assert.ok(shape.p.every(Number.isFinite));
    }
    assert.ok(b.p.every(Number.isFinite));
    assert.ok(b.c.every(Number.isFinite));
    assert.equal(b.tex.length,b.p.length/3);
  }
});
