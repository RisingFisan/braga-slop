import test from 'node:test'
import assert from 'node:assert/strict'
import {terceiros} from '../sites/terceiros.mjs'
import {Walls} from '../dist/walk.js'

test('Terceiros keeps the nave, rear volumes and stairs solid and the Largo approach open',()=>{
  const site={x:65,z:-187.85,angle:-1.54358}
  const {x,z,angle}=site,c=Math.cos(angle),s=Math.sin(angle)
  const point=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v})
  const mesh=terceiros(site,{rings:[]},()=>10)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.every(i=>i>=0&&i<mesh.positions.length/3))
  const ys=mesh.positions.filter((_,i)=>i%3===1)
  assert.ok(Math.max(...ys)>33)
  const walls=new Walls(mesh.blocks)
  for(const v of [1.4,-12,-30,-38]) assert.ok(!walls.clear(point(0,v)))
  for(const u of [-1,1]){
    assert.ok(walls.clear(point(8.2*u,-12)))
    assert.ok(walls.clear(point(6.6*u,-30)))
    assert.ok(walls.clear(point(4.4*u,-38)))
  }
  const start={x:87,z:-195},end=point(0,2)
  assert.ok(walls.clear(start))
  const arrived=walls.move(start,end.x-start.x,end.z-start.z,false)
  assert.ok(Math.hypot(arrived.x-end.x,arrived.z-end.z)<1e-6)
})
