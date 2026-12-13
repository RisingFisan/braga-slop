import assert from 'node:assert/strict';
import {TILE,keyFor,nodeKey} from '../src/world/spatial.js';
import {TILE_BOUND,NODE_BOUND} from './domains.mjs';

const inRange=(n,bound)=>Number.isSafeInteger(n)&&n>=-bound&&n<bound;
const index=(n,list)=>Number.isSafeInteger(n)&&n>=0&&n<list.length;

function node(x,z,where){
  assert.ok(inRange(x,NODE_BOUND)&&inRange(z,NODE_BOUND),`${where}: node outside verified domain (${x},${z})`);
  const key=nodeKey(x,z);
  // Roads unpack by division, street furniture by multiplication.
  assert.equal(keyFor(x/10,z/10),key,where);
  assert.equal(keyFor(x*.1,z*.1),key,where);
  return key;
}

function coordinates(p,min,where){
  assert.ok(Array.isArray(p)&&p.length>=min&&p.length%2===0,`${where}: invalid coordinate pairs`);
  for(const n of p){
    if(!Number.isSafeInteger(n)||!inRange(Math.floor(n/10/TILE),TILE_BOUND)){
      assert.fail(`${where}: invalid decimetre or out-of-range tile (${n})`);
    }
  }
}

function polygon(rings,where){
  assert.ok(Array.isArray(rings)&&rings.length,`${where}: missing outline`);
  for(const ring of rings)coordinates(ring,6,where);
}

// Check the packed representation before World normalises and mutates it.
export function validateSnapshot({city,elevation}){
  const {bounds,buildings,areas,roads,points,names,levelEstimates,transit,streetscape}=city;
  assert.equal(elevation.length,769*769,'elevation grid must be 769×769');
  assert.ok(bounds.length===4&&bounds.every(Number.isFinite)&&bounds[0]<bounds[2]&&bounds[1]<bounds[3],'bounds');
  for(const key of ['buildings','areas','roads','points','names','crosswalks','businesses','services']){
    assert.ok(Array.isArray(city[key])&&city[key].length,`Missing or empty ${key}`);
  }
  assert.ok(names.every(s=>typeof s==='string'),'road names');
  assert.ok(typeof levelEstimates==='string'&&levelEstimates.length===buildings.length&&/^[0-9a-f]+$/i.test(levelEstimates),
    'levelEstimates must contain one hex digit per building');
  for(const [i,b] of buildings.entries()){
    assert.ok([5,6].includes(b.length)&&b.slice(0,4).every(Number.isSafeInteger),`buildings[${i}]`);
    polygon(b[4],`buildings[${i}]`);
    for(const part of b[5]??[])polygon(part,`buildings[${i}] base`);
  }
  for(const [i,area] of areas.entries())polygon(area[1],`areas[${i}]`);

  const nodes=new Set();
  for(const [i,road] of roads.entries()){
    const where=`roads[${i}]`;
    assert.ok(road.length===6&&road.slice(0,5).every(Number.isSafeInteger)&&road[1]>0,where);
    assert.ok(index(road[4],names),`${where}: unknown street name ${road[4]}`);
    const p=road[5];
    coordinates(p,4,where);
    if(road[0]<10)for(let k=0;k<p.length;k+=2)nodes.add(node(p[k],p[k+1],where));
  }
  for(const [i,p] of city.crosswalks.entries()){
    const where=`crosswalks[${i}]`;
    coordinates(p,4,where);
    for(let k=0;k<p.length;k+=2){
      assert.ok(nodes.has(node(p[k],p[k+1],where)),`${where}: missing road node at offset ${k}`);
    }
  }
  assert.equal(points.length%3,0,'points must be (kind,x,z) triples');
  for(let i=0;i<points.length;i+=3){
    assert.ok(Number.isSafeInteger(points[i]),`points[${i}]: kind`);
    node(points[i+1],points[i+2],`points[${i}]`);
  }
  const stops=new Set();
  for(const [x,z,,ref] of [...streetscape.stops,...transit.platforms]){
    node(x,z,`stop ${ref}`);
    stops.add(ref);
  }
  for(const id of transit.ways)assert.ok(index(id,roads),`transit: missing road ${id}`);
  for(const ref of transit.stops)assert.ok(stops.has(ref),`transit: missing stop ${ref}`);
  for(const kind of ['businesses','services']){
    const ids=new Set();
    for(const p of city[kind]){
      assert.ok(typeof p.id==='string'&&p.id&&!ids.has(p.id),`${kind}: invalid or duplicate id ${p.id}`);
      ids.add(p.id);
      assert.ok([p.x,p.z,p.tx,p.tz,p.a].every(Number.isFinite),`${kind}: invalid entrance ${p.id}`);
      for(const i of p.coverIndices??[])assert.ok(index(i,buildings),`${p.id}: missing building ${i}`);
    }
  }
}
