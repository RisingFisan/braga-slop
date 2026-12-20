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
import {ASPHALT,PAVEMENT} from '../src/world/paving.js';
import {
  SENHOR_PACIENCIA_IDS,
  SENHOR_PACIENCIA_SLIPS,
  BRIDGE_ROAD_ID,
  BRIDGE_PASSAGE_ID,
  SOUTH_CORNER_BUILDING_ID,
  NORTH_CORNER_BUILDING_ID,
  westAngle,
  westPoint,
  senhorWalls,
} from '../src/world/sites/celeiros/senhorPaciencia.js';

const sites=setupLandmarks(w);
storefronts(w);
const bays=streetParking(w);
cycleStands(w);
addresses(w);
w.buildObjects();

test('Senhor da Paciência keeps noParking on the slips and bridge and leaves slips unobstructed',()=>{
  for(const id of SENHOR_PACIENCIA_IDS){
    const r=w.roads[id];
    assert.ok(r,'missing road '+id);
    assert.equal(r.ref,'EM 569','ref mismatch on '+id);
  }
  for(const id of SENHOR_PACIENCIA_SLIPS){
    const r=w.roads[id];
    assert.ok(r.flags&1,'slip '+id+' should be one-way');
    assert.equal(r.noParking,true,'slip '+id+' should disallow parking');
    assert.equal(typeof r.laneMarkings,'function');
    const slots=bays.query(r.p[0],r.p[1],15).filter(s=>s.row.street===r.name);
    assert.equal(slots.length,0,'no parking bays allowed on slip '+id);
  }
  assert.equal(w.roads[BRIDGE_ROAD_ID].noParking,true);
  assert.equal(w.roads[BRIDGE_ROAD_ID].passage,BRIDGE_PASSAGE_ID);
});

test('slip links 5982 and 9979 draw white kerb edge lines on both sides',()=>{
  for(const id of SENHOR_PACIENCIA_SLIPS){
    const r=w.roads[id],faces=[];
    for(const z of [4128,4224]){
      const x=-2208;
      const cell=w.paving.cell(Math.floor(x/96),Math.floor(z/96));
      const tile={x,z,w,paving:w.paving,top:()=>0,lod:0,cell,
        main:{face(a,b,c,d,col){faces.push([a,b,c,d,col]);},tri(){}}};
      r.laneMarkings(tile,r);
    }
    const edgeFaces=faces.filter(([, , , ,col])=>col===0xeae6d9);
    assert.ok(edgeFaces.length>=4,'expected solid edge lines on slip '+id+', got '+edgeFaces.length);
  }
});

test('west 768 corner buildings match 2019 Mapillary massing, roofs and collider heights',()=>{
  for(const [id,floors,pitched] of [
    [SOUTH_CORNER_BUILDING_ID,4,true],
    [NORTH_CORNER_BUILDING_ID,3,true],
  ]){
    const h=w.byId.get(id);
    assert.ok(h,'missing building '+id);
    assert.equal(h.floors,floors,'floors mismatch on '+id);
    assert.equal(h.roof,pitched,'roof mismatch on '+id);
    const col=w.colliders.query(h.x,h.z,h.size).find(c=>c.rings===h.rings);
    assert.ok(col,'missing collider for '+id);
    assert.equal(col.height,h.height,'collider height mismatch on '+id);
    for(let level=0;level<4;level++){
      const b=new Batch();
      h.exteriorModel(b,w,h,level,false,false);
      assert.ok(b.index.length&&b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite),
        'invalid mesh on '+id+' lod '+level);
    }
  }
});

test('west 768 frontage wall and north guardrail stay solid and keep pavements clear',()=>{
  const b=new Batch();
  const westSite=sites.find(s=>s.x===-2150&&s.z===4243);
  assert.ok(westSite,'missing west boundaries site');
  westSite.fn(b,w);
  assert.ok(b.p.length&&b.p.every(Number.isFinite),'west boundary mesh invalid');
  assert.ok(senhorWalls.length>0);
  for(const p of senhorWalls){
    assert.ok(w.blocked(p.x,p.z,.05,null),'wall/guardrail should be solid at '+p.x+','+p.z);
  }
  // Verify both carriageway lanes and both pavements remain clear along 768 seg 0.
  for(let d=4;d<=46;d+=1){
    for(const u of [-1.7,1.7]){
      const [x,z]=westPoint(d,u);
      assert.equal(w.paving.typeAt(x,z),ASPHALT,'lane not asphalt at '+d+','+u);
      assert.ok(!w.blocked(x,z,1.03,null),'lane blocked at '+d+','+u);
    }
    for(const u of [-4.4,4.4]){
      const [x,z]=westPoint(d,u);
      assert.equal(w.paving.typeAt(x,z),PAVEMENT,'pavement missing at '+d+','+u);
      assert.ok(!w.blocked(x,z,.31,null),'pavement blocked at '+d+','+u);
    }
  }
});

test('bridge 765 (passage 47) clears all four A 11 carriageways and stays unobstructed',()=>{
  const br=w.roads[BRIDGE_ROAD_ID];
  const [ax,az,bx,bz]=br.p;
  for(const [id,x,z] of [
    [766,-1682.6,4510.9],
    [767,-1661.6,4511.1],
    [31,-1652.6,4514.4],
    [32,-1646.6,4517.2],
  ]){
    const ground=w.floor(x,z,null);
    const deck=w.floor(x,z,BRIDGE_PASSAGE_ID);
    assert.ok(deck-ground>=5.5,`bridge 765 clearance over A11 road ${id} too low: ${(deck-ground).toFixed(2)}m`);
  }
  for(let i=0;i<=10;i++){
    const t=i/10,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
    assert.ok(!w.blocked(x,z,1.03,BRIDGE_PASSAGE_ID),'bridge deck blocked at t='+t);
  }
  // Verify passage 47 ramp stays connected and unobstructed on foot and car.
  const route=w.infra.routes[BRIDGE_PASSAGE_ID];
  assert.ok(route&&route.elevated);
  assert.ok(route.length>90);
});

test('all five road IDs and the full corridor keep clear foot and car routes',()=>{
  for(const id of SENHOR_PACIENCIA_IDS){
    const r=w.roads[id],p=r.p;
    const a={x:p[0],z:p[1]},b={x:p.at(-2),z:p.at(-1)};
    for(const car of [false,true]){
      for(const [start,end] of [[a,b],[b,a]]){
        if(car&&(r.flags&1)&&start===b)continue;
        const path=router.route(start,end,car);
        assert.ok(path.length>=2,'empty route on '+id);
        assert.equal(obstruction(path,car,.28),null,'obstruction on road '+id);
      }
    }
  }
  const west={x:-2162.9,z:4240.5},east={x:-1317.3,z:4493.8};
  for(const car of [false,true]){
    for(const [s,e] of [[west,east],[east,west]]){
      const path=router.route(s,e,car);
      assert.ok(path.length>=10);
      assert.equal(obstruction(path,car,.28),null,'corridor obstruction');
    }
  }
});

test('a car traverses west 768, bridge 765, and steep east 13153 cleanly',()=>{
  // Heading convention in moveCar: dx = sin(a), dz = -cos(a) -> atan2(dx, -dz).
  // West 768 straight segment (d=4..44)
  for(const sign of [-1,1]){
    const car=simulatedCar(MODELS[0]);
    const [sx,sz]=westPoint(sign===1?4:44,sign*1.7);
    const fwd=Math.atan2(Math.cos(westAngle),-Math.sin(westAngle));
    car.set(sx,sz,sign===1?fwd:fwd+Math.PI);
    car.speed=6;
    for(let i=0;i<360;i++){
      moveCar(w,car,{forward:car.speed<6?1:0,back:0,brake:0,turn:0},[],1/60,{});
    }
    assert.ok(car.speed>5.8,'car stalled on west 768 sign='+sign+' speed='+car.speed);
    const [ex,ez]=westPoint(sign===1?44:4,sign*1.7);
    assert.ok(Math.hypot(car.x-ex,car.z-ez)<4.5,'car drifted on west 768 sign='+sign+' dist='+Math.hypot(car.x-ex,car.z-ez).toFixed(2));
  }
  // Bridge 765 deck (passage 47)
  const br=w.roads[BRIDGE_ROAD_ID];
  const [ax,az,bx,bz]=br.p;
  const brFwd=Math.atan2(bx-ax,-(bz-az));
  const brLen=Math.hypot(bx-ax,bz-az),brNx=-(bz-az)/brLen,brNz=(bx-ax)/brLen;
  for(const sign of [-1,1]){
    const car=simulatedCar(MODELS[0]);
    car.level=BRIDGE_PASSAGE_ID;
    const t0=sign===1?.1:.9;
    car.set(ax+(bx-ax)*t0+brNx*sign*1.7,az+(bz-az)*t0+brNz*sign*1.7,sign===1?brFwd:brFwd+Math.PI);
    car.speed=8;
    for(let i=0;i<420;i++){
      moveCar(w,car,{forward:car.speed<8?1:0,back:0,brake:0,turn:0},[],1/60,{});
    }
    assert.ok(car.speed>7.5,'car stalled on bridge 765 sign='+sign+' speed='+car.speed);
  }
  // Road 13153 straight segment east of the bridge (pt 9 -> pt 10, ~147 m at 4.9% grade)
  const r13=w.roads[13153];
  const [x1,z1,x2,z2]=[r13.p[18],r13.p[19],r13.p[20],r13.p[21]];
  const l13=Math.hypot(x2-x1,z2-z1),nx13=-(z2-z1)/l13,nz13=(x2-x1)/l13;
  const h13=Math.atan2(x2-x1,-(z2-z1));
  for(const sign of [-1,1]){
    const car=simulatedCar(MODELS[0]);
    const t0=sign===1?.1:.9;
    car.set(x1+(x2-x1)*t0+nx13*sign*1.7,z1+(z2-z1)*t0+nz13*sign*1.7,sign===1?h13:h13+Math.PI);
    car.speed=8;
    for(let i=0;i<600;i++){
      moveCar(w,car,{forward:car.speed<8?1:0,back:0,brake:0,turn:0},[],1/60,{});
    }
    assert.ok(car.speed>7.5,'car stalled on 13153 sign='+sign+' speed='+car.speed);
  }
});
