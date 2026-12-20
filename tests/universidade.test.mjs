import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w,router,obstruction,simulatedCar} from './world.mjs';
import {passable} from '../src/world/navigation.js';
import {moveCar} from '../src/game/drive.js';
import {MODELS} from '../src/vehicles/models.js';
import {Traffic} from '../src/vehicles/traffic.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {streetParking} from '../src/scenery/streetparking.js';
import {cycleStands} from '../src/scenery/stands.js';
import {addresses} from '../src/scenery/addresses.js';
import {Batch} from '../src/render/geometry.js';
import {ASPHALT,PAVEMENT,SETTS} from '../src/world/paving.js';
import {universityPoint as at,universityWalls,barrosInlets,barrosTrees,
  bendPoint,bendAngle,liftGate,humpSign,cabinet,sportsTowers,sportsArms,towerAngle} from '../src/world/sites/universidade.js';

const sites=setupLandmarks(w);
storefronts(w);
const bays=streetParking(w);
cycleStands(w);
addresses(w);
w.buildObjects();

test('Universidade keeps mapped trees between parked cars and both walks open',()=>{
  const slots=bays.query(...at(41,5.8),42).filter(p=>p.row.street==='Rua da Universidade');
  assert.equal(slots.length,10);
  assert.ok(slots.every(({row})=>row.surface===SETTS&&!row.painted&&row.angle===Math.PI/2));
  for(const s of [7.2,16.3,24.4,32.8,41.3,50.3,58.8,67.8]){
    const tree=w.points.query(...at(s,5.6),1).find(p=>p.kind===0);
    assert.ok(tree&&tree.display===undefined,'tree moved at '+s);
    assert.equal(w.paving.typeAt(tree.x,tree.z),-1);
    assert.ok(w.objects.query(tree.x,tree.z,.1).some(q=>q.kind==='tree'));
  }
  for(const offset of [-4.6,-1.65,1.65,9.4]){
    const car=Math.abs(offset)<2;
    let previous;
    for(let d=5;d<=78;d+=.25){
      const [x,z]=at(d,offset),y=w.floor(x,z,null);
      assert.equal(w.paving.typeAt(x,z),car?ASPHALT:PAVEMENT);
      assert.ok(!w.blocked(x,z,car?1.03:.31),'blocked at '+[d,offset]);
      if(previous!=null)assert.ok(Math.abs(y-previous)<.04);
      previous=y;
    }
  }
  for(const s of [28,54])for(let u=3.5;u<12.5;u+=.25){
    assert.ok(!w.blocked(...at(s,u),1.03),'driveway '+s);
    if(u<8.2)assert.equal(w.paving.typeAt(...at(s,u)),SETTS);
  }
  for(const {x,z} of universityWalls)assert.ok(w.blocked(x,z,.05));
  for(const s of [12,38,64])assert.ok(!w.blocked(...at(s,10.36),.31));
});

test('the Barros corner leaves a through walk behind the inlets and both parallel spaces',()=>{
  const slots=bays.query(2643,-1409,11).filter(s=>s.row.street==='Rua da Universidade');
  assert.equal(slots.length,2);
  assert.ok(slots.every(s=>!s.row.angle&&!s.row.painted&&s.row.surface===ASPHALT));
  const b=new Batch();
  sites.find(s=>s.x===2628&&s.z===-1321).fn(b,w);
  for(const [x,z] of barrosTrees){
    assert.ok(b.props.some(p=>p.kind==='tree'&&p.x===x&&p.z===z));
    assert.equal(w.paving.typeAt(x,z),PAVEMENT);
  }
  for(const [x,z] of barrosInlets){
    assert.equal(w.paving.typeAt(x,z),PAVEMENT);
    assert.ok(w.blocked(x,z,.1));
  }
  for(let z=-1384;z>=-1415;z-=.25){
    const x=w.nearestRoad(2639,z,{maxKind:2}).x;
    for(const u of [-4.6,7.3]){
      assert.equal(w.paving.typeAt(x+u,z),PAVEMENT);
      assert.ok(!w.blocked(x+u,z,.31));
      assert.ok(barrosTrees.every(([X,Z])=>Math.hypot(X-x-u,Z-z)>.54));
    }
  }
});

test('Universidade has a yellow campus line and short white parking dashes across tiles',()=>{
  const road=w.roads[15686],paint=[];
  for(const z of [-1440,-1344]){
    const tile={x:2592,z,w,paving:w.paving,top:()=>0,main:{
      face(a,b,c,d,col){paint.push([a,c,col])}
    }};
    road.laneMarkings(tile,road);
  }
  const side=([x,,z])=>((x-2621.2)*82+(z+1279.5)*14.4)/Math.hypot(82,14.4);
  const lines=paint.filter(([a])=>a[2]<-1286&&a[2]>-1350);
  assert.ok(lines.length>50);
  assert.ok(lines.every(([a])=>Math.abs(side(a))>2.8));
  for(const z of [-1295,-1348]){
    const near=lines.filter(([a])=>Math.abs(a[2]-z)<2);
    assert.ok(near.some(([a,,col])=>side(a)<0&&col===0xe4b642));
    assert.ok(near.some(([a,c,col])=>side(a)>0&&col===0xe4dfd1&&Math.abs(c[2]-a[2])<1));
  }
});

test('the Universidade frontages retain their roofs and matching collision heights',()=>{
  for(const [id,pitched] of [[365700631,false],[365700623,true],[365700638,true],[220410947,true]]){
    const h=w.byId.get(id);
    assert.equal(h.roof,pitched);
    assert.equal(h.floors,2);
    assert.equal(w.colliders.query(h.x,h.z,1).find(c=>c.rings===h.rings).height,h.height);
    for(let level=0;level<4;level++){
      const b=new Batch();
      h.exteriorModel(b,w,h,level,false,false);
      assert.ok(b.index.length&&b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite));
    }
  }
});

test('the bend has a continuous west walk and asphalt up to the east wall',()=>{
  const b=new Batch();
  sites.find(s=>s.x===2640&&s.z===-1440).fn(b,w);
  assert.ok(b.p.length&&b.p.every(Number.isFinite));
  // The compact preset caps each site's active radius at 127 m. Check
  // that the rails and wall reach the driveway even without the south site.
  assert.ok(b.p.some((x,i)=>i%3===0&&Math.hypot(x-2653.5,b.p[i+2]+1458.1)<.25));
  for(const p of [humpSign,cabinet,[2651.5,-1451.5]])assert.ok(w.blocked(...p,.08));
  for(let i=0;i<=428;i++){
    const d=i/10,walk=bendPoint(d,-4.4);
    assert.ok(!w.blocked(...walk,.35),'west walk '+d);
    if(d>2.4)assert.equal(w.paving.typeAt(...walk),PAVEMENT);
    if(d>4&&d<40)assert.equal(w.paving.typeAt(...bendPoint(d,3.38)),ASPHALT);
    for(const offset of [-1.65,1.65])assert.equal(w.paving.typeAt(...bendPoint(d,offset)),ASPHALT);
  }
  for(const sign of [-1,1]){
    const car=simulatedCar(MODELS[0]);
    car.set(...bendPoint(sign===1?0:42.86,sign*1.65),bendAngle+sign*Math.PI/2);
    car.speed=6;
    for(let i=0;i<424;i++)
      moveCar(w,car,{forward:car.speed<6?1:0,back:0,brake:0,turn:0},[],1/60,{});
    const [x,z]=bendPoint(sign===1?42.86:0,sign*1.65);
    assert.ok(Math.hypot(car.x-x,car.z-z)<.3);
  }
});

test('all twelve southbound conductors terminate on the sports complex insulators',()=>{
  const b=new Batch(),ends=[];
  b.beam=(_,to)=>ends.push(b.xyz(...to));
  sites.find(s=>s.x===2624&&s.z===-1437).fn(b,w);
  for(const [x,z] of sportsTowers)for(const [h,len] of sportsArms)for(const side of [-1,1]){
    const u=side*(len/2-.4);
    const X=x+Math.cos(towerAngle)*u,Z=z+Math.sin(towerAngle)*u,Y=w.height(x,z)+h-.9;
    assert.ok(ends.some(([a,y,c])=>Math.hypot(a-X,y-Y,c-Z)<.01));
  }
});

test('pedestrians spawn and head along the campus pavement in both directions',()=>{
  const edge=w.segments.query(2645,-1440,1).find(e=>e.road.index===15687);
  for(const reverse of [false,true]){
    const values=[.5,reverse?.1:.9,.5,.5],person={r:()=>values.shift()??.5,root:{},body:{place(){}}};
    const ctx={w,proxyAt:50,walkFar:95,driver:{car:{x:0,z:0}},people:[],cars:[],setFar(){}};
    Traffic.prototype.spawnPerson.call(ctx,person,[edge],{x:2639,z:-1418},true);
    assert.ok(person.root.visible);
    assert.equal(person.to,reverse?edge.a:edge.b);
    for(const p of [person,person.target]){
      const offset=(p.z+1420.5)*Math.cos(bendAngle)-(p.x-2639.5)*Math.sin(bendAngle);
      assert.ok(Math.abs(offset+4.4)<.001);
    }
  }
});

test('the campus lift gate excludes the private loop from public paths and ambient traffic',()=>{
  assert.ok(w.blocked(...liftGate,.32)&&w.blocked(...liftGate,1.03));
  const edges=w.segments.query(2620,-1422,100);
  for(const id of [4994,4995]){
    const edge=edges.find(e=>e.road.index===id);
    assert.ok(edge.road.info&128);
    for(const car of [false,true])for(const strict of [false,true])assert.ok(!passable(edge,car,strict));
  }
  const gate=edges.find(e=>e.ax===liftGate[0]&&e.az===liftGate[1]).a;
  assert.ok(!gate.carLink&&!gate.footLink);
  const pools=[],inspect=(_,pool)=>pools.push(pool);
  Traffic.prototype.fill.call({w,countCars:1,countPeople:1,walkQuery:164,spawnView(){},
    cars:[{root:{}}],people:[{root:{}}],spawnCar:inspect,spawnPerson:inspect},{x:2639,z:-1420},false);
  assert.equal(pools.length,2);
  for(const pool of pools){
    assert.ok(pool.some(e=>e.road.index===15687));
    assert.ok(!pool.some(e=>[4994,4995].includes(e.road.index)));
  }
});

test('the sett driveway ends clear of the solid garage and connects to the east walk',()=>{
  const p=w.roads[6559].p;
  assert.deepEqual(p.slice(0,2),[2671.7,-1463.8]);
  assert.ok(w.blocked(2672.6,-1465.2,.31));
  const path=[];
  for(let i=0;i<p.length;i+=2){
    path.push({x:p[i],z:p[i+1]});
    if(i<p.length-2)assert.equal(w.paving.typeAt(p[i],p[i+1]),SETTS);
  }
  assert.equal(obstruction(path,true,.2),null);
  assert.equal(obstruction(path,false,.2),null);
  assert.deepEqual(w.roads[13987].p.slice(-2),p.slice(4,6));
});

test('Universidade and the adjoining public drives retain clear routes in permitted directions',()=>{
  for(const road of w.roads.filter(r=>r.name==='Rua da Universidade'||[581,616,4082,6559,13987,18448].includes(r.index))){
    const p=road.p,a={x:p[0],z:p[1]},b={x:p.at(-2),z:p.at(-1)};
    for(const car of [false,true])for(const [start,end] of [[a,b],[b,a]]){
      if(car&&(road.kind>=6||road.flags&1&&start===b))continue;
      const path=router.route(start,end,car);
      assert.ok(path.length>=2);
      assert.equal(obstruction(path,car,.28),null,'road '+road.index);
    }
  }
});
