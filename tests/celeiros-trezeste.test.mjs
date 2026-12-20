import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w,router,obstruction,simulatedCar} from './world.mjs';
import {moveCar} from '../src/game/drive.js';
import {MODELS} from '../src/vehicles/models.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {streetParking} from '../src/scenery/streetparking.js';
import {addresses} from '../src/scenery/addresses.js';
import {Batch} from '../src/render/geometry.js';
import {ASPHALT} from '../src/world/paving.js';
import {
  TREZESTE_IDS,TREZESTE_PATHS,polylineLength,samplePolyline,
  GUARDRAILS,RETAINING_WALL,WASTE_BIN,UTILITY_POLES,EAST_UTILITY_POLE,
  SIGN_50_YIELD,SIGN_LANE_SPLIT,SIGN_ROUNDABOUT_BOARD,
  BACKDROP_TREES,SITE_CENTRES,ownerSiteIndex
} from '../src/world/sites/celeiros/trezeste.js';

const sites=setupLandmarks(w);
streetParking(w);
addresses(w);
w.buildObjects();

const trezesteSites=SITE_CENTRES.map(c=>sites.find(s=>s.x===c.x&&s.z===c.z));

test('Avenida de Trezeste road IDs, polylines and generic tree suppression match source world',()=>{
  for(const id of TREZESTE_IDS){
    const r=w.roads[id];
    assert.equal(r.name,'Avenida de Trezeste');
    assert.equal(r.width,9.9);
    assert.equal(r.kind,1);
    assert.equal(r.flags,0);
    const pts=[];
    for(let i=0;i<r.p.length;i+=2)pts.push([r.p[i],r.p[i+1]]);
    assert.deepEqual(pts,TREZESTE_PATHS[id],'polyline mismatch on '+id);
    assert.equal(r.plantedSide(pts[0][1],1),false,'trees still planted on '+id);
    assert.equal(r.plantedSide(pts[0][1],-1),false,'trees still planted on '+id);
    assert.equal(r.noParking,true);
    const len=polylineLength(pts);
    for(let d=5;d<len-5;d+=20){
      const q=samplePolyline(pts,d,0);
      const nearTrees=w.furniture.query(q.x,q.z,6.5).filter(f=>f.kind==='tree');
      assert.equal(nearTrees.length,0,`unexpected avenue tree on road ${id} at d=${d}`);
    }
  }
});

test('all chained Trezeste site chunks stay within compact radius and produce valid geometry',()=>{
  assert.equal(trezesteSites.length,SITE_CENTRES.length);
  for(let i=0;i<SITE_CENTRES.length;i++){
    const c=SITE_CENTRES[i],s=trezesteSites[i];
    assert.ok(s,'missing site chunk '+i);
    assert.ok(s.r<=125,`site ${i} radius ${s.r} exceeds compact preset budget`);
    const b=new Batch();
    s.fn(b,w);
    assert.ok(b.index.length>0,`site ${i} produced empty geometry`);
    assert.ok(b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite),`non-finite mesh in site ${i}`);
  }
  // Every guardrail segment and backdrop tree has a unique owning site within its radius.
  for(const g of GUARDRAILS){
    const i=ownerSiteIndex(g.mx,g.mz),c=SITE_CENTRES[i];
    assert.ok(Math.hypot(g.mx-c.x,g.mz-c.z)<c.r,`guardrail outside owner radius at ${g.mx},${g.mz}`);
  }
  for(const t of BACKDROP_TREES){
    const i=ownerSiteIndex(t.x,t.z),c=SITE_CENTRES[i];
    assert.ok(Math.hypot(t.x-c.x,t.z-c.z)<c.r,`backdrop tree outside owner radius at ${t.x},${t.z}`);
  }
});

test('guardrails, retaining wall, bin, poles and signs are solid without encroaching on carriageway',()=>{
  for(const p of RETAINING_WALL)assert.ok(w.blocked(p.x,p.z,.08),'wall unblocked');
  for(const p of [WASTE_BIN,...UTILITY_POLES,EAST_UTILITY_POLE,SIGN_50_YIELD,SIGN_LANE_SPLIT,SIGN_ROUNDABOUT_BOARD]){
    assert.ok(w.blocked(p.x,p.z,.05),'fixture unblocked at '+[p.x,p.z]);
  }
  for(const g of GUARDRAILS){
    assert.ok(w.blocked(g.mx,g.mz,.05),`guardrail unblocked on road ${g.id} at ${g.mx},${g.mz}`);
  }
  // Driving lanes remain asphalt and clear for cars across all 5 road IDs.
  for(const id of TREZESTE_IDS){
    const pts=TREZESTE_PATHS[id],len=polylineLength(pts);
    const step=len>400?8:2;
    for(let d=3;d<=len-3;d+=step){
      for(const u of [-3.3,-1.65,1.65,3.3]){
        const q=samplePolyline(pts,d,u);
        assert.equal(w.paving.typeAt(q.x,q.z),ASPHALT,`non-asphalt on ${id} d=${d} u=${u}`);
        assert.ok(!w.blocked(q.x,q.z,1.03),`car blocked on ${id} d=${d} u=${u}`);
      }
    }
  }
});

test('lane markings match hatched median (8472), split transition (8471) and 1+2 climbing lanes (8469..6226)',()=>{
  const runPaint=(id,tx,tz)=>{
    const road=w.roads[id],faces=[];
    const tile={x:tx,z:tz,w,paving:w.paving,top:()=>0,lod:0,main:{
      face(a,b,c,d,col){faces.push({a,b,c,d,col});}
    }};
    road.laneMarkings(tile,road);
    return faces;
  };
  const f72=runPaint(8472,-2496,4800).concat(runPaint(8472,-2496,4896));
  assert.ok(f72.length>40,'expected hatched median and edge markings on 8472');
  // 8471 transition spans two tiles around z=4910..4932.
  const f71=runPaint(8471,-2496,4896);
  assert.ok(f71.length>15,'expected transition markings on 8471');
  // Climbing lanes on 8469, 8470, 6226 produce continuous white lines across streaming tiles.
  assert.ok(runPaint(8469,-2496,4896).length>10);
  assert.ok(runPaint(8470,-2592,4992).length>20);
  assert.ok(runPaint(6226,-2688,5376).length>20);
  assert.ok(runPaint(6226,-3072,6144).length>20);
});

test('showroom buildings retain collision heights and render across all four detail levels',()=>{
  for(const [id,pitched] of [[164711444,false],[164711445,true]]){
    const h=w.byId.get(id);
    assert.ok(h,'missing showroom building '+id);
    assert.equal(h.roof,pitched);
    assert.equal(w.colliders.query(h.x,h.z,1).find(c=>c.rings===h.rings).height,h.height);
    for(let level=0;level<4;level++){
      const b=new Batch();
      h.exteriorModel(b,w,h,level,false,false);
      assert.ok(b.index.length&&b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite));
    }
  }
});

test('car traverses 8472 and 8469 smoothly in both directions without hitting guardrails or walls',()=>{
  for(const [id,sign,u] of [[8472,1,3.3],[8472,-1,-2.2],[8469,1,3.3],[8469,-1,-3.3]]){
    const pts=TREZESTE_PATHS[id],len=polylineLength(pts);
    const start=samplePolyline(pts,sign===1?4:len-4,u);
    const car=simulatedCar(MODELS[0]);
    car.set(start.x,start.z,start.dir+(sign===1?0:Math.PI));
    car.speed=8;
    const steps=Math.floor((len-10)/8*60);
    for(let i=0;i<steps;i++)
      moveCar(w,car,{forward:car.speed<8?1:0,back:0,brake:0,turn:0},[],1/60,{});
    assert.ok(car.speed>7.5,`car slowed or collided on ${id} sign=${sign}: speed=${car.speed}`);
  }
});

test('all five Avenida de Trezeste road IDs retain clear foot and car routes in both directions',()=>{
  for(const id of TREZESTE_IDS){
    const p=w.roads[id].p,a={x:p[0],z:p[1]},b={x:p.at(-2),z:p.at(-1)};
    for(const car of [false,true])for(const [start,end] of [[a,b],[b,a]]){
      const path=router.route(start,end,car);
      assert.ok(path.length>=2,`no route on ${id} car=${car}`);
      assert.equal(obstruction(path,car,.28),null,`obstruction on ${id} car=${car}`);
    }
  }
});

test('bus stops Trezeste I and II sit on parallel Avenida Senhora dos Bons Caminhos, not EN 14',()=>{
  for(const ref of ['1166','1919','1168','1169']){
    const stop=w.stops.find(s=>s.stop.ref===ref);
    assert.ok(stop,'missing stop ref '+ref);
    const nr=w.nearestRoad(stop.x,stop.z,{maxKind:4});
    assert.ok(nr.road.index!==8472&&!TREZESTE_IDS.includes(nr.road.index),
      `stop ${ref} unexpectedly snapped to Trezeste EN 14`);
  }
});
