import test from 'node:test'
import assert from 'node:assert/strict'
import {chase,reach,turn} from '../dist/chase.js'
import {Walls,eyeHeight} from '../dist/walk.js'

const walls=new Walls([{rings:[[-4,2,4,2,4,2.1,-4,2.1]]}])
const flat=()=>0

test('camera stops before a thin wall even when its endpoint would be clear',()=>{
  const cam=chase(walls,flat,{x:0,z:0},.35,-.2,reach,.016)
  assert.ok(cam.z<1.65&&cam.z>1.6&&walls.clear(cam))
  assert.ok(Math.abs(cam.x/cam.z+Math.tan(.35))<1e-8)
  const out=chase(walls,flat,{x:0,z:0},Math.PI,-.2,cam.distance,.016)
  assert.ok(out.distance>cam.distance&&out.distance<reach)
})

test('tight spaces use eye height and rising ground keeps the camera above the surface',()=>{
  const cam=chase(walls,flat,{x:0,z:1.55},0,0,reach,.016)
  assert.deepEqual([cam.visible,cam.z,cam.y],[false,1.55,eyeHeight])
  const uphill=chase(new Walls([]),(_,z)=>z*.25,{x:0,z:0},0,.45,reach,.016)
  assert.ok(uphill.y>=uphill.z*.25+.38)
})

test('turn takes the short path through the angle wrap',()=>{
  const from=Math.PI-.05
  assert.ok(turn(from,-from,.02)>from)
})
