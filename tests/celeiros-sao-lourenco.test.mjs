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
import {ASPHALT,PAVEMENT,SETTS} from '../src/world/paving.js';
import {roadPoint} from '../src/scenery/roadpaint.js';
import {
  saoLourencoIds,twoLaneIds,threeLaneIds,northApproachId,
  keepRightSign,bridgeSpan,speedSign40,bridgePedSign,
  northBankRuns,shelter0480,shelter0480Local,
  billboardAnuncie,blankDirBoard,retainingWallRuns,
  jasSign,restauranteSign,araucariaPos,trees
} from '../src/world/sites/celeiros/saoLourenco.js';

const sites=setupLandmarks(w);
storefronts(w);
streetParking(w);
cycleStands(w);
addresses(w);
w.buildObjects();

function samplePaint(road){
  const lines=[];
  const p=road.p;
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
  for(let i=0;i<p.length;i+=2){
    minX=Math.min(minX,p[i]);maxX=Math.max(maxX,p[i]);
    minZ=Math.min(minZ,p[i+1]);maxZ=Math.max(maxZ,p[i+1]);
  }
  const tx0=Math.floor(minX/96)*96,tx1=Math.floor(maxX/96)*96;
  const tz0=Math.floor(minZ/96)*96,tz1=Math.floor(maxZ/96)*96;
  for(let tx=tx0;tx<=tx1;tx+=96)for(let tz=tz0;tz<=tz1;tz+=96){
    const tile={x:tx,z:tz,lod:0,w,paving:w.paving,top:()=>0,main:{
      face(a,b,c,d,col){lines.push({a,b,c,d,col});},
      tri(a,b,c,col){lines.push({a,b,c,d:c,col});}
    }};
    road.laneMarkings(tile,road);
  }
  return lines;
}

test('all 16 Avenida de São Lourenço road IDs route cleanly in permitted directions',()=>{
  for(const id of saoLourencoIds){
    const r=w.roads[id];
    assert.ok(r,`missing road ${id}`);
    assert.match(r.name,/São Lourenço/);
    const p=r.p;
    const isLoop=id===5349;
    const a={x:p[0],z:p[1]};
    const b=isLoop?{x:p[Math.floor(p.length/4)*2],z:p[Math.floor(p.length/4)*2+1]}:{x:p.at(-2),z:p.at(-1)};
    const oneway=!!(r.flags&1);
    for(const car of [false,true]){
      for(const [start,end] of [[a,b],[b,a]]){
        if(car&&oneway&&start===b)continue;
        const path=router.route(start,end,car);
        assert.ok(path.length>=2,`no path on ${id} car=${car}`);
        assert.equal(obstruction(path,car,.28),null,`obstructed on ${id} car=${car}`);
      }
    }
  }
});

test('bridge 8401 and 13498 have solid parapets/guardrails while keeping all 3 lanes and footways clear',()=>{
  for(const run of [bridgeSpan.westParapet,bridgeSpan.eastParapet,bridgeSpan.westGuardrail,bridgeSpan.eastGuardrail]){
    assert.ok(run.length>=10);
    for(const s of run)assert.ok(w.blocked(s.x,s.z,.05),`bridge barrier missing solid at ${s.x},${s.z}`);
  }
  // All 3 lanes clear & asphalt across bridge span.
  for(const id of [8401,13498]){
    const r=w.roads[id];
    const len=id===8401?27.5:15.8;
    for(let d=1;d<=len-1;d+=1){
      const pt=roadPoint(r,d);
      for(const u of [-3.3,0,3.3]){
        const x=pt.x+Math.cos(pt.dir)*u,z=pt.z+Math.sin(pt.dir)*u;
        assert.equal(w.paving.typeAt(x,z),ASPHALT,`lane not asphalt on ${id} d=${d} u=${u}`);
        assert.ok(!w.blocked(x,z,1.0),`lane blocked on ${id} d=${d} u=${u}`);
      }
      // Footway between guardrail (±5.14) and parapet (±6.28) stays clear of solids.
      if((id===8401&&d>=3)||(id===13498&&d<=13.5)){
        for(const u of [-5.72,5.72]){
          const x=pt.x+Math.cos(pt.dir)*u,z=pt.z+Math.sin(pt.dir)*u;
          assert.ok(!w.blocked(x,z,.30),`bridge footway blocked on ${id} d=${d} u=${u}`);
        }
      }
    }
  }
  // Simulated car drives north (+3.3) and south (-1.65 / -3.3) across 8401+13498.
  const r=w.roads[8401],p0=roadPoint(r,1);
  for(const [u,yaw,label] of [[3.3,p0.dir,'north'],[-1.65,Math.PI+p0.dir,'south-inner'],[-3.3,Math.PI+p0.dir,'south-outer']]){
    const car=simulatedCar(MODELS[0]);
    const start=roadPoint(r,label==='north'?2:26);
    car.set(start.x+Math.cos(start.dir)*u,start.z+Math.sin(start.dir)*u,yaw);
    car.speed=6;
    const x0=car.x,z0=car.z;
    for(let i=0;i<150;i++){
      moveCar(w,car,{forward:car.speed<6?1:0,back:0,brake:0,turn:0},[],1/60,{});
    }
    const dist=Math.hypot(car.x-x0,car.z-z0);
    assert.ok(dist>10,`bridge drive ${label} stalled: moved ${dist.toFixed(2)}m`);
  }
});

test('S Lourenco II stop 0480 suppresses generic shelter and leaves flag pole & through walk open',()=>{
  const bus=w.furniture.query(-2086.1,3994.6,6).find(f=>f.kind==='bus');
  assert.ok(bus,'bus stop 0480 pole missing');
  assert.equal(bus.shelter,false,'generic dark shelter should be suppressed on 0480');
  // Custom shell back/sides/bench + side bin are solid.
  for(const q of shelter0480.solids){
    const [x,z]=shelter0480Local(q.u,q.v);
    assert.ok(w.blocked(x,z,.05),'shelter0480 solid missing');
  }
  assert.ok(w.blocked(...shelter0480Local(1.98,.36),.05),'litter bin solid missing');
  // Front entry stays clear & east footway on road 8398 stays open.
  const entry=shelter0480Local(0,1.2);
  assert.ok(!w.blocked(...entry,.31),'shelter0480 front blocked');
  const r=w.roads[8398];
  for(let d=1;d<=30;d+=1){
    const pt=roadPoint(r,d);
    const fx=pt.x+Math.cos(pt.dir)*4.6,fz=pt.z+Math.sin(pt.dir)*4.6;
    assert.equal(w.paving.typeAt(fx,fz),PAVEMENT,`east footway missing at d=${d}`);
    assert.ok(!w.blocked(fx,fz,.30),`east footway blocked at d=${d}`);
  }
});

test('surveyed lane markings render across all assigned main carriageways without errors',()=>{
  for(const id of [northApproachId,...twoLaneIds,...threeLaneIds]){
    const r=w.roads[id];
    assert.equal(typeof r.laneMarkings,'function',`missing laneMarkings on ${id}`);
    const lines=samplePaint(r);
    assert.ok(lines.length>=4,`too few markings on ${id}: ${lines.length}`);
    for(const l of lines){
      for(const v of [...l.a,...l.b,...l.c,...l.d])assert.ok(Number.isFinite(v));
    }
  }
});

test('all signs, walls, banks and street trees stay clear of roads and render cleanly',()=>{
  // Solid checks for signs & walls (twin-post blankDirBoard has solids at u = ±0.82).
  for(const pt of [keepRightSign,speedSign40,bridgePedSign,billboardAnuncie,jasSign,restauranteSign]){
    assert.ok(w.blocked(pt.x,pt.z,.05),`missing collider at ${pt.x},${pt.z}`);
  }
  for(const u of [-.82,.82]){
    const px=blankDirBoard.x+Math.cos(blankDirBoard.a)*u;
    const pz=blankDirBoard.z+Math.sin(blankDirBoard.a)*u;
    assert.ok(w.blocked(px,pz,.05),`missing blankDirBoard post collider at ${px},${pz}`);
  }
  for(const s of [...retainingWallRuns,...northBankRuns]){
    assert.ok(w.blocked(s.x,s.z,.05),`missing wall/bank collider at ${s.x},${s.z}`);
  }
  // Trees & Araucaria are placed off asphalt/pavement/water/buildings.
  for(const [kind,x,z] of [...trees,[1,...araucariaPos]]){
    assert.ok(kind===0||kind===1);
    const surf=w.paving.typeAt(x,z);
    assert.ok(surf!==ASPHALT&&surf!==PAVEMENT&&surf!==SETTS,`tree on paved surface at ${x},${z}: ${surf}`);
    assert.ok(!w.water(x,z),`tree in water at ${x},${z}`);
  }
  // Every registered site callback in our corridor builds finite geometry.
  const anchors=[
    [keepRightSign.x,keepRightSign.z],[-2026,3578],[-2045,3828],
    [shelter0480.x,shelter0480.z],[billboardAnuncie.x,billboardAnuncie.z],
    [blankDirBoard.x,blankDirBoard.z],[-2114,4026],[-2130,4095]
  ];
  for(const [ax,az] of anchors){
    const site=sites.find(s=>Math.hypot(s.x-ax,s.z-az)<.5);
    assert.ok(site,`missing site at ${ax},${az}`);
    const b=new Batch();
    site.fn(b,w);
    assert.ok(b.p.length>0,`empty site geometry at ${ax},${az}`);
    assert.ok(b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite),`non-finite geometry at ${ax},${az}`);
  }
});
