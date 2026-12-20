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
import {ASPHALT,CHANNEL} from '../src/world/paving.js';
import {parqueIds,slipIds,gantryBack,fingerpost,totem,islandPines,
  twinPoles,keepRightSign,stopSign} from '../src/world/sites/celeiros/parque.js';

const sites=setupLandmarks(w);
storefronts(w);
streetParking(w);
cycleStands(w);
addresses(w);
w.buildObjects();

const roadSurface=k=>k===ASPHALT||k===CHANNEL||k===1||k===2;

test('Avenida do Parque slip ramps install lane markings clipped to asphalt across tiles',()=>{
  for(const id of slipIds){
    const road=w.roads[id];
    assert.equal(typeof road.laneMarkings,'function',`missing laneMarkings on ${id}`);
    const paint=[];
    // Tile grid covering (-2385..-2325, 4570..4675).
    for(const tx of [-2400,-2304])for(const tz of [4512,4608]){
      const tile={x:tx,z:tz,lod:0,w,paving:w.paving,top:()=>0,main:{
        face(a,b,c,d,col){paint.push([a,b,c,d,col]);},
      }};
      road.laneMarkings(tile,road);
    }
    assert.ok(paint.length>15,`expected markings on road ${id}, got ${paint.length}`);
    for(const [a,b,c,d] of paint){
      for(const v of [a,b,c,d])assert.ok(v.every(Number.isFinite));
      const mx=(a[0]+b[0]+c[0]+d[0])/4,mz=(a[2]+b[2]+c[2]+d[2])/4;
      const pv=w.paving.typeAt(mx,mz);
      assert.ok(roadSurface(pv),`road ${id} paint off asphalt at (${mx.toFixed(1)},${mz.toFixed(1)}) type=${pv}`);
    }
  }
});

test('EN 14 gore island props sit on grass, have solid bounds, and emit valid geometry',()=>{
  const placed=[
    {name:'gantryBack',x:gantryBack.x,z:gantryBack.z,pts:gantryBack.posts.map(u=>[
      gantryBack.x+u*Math.cos(gantryBack.a),gantryBack.z+u*Math.sin(gantryBack.a)])},
    {name:'fingerpost',x:fingerpost.x,z:fingerpost.z,pts:[[fingerpost.x,fingerpost.z]]},
    {name:'totem',x:totem.x,z:totem.z,pts:totem.posts.map(u=>[
      totem.x+u*Math.cos(totem.a),totem.z+u*Math.sin(totem.a)])},
    {name:'islandPines',x:-2359,z:4617,pts:islandPines.map(p=>[p.x,p.z])},
    {name:'twinPoles',x:-2362,z:4630,pts:twinPoles.map(p=>[p.x,p.z])},
    {name:'keepRightSign',x:keepRightSign.x,z:keepRightSign.z,pts:[[keepRightSign.x,keepRightSign.z]]},
    {name:'stopSign',x:stopSign.x,z:stopSign.z,pts:[[stopSign.x,stopSign.z]]},
  ];
  for(const item of placed){
    const site=sites.find(s=>Math.abs(s.x-item.x)<1&&Math.abs(s.z-item.z)<1);
    assert.ok(site,`missing site builder for ${item.name}`);
    const b=new Batch();
    site.fn(b,w);
    assert.ok(b.index.length>0,`empty mesh for ${item.name}`);
    assert.ok(b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite),`non-finite geometry in ${item.name}`);
    for(const [px,pz] of item.pts){
      assert.equal(w.paving.typeAt(px,pz),-1,`${item.name} not on grass at ${px},${pz}`);
      assert.ok(w.blocked(px,pz,.04),`${item.name} missing solid bound at ${px},${pz}`);
    }
  }
});

test('all 8 Avenida do Parque roads keep clear paved carriageways and collision-free endpoints',()=>{
  for(const id of parqueIds){
    const r=w.roads[id];
    assert.equal(r.name,'Avenida do Parque');
    for(let i=0;i<r.p.length-2;i+=2){
      const ax=r.p[i],az=r.p[i+1],bx=r.p[i+2],bz=r.p[i+3];
      const len=Math.hypot(bx-ax,bz-az);
      const steps=Math.max(2,Math.ceil(len/.5));
      for(let k=0;k<=steps;k++){
        const t=k/steps,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
        assert.ok(roadSurface(w.paving.typeAt(x,z)),`road ${id} unpaved at ${x.toFixed(1)},${z.toFixed(1)}`);
        assert.ok(!w.blocked(x,z,.95),`road ${id} blocked at ${x.toFixed(1)},${z.toFixed(1)}`);
      }
    }
  }
});

test('all 8 Avenida do Parque roads route cleanly on foot and by car in permitted directions',()=>{
  for(const id of parqueIds){
    const r=w.roads[id];
    const a={x:r.p[0],z:r.p[1]},b={x:r.p.at(-2),z:r.p.at(-1)};
    for(const car of [false,true])for(const [label,start,end] of [['fwd',a,b],['rev',b,a]]){
      if(car&&(r.flags&1)&&label==='rev')continue;
      const path=router.route(start,end,car);
      assert.ok(path.length>=2,`no path for ${id} ${car?'car':'foot'} ${label}`);
      assert.equal(obstruction(path,car,.28),null,`obstruction on ${id} ${car?'car':'foot'} ${label}`);
    }
  }
});

test('first car model drives every segment of all 8 Avenida do Parque roads at 6 m/s without collision',()=>{
  for(const id of parqueIds){
    const r=w.roads[id];
    for(let i=0;i<r.p.length-2;i+=2){
      const ax=r.p[i],az=r.p[i+1],bx=r.p[i+2],bz=r.p[i+3];
      const len=Math.hypot(bx-ax,bz-az);
      const hdg=Math.atan2(bz-az,bx-ax)+Math.PI/2;
      const car=simulatedCar(MODELS[0]);
      car.set(ax,az,hdg);
      car.speed=6;
      const steps=Math.max(10,Math.round(len/6*60));
      let minSpeed=car.speed;
      for(let s=0;s<steps;s++){
        moveCar(w,car,{forward:car.speed<6?1:0,back:0,brake:0,turn:0},[],1/60,{});
        minSpeed=Math.min(minSpeed,car.speed);
      }
      assert.ok(minSpeed>5.8,`speed drop on road ${id} seg ${i/2}: ${minSpeed.toFixed(2)}`);
      assert.ok(Math.hypot(car.x-bx,car.z-bz)<.6,`missed endpoint on road ${id} seg ${i/2}`);
    }
  }
});
