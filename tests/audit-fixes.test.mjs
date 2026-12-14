import test from 'node:test';
import assert from 'node:assert/strict';
import {world} from './world.mjs';
import {inside} from '../src/core/math.js';

// Every wall-backed shopfront must face out of its building footprint: local
// +Z is (-sin a, cos a). Clockwise part rings previously reversed this angle
// in the generators.
test('edge-backed business frontages face outward', () => {
  let tested = 0;
  const bad = [];
  for (const b of world.businesses) {
    if (b.bIndex == null || b.edge == null) continue;
    const h = world.allBuildings[b.bIndex];
    if (!h) continue;
    const ring = b.part != null ? h.parts?.[b.part]?.[0] : h.rings[0];
    if (!ring || !ring.length) continue;
    const i = b.edge, j = (i + ring.length - 2) % ring.length;
    const ax = ring[i], az = ring[i + 1], bx = ring[j], bz = ring[j + 1];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < .01) continue;
    const mx = (ax + bx) * .5, mz = (az + bz) * .5;
    const n1 = [-dz / L, dx / L], n2 = [dz / L, -dx / L];
    const out1 = !inside(mx + n1[0] * .6, mz + n1[1] * .6, [ring]) && inside(mx - n1[0] * .3, mz - n1[1] * .3, [ring]);
    const out2 = !inside(mx + n2[0] * .6, mz + n2[1] * .6, [ring]) && inside(mx - n2[0] * .3, mz - n2[1] * .3, [ring]);
    if (!out1 && !out2) continue;
    const n = out1 ? n1 : n2;
    const dot = n[0] * -Math.sin(b.a) + n[1] * Math.cos(b.a);
    tested++;
    if (!(dot > .99)) bad.push([b.id, b.name, dot]);
  }
  assert.ok(tested > 600, 'expected a substantial set of wall-backed businesses');
  assert.deepEqual(bad, []);
});

// The indoor pool at Colégio Dom Diogo de Sousa is a building interior and
// must not be packed as open water; mapped outdoor pools remain water.
test('indoor pool is not water while outdoor pools remain', () => {
  let insidePool = 0;
  for (let x = 721; x <= 748; x += 2) {
    for (let z = -708; z <= -673; z += 2) {
      if (world.water(x, z)) insidePool++;
    }
  }
  assert.equal(insidePool, 0);
  assert.equal(world.water(1838.2, -2492.1), true);
});
