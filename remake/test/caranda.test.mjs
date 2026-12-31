import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {caranda} from '../sites/caranda.mjs'

test('Carandá encloses the hall and leaves every gap under the old beams walkable',()=>{
  const snapshot=loadWorld()
  const site={building:1289182495,x:770.17,z:412.19,angle:.6738}
  const host=snapshot.byId.get(site.building)
  const mesh=caranda(site,host,(x,z)=>snapshot.height(x,z))
  assert.deepEqual(mesh.blocks[0].rings,host.rings)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.every(i=>i>=0&&i<mesh.positions.length/3))
  const walls=new Walls(mesh.blocks,.36)
  assert.ok(!walls.clear(host))
  assert.ok(!walls.clear(site))
  assert.ok(walls.clear({x:site.x-Math.sin(site.angle),z:site.z+Math.cos(site.angle)}))
  const column=i=>({x:782+i*4.14,z:425-i*5.268})
  for(let i=0;i<12;i++){
    const {x,z}=column(i)
    assert.ok(!walls.clear({x,z}))
    if(i<11) assert.ok(walls.clear(column(i+.5)))
    const base=snapshot.height(x,z)-.314
    assert.ok(mesh.positions.some((px,j)=>j%3===0&&Math.abs(mesh.positions[j+1]-base)<.001&&
      Math.hypot(px-x,mesh.positions[j+2]-z)<.35))
  }
})
