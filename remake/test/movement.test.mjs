import assert from 'node:assert/strict'
import test from 'node:test'
import {movePlayer} from '../dist/movement.js'
import {Walls,eyeHeight,radius} from '../dist/walk.js'

const walls=new Walls([{rings:[[0,0,1,0,1,10,0,10]]}])
const keys={forward:0,right:1,fast:true,rise:1}
test('walking needs coverage and clearance from both actors and walls',()=>{
  const p={x:-2,z:5}
  const move=(covered,allowed)=>movePlayer(p,true,eyeHeight,0,1,keys,covered,walls,()=>allowed)
  move(false,true)
  move(true,false)
  assert.deepEqual(p,{x:-2,z:5})
  assert.equal(move(true,true),eyeHeight)
  assert(Math.abs(p.x+radius)<.001&&walls.clear(p))
})
test('flight normalizes diagonals and caps altitude independently of walking collision',()=>{
  const p={x:0,z:0}
  const fly=rise=>movePlayer(p,false,39,0,1,{...keys,forward:1,rise},false,walls,()=>false)
  assert.equal(fly(1),80)
  assert(Math.abs(Math.hypot(p.x,p.z)-42)<.001)
  assert.equal(fly(-1),eyeHeight)
})
