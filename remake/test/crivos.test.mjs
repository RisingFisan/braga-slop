import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {crivos} from '../sites/crivos.mjs'
import {bake} from '../dist/buildings.js'
import {Walls} from '../dist/walk.js'
import world from '../world/manifest.json' with {type:'json'}

test('Casa dos Crivos retains the irregular host and keeps the upper lattice clear of walkers',()=>{
  const snapshot=loadWorld(),site=world.crivos,host=snapshot.byId.get(site.building)
  const base=snapshot.height(site.x,site.z)
  const mesh=crivos(site,host,()=>base)
  assert.deepEqual(mesh.blocks[0].rings,host.rings)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.every(n=>n>=0&&n<mesh.positions.length/3))
  const packet=bake({...host,base,row:1})
  assert.deepEqual(packet.walk,mesh.blocks)
  assert.deepEqual(packet.positions,new Float32Array(mesh.positions))
  const walls=new Walls(packet.walk)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const point=(u,v)=>({x:site.x+u*c-v*s,z:site.z+u*s+v*c})
  for(const u of [-5,0,5]){
    assert.ok(!walls.clear(point(u,.5)))
    assert.ok(walls.clear(point(u,.7)))
  }
  const [x,z]=world.centre.sights.find(s=>s.id==='crivos').walk.at(-1)
  assert.ok(walls.clear({x,z}))
})
