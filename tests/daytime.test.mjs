import test from 'node:test';
import assert from 'node:assert/strict';
import {DAY_MINUTES,TIME_PRESETS,normaliseTime,timePresetAt,timePresetById} from '../src/core/daytime.js';

test('time presets offer the named times of day',()=>{
  assert.deepEqual(TIME_PRESETS.map(p=>[p.id,p.label,p.time]),[
    ['morning','Morning',480],
    ['noon','Noon',720],
    ['golden','Golden hour',1120],
    ['night','Night',1320],
  ]);
  for(const preset of TIME_PRESETS)assert.ok(preset.time>0&&preset.time<DAY_MINUTES);
});

test('custom times normalise to a minute in the day',()=>{
  assert.equal(normaliseTime(0),0);
  assert.equal(normaliseTime(1439),1439);
  assert.equal(normaliseTime(1440),0);
  assert.equal(normaliseTime(-5),1435);
  assert.equal(normaliseTime(1445),5);
  assert.equal(normaliseTime(946.8),946);
  assert.equal(normaliseTime('12:00'),0);
  assert.equal(normaliseTime(undefined),0);
});

test('preset lookup matches an exact minute',()=>{
  for(const preset of TIME_PRESETS)assert.equal(timePresetAt(preset.time),preset);
  assert.equal(timePresetAt(481),null);
  assert.equal(timePresetById('golden').time,1120);
  assert.equal(timePresetById('afternoon'),null);
});
