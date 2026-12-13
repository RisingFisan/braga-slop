import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,router,obstruction} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {HOME,HOME_CAR} from '../src/game/drive.js';
import {fits,findParking} from '../src/vehicles/placement.js';
import {MODELS} from '../src/vehicles/models.js';
import {streetParking} from '../src/scenery/streetparking.js';
import {Batch} from '../src/render/geometry.js';
import {S} from '../src/render/surfaces.js';
import {inside} from '../src/core/math.js';
import {trace,roadPoint} from '../src/scenery/roadpaint.js';
import {PavedTile} from '../src/scenery/streets.js';
import {SETTS,PAVEMENT,surfaceHeight} from '../src/world/paving.js';
import {setupSolNascente} from '../src/streets/solnascente/solnascente.js';
import {homeExterior} from '../src/streets/solnascente/solnascenteHouses.js';
import {solMarkings} from '../src/streets/solnascente/solnascenteStreet.js';
import {solNascenteBounds,metres,grid,pools,sheds,walls} from '../src/world/sites/solnascentePlots.js';
const sites=setupLandmarks(w);
storefronts(w);
const index=streetParking(w);
const plots=solNascenteBounds(w);
const roads=w.roads.filter(r=>r.name==='Rua do Sol Nascente'||r.name==='Travessa Sol Nascente');
const sample=(r,d,u=0)=>{
  const {x,z,dir}=roadPoint(r,d);
  return [x+Math.cos(dir)*u,z+Math.sin(dir)*u];
};

function inspect(b){
  const n=b.tex.length;
  assert.ok(b.index.length>0&&b.index.length%3===0);
  assert.ok(b.index.every(v=>Number.isInteger(v)&&v>=0&&v<n));
  assert.equal(b.p.length,n*3);
  assert.equal(b.uv.length,n*2);
  for(const a of [b.p,b.n,b.c,b.uv,b.tex])assert.ok(a.every(Number.isFinite));
  return b.index.length/3;
}

test('complete Sol Nascente and Travessa polylines retain their two lanes and open footways',()=>{
  assert.equal(roads.length,2);
  assert.ok(Math.abs(trace(roads[0]).length-262.063)<.01);
  assert.ok(Math.abs(trace(roads[1]).length-42.742)<.01);
  for(const r of roads){
    assert.equal(r.laneMarkings,solMarkings);
    assert.ok(r.info&2,'unpainted granite');
    assert.equal(r.lanes,2);
    const {length}=trace(r);
    for(let d=0;d<length;d+=.244){
      for(const u of [-1.414,0,1.414]){
        const [x,z]=sample(r,d,u);
        assert.ok(!w.blocked(x,z,1.093),r.name+' at '+d+', lane '+u);
      }
    }
  }
  for(const id of [15663,15667,15668,15669,15670,15671,15672,15673,15674,15675,15676,15677]){
    const r=w.roads[id],{length}=trace(r);
    for(let s=0;s<length+.22;s+=.22){
      const [x,z]=sample(r,Math.min(length,s));
      assert.ok(!w.blocked(x,z,.311),'footway '+id+' at '+s);
    }
  }
  const slots=[...index.cells.values()].flat().filter(p=>p.row.street===roads[0].name);
  assert.equal(slots.length,18);
  assert.equal(new Set(slots.map(p=>p.row)).size,3);
  for(const {x,z} of slots){
    assert.equal(w.paving.typeAt(x,z),SETTS);
    assert.ok(!w.blocked(x,z,1.114));
  }
});

test('each mapped façade seen across either street has a surveyed exterior, including both infills',()=>{
  const count=sites.length;
  setupSolNascente(w,sites);
  assert.equal(sites.length,count);
  assert.equal(sites.filter(q=>q.solNascente).length,4);
  assert.equal(plots.length,26);
  assert.equal(plots.filter(h=>!h.id).length,2);
  const seen=new Set();
  for(const r of roads){
    const {length}=trace(r);
    for(let s=.01;s<length;s+=.453){
      const {x,z,dir}=roadPoint(r,s);
      const near=w.buildings.query(x,z,34);
      for(const side of [-1,1]){
        for(let q=1.1;q<34;q+=.33){
          const X=x+side*Math.cos(dir)*q,Z=z+side*Math.sin(dir)*q;
          const h=near.find(b=>X>=b.minX&&X<=b.maxX&&Z>=b.minZ&&Z<=b.maxZ&&inside(X,Z,b.rings));
          if(!h)continue;
          seen.add(h);
          assert.equal(h.exteriorModel,homeExterior,'unassigned façade '+h.id);
          break;
        }
      }
    }
  }
  assert.ok(seen.size>=20);
  assert.equal(plots.filter(h=>h.sun.style!=='ribbon'&&h.sun.style!=='shed').reduce((n,h)=>n+h.sun.count,0),60);
  const row=w.byId.get(1304886877).sun;
  assert.equal(row.count,7);
  assert.ok(row.datum.every((y,i)=>i===0||y<row.datum[i-1]));
  assert.ok(row.datum[0]-row.datum.at(-1)>4);
  for(const h of plots){
    const [u,v]=grid(h.x,h.z),[x,z]=metres(u,v);
    assert.ok(Math.hypot(x-h.x,z-h.z)<.00001);
    assert.ok(w.blocked(x,z,.109),'solid house '+h.id);
  }
});

test('the façades retain their profiles at four detail levels and the gardens have independent surfaces',()=>{
  const total=[0,0,0,0],materials=new Set();
  for(const h of plots){
    for(let q=0;q<4;q++){
      const b=new Batch();
      h.exteriorModel(b,w,h,q,q>1,false);
      total[q]+=inspect(b);
      if(!q)for(const t of b.tex)materials.add(t&127);
    }
    const b=new Batch();
    h.exteriorModel(b,w,h,0,true,true);
    assert.ok(inspect(b)>0);
  }
  assert.ok(total[0]>total[1]&&total[1]>total[2]&&total[2]>total[3]);
  assert.ok(total[0]<122000&&total[2]<8500&&total[3]<3400,total.join(', '));
  for(const t of [S.solar,S.brick,S.blind,S.ceramic,S.limestone,S.roof,S.glass,S.window])assert.ok(materials.has(t));
  let water=0;
  for(const s of sites.filter(s=>s.solNascente)){
    const b=new Batch();
    s.fn(b,w);
    assert.ok(inspect(b)<18000);
    water+=b.tex.filter(t=>t===S.water).length;
  }
  assert.ok(water>100,'separate water planes');
  for(const [x,z] of [...pools,...sheds])assert.ok(w.blocked(...metres(x,z),.106));
  for(const [x,z,u,v] of walls)assert.ok(w.blocked(...metres((x+u)*.5,(z+v)*.5),.041));
});

test('small granite blocks, darker interlocking sidewalks and unpainted edge courses stay distinct',()=>{
  const sizes=[];
  const floor={geometry:{attributes:{position:{count:4,array:new Float32Array(12)}}}};
  for(const [u,v,type,tex] of [[43.11,-.652,SETTS,S.graniteFloor],[140,4.794,PAVEMENT,S.interlock],
    [164.126,-26.441,SETTS,S.graniteFloor],[159.122,-16.781,PAVEMENT,S.interlock]]){
    const [x,z]=metres(u,v);
    const tile=new PavedTile(w,Math.floor(x/96),Math.floor(z/96),floor,0);
    assert.equal(w.paving.typeAt(x,z),type);
    const style=tile.pavers(x,z,type);
    assert.equal(style[1],tex);
    assert.ok(style[2]<2);
  }
  for(const lod of [0,1]){
    const main=new Batch(),paving=w.paving;
    for(let i=-16;i<=-14;i++)for(let j=25;j<=28;j++){
      const cell=paving.cell(i,j);
      const top=(x,z,k)=>surfaceHeight(k,w.height(x,z),x,z,cell.ramps);
      const tile={w,main,cell,paving,x:i*96,z:j*96,lod,top};
      for(const r of roads)r.laneMarkings(tile,r);
    }
    sizes.push(inspect(main));
    assert.ok(main.n.every((n,i)=>i%3!==1||n>0));
    assert.ok(main.c.every(c=>c<.31),'no white lines on cobbles');
  }
  assert.ok(sizes[0]>sizes[1]&&sizes[1]>300,sizes.join(', '));
});

test('both ends of the Rasuari arcade and the public bakery entrance are reachable',()=>{
  const shop=w.businesses.find(s=>s.id==='n14096583661');
  assert.equal(shop.name,'Pastelaria Rasuari');
  const h=w.allBuildings[shop.bIndex];
  assert.equal(h.id,1354968109);
  assert.notDeepEqual(h.rings[0],h.parts[0][0]);
  assert.ok(!w.blocked(shop.x,shop.z,.42));
  for(const id of [20738,20742,20747,20748]){
    const road=w.roads[id],{length}=trace(road);
    for(let d=0;d<length+.161;d+=.161){
      const xy=sample(road,Math.min(length,d));
      assert.ok(!w.blocked(...xy,id===20738?1.061:.343),'access '+id+' at '+d);
    }
  }
  const car=findParking(w,shop,MODELS[0]);
  assert.ok(fits(w,MODELS[0],car.x,car.z,car.a));
  for(const [start,end,drive] of [[HOME,shop,false],[HOME_CAR,car,true]]){
    const route=router.route(start,end,drive);
    assert.ok(route.length>1);
    assert.equal(obstruction(route,drive,.273),null);
  }
});
