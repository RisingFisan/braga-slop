import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,place,obstruction} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {setupSantaCruz} from '../src/streets/santacruz/santacruz.js';
import {santaMarkings,santaScenery,westEnd,eastEnd} from '../src/streets/santacruz/santacruzstreet.js';
import {factory,chapel,residence} from '../src/streets/santacruz/santacruzheritage.js';
import {Batch} from '../src/render/geometry.js';
import {storefronts} from '../src/scenery/retail.js';
import {streetParking} from '../src/scenery/streetparking.js';
import {trace,roadPoint} from '../src/scenery/roadpaint.js';
import {surfaceHeight,ASPHALT,BIKE,KERB,PAVEMENT} from '../src/world/paving.js';
import {inside,distance} from '../src/core/math.js';
import {Router} from '../src/world/navigation.js';
import {HOME,HOME_CAR} from '../src/game/drive.js';
import {fits,findParking} from '../src/vehicles/placement.js';
import {MODELS} from '../src/vehicles/models.js';
import {TILE} from '../src/world/spatial.js';

const sites=setupLandmarks(w);
storefronts(w);
const parking=streetParking(w);
const router=new Router(w);
const name='Rua Nova de Santa Cruz';
const houses=w.allBuildings.filter(h=>h.cruz);
const roads=w.roads.filter(r=>r.name===name).sort((a,b)=>a.p[0]-b.p[0]);
const at=(s,d=0)=>{
  const r=roads.find(r=>s<=r.santaStart+trace(r).length);
  const p=roadPoint(r,s-r.santaStart);
  return [p.x+Math.cos(p.dir)*d,p.z+Math.sin(p.dir)*d];
};

test('the seven sections of Rua Nova de Santa Cruz form one continuous 850 m street',()=>{
  assert.equal(roads.length,7);
  assert.deepEqual(roads[0].p.slice(0,2),[1509.3,-544.5]);
  assert.deepEqual(roads.at(-1).p.slice(-2),[2248.3,-902.2]);
  let start=0;
  for(let i=0;i<roads.length;i++){
    const r=roads[i];
    assert.equal(r.laneMarkings,santaMarkings);
    assert.ok(Math.abs(start-r.santaStart)<1e-5);
    if(i>0)assert.deepEqual(roads[i-1].p.slice(-2),r.p.slice(0,2));
    start+=trace(r).length;
  }
  assert.ok(Math.abs(start-849.97)<.02);
  assert.deepEqual(roads.map(r=>r.lanes),[2,2,2,1,1,2,1]);
  assert.deepEqual(roads.filter(r=>r.flags&1),roads.slice(3,5));
  const n=sites.length;
  setupSantaCruz(w,sites);
  assert.equal(sites.length,n);
  const slots=[...parking.cells.values()].flat().filter(q=>q.row.street===name);
  assert.ok(slots.length>=16);
  assert.ok(slots.filter(s=>s.row.vz<0&&s.x>2170&&s.x<2185).length>=2);
  assert.ok(slots.some(q=>q.x<1700)&&slots.some(q=>q.x>1850&&q.x<1900)&&slots.some(q=>q.x>2200));
});

test('both sides have assigned exteriors on every block, with dedicated models at Confiança and São Vítor',()=>{
  assert.ok(houses.length>=150);
  for(const [id,model] of [[484144947,factory],[484144991,chapel],[1579786614,residence]]){
    assert.equal(w.byId.get(id).exteriorModel,model);
  }
  // Sample the first building encountered normal to the road. Narrow gaps
  // reveal the second row, so count only walls seen for at least 1 metre.
  const seen=new Map();
  for(let s=.25;s<849.97;s+=.5){
    const [x,z]=at(s),near=w.buildings.query(x,z,36);
    for(const side of [-1,1]){
      const [X,Z]=at(s,side);
      for(let d=3;d<36;d+=.363){
        const u=x+(X-x)*d,v=z+(Z-z)*d;
        const h=near.find(h=>u>=h.minX&&v>=h.minZ&&u<=h.maxX&&v<=h.maxZ&&inside(u,v,h.rings));
        if(!h)continue;
        seen.set(h,(seen.get(h)||0)+.5);
        break;
      }
    }
  }
  const front=[...seen].filter(([,width])=>width>=1);
  assert.ok(front.length>=125);
  for(const [h] of front)assert.ok(h.cruz&&h.exteriorModel,h.id+' at '+h.x+', '+h.z);
});

function finite(b){
  assert.ok(b.index.length>0&&b.index.length%3===0);
  assert.ok(b.index.every(v=>Number.isInteger(v)&&v>=0&&v<b.tex.length));
  assert.equal(b.tex.length*3,b.p.length);
  for(const buffer of [b.p,b.n,b.c,b.uv,b.tex])assert.ok(buffer.every(Number.isFinite));
  return b.index.length/3;
}

test('the façade schedule uses real wall spans and streams at four detail levels',()=>{
  let counts=[0,0,0,0];
  for(const h of houses){
    for(const i of h.cruz.edges)assert.ok(i>=0&&i%2===0&&i<h.rings[0].length,h.id+' edge '+i);
    for(let lod=0;lod<4;lod++){
      const b=new Batch();
      h.exteriorModel(b,w,h,lod,lod===2,lod===3);
      counts[lod]+=finite(b);
      if(!lod&&h.id===481697448){
        assert.ok(b.tex.some(t=>t&128),'balconies cut away in the chase camera');
        assert.ok(b.tex.some(t=>!(t&128)),'walls stay opaque');
      }
    }
  }
  assert.ok(counts[0]>counts[1]&&counts[1]>counts[2]&&counts[2]>counts[3]);
  assert.ok(counts[0]<185000&&counts[3]<7000,counts.join(', '));
  for(const fn of [westEnd,santaScenery,eastEnd]){
    assert.equal(sites.filter(q=>q.fn===fn).length,1);
    const b=new Batch();
    fn(b,w);
    assert.ok(finite(b)<13500);
  }
});

test('the cycle track runs west clear of the car lane, adjoining walls and furniture',()=>{
  for(const s of [236,260,280,318,370,411,493,524,553,575,604,620]){
    const [x,z]=at(s,-2.39);
    assert.equal(w.paving.typeAt(x,z),BIKE,'cycle track at '+s);
    assert.ok(!w.blocked(x,z,.395));
    assert.equal(w.paving.typeAt(...at(s,.2)),ASPHALT);
    assert.ok([PAVEMENT,KERB].includes(w.paving.typeAt(...at(s,-3.49))),'footway at '+s);
  }
  // A continuous tiled walk links the Peões arcades, past the parking
  // pockets. Two short entrance paths cross the green strip at the corner.
  for(const s of [739,753,756,761,767,769,773,780]){
    for(const d of [-8.6,-6.8,6.52])assert.equal(w.paving.typeAt(...at(s,d)),PAVEMENT,'gallery '+s);
  }
  for(const id of ['n673845095','n512536564']){
    const q=w.businesses.find(s=>s.id===id);
    assert.equal(w.paving.typeAt(q.x,q.z),PAVEMENT,q.name);
  }
  assert.ok(w.blocked(1843.6,-604.25,.04),'the garden wall has collision');
  for(let s=5;s<844;s+=.26)assert.ok(!w.blocked(...at(s),1.08),'open roadway at '+s);
  for(const lod of [0,2]){
    const main=new Batch(),paving=w.paving;
    for(let i=15;i<=23;i++)for(let j=-10;j<=-6;j++){
      const cell=paving.cell(i,j);
      const top=(x,z,k)=>surfaceHeight(k,w.height(x,z),x,z,cell.ramps);
      const tile={w,main,cell,paving,x:i*TILE,z:j*TILE,lod,top};
      for(const r of roads)r.laneMarkings(tile,r);
    }
    assert.ok(finite(main)>(lod?300:2000));
    assert.ok(main.n.every((n,i)=>i%3!==1||n>.5));
  }
});

test('local shops, covered entrances and the factory have unobstructed walking and driving routes',()=>{
  const units=new Set(houses);
  const nearby=[...w.businesses,...w.services].filter(s=>units.has(w.allBuildings[s.bIndex]));
  assert.ok(nearby.length>=37);
  for(const label of ['D. Frango','Churrasqueira Alice','Patagonia','Brabatatas','Via Pilates','Pausa Útil',
    'Super Preço','Lamasan','Braga Pizzaria Kebab','Tasquinha Bracarense','Nikko Ramen','Renéo']){
    assert.ok(nearby.some(q=>q.name===label),label);
  }
  const factory=place('confianca');
  assert.equal(factory.tx,1688.25);
  assert.equal(factory.tz,-561.7);
  assert.ok(!w.blocked(factory.x,factory.z,.5));
  for(const q of [...nearby,factory]){
    const car=findParking(w,q,MODELS[0]);
    assert.ok(fits(w,MODELS[0],car.x,car.z,car.a),q.name);
    for(const [origin,dest,drive] of [[HOME,q,false],[HOME_CAR,car,true]]){
      const path=router.route(origin,dest,drive);
      assert.ok(path.length>1&&distance(path.at(-1),dest)<.01,q.name);
      assert.equal(obstruction(path,drive,.28),null,q.name);
    }
  }
});

