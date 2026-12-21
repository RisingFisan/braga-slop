import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {streetParking,streetParkingTile,parkingRings} from '../src/scenery/streetparking.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {addresses} from '../src/scenery/addresses.js';
import {cycleStands} from '../src/scenery/stands.js';
import {parkingBay} from '../src/scenery/parking.js';
import {ASPHALT,SETTS,CHANNEL,CONCRETE,KERB,PAVEMENT} from '../src/world/paving.js';
import {TILE} from '../src/world/spatial.js';
import {Batch} from '../src/render/geometry.js';
import {fits} from '../src/vehicles/placement.js';
import {Traffic,majorRoad} from '../src/vehicles/traffic.js';
import {CARS} from '../src/vehicles/models.js';
import {dSegment2,frame,dist2,rng} from '../src/core/math.js';

setupLandmarks(w);
storefronts(w);
const index=streetParking(w);
cycleStands(w);
addresses(w);
const slots=Array.from(index.cells.values()).flat();
const van=CARS.reduce((a,b)=>a.len>b.len?a:b);
const label=q=>q.row.street+' at '+q.x.toFixed(2)+', '+q.z.toFixed(2);
const floor=(x,z)=>w.floor(x,z,null)-w.height(x,z);

test('surveyed parallel, perpendicular and angled parking is spatially indexed once',()=>{
  assert.equal(streetParking(w),index);
  assert.equal(new Set(slots.map(s=>s.row)).size,parkingRings().length);
  assert.ok(slots.length>=540);
  assert.ok(new Set(slots.map(s=>s.row.street)).size>=17);
  assert.ok(slots.some(s=>s.row.angle>0&&s.row.angle<Math.PI/2));
  assert.ok(slots.some(s=>s.row.angle===Math.PI/2));
  const janeiro=slots.filter(s=>s.row.street==='Avenida 31 de Janeiro');
  assert.ok(janeiro.length>=50);
  for(const s of janeiro){
    assert.equal(s.row.angle,0);
    assert.equal(s.row.side,-1);
    assert.ok(Math.cos(s.a)>.84);
  }
  for(const s of slots){
    assert.equal(index.query(s.x,s.z,.01).length,1,label(s));
    assert.ok(index.at(Math.floor(s.x/TILE),Math.floor(s.z/TILE)).includes(s));
  }
});

test('each bay is flush with a connected road and has a raised outer kerb',()=>{
  for(const s of slots){
    const {x,z,a,row:r}=s,where=label(s);
    const q=w.nearestRoad(x,z,{maxKind:5,limit:13});
    assert.ok(q?.segment.a.carLink&&!q.road.underground,where);
    assert.equal(w.paving.typeAt(x,z),r.surface,where);
    const edge=(r.width-r.aisle)*.5+.106;
    const px=x+r.vx*edge,pz=z+r.vz*edge;
    assert.equal(w.paving.typeAt(px,pz),KERB,where);
    assert.ok(floor(px,pz)>.17,where);
    for(let i=0;i<=10;i++){
      const u=x+(q.x-x)*i/10,v=z+(q.z-z)*i/10;
      assert.ok(floor(u,v)<.09&&fits(w,van,u,v,a),where);
    }
    const p=frame(x,z,a);
    assert.ok([-1,1].some(d=>!w.blocked(...p(d*1.7,0),.32)),where);
    for(const spec of CARS)assert.ok(fits(w,spec,x,z,a),where+' '+spec.name);
  }
});

test('even a delivery van leaves the traffic lanes, footways, stops and doors clear',()=>{
  for(const s of slots){
    const {x,z,a}=s,p=frame(x,z,a),where=label(s);
    const segments=w.segments.query(x,z,12);
    for(const u of [-van.w/2,van.w/2])for(const v of [-van.len/2,van.len/2]){
      const [X,Z]=p(u,v);
      assert.ok([ASPHALT,SETTS,CHANNEL,CONCRETE].includes(w.paving.typeAt(X,Z)),where);
      for(const {road,ax,az,bx,bz} of segments){
        if(road.kind>9||road.flags&6)continue;
        assert.ok(dSegment2(X,Z,ax,az,bx,bz)>=(road.width/2)**2,where+' near road '+road.index);
      }
    }
    for(const store of [...w.businesses,...w.services])assert.ok(dist2(x,z,store.x,store.z)>4.4**2,where+' near '+store.name);
    for(const rack of w.stands.query(x,z,4))assert.ok(dist2(x,z,rack.x,rack.z)>4**2,where+' near cycle stand');
    for(const items of [w.points,w.streetSigns,w.furniture,w.addresses]){
      for(const q of items.query(x,z,9)){
        const dx=q.x-x,dz=q.z-z;
        const u=Math.abs(dx*Math.cos(a)+dz*Math.sin(a))-van.w/2;
        const v=Math.abs(dz*Math.cos(a)-dx*Math.sin(a))-van.len/2;
        const gap=Math.hypot(Math.max(0,u),Math.max(0,v));
        const needed=q.kind===3?4.6:q.kind===4||q.kind==='bus'?3.5:
          q.kind===0||q.kind===1||q.kind==='tree'?.51:.23;
        assert.ok(gap>=needed,where+' near '+q.kind);
      }
    }
    const others=index.query(x,z,6).filter(q=>q!==s)
      .map(q=>({...q,spec:van,root:{visible:true}}));
    assert.ok(fits(w,van,x,z,a,others),where+' occupied neighbours');
  }
});

test('service lanes, granite streets and shop approaches retain their local cross sections',()=>{
  const at=name=>slots.filter(s=>s.row.street===name);
  const sol=at('Rua do Sol Nascente');
  assert.deepEqual([...new Set(sol.map(s=>s.row))].map(r=>r.count).sort(),[4,6,8]);
  for(const s of sol){
    const {x,z,a,row:r}=s,where=label(s);
    assert.ok(!r.angle&&!r.painted&&Math.sin(a)<0&&Math.cos(a)<0,where);
    // The parking strip is continuous with the carriageway, while the
    // adjacent mapped path stays one full pavement width behind the kerb.
    const edge=(r.width-r.aisle)*.5;
    for(const d of [0,-edge,-edge-.25,-edge-.41]){
      assert.equal(w.paving.typeAt(x+d*r.vx,z+d*r.vz),SETTS,where);
    }
    const px=x+(edge+1)*r.vx,pz=z+(edge+1)*r.vz;
    assert.equal(w.paving.typeAt(px,pz),PAVEMENT,where);
    assert.ok(!w.blocked(px,pz,.31),where);
    const foot=w.nearestRoad(px,pz,{minKind:8,maxKind:8,limit:.4});
    assert.ok(foot&&foot.dist<.28,where);
  }
  const irmaos=at('Rua Irmãos Sousa'),porto=at('Rua Cidade do Porto');
  const perpendicular=irmaos.filter(s=>s.row.angle===Math.PI/2);
  assert.ok(perpendicular.length>=25);
  const school=irmaos.filter(s=>s.row.angle===0);
  assert.equal(school.length,3);
  assert.ok(school.every(s=>!s.row.painted&&s.row.side===-1));
  for(const s of school){
    const foot=w.nearestRoad(s.x,s.z,{minKind:8,maxKind:8,limit:4});
    assert.equal(foot?.road.index,17745);
    assert.ok(foot.dist>2);
    assert.equal(w.paving.typeAt(foot.x,foot.z),PAVEMENT);
    assert.ok(!w.blocked(foot.x,foot.z,.38));
  }
  for(const [x,z] of [[1793,613],[1806.8,608.1],[1821,600]])
    assert.equal(w.paving.typeAt(x,z),-1,'planted centre must stay unpaved');
  const square=at('Praça Paulo Vidal');
  assert.equal(square.length,15);
  assert.ok(square.every(s=>s.row.angle===0&&!s.row.painted));
  assert.ok(irmaos.some(s=>s.row.vx>.9)&&irmaos.some(s=>s.row.vx<-.9));
  assert.ok(porto.length>=130);
  for(const type of [ASPHALT,SETTS,CONCRETE])assert.ok(porto.some(s=>s.row.surface===type));
  assert.ok(porto.some(s=>s.z<1300&&s.row.angle>0&&s.row.angle<Math.PI/2));
  assert.ok(porto.some(s=>s.z>1770&&s.row.angle===0));
  for(const {x,z,row:r} of porto.filter(s=>s.row.surface===CONCRETE)){
    const d=(r.width-r.aisle)*.5+.93;
    assert.equal(w.paving.typeAt(x+d*r.vx,z+d*r.vz),PAVEMENT);
  }
});

test('parked traffic chooses distinct spaces along nearby rows',()=>{
  for(const [x,z] of [[756.73,30.78],[1601,-1235],[454,-197],[350,750]]){
    const parked=[],v={r:rng(485)};
    for(let i=0;i<6;i++){
      const s=parkingBay(w,{x,z},v,parked);
      assert.ok(s&&slots.includes(s));
      assert.ok(fits(w,van,s.x,s.z,s.a,parked),label(s));
      parked.push({...s,spec:van,root:{visible:true}});
    }
  }
});

test('street paint and grates face upward and stream at street detail levels',()=>{
  const geometry=lod=>{
    const b=new Batch();
    for(const [s] of index.cells.values()){
      streetParkingTile(b,w,Math.floor(s.x/TILE),Math.floor(s.z/TILE),lod,false);
    }
    assert.ok(b.p.every(Number.isFinite));
    assert.ok(b.n.every((v,i)=>i%3!==1||v>.5));
    return b.index.length;
  };
  const full=geometry(0),reduced=geometry(1);
  assert.ok(full>reduced&&reduced>slots.length*6);
  assert.equal(geometry(2),0);
});


test('extra Braga vehicles use major roads and their own marked bays',()=>{
  const avenue=w.roads[6926];
  assert.ok(majorRoad(avenue));
  assert.equal(majorRoad(w.roads[2846]),false);
  for(const override of [{gated:true},{track:true},{style:2},{kind:8},{width:3.5}])
    assert.equal(majorRoad({...avenue,...override}),false);
  const p={x:831,z:180},cars=[];
  for(let i=0;i<20;i++)cars.push({
    r:rng(73129+i*563),spec:CARS[i%4],root:{visible:false},parked:i%5>=3,
    set(x,z,a){Object.assign(this,{x,z,a,y:w.floor(x,z)})}
  });
  const t={w,cars,driver:{car:{x:0,z:0,root:{visible:false}}},countCars:0,extraCount:20,
    countPeople:0,walkQuery:164,spawnCar:Traffic.prototype.spawnCar};
  Traffic.prototype.fill.call(t,p,true);
  const active=cars.filter(v=>v.root.visible);
  assert.ok(active.some(v=>!v.parked&&v.segment.road.name===avenue.name));
  assert.ok(active.some(v=>v.parked));
  for(const v of active){
    if(v.parked)assert.ok(index.query(v.x,v.z,.01).some(q=>q.row.street===avenue.name));
    else assert.ok(majorRoad(v.segment.road));
  }
});
