import test from 'node:test';
import assert from 'node:assert/strict';
import {ACTIVITY_ORDER,ACTIVITY_LABELS,ACTIVITY_FACTOR,activityLevel,activityFactor} from '../src/settings/activity.js';
import {profile} from '../src/progress/profile.js';

test('street activity offers a quiet-to-busy scale and rejects unknown values',()=>{
  assert.deepEqual(ACTIVITY_ORDER,['off','quiet','standard','busy']);
  assert.equal(ACTIVITY_FACTOR.off,0);
  assert.equal(ACTIVITY_FACTOR.standard,1);
  assert.ok(ACTIVITY_FACTOR.busy>ACTIVITY_FACTOR.standard);
  for(const id of ACTIVITY_ORDER)assert.equal(activityLevel(id),id);
  assert.equal(activityLevel('rush'),'standard');
  assert.equal(activityFactor('quiet'),.4);
  assert.equal(ACTIVITY_LABELS.busy,'Busy');
});

test('a fresh profile starts on standard street activity',()=>{
  const data=profile(null);
  assert.equal(data.activity,'standard');
  assert.equal('traffic' in data,false);
});
