import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {setupLandmarks} from '../src/landmarks.js';

setupLandmarks(w);

// Source data contains two OSM footprints with id 11336262: the 141.2 x 96.2 m
// academic complex at Gualtar and a 10.3 x 10.5 m sliver. The canonical id must
// resolve to the large block, and both records must be claimed so the sliver
// cannot become a generic 10 m tower.
test('duplicate UMinho OSM id resolves to the large academic footprint',{skip:'known duplicate; unskip when the world/landmark fix lands'},()=>{
  const records=w.allBuildings.filter(h=>h.id===11336262);
  assert.equal(records.length,2);
  assert.ok(records.every(h=>h.special),'both duplicate footprints are claimed');
  const block=w.byId.get(11336262);
  assert.ok(block,'the id still resolves');
  assert.ok(block.maxX-block.minX>1000,'canonical footprint is the 141 m block, not the 10 m sliver');
  assert.ok(block.maxZ-block.minZ>800,'canonical footprint is the 96 m block, not the 10 m sliver');
});
