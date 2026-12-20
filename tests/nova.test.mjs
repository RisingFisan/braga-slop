import * as T from 'three';
import {Visits} from '../src/game/visits.js';
import {Walker} from '../src/game/actors.js';
import {shops} from '../src/landmarks/novaInterior.js';
import {markWalls} from '../src/world/sites/indoorWalk.js';
import {registerNova} from '../src/landmarks/nova.js';
import {Batch} from '../src/render/geometry.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,places,router} from './world.mjs';
import {studio,point,local,A,base,rise,levels,runs,inNova,underNova,cx,cz,fixtures,units,auditoriums,courts,crown,edges,outline,terraceDoors,onBalcony,counters} from '../src/world/sites/nova.js';
import {Driver} from '../src/game/drive.js';
import {distance,mix,frame,inside,rect} from '../src/core/math.js';
import {cityDirectory,approach} from '../src/world/food.js';
import {findParking} from '../src/vehicles/placement.js';

function walk(start,angle,frames,forward=1){
  const a=A+angle;
  const d=Object.assign(Object.create(Driver.prototype),{
    w,car:{root:{visible:false}},walker:{place(){},pose(){}},external:[],events:{},
    p:{...start,a,y:w.floor(start.x,start.z,start.level)},vx:0,vz:0,jump:0,vy:0,step:0,walked:0
  });
  for(let i=0;i<frames;i++){
    const y=d.p.y;
    d.foot(1/60,{forward,sprint:true},a);
    assert.ok(Math.abs(y-d.p.y)<.22,'step at '+local(d.p.x,d.p.z));
  }
  return d.p;
}
test('Nova Arcada forecourt connects directly to the lobby in both directions',()=>{
  const p=walk(point(8,10),0,342);
  assert.ok(underNova(w,p)&&local(p.x,p.z)[1]<-26);
  assert.equal(p.y,base);
  const out=walk(p,Math.PI,345);
  assert.ok(!underNova(w,out)&&local(out.x,out.z)[1]>8);
  assert.ok(w.infra.move({...point(8,-21.96),spec:{}},p.x,p.z,1,0).wall);
});
test('Nova Arcada stairs and paired escalators can be ridden, saved and walked both ways',()=>{
  for(const q of runs)for(const dir of [-1,1]){
    const dx=q.dir*dir,l=q.l+Number(dir<0),v=q.v+(q.stairs?0:dx*.86);
    const p=walk(point(q.u-dx*8,v,l),dx*Math.PI/2,147);
    assert.equal(p.level,levels[l+dir]);
    assert.equal(p.y,base+rise*(l+dir));
    const mid=point(q.u-dx,v,l);
    assert.equal(w.infra.spawn(mid.x,mid.z,mid.level),mid.level);
    assert.ok(Math.abs(distance(mid,walk(mid,0,60,0))-(q.stairs?0:.62))<.001);
  }
});
test('upper floors block the light wells, ground floor allows passing underneath',()=>{
  const p=point(cx,cz+5);
  for(const level of levels)assert.equal(w.blocked(p.x,p.z,.31,0,true,level),level!==null);
  for(const [l,holes] of courts.entries())for(const ring of holes){
    const c=point((ring[0]+ring[ring.length/2])/2,ring[1],l);
    assert.ok(w.blocked(c.x,c.z,.31,0,true,c.level));
  }
});
test('Nova Arcada glazing, including narrow windows, has finite vertices',()=>{
  registerNova(w,(x,z,d,build)=>{
    const b=new Batch();
    build(b,w);
    assert.ok(b.p.every(Number.isFinite)&&b.panes.p.every(Number.isFinite));
  },()=>{});
});
test('every Nova shop entrance is connected to its aisle and the city',()=>{
  for(const [l,list] of units.entries())for(const q of list){
    const at=frame(q.u,q.v,q.a);
    for(const d of [-1,0,1.3]){
      const p=point(...at(0,d),l);
      assert.ok(!w.blocked(p.x,p.z,.32,0,true,p.level),'blocked entrance '+q.name);
    }
    trace(point(8,9),point(...at(0,-1),l),q.name);
  }
});
test('both top floor doors open directly onto the outdoor dining terrace',()=>{
  let doors=0;
  edges(outline(w,crown),(u,v,d,a,i)=>{
    if(!terraceDoors.includes(i))return;
    doors++;
    const p=point(...frame(u,v,a)(0,-2),2);
    const out=walk(p,a+Math.PI,46);
    assert.ok(onBalcony(w,out.x,out.z)&&!underNova(w,out));
    assert.equal(out.level,levels[2]);
    assert.equal(out.y,base+2*rise);
    assert.equal(w.infra.ceiling(out.x,out.z,out.level,out.y),Infinity);
    assert.equal(w.infra.spawn(out.x,out.z,out.level),out.level);
    assert.ok(underNova(w,walk(out,a,47)));
    const rail=walk(out,a+Math.PI,200);
    assert.ok(onBalcony(w,rail.x,rail.z));
    trace(point(8,9),out,'terrace');
    trace(out,point(8,9),'terrace');
  });
  assert.equal(doors,2);
});
test('dining areas and their floor mats stay on the correct side of the glass',()=>{
  const facade=outline(w,crown);
  for(const f of fixtures[2]){
    if(!['outside','pot','table'].includes(f.kind))continue;
    const ring=f.kind==='table'?facade:w.nova.deck;
    const mat=rect(f.u,f.v,2.38,3.7,f.a);
    for(let i=0;i<mat.length;i+=2)
      assert.ok(inside(mat[i],mat[i+1],[ring]),f.kind+' by '+[f.u,f.v]);
  }
});
test('Cinebox foyer connects to six screening rooms with usable seats facing the screen',()=>{
  const benches=[];
  registerNova(w,(x,z,d,build)=>{
    const b=new Batch();
    build(b,w);
    if(b.benches)benches.push(...b.benches.filter(q=>q.cinema));
  },()=>{});
  assert.equal(auditoriums.length,6);
  for(const row of fixtures[2])if(row.kind==='seats'){
    const k=row.a===0?-1:1;
    const v=row.v+k*(row.d/2+.36);
    trace(point(row.u-3.87,v,2),point(row.u,v,2),'centre seats');
  }
  for(const {u,v,k} of auditoriums){
    const p={...point(u-3.54,v+2*k,2),y:base+2*rise};
    trace(point(-97,-65,2),p,'Cinebox');
    const driver=Object.assign(Object.create(Driver.prototype),{
      p,w:{benches},walker:{place(){},sit(){},pose(){}}
    });
    assert.ok(driver.sit());
    assert.ok(driver.p.cinema&&Math.cos(driver.p.a-A)*k<-.99);
    driver.stand();
    trace(driver.p,point(-97,-65,2),'Cinebox exit');
  }
});
test('Nova directory keeps the restaurant row, corner and anchors on the mapped floors',()=>{
  const front=(l,name)=>units[l].find(q=>q.name===name);
  assert.ok(front(0,'Continente').u<front(0,'Celeiro').u);
  assert.ok(front(1,'H&M').u<front(1,'Bershka').u);
  assert.ok(front(2,'Cinebox').v<front(2,'Sould Park').v);
  const row=['n11648477346','n11648477350','shop-nova-copafood','n5478501353','n11648477313','n11648477314'];
  let last=front(2,'Cinebox').u;
  for(const id of row){
    const p=counters.get(id),[u,v]=local(p.tx,p.tz);
    assert.ok(p.level===levels[2]&&v< -70&&u>last,id);
    last=u;
  }
  for(const id of ['shop-nova-tomatino','shop-nova-hima','shop-nova-h3']){
    const p=counters.get(id),[u,v]=local(p.tx,p.tz);
    assert.ok(p.level===levels[2]&&v> -55&&u< -88,id);
  }
});
function trace(a,b,name){
  let prev=a;
  const path=router.route(a,b);
  for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],n=Math.ceil(distance(p,q)/.16);
    for(let j=1;j<=n;j++){
      const x=mix(p.x,q.x,j/n),z=mix(p.z,q.z,j/n);
      const next=w.infra.move(prev,x,z,.31);
      const dy=w.floor(x,z,next.level)-w.floor(prev.x,prev.z,prev.level);
      if(Math.abs(dy)>.22||w.blocked(x,z,.31,0,true,next.level))
        assert.fail(name+' at '+local(x,z)+' level '+next.level+' dy '+dy);
      prev=next;
    }
  }
  assert.equal(prev.level,b.level,name);
}
test('Nova Arcada guide reaches each directory tenant and returns to the forecourt',()=>{
  const directory=cityDirectory(w,places),shops=directory.hubs.get('nova');
  assert.equal(shops.length,15);
  for(const stop of shops){
    const {x,z,level}=stop,p={x,z,level,y:w.floor(x,z,level)};
    assert.ok(stop.inWorld||stop.service);
    assert.equal(approach(w,directory,{p,yaw:stop.a},stop.id),stop,stop.name);
    assert.notEqual(approach(w,directory,{p:{...p,level:level?null:-3},yaw:stop.a},stop.id),stop);
    const bay=findParking(w,p);
    assert.ok(!inNova(w,bay.x,bay.z));
    trace(point(8,9),p,stop.name);
    trace(p,point(8,9),stop.name);
  }
});

test('the cinema waiting area connects to the gallery without access behind the screens',()=>{
  const walls=new Uint8Array(480*280);
  const index=(u,v)=>Math.round(v*2+230)*480+Math.round(u*2+342);
  markWalls(walls,w.nova.barriers.filter(([l])=>l===2),index);
  const queue=[index(-94,-65)];
  walls[queue[0]]=2;
  for(let i=0;i<queue.length;i++)for(const d of [-1,1,-480,480]){
    const j=queue[i]+d;
    if(walls[j]===0){walls[j]=2;queue.push(j)}
  }
  for(const [u,v] of [[-98,-65],[-93,-72],[-85,-28],[-7,-23]])assert.equal(walls[index(u,v)],2);
  for(const [u,v] of [[-140,-50],[-119,-32],[-50,-15]])assert.equal(walls[index(u,v)],0);
});

test('Kalorias is part of Piso 2 during entry, exercise, camera changes and exit',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),mat=new T.MeshLambertMaterial();
  const old=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
  try{
    const walker=new Walker(mat,true);
    scene.add(walker.root);
    const b=new Batch();
    shops(b,2);
    b.installEquipment(scene,w,{indoor:mat});
    const driver={walker,p:walk(point(-7,-34,2),Math.PI,70),mode:0,zoom:1,updateCamera(){}};
    const visit=new Visits({scene,camera,driver,w,places,t:0,jobs:{},football:{},input:{clear(){}},
      hud:{refresh(){},radar:{},lang:{text:t=>t}},audio:{cue(){}},data:{venues:[],sets:{},energy:0},say(){},save(){}});
    assert.ok(local(driver.p.x,driver.p.z)[1]>-28);
    assert.equal(visit.tryDoor(),false);
    assert.equal(visit.room,null);
    assert.equal(w.nova.gym.machines.length,4);
    for(const m of w.nova.gym.machines){
      const p=studio.position(m.x,m.z);
      trace(point(-7,-34,2),p,m.name);
      const centre=studio.position(m.cx,m.cz);
      assert.ok(w.blocked(centre.x,centre.z,.31,0,true,p.level));
      driver.p={...p,y:base+2*rise,a:0};
      assert.ok(visit.tryDoor());
      assert.equal(visit.activities.work.m,m);
      assert.equal(visit.active,false);
      assert.equal(visit.room.scene,undefined);
      for(const mode of [0,1]){
        visit.activities.view(mode);
        visit.update(.1,{forward:1});
        assert.ok(distance(camera.position,p)<7);
        assert.ok(distance(walker.root.position,centre)<.01);
        assert.equal(walker.root.parent,scene);
      }
      visit.command('vehicle');
      assert.equal(visit.room,null);
      assert.equal(driver.p.level,levels[2]);
      assert.ok(distance(walker.root.position,p)<.01);
      trace(p,point(-7,-34,2),m.name);
    }
  }finally{
    if(old===undefined)delete globalThis.document;else globalThis.document=old;
    w.nova.gym?.dispose();
    delete w.nova.gym;
    mat.dispose();
  }
});

test('Nova shop signs and stock follow the tenant on each floor',async()=>{
  const {retailProfile}=await import('../src/scenery/retailAssets.js');
  const {retail}=await import('../src/landmarks/novaRetail.js');
  const signs=new Set();
  for(const [l,floor] of fixtures.entries()){
    for(const f of floor.filter(f=>f.kind==='lintel')){
      const unit=units[l].find(t=>t.name===f.name&&t.u===f.u&&t.v===f.v);
      assert.equal(unit.d,f.depth);
      assert.equal(floor.filter(t=>t.kind==='window'&&t.name===f.name&&Math.hypot(t.u-f.u,t.v-f.v)<f.w/2).length,2,f.name);
      if(!retailProfile(f.name)?.text&&f.name!=='Worten')continue;
      const b=new Batch();
      retail(b,f,l===2);
      assert.ok(b.tex.some(t=>t>=60),f.name);
      signs.add(f.name);
    }
    const b=new Batch();
    shops(b,l);
    assert.ok(b.p.every(Number.isFinite));
    for(const f of floor.filter(t=>t.kind==='island')){
      const p=point(f.u,f.v,l);
      assert.equal(b.benches.filter(q=>distance(q,p)<1.5).length,6);
      assert.ok(w.blocked(p.x,p.z,.32,0,true,p.level));
    }
  }
  for(const name of ['Worten','JD Sports','Pandora','Primor','Forte Kids','Flying Tiger','Parfois','Sould Park'])
    assert.ok(signs.has(name),name);
  assert.ok(signs.size>=55);
  assert.equal(fixtures[1].filter(f=>f.kind==='showcase').length,2);
});

test('Nova shoppers stay on their floor and clear displays, rails and planted benches',async()=>{
  const {novaShoppers}=await import('../src/vehicles/traffic.js');
  for(const [l,paths] of novaShoppers.entries()){
    assert.ok(paths.length>=10);
    for(const {a,b,road} of paths){
      assert.equal(road.passage,levels[l]);
      const n=Math.ceil(distance(a,b)/.16);
      for(let i=0;i<=n;i++){
        const x=mix(a.x,b.x,i/n),z=mix(a.z,b.z,i/n);
        assert.equal(w.infra.spawn(x,z,road.passage),road.passage);
        assert.ok(!w.blocked(x,z,.83,0,true,road.passage),'P'+l+' '+local(x,z));
      }
    }
  }
});
