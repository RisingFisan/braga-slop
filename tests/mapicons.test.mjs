import test from 'node:test';
import assert from 'node:assert/strict';
import {places,place,world} from './world.mjs';
import {contracts} from '../src/jobs/contracts.js';
import {MODELS} from '../src/vehicles/models.js';
import {placeGlyph,vehicleGlyph,targetGlyph,jobGlyph,glyphSVG} from '../src/ui/mapicons.js';

test('landmarks, service groups and parked vehicles have specific, reusable map symbols',()=>{
  const all=places.map(placeGlyph);
  assert.equal(all.includes('pin'),false);
  assert.ok(new Set(all).size>=22);
  for(const [id,glyph] of Object.entries({se:'church',campus:'school',station:'train',hospital:'hospital',
    garden:'tree',bosch:'factory',bragaparque:'bag',stadium:'ball',air:'plane',picoto:'mountain',arco:'arch'})){
    assert.equal(placeGlyph(place(id)),glyph);
  }
  for(const group of ['fuel','gym','hotel','food','cafes','groceries']){
    assert.equal(placeGlyph({group}),group);
    assert.notEqual(glyphSVG(group),glyphSVG('pin'));
  }
  assert.equal(placeGlyph({category:'Street'}),'street');
  for(const spec of MODELS)assert.equal(vehicleGlyph({spec}),spec.kind||'car');
});

test('manual routes retain the destination icon and yield to the job after clearing the pin',()=>{
  const jobs={};
  for(const active of contracts(places,world))for(const step of active.steps){
    Object.assign(jobs,{active,step,target:step.point,pin:null});
    const glyph=jobGlyph(jobs);
    assert.notEqual(glyph,'pin',step.kind);
    assert.notEqual(glyphSVG(glyph),glyphSVG('pin'),step.kind);
    assert.equal(targetGlyph(jobs),glyph);
    jobs.pin=place('ferreiros');
    assert.equal(targetGlyph(jobs),'train');
    assert.equal(jobGlyph(jobs),glyph);
    jobs.pin={id:'custom',category:'Waypoint'};
    assert.equal(targetGlyph(jobs),'pin');
  }
});
