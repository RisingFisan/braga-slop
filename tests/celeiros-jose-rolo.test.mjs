import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {world as w,router,simulatedCar} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {streetParking} from '../src/scenery/streetparking.js';
import {cycleStands} from '../src/scenery/stands.js';
import {addresses} from '../src/scenery/addresses.js';
import {Batch} from '../src/render/geometry.js';
import {ASPHALT,PAVEMENT} from '../src/world/paving.js';
import {dSegment2,pointInRing} from '../src/core/math.js';
import {moveCar} from '../src/game/drive.js';
import {MODELS} from '../src/vehicles/models.js';
import {
  joseRoloRoads,
  roundaboutIsland,
  roundaboutGrass,
  medianBays,
  medianGaps,
  medianSites,
  trees
} from '../src/world/sites/celeiros/joseRolo.js';

const EXPECTED_IDS=[
  7473,5346,5336,12601,5347,12598,5338,12599,5335,12600,5339,7105,3699,12602
];

const ONE_WAY_IDS=[7473,5346,5347,12598,5338,12599,5335,12600,3699,12602];
const BRIDGE_IDS=[5338,12599];
const ROUNDABOUT_IDS=[5339,7105];

const sites=setupLandmarks(w);
storefronts(w);
streetParking(w);
cycleStands(w);
addresses(w);
w.buildObjects();

function nearestSiteIndex(x,z){
  let best=0,bd=Infinity;
  for(let i=0;i<medianSites.length;i++){
    const d=Math.hypot(x-medianSites[i].x,z-medianSites[i].z);
    if(d<bd){bd=d;best=i;}
  }
  return best;
}

function makeFakeTile(cx,cz){
  const tx=Math.floor(cx/96)*96,tz=Math.floor(cz/96)*96;
  const faces=[];
  const main={
    face(a,b,c,d,col){faces.push({pts:d?[a,b,c,d]:[a,b,c],col});},
    tri(a,b,c,col){faces.push({pts:[a,b,c],col});}
  };
  return {
    x:tx,z:tz,cx:tx+48,cz:tz+48,lod:0,w,paving:w.paving,cell:{ramps:[],surveyed:[]},
    top:(x,z)=>w.floor(x,z,null),
    y:(x,z)=>w.height(x,z),
    main,faces
  };
}

function batchTriangles(b){
  const tris=[];
  const pos=b.p;
  const idx=b.index;
  const colors=b.c;
  const triCount=idx.length/3;
  for(let i=0;i<triCount;i++){
    const i0=idx[i*3],i1=idx[i*3+1],i2=idx[i*3+2];
    const a=[pos[i0*3],pos[i0*3+1],pos[i0*3+2]];
    const c=[pos[i1*3],pos[i1*3+1],pos[i1*3+2]];
    const d=[pos[i2*3],pos[i2*3+1],pos[i2*3+2]];
    const col=colors.length>=i0*3+3
      ?[colors[i0*3],colors[i0*3+1],colors[i0*3+2]]
      :null;
    tris.push({a,b:c,c:d,col});
  }
  return tris;
}

function roadSamples(r,step=.5){
  const pts=[];
  for(let i=2;i<r.p.length;i+=2){
    const ax=r.p[i-2],az=r.p[i-1],bx=r.p[i],bz=r.p[i+1];
    const len=Math.hypot(bx-ax,bz-az);
    const n=Math.max(1,Math.ceil(len/step));
    for(let k=0;k<=n;k++){
      const t=k/n;
      pts.push([ax+(bx-ax)*t,az+(bz-az)*t]);
    }
  }
  return pts;
}

test('covers all 14 assigned Avenida Engenheiro José Rolo road IDs',()=>{
  assert.deepEqual(joseRoloRoads,EXPECTED_IDS);
  for(const id of EXPECTED_IDS){
    const r=w.roads[id];
    assert.ok(r,`missing road ${id}`);
    assert.equal(r.name,'Avenida Engenheiro José Rolo',`unexpected name on ${id}`);
  }
  for(const id of ONE_WAY_IDS)assert.ok(w.roads[id].flags&1,`road ${id} should be one-way`);
  for(const id of BRIDGE_IDS)assert.ok(w.roads[id].flags&2,`road ${id} should be a bridge`);
  for(const id of ROUNDABOUT_IDS)assert.ok(w.roads[id].flags&8,`road ${id} should be roundabout`);
});

test('roundabout 5339/7105 suppresses central tree and keeps kerb inside the ring',()=>{
  const areas=w.areas.query(roundaboutGrass.x,roundaboutGrass.z,12)
    .filter(a=>Math.abs(a.x-roundaboutGrass.x)<=1&&Math.abs(a.z-roundaboutGrass.z)<=1);
  assert.ok(areas.length>=1,'expected roundabout grass area');
  assert.ok(areas.every(a=>a.kind===8),`expected kind=8 flowerbed, got ${areas.map(a=>a.kind)}`);
  for(const id of ROUNDABOUT_IDS){
    const r=w.roads[id];
    for(let i=0;i<r.p.length;i+=2){
      const inner=Math.hypot(r.p[i]-roundaboutIsland.x,r.p[i+1]-roundaboutIsland.z)-r.width*.5;
      assert.ok(inner>roundaboutIsland.radius+.3,`roundabout kerb too close to road ${id}: ${inner.toFixed(2)}`);
    }
  }
  assert.equal(w.points.query(roundaboutIsland.x,roundaboutIsland.z,roundaboutIsland.radius).filter(p=>p.kind===0).length,0);
  const site=sites.find(s=>s.x===roundaboutIsland.x&&s.z===roundaboutIsland.z);
  assert.ok(site,'expected roundabout site');
  const b=new Batch();
  site.fn(b,w);
  assert.ok(b.p.length>0,'roundabout site should emit geometry');
  for(let i=0;i<b.p.length;i++)assert.ok(Number.isFinite(b.p[i]));
});

test('street trees avoid carriageways, paving, buildings, and water',()=>{
  assert.equal(trees.length,28);
  for(let i=0;i<trees.length;i++){
    const [,x,z]=trees[i];
    const pav=w.paving.typeAt(x,z);
    assert.notEqual(pav,ASPHALT,`tree ${i} sits on asphalt`);
    assert.notEqual(pav,PAVEMENT,`tree ${i} sits on pavement`);
    assert.ok(!w.water(x,z),`tree ${i} sits in water`);
    for(const h of w.buildings.query(x,z,2)){
      assert.ok(!h.rings.some(r=>pointInRing(x,z,r)),`tree ${i} inside building ${h.id}`);
    }
    for(const s of w.segments.query(x,z,8)){
      const clr=Math.sqrt(dSegment2(x,z,s.ax,s.az,s.bx,s.bz))-s.road.width*.5;
      assert.ok(clr>=.8,`tree ${i} too close to road ${s.road.index}: clr=${clr.toFixed(2)}m`);
    }
  }
});

test('median bays and gaps stay off carriageways and fit within 127 m site caps',()=>{
  for(const bay of medianBays){
    const [bx,bz]=bay.ring[0];
    const s=medianSites[nearestSiteIndex(bx,bz)];
    for(const [x,z] of bay.ring){
      assert.ok(Math.hypot(x-s.x,z-s.z)<=127,`bay ${bay.id} exceeds 127 m compact cap`);
      for(const seg of w.segments.query(x,z,5)){
        const d=Math.sqrt(dSegment2(x,z,seg.ax,seg.az,seg.bx,seg.bz));
        assert.ok(d>=seg.road.width*.5,`bay ${bay.id} overlaps road ${seg.road.index}`);
      }
    }
  }
  for(let i=0;i<medianGaps.length;i++){
    const [x,z,r]=medianGaps[i];
    const s=medianSites[nearestSiteIndex(x,z)];
    assert.ok(Math.hypot(x-s.x,z-s.z)+r<=127,`gap ${i} exceeds 127 m compact cap`);
    assert.equal(w.paving.typeAt(x,z),-1,`gap ${i} should sit on unpaved ground`);
    assert.ok(!w.water(x,z),`gap ${i} sits in water`);
    for(const seg of w.segments.query(x,z,8)){
      const d=Math.sqrt(dSegment2(x,z,seg.ax,seg.az,seg.bx,seg.bz));
      assert.ok(d>=seg.road.width*.5+.3,`gap ${i} too close to road ${seg.road.index}`);
    }
  }
});

test('median bay paver ribs sit strictly 1 cm proud of their subdivided base plane',()=>{
  const baseCol=new T.Color(0xb6ad98);
  const ribCol=new T.Color(0xd3c9b2);
  const match=(col,target)=>col&&Math.abs(col[0]-target.r)<.02&&Math.abs(col[1]-target.g)<.02&&Math.abs(col[2]-target.b)<.02;
  for(let g=0;g<medianSites.length;g++){
    const anchor=medianSites[g];
    const site=sites.find(s=>s.x===anchor.x&&s.z===anchor.z);
    assert.ok(site,`missing median site ${g}`);
    const hasBay=medianBays.some(bay=>nearestSiteIndex(bay.ring[0][0],bay.ring[0][1])===g);
    const b=new Batch();
    site.fn(b,w);
    if(!hasBay){
      assert.ok(b.p.length>0,`site ${g} should still emit planted gap geometry`);
      continue;
    }
    const tris=batchTriangles(b);
    const baseTris=tris.filter(t=>match(t.col,baseCol));
    const ribTris=tris.filter(t=>match(t.col,ribCol));
    assert.ok(baseTris.length>0,`site ${g} emitted no paver base triangles`);
    assert.ok(ribTris.length>0,`site ${g} emitted no paver rib triangles`);
    for(const {a,b:c,c:d} of baseTris){
      const ny=(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
      assert.ok(ny>0,`site ${g} has downward paver base triangle`);
    }
    let checked=0;
    for(const tri of ribTris){
      for(const v of [tri.a,tri.b,tri.c]){
        // Find containing base triangle and verify +0.010 m vertical offset.
        for(const bt of baseTris){
          const A=bt.a,B=bt.b,C=bt.c;
          const v0x=C[0]-A[0],v0z=C[2]-A[2];
          const v1x=B[0]-A[0],v1z=B[2]-A[2];
          const v2x=v[0]-A[0],v2z=v[2]-A[2];
          const denom=v0x*v1z-v1x*v0z;
          if(Math.abs(denom)<1e-8)continue;
          const u=(v2x*v1z-v1x*v2z)/denom;
          const t=(v0x*v2z-v2x*v0z)/denom;
          if(u>=-1e-3&&t>=-1e-3&&u+t<=1+1e-3){
            const expected=A[1]+u*(C[1]-A[1])+t*(B[1]-A[1])+.010;
            assert.ok(Math.abs(v[1]-expected)<.002,`site ${g} rib offset error ${(v[1]-expected).toFixed(4)}m`);
            checked++;
            break;
          }
        }
      }
    }
    assert.ok(checked>0,`site ${g} checked no rib vertices against base plane`);
  }
});

test('single-lane carriageways omit fabricated centrelines and keep roundabout give-way lines',()=>{
  for(const id of ONE_WAY_IDS){
    const road=w.roads[id];
    assert.equal(typeof road.laneMarkings,'function',`road ${id} should override laneMarkings`);
    const p=road.p,n=p.length;
    const mx=p[n-2],mz=p[n-1];
    const tile=makeFakeTile(mx,mz);
    road.laneMarkings(tile,road);
    if(id===5335||id===12602){
      assert.ok(tile.faces.length>=3,`road ${id} should emit roundabout give-way dashes`);
    }else{
      assert.equal(tile.faces.length,0,`road ${id} should emit no fabricated centreline dashes`);
    }
  }
});

test('styled warehouses build cleanly at all four detail levels',()=>{
  const sheds=w.allBuildings.filter(h=>h.block&&h.block.model&&h.block.model.name==='warehouseModel');
  assert.ok(sheds.length>=10,`expected styled sheds along corridor, got ${sheds.length}`);
  for(const h of sheds){
    assert.ok(!h.special&&!h.store&&!h.parts,`shed ${h.id} should not override special/store/parts`);
    for(const lod of [0,1,2,3]){
      const b=new Batch();
      h.block.model(b,w,h,lod,lod>=2);
      assert.ok(b.p.length>0,`shed ${h.id} LOD ${lod} emitted empty geometry`);
      for(let i=0;i<b.p.length;i++)assert.ok(Number.isFinite(b.p[i]),`shed ${h.id} LOD ${lod} has non-finite vertex`);
    }
  }
});

test('all 14 roads are passable on foot and by car without collisions or bridge stalls',()=>{
  for(const id of EXPECTED_IDS){
    const r=w.roads[id];
    const samples=roadSamples(r,.5);
    for(const [x,z] of samples){
      assert.ok(!w.blocked(x,z,.31),`foot blocked on road ${id} at (${x.toFixed(1)},${z.toFixed(1)})`);
      assert.ok(!w.blocked(x,z,1.03),`car blocked on road ${id} at (${x.toFixed(1)},${z.toFixed(1)})`);
      assert.ok(!w.water(x,z),`water hit on road ${id} at (${x.toFixed(1)},${z.toFixed(1)})`);
    }
    const n=r.p.length;
    const a={x:r.p[0],z:r.p[1]},b={x:r.p[n-2],z:r.p[n-1]};
    const footFwd=router.route(a,b,false);
    const footBack=router.route(b,a,false);
    assert.ok(footFwd&&footFwd.length>=2,`no foot forward route on ${id}`);
    assert.ok(footBack&&footBack.length>=2,`no foot reverse route on ${id}`);
    const carFwd=router.route(a,b,true);
    assert.ok(carFwd&&carFwd.length>=2,`no car forward route on ${id}`);
    if(!(r.flags&1)){
      const carBack=router.route(b,a,true);
      assert.ok(carBack&&carBack.length>=2,`no car reverse route on two-way road ${id}`);
    }
  }
  // Drive a simulated car across both paired bridges 5338 and 12599.
  const model=MODELS[0];
  for(const id of BRIDGE_IDS){
    const r=w.roads[id];
    const sx=r.p[0],sz=r.p[1],ex=r.p[2],ez=r.p[3];
    const dx=ex-sx,dz=ez-sz,len=Math.hypot(dx,dz);
    const heading=Math.atan2(dx,-dz);
    const car=simulatedCar(model);
    car.set(sx,sz,heading);
    car.speed=6;
    for(let step=0;step<240;step++){
      moveCar(w,car,{forward:car.speed<6?1:0,back:0,brake:0,turn:0},[],1/60,{});
      const prog=((car.x-sx)*dx+(car.z-sz)*dz)/len;
      if(prog>=len-1)break;
    }
    const finalProg=((car.x-sx)*dx+(car.z-sz)*dz)/len;
    assert.ok(finalProg>=len-2,`car stalled on bridge ${id}: travelled ${finalProg.toFixed(1)}/${len.toFixed(1)}m`);
  }
});
