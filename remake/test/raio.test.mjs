import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {raio} from '../sites/raio.mjs'
import {Walls} from '../dist/walk.js'
import {world as manifest,landmarkKey} from '../dist/world.js'
import {bake} from '../dist/buildings.js'

test('Palácio do Raio follows the imported wings and blocks all three raised doorsteps',()=>{
  const snapshot=loadWorld(),site=manifest.raio,host=snapshot.byId.get(site.building)
  const mesh=raio(site,host,(x,z)=>snapshot.height(x,z))
  assert.equal(landmarkKey(host),site.building)
  const packet=bake({...host,base:snapshot.height(site.x,site.z),row:1})
  assert.deepEqual(packet.walk,mesh.blocks)
  assert.deepEqual(packet.positions,new Float32Array(mesh.positions))
  assert.deepEqual(mesh.blocks[0].rings,host.rings)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.length<18000*3)
  assert.ok(mesh.indices.every(n=>n>=0&&n<mesh.positions.length/3))
  const walls=new Walls(mesh.blocks,.36)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const point=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})
  for(const u of [-6.632,0,6.632]){
    assert.ok(!walls.clear(point(u,.95)))
    assert.ok(walls.clear(point(u,1.7)))
  }
  for(const u of [-9.948,-3.316,3.316,9.948]){
    assert.ok(!walls.clear(point(u,.5)))
    assert.ok(walls.clear(point(u,.95)))
  }
  const [x,z]=manifest.centre.sights.find(s=>s.id==='raio').walk.at(-1)
  assert.ok(walls.clear({x,z}))
})
