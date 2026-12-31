import test from 'node:test'
import assert from 'node:assert/strict'
import {amarante,convent} from '../sites/amarante.mjs'
import {Walls} from '../dist/walk.js'
import {bake} from '../dist/buildings.js'
import world from '../world/manifest.json' with {type:'json'}

test('Pópulo replaces both overlapping hosts and keeps the square and cloisters open',()=>{
  const blocks=[]
  for(const [site,model] of [[world.populo,amarante],[world.convent,convent]]){
    const packet=bake({id:site.building,base:0,row:1,rings:[]})
    assert.deepEqual(packet.walk,model(site,0).blocks)
    assert.ok(packet.positions.every(Number.isFinite)&&packet.colors.every(Number.isFinite))
    assert.equal(packet.positions.length,packet.colors.length)
    assert.ok(packet.indices.length&&packet.indices.every(i=>i<packet.positions.length/3))
    blocks.push(...packet.walk)
  }
  const walls=new Walls(blocks)
  const local=({x,z,angle},u,v)=>({x:x+u*Math.cos(angle)-v*Math.sin(angle),z:z+u*Math.sin(angle)+v*Math.cos(angle)})
  assert.ok(walls.clear({x:-272,z:-232}))
  assert.ok(walls.clear(local(world.populo,0,3.389)))
  for(const v of [1.5,-30,-60]) assert.ok(!walls.clear(local(world.populo,0,v)))
  for(const u of [-15,20]){
    assert.ok(walls.clear(local(world.convent,u,-25)))
    assert.ok(!walls.clear(local(world.convent,u,-8)))
    assert.ok(!walls.clear(local(world.convent,u,-36)))
  }
  assert.ok(!walls.clear(local(world.convent,0,.4)))
  assert.ok(walls.clear(local(world.convent,0,2)))
})
