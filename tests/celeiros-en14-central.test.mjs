import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w,router,obstruction,simulatedCar} from './world.mjs';
import {moveCar} from '../src/game/drive.js';
import {MODELS} from '../src/vehicles/models.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {streetParking} from '../src/scenery/streetparking.js';
import {cycleStands} from '../src/scenery/stands.js';
import {addresses} from '../src/scenery/addresses.js';
import {Batch} from '../src/render/geometry.js';
import {ASPHALT,CHANNEL,PAVEMENT} from '../src/world/paving.js';
import {en14Central,shelter,shelterLocal,advanceSign,townSign,trezesteIsland} from '../src/world/sites/celeiros/en14Central.js';

const sites=setupLandmarks(w);
storefronts(w);
streetParking(w);
cycleStands(w);
addresses(w);
w.buildObjects();

function renderMarkings(roadIndex){
  const r=w.roads[roadIndex],faces=[];
  const xs=[],zs=[];
  for(let i=0;i<r.p.length;i+=2){xs.push(r.p[i]);zs.push(r.p[i+1]);}
  const tx0=Math.floor(Math.min(...xs)/96)*96,tx1=Math.floor(Math.max(...xs)/96)*96;
  const tz0=Math.floor(Math.min(...zs)/96)*96,tz1=Math.floor(Math.max(...zs)/96)*96;
  for(let tx=tx0;tx<=tx1;tx+=96)for(let tz=tz0;tz<=tz1;tz+=96){
    const tile={x:tx,z:tz,lod:0,w,paving:w.paving,cell:w.paving.cell(tx,tz),
      top:(x,z)=>w.height(x,z)+.049,
      main:{
        face(a,b,c,d,col){faces.push([a,b,c,d,col]);},
        tri(a,b,c,col){faces.push([a,b,c,null,col]);},
      }};
    r.laneMarkings(tile,r);
  }
  return faces;
}

test('EN 14 central defines all 31 assigned road IDs and registers custom sites',()=>{
  assert.equal(en14Central.ids.length,31);
  assert.equal(new Set(en14Central.ids).size,31);
  for(const id of en14Central.ids){
    const r=w.roads[id];
    assert.ok(r,`missing road ${id}`);
    assert.equal(r.name,'EN 14',`road ${id} name`);
  }
  for(const [x,z] of [[shelter.x,shelter.z],[advanceSign.x,advanceSign.z],[townSign.x,townSign.z],[trezesteIsland.x,trezesteIsland.z]]){
    const site=sites.find(s=>s.x===x&&s.z===z);
    assert.ok(site,`missing site at (${x},${z})`);
    const b=new Batch();
    site.fn(b,w);
    assert.ok(b.p.length>0,`empty geometry at (${x},${z})`);
    assert.ok(b.p.every(Number.isFinite),`non-finite vertex at (${x},${z})`);
    assert.ok(b.uv.every(Number.isFinite),`non-finite uv at (${x},${z})`);
  }
});

test('EN 14 central applies double-centre, 2+1, and hatched markings on surveyed segments',()=>{
  for(const id of en14Central.twoLane){
    const r=w.roads[id];
    assert.equal(typeof r.laneMarkings,'function',`road ${id} missing laneMarkings`);
    const faces=renderMarkings(id);
    assert.ok(faces.length>0,`road ${id} emitted no markings`);
  }
  for(const id of en14Central.threeLane){
    const r=w.roads[id];
    assert.equal(typeof r.laneMarkings,'function',`road ${id} missing laneMarkings`);
    const faces=renderMarkings(id);
    assert.ok(faces.length>0,`road ${id} emitted no markings`);
  }
  for(const id of en14Central.hatchedLanes){
    const r=w.roads[id];
    assert.equal(typeof r.laneMarkings,'function',`road ${id} missing laneMarkings`);
    assert.equal(r.turns,'none|through',`hatched road ${id} expected closed left forward lane`);
    const faces=renderMarkings(id);
    // Diagonal hatching bars add tilted quads beyond parallel edge/centre lines.
    assert.ok(faces.length>20,`hatched road ${id} expected median bars, got ${faces.length}`);
  }
});

test('S. Lourenço IV shelter clears carriageway, mapped tree, and stop flag while keeping solids accurate',()=>{
  const tree=[-2336.4,4567.1],stopFlag=[-2334.39,4563.79];
  const c=Math.cos(shelter.a),s=Math.sin(shelter.a);
  for(const q of shelter.solids){
    const [x,z]=shelterLocal(q.u,q.v);
    assert.ok(w.blocked(x,z,.05),`shelter ${q.kind} missing collider`);
    const pv=w.paving.typeAt(x,z);
    assert.ok(pv!==ASPHALT&&pv!==CHANNEL,`shelter ${q.kind} hits carriageway`);
    const nr=w.nearestRoad(x,z,{maxKind:6});
    assert.ok(nr.dist-nr.road.width*.5>4,`shelter ${q.kind} too close to road ${nr.road.index}`);
    for(const [ox,oz,label] of [[tree[0],tree[1],'tree'],[stopFlag[0],stopFlag[1],'stop flag']]){
      const dx=x-ox,dz=z-oz;
      const lu=Math.abs(dx*c+dz*s),lv=Math.abs(-dx*s+dz*c);
      const clear=Math.hypot(Math.max(0,lu-q.w*.5),Math.max(0,lv-q.d*.5));
      assert.ok(clear>=1.0,`shelter ${q.kind} only ${clear.toFixed(2)}m from ${label}`);
    }
  }
  // Open front approach from the sidewalk into the shelter stays passable.
  const [ex,ez]=shelterLocal(shelter.centreU,0.5);
  assert.ok(!w.blocked(ex,ez,.3),'shelter approach blocked');
});

test('advanceSign and townSign sit on grass verges clear of roads, kerbs, pavements, and lamps',()=>{
  for(const [label,sg,posts] of [
    ['advanceSign',advanceSign,[-.52,.52]],
    ['townSign',townSign,[0]],
  ]){
    const hw=sg.width*.5+.03;
    for(const u of [-hw,0,hw]){
      const x=sg.x+Math.cos(sg.a)*u,z=sg.z+Math.sin(sg.a)*u;
      const pv=w.paving.typeAt(x,z);
      assert.equal(pv,-1,`${label} at u=${u.toFixed(2)} overhangs paving ${pv}`);
      const nr=w.nearestRoad(x,z,{maxKind:6});
      assert.ok(nr.dist-nr.road.width*.5>.35,`${label} at u=${u.toFixed(2)} too close to road ${nr.road.index}`);
    }
    for(const u of posts){
      const x=sg.x+Math.cos(sg.a)*u,z=sg.z+Math.sin(sg.a)*u;
      assert.ok(w.blocked(x,z,.05),`${label} post at u=${u} missing collider`);
    }
  }
  // Town sign clears the nearby street lamp.
  assert.ok(Math.hypot(townSign.x-(-2403.35),townSign.z-4764.47)>2.5);
  // Advance sign leaves the adjacent sidewalk walk clear.
  assert.notEqual(w.paving.typeAt(advanceSign.x,advanceSign.z),PAVEMENT);
});

test('Trezeste roundabout island vegetation avoids asphalt and blocked cells',()=>{
  const b=new Batch();
  sites.find(s=>s.x===trezesteIsland.x&&s.z===trezesteIsland.z).fn(b,w);
  assert.ok(b.p.length>0);
  for(let i=0;i<b.p.length;i+=3){
    const x=b.p[i],z=b.p[i+2];
    const pv=w.paving.typeAt(x,z);
    assert.ok(pv!==ASPHALT&&pv!==CHANNEL,`island foliage spilled onto road at (${x.toFixed(1)},${z.toFixed(1)})`);
  }
});

test('all 31 EN 14 central roads remain traversable in permitted directions',()=>{
  for(const id of en14Central.ids){
    const road=w.roads[id],p=road.p;
    const a={x:p[0],z:p[1]},b={x:p.at(-2),z:p.at(-1)};
    for(const car of [false,true])for(const [start,end] of [[a,b],[b,a]]){
      if(car&&(road.kind>=6||(road.flags&1&&start===b)))continue;
      const path=router.route(start,end,car);
      assert.ok(path.length>=2,`no route on road ${id} car=${car}`);
      assert.equal(obstruction(path,car,.28),null,`obstructed road ${id} car=${car}`);
    }
  }
});

test('simulated car drives cleanly along the 2+1 hatched corridor (8406, 8404, 3055) both ways',()=>{
  for(const id of [8406,8404,3055]){
    const p=w.roads[id].p;
    const [ax,az,bx,bz]=[p[0],p[1],p.at(-2),p.at(-1)];
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
    const nx=-dz/len,nz=dx/len;
    const dir=Math.atan2(dx,-dz);
    for(const fwd of [true,false]){
      const off=fwd?3.0:-3.1;
      const sx=(fwd?ax:bx)+nx*off,sz=(fwd?az:bz)+nz*off;
      const ex=(fwd?bx:ax)+nx*off,ez=(fwd?bz:az)+nz*off;
      const car=simulatedCar(MODELS[0]);
      car.set(sx,sz,dir+(fwd?0:Math.PI));
      car.speed=6;
      const steps=Math.ceil(len/6*60);
      for(let i=0;i<steps;i++){
        moveCar(w,car,{forward:car.speed<6?1:0,back:0,brake:0,turn:0},[],1/60,{});
      }
      assert.ok(Math.hypot(car.x-ex,car.z-ez)<2.5,`road ${id} fwd=${fwd} ended ${Math.hypot(car.x-ex,car.z-ez).toFixed(2)}m from target`);
    }
  }
});
