import assert from 'node:assert/strict'
import test from 'node:test'
import {Walls,radius} from '../dist/walk.js'

const box=[0,0,10,0,10,10,0,10]
const walls=new Walls([{rings:[box]}])
test('long steps cannot tunnel and oblique approaches slide along a wall',()=>{
  const p=walls.move({x:-5,z:2},40,5)
  assert.ok(Math.abs(p.x+radius)<.001&&Math.abs(p.z-7)<.001)
  assert.ok(walls.clear(p))
  assert.ok(walls.move(p,-1,0).x<p.x)
})
test('outside corners stop a diagonal approach and inside corners contain motion',()=>{
  const p=walls.move({x:-1,z:-1},5,5)
  assert.ok(Math.abs(Math.hypot(p.x,p.z)-radius)<.001)
  const court=new Walls([{rings:[box,[3,3,7,3,7,7,3,7,3,3]]}])
  assert.ok(court.clear({x:5,z:5}))
  assert.ok(!court.clear({x:1,z:5}))
  const q=court.move({x:5,z:5},6,7)
  assert.ok(court.clear(q)&&q.x<7&&q.z<7)
})
test('landing needs clearance from every footprint including overlapping ones',()=>{
  const blocks=new Walls([{rings:[box]},{rings:[[9,2,9,7,13,7,13,2]]}])
  for(const x of [0,5,9.5,12,13.2]) assert.equal(blocks.clear({x,z:4}),false)
  assert.ok(blocks.clear({x:14,z:4}))
})
