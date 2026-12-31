import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {salvador} from '../sites/salvador.mjs'
import world from '../world/manifest.json' with {type:'json'}

test('Salvador retains three courtyards and blocks its projecting façades without occupying Campo da Vinha',()=>{
  const snapshot=loadWorld(),site=world.salvador,source=snapshot.byId.get(site.building)
  const rings=structuredClone(source.rings)
  const mesh=salvador(site,source,(x,z)=>snapshot.height(x,z))
  assert.deepEqual(mesh.blocks[0].rings,rings)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.length<50000*3)
  assert.ok(mesh.indices.every(n=>Number.isInteger(n)&&n>=0&&n<mesh.positions.length/3))
  const walls=new Walls(mesh.blocks,.36)
  for(const [x,z] of [[-223,-343],[-197,-344],[-165,-350],[-171,-288]]){
    assert.ok(walls.clear({x,z}))
  }
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const front=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})
  for(const [u,depth] of [[33.8385,2.4],[75.591,1.45],[4.4,.7]]){
    assert.ok(!walls.clear(front(u,depth)))
    assert.ok(walls.clear(front(u,depth+.75)))
  }
  assert.ok(!walls.clear({x:-137.85,z:-353.6}))
  assert.ok(walls.clear({x:-136.8,z:-353.6}))
})
