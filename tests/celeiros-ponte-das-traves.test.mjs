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
import {frame} from '../src/core/math.js';
import {ASPHALT,PAVEMENT} from '../src/world/paving.js';
import {
  PONTE_MAIN_INDEX,PONTE_LINK_INDEX,PONTE_NAME,
  islandPoly,islandWalls,islandSign,islandCabinet,islandCypress,stopBar
} from '../src/world/sites/celeiros/ponteDasTraves.js';

const sites=setupLandmarks(w);
storefronts(w);
streetParking(w);
cycleStands(w);
addresses(w);
w.buildObjects();

test('Avenida Ponte das Traves road records preserve geometry and link noParking override',()=>{
  const main=w.roads[PONTE_MAIN_INDEX];
  const link=w.roads[PONTE_LINK_INDEX];
  assert.equal(main.name,PONTE_NAME);
  assert.equal(link.name,PONTE_NAME);
  assert.equal(main.kind,3);
  assert.equal(link.kind,3);
  assert.equal(main.flags,0);
  assert.equal(link.flags,0);
  assert.deepEqual(main.p.slice(0,2),[-2156.4,3149.7]);
  assert.deepEqual(main.p.slice(-2),[-2050,3799.4]);
  assert.deepEqual(link.p.slice(0,2),[-2050,3799.4]);
  assert.deepEqual(link.p.slice(-2),[-2042.1,3806.9]);
  assert.equal(link.noParking,true);
});

test('separator island stays strictly inside the unpaved gap and matches solids and render geometry',()=>{
  // Every island vertex stays clear of 5440, 13648, and 3100 asphalt/footways.
  for(const [x,z] of islandPoly){
    const t=w.paving.typeAt(x,z);
    assert.notEqual(t,ASPHALT,`island vertex (${x},${z}) overlaps asphalt`);
    assert.notEqual(t,PAVEMENT,`island vertex (${x},${z}) overlaps pavement`);
  }

  // Solid bounds match visual furniture on the island.
  assert.ok(w.blocked(...islandSign,.04),'C15 sign post solid');
  assert.ok(w.blocked(...islandCabinet,.12),'utility cabinet solid');
  assert.ok(w.blocked(...islandCypress,.12),'cypress trunk solid');
  for(const p of islandWalls){
    assert.ok(w.blocked(p.x,p.z,.05),`island wall solid at (${p.x},${p.z})`);
  }

  // Pedestrian lanes on both 5440 (east side) and 3100 (west footway) stay clear.
  const main=w.roads[PONTE_MAIN_INDEX];
  for(let z=3768;z<=3797;z+=.5){
    // Southbound segment runs roughly along x=-2050; east edge of walk is ~x+3.47.
    const x5=w.nearestRoad(-2050,z,{maxKind:3,limit:6}).x;
    assert.ok(!w.blocked(x5+3.47,z,.31),`5440 east walk blocked at z=${z}`);
    assert.ok(!w.blocked(x5-3.47,z,.31)||z<3794.5,`5440 west walk check at z=${z}`);
  }
  const sLou=w.roads[3100];
  assert.equal(sLou.name,'Avenida de São Lourenço');
  // 5440 east carriageway edge stays unobstructed.
  for(let z=3768;z<=3798;z+=.5){
    const x5=w.nearestRoad(main.p.at(-2),z,{maxKind:3,limit:6}).x;
    assert.ok(!w.blocked(x5+1.4,z,1.03),`5440 east lane blocked at z=${z}`);
  }

  // Site renders finite, non-empty geometry.
  const site=sites.find(s=>s.x===-2045&&s.z===3783);
  assert.ok(site,'separator island site registered');
  const b=new Batch();
  site.fn(b,w);
  assert.ok(b.index.length>0&&b.p.length>0);
  assert.ok(b.p.every(Number.isFinite),'positions finite');
  assert.ok(b.uv.every(Number.isFinite),'UVs finite');
});

test('laneMarkings keeps north dashes, omits south dashes, and draws southbound stop bar and link edge',()=>{
  const main=w.roads[PONTE_MAIN_INDEX];
  const link=w.roads[PONTE_LINK_INDEX];
  const paint=[];
  const mockTile=(tx,tz)=>({
    x:tx,z:tz,cx:tx+48,cz:tz+48,lod:0,w,paving:w.paving,
    top:()=>0,
    main:{face(a,b,c,d,col){paint.push({a,b,c,d,col});}}
  });

  // Cover northern sample (around z=3200), southern approach (z=3720..3810), and link.
  for(const [tx,tz] of [[-2208,3168],[-2112,3744]]){
    main.laneMarkings(mockTile(tx,tz),main);
  }
  link.laneMarkings(mockTile(-2112,3744),link);

  // North unverified stretch retains standard centre dashes.
  const northDashes=paint.filter(q=>q.a[2]>3180&&q.a[2]<3250);
  assert.ok(northDashes.length>4,`expected north dashes, got ${northDashes.length}`);

  // Evidenced southern approach (z=3730..3788) has no centre dashes.
  const southCentre=paint.filter(q=>q.a[2]>3730&&q.a[2]<3788);
  assert.equal(southCentre.length,0,`unexpected southern centre dashes: ${southCentre.length}`);

  // Southbound stop bar present near (-2051.6, 3790.3) in bright white.
  const stopBars=paint.filter(q=>Math.abs(q.a[2]-stopBar.z)<.5&&q.col===0xf8f5eb);
  assert.ok(stopBars.length>=1,'expected southbound stop bar');
  assert.ok(stopBars.every(q=>q.a[0]<stopBar.x&&q.c[0]<stopBar.x),'stop bar lies in west (southbound) lane');

  // Link 13648 draws dashed give-way edge line across its eastern mouth.
  const linkEdges=paint.filter(q=>q.a[2]>3797&&q.a[2]<3808&&q.col===0xeae6d9);
  assert.ok(linkEdges.length>=2,`expected link give-way edge dashes, got ${linkEdges.length}`);
});

test('both road IDs stay car-clear across their entire length and support simulated driving both ways',()=>{
  for(const id of [PONTE_MAIN_INDEX,PONTE_LINK_INDEX]){
    const r=w.roads[id];
    for(let i=0;i<r.p.length-2;i+=2){
      const ax=r.p[i],az=r.p[i+1],bx=r.p[i+2],bz=r.p[i+3];
      const len=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bz-az,bx-ax);
      const at=frame(ax,az,ang);
      let prevY=null;
      for(let d=0;d<=len;d+=.5){
        const [cx,cz]=at(d,0),y=w.floor(cx,cz,null);
        if(prevY!=null)assert.ok(Math.abs(y-prevY)<.06,`steep step on ${id} at seg ${i/2} d=${d}`);
        prevY=y;
        for(const u of [-1.4,1.4]){
          assert.ok(!w.blocked(...at(d,u),1.03),`car blocked on ${id} seg ${i/2} d=${d} u=${u}`);
        }
      }
    }
  }

  // Simulated car drives the southern approach of 5440 (z=3740..3792) both ways.
  // moveCar heading convention: hdg = atan2(dx, -dz), where 0 is north (-Z).
  const nAng=Math.atan2(-0.6,52); // heading north from (-2050,3792) to (-2050.6,3740)
  for(const south of [true,false]){
    const car=simulatedCar(MODELS[0]);
    const sx=south?-2051.6:-2048.8,sz=south?3742:3790;
    const hdg=south?Math.atan2(0.4,-48):nAng;
    car.set(sx,sz,hdg);
    car.speed=6;
    let minSpeed=car.speed;
    for(let i=0;i<460;i++){
      moveCar(w,car,{forward:car.speed<6?1:0,back:0,brake:0,turn:0},[],1/60,{});
      if(car.speed<minSpeed)minSpeed=car.speed;
    }
    assert.ok(minSpeed>5.5,`car slowed/collided on 5440 (${south?'south':'north'}): ${minSpeed}`);
  }

  // Simulated car crosses link 13648 in both directions.
  const lAng=Math.atan2(7.9,-7.5);
  for(const east of [true,false]){
    const car=simulatedCar(MODELS[0]);
    const sx=east?-2050:-2042.1,sz=east?3799.4:3806.9;
    car.set(sx,sz,east?lAng:lAng+Math.PI);
    car.speed=5;
    let minSpeed=car.speed;
    for(let i=0;i<120;i++){
      moveCar(w,car,{forward:car.speed<5?1:0,back:0,brake:0,turn:0},[],1/60,{});
      if(car.speed<minSpeed)minSpeed=car.speed;
    }
    assert.ok(minSpeed>4.5,`car slowed/collided on 13648 (${east?'east':'west'}): ${minSpeed}`);
  }
});

test('all three Ponte das Traves bus stop pairs remain present and route transitions stay clear',()=>{
  const refs=new Set(w.stops.filter(s=>s.x>-2200&&s.x<-2000&&s.z>3100&&s.z<3840).map(s=>s.stop?.ref));
  for(const ref of ['473','474','0475','476','477','478']){
    assert.ok(refs.has(ref),`missing bus stop ref ${ref}`);
  }
  // Route checks across 5440, 13648, and adjoining public roads.
  for(const id of [PONTE_MAIN_INDEX,PONTE_LINK_INDEX,13565,5436,6634,6635,13564,6627,20538,3100,13498]){
    const r=w.roads[id];
    const a={x:r.p[0],z:r.p[1]},b={x:r.p.at(-2),z:r.p.at(-1)};
    for(const car of [false,true])for(const [start,end] of [[a,b],[b,a]]){
      const path=router.route(start,end,car);
      assert.ok(path.length>=2,`no path on road ${id} (${car?'car':'foot'})`);
      assert.equal(obstruction(path,car,.28),null,`obstructed road ${id} (${car?'car':'foot'})`);
    }
  }
});
