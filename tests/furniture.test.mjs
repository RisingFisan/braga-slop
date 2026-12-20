import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {streetParking} from '../src/scenery/streetparking.js';
import {cycleStands} from '../src/scenery/stands.js';
import {addresses} from '../src/scenery/addresses.js';
import {Batch} from '../src/render/geometry.js';
import {clamp,dSegment2,dist2} from '../src/core/math.js';
import {ASPHALT,SETTS,GRAVEL,CONCRETE,CHANNEL,BIKE,PATH,WOOD,STEPS} from '../src/world/paving.js';
import {wallLantern} from '../src/scenery/props.js';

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
  // Mapped tree rows are authoritative now, so the procedural total is lower
  // than the old duplicate-row baseline while still covering the city.
  assert.ok(trees>4500);
});
test('all TUB stop names survive, including narrow sites and boarding areas on all three lines',()=>{
  const marked=new Map(stops.map(q=>[q.ref,q]));
  assert.equal(marked.size,w.stops.length);
  assert.equal(stops.length,w.stops.length);
  assert.ok(stops.filter(p=>p.shelter).length>320);
  for(const p of w.stops){
    const q=marked.get(p.stop);
    assert.ok(q&&dist2(q.x,q.z,p.x,p.z)<11**2,p.stop.name);
  }
  assert.equal(w.loadingZones.length,159);
  for(const p of w.loadingZones){
    const q=marked.get(p.platform.stop);
    if(p.id.startsWith('tub-43-'))assert.ok(q.shelter,p.name);
    const reach=p.id.startsWith('tub-43-')?3.575:4.2;
    assert.ok(dist2(q.x,q.z,p.tx,p.tz)<reach**2,p.name);
    assert.ok((q.x-p.x)*Math.cos(p.a)+(q.z-p.z)*Math.sin(p.a)>1.5,p.name);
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
test('wall lanterns hang above head height rather than at ankle height',()=>{
  const b=new Batch();
  wallLantern(b);
  assert.ok(b.lights?.length);
  assert.ok(b.lights[0][1]>2.5,'bulb y '+b.lights[0][1]);
  const ys=[];for(let i=1;i<b.p.length;i+=3)ys.push(b.p[i]);
  assert.ok(Math.max(...ys)>3.3,'top '+Math.max(...ys));
});
test('pedestrian streets carry wall lighting and mapped bins, benches and racks survive',()=>{
  const wall=generated.filter(q=>q.kind==='wallLamp');
  const souto=wall.filter(q=>q.x>-155&&q.x<90&&q.z>-155&&q.z<-15);
  assert.ok(wall.length>60,'wall lamps '+wall.length);
  assert.ok(souto.length>=6,'Souto wall lamps '+souto.length);
  assert.ok(mapped.some(q=>q.kind===7),'mapped benches remain');
  assert.ok(generated.some(q=>q.kind==='bin'));
  assert.ok(generated.some(q=>q.kind==='recycling'));
  assert.ok(generated.some(q=>q.kind==='bollard'));
});
test('the flower promenade keeps its named shop doors, planted beds and street-level details',()=>{
  for(const id of [146339335,132927165,133743929,146343012,107971561]){
    assert.ok(w.byId.get(id)?.style,'frontage '+id);
  }
  const b=new Batch();
  sites.find(s=>s.x===229.74&&s.z===0).fn(b,w);
  assert.ok(b.lights.length>=4&&b.index.length>2500);
  assert.ok(b.p.every(Number.isFinite)&&b.uv.every(Number.isFinite));
  for(const name of ['Primor','Normal','Wells']){
    const q=w.stores.query(224,0,124).find(p=>p.s.name===name);
    assert.ok(q?.h?.fronts.has(q.s.edge),name);
    assert.equal(q.h.special,false);
  }
});

