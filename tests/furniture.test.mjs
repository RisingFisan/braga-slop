import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {setupLandmarks} from '../src/landmarks.js';
import {storefronts} from '../src/retail.js';
import {streetParking} from '../src/streetparking.js';
import {cycleStands} from '../src/stands.js';
import {addresses} from '../src/addresses.js';
import {Batch} from '../src/geometry.js';
import {clamp,dSegment2,dist2} from '../src/math.js';
import {ASPHALT,SETTS,GRAVEL,CONCRETE,CHANNEL,BIKE,PATH,WOOD,STEPS} from '../src/paving.js';

const sites=setupLandmarks(w);
storefronts(w);
streetParking(w);
cycleStands(w);
addresses(w);
const generated=[...w.furniture.cells.values(),...w.addresses.cells.values()].flat();
const mapped=[...w.points.cells.values()].flat().filter(p=>[0,1,2,7,8].includes(p.kind));
const stops=generated.filter(q=>q.kind==='bus');
const road=new Set([ASPHALT,SETTS,GRAVEL,CONCRETE,CHANNEL,BIKE,PATH,WOOD,STEPS]);
function clear(x,z,q){
  const k=w.paving.typeAt(x,z);
  if(road.has(k))assert.fail(q.kind+' at '+x+', '+z+' on paving '+k);
  for(const p of w.loadingZones){
    if(q.ref===p.platform.stop)continue;
    if(dSegment2(x,z,p.x,p.z,p.tx,p.tz)<3.575**2)assert.fail(q.kind+' blocks platform '+p.id);
  }
}
// Check on the rendered footprint. A motorway sign origin is above the
// carriageway, while its support stands to one side.
test('generated trees, lights and signs leave the full lane, cycle tracks and walking routes free',()=>{
  let trees=0;
  for(const q of generated){
    const c=Math.cos(q.a),s=Math.sin(q.a);
    const at=(u,v=0)=>clear(q.x+c*u-s*v,q.z+s*u+c*v,q);
    if(q.kind==='wall')continue;
    if(q.kind==='direction'){
      const u=q.ref.width*.5+.763;
      at(u);
      if(q.ref.kind!==0&&!(q.ref.flags&1&&q.ref.width>=5.74&&q.ref.kind<=2)){
        for(let x=1.94;x<=3.2;x+=.07)at(u+x);
      }
      continue;
    }
    at(0);
    if(q.kind==='tree')trees++;
    if(q.kind==='route'){
      const name=q.ref.name.replace('Avenida ','Av. ').replace('Doutor ','Dr. ');
      const u=clamp(name.length*.107+1.228,2.983,4.37)*.321;
      at(u);at(-u);
    }
    if(q.kind!=='bus')continue;
    at(q.shelter?1.914:0,.253);
    if(q.shelter){
      // Front, rear, enclosed passenger space, bench and bin
      for(let i=-10;i<=10;i++)for(let j=-4;j<=4;j++)at(i*.2,j*.19);
      if(q.ref.bin)at(2.471,-.076);
    }
  }
  assert.ok(trees>5700);
});
test('all TUB stop names survive, including narrow sites and all eight Line 43 boarding areas',()=>{
  const marked=new Map(stops.map(q=>[q.ref,q]));
  assert.equal(marked.size,w.stops.length);
  assert.equal(stops.length,w.stops.length);
  assert.ok(stops.filter(p=>p.shelter).length>320);
  for(const p of w.stops){
    const q=marked.get(p.stop);
    assert.ok(q&&dist2(q.x,q.z,p.x,p.z)<11**2,p.stop.name);
  }
  assert.equal(w.loadingZones.length,8);
  for(const p of w.loadingZones){
    const q=marked.get(p.platform.stop);
    assert.ok(q.shelter&&dist2(q.x,q.z,p.tx,p.tz)<3.575**2,p.name);
  }
});
test('mapped fixtures retain source positions and use unobstructed display positions',()=>{
  let moved=0,hidden=0;
  for(const p of mapped){
    assert.equal(p.x,p.minX);assert.equal(p.z,p.minZ);
    if(p.display===false){hidden++;continue}
    const {x,z}=p.display||p;
    if(p.display)moved++;
    assert.ok(dist2(x,z,p.x,p.z)<4.4**2);
    clear(x,z,p);
  }
  assert.ok(moved>0);
  assert.ok(hidden<mapped.length*.005);
});
test('the flower promenade keeps its named shop doors, planted beds and street-level details',()=>{
  for(const id of [146339335,132927165,133743929,146343012,107971561]){
    assert.ok(w.byId.get(id)?.style,'frontage '+id);
  }
  const b=new Batch();
  sites.find(s=>s.x===229.74&&s.z===0).fn(b,w);
  assert.ok(b.lights.length>=4&&b.index.length>2500);
  assert.ok(b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite));
  for(const name of ['Zara','Normal','Wells']){
    const q=w.stores.query(224,0,124).find(p=>p.s.name===name);
    assert.ok(q?.h?.fronts.has(q.s.edge),name);
    assert.equal(q.h.special,false);
  }
});

