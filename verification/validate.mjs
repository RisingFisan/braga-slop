import assert from 'node:assert/strict';
import {readSnapshot} from '../tools/snapshot.mjs';
import {validateSnapshot} from './snapshot.mjs';
import {World} from '../src/world/world.js';
import {placesFor} from '../src/world/places.js';
import {contracts} from '../src/jobs/contracts.js';
import {MODELS} from '../src/vehicles/models.js';
import {profile} from '../src/progress/profile.js';

const snapshot=readSnapshot();
validateSnapshot(snapshot);
const world=new World(snapshot.city,snapshot.elevation);
const places=placesFor(world),jobs=contracts(places,world);
const ids=new Set(jobs.map(j=>j.id));
assert.equal(ids.size,jobs.length,'duplicate job id');
assert.ok(ids.has(profile().active),'starting job missing');
assert.ok(ids.has('takeaway'),'missing delivery contract');
for(const spec of MODELS)assert.ok(Number.isSafeInteger(spec.price)&&spec.price>=0,spec.name);
for(const job of jobs){
  assert.ok(job.id&&job.steps.length>0&&Number.isSafeInteger(job.pay)&&job.pay>0,job.name);
  if(job.par!==undefined)assert.ok(Number.isFinite(job.par)&&job.par>0,job.id);
  for(const [i,step] of job.steps.entries()){
    const where=`${job.id} step ${i}`;
    assert.ok(step.name&&step.goal&&Number.isFinite(step.radius)&&step.radius>0,where);
    assert.ok([step.point.x,step.point.z].every(Number.isFinite),where);
    if(step.launch)assert.ok(Number.isInteger(step.launch.model)&&MODELS[step.launch.model],where);
  }
}
console.log(`Validated ${snapshot.city.buildings.length} packed buildings, ${world.roads.length} roads, ${world.crosswalks.length} crossings and ${jobs.length} jobs.`);
