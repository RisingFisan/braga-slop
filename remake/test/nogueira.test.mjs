import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {nogueira} from '../sites/nogueira.mjs'
import {Walls} from '../dist/walk.js'

test('Nogueira closes both house doors but leaves the formal garden paths open',()=>{
  const snapshot=loadWorld(),host=snapshot.byId.get(219034582)
  const site={x:266.11,z:-207.83,angle:-.0333}
  const mesh=nogueira(site,host,(x,z)=>snapshot.height(x,z))
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.length<18000*3)
  assert.ok(mesh.indices.every(n=>Number.isInteger(n)&&n>=0&&n<mesh.positions.length/3))
  const walls=new Walls(mesh.blocks,.36)
  const along=d=>({x:site.x-d*Math.sin(site.angle),z:site.z+d*Math.cos(site.angle)})
  assert.ok(!walls.clear(along(-13)))
  for(const [z,s] of [[0,1],[-26.74,-1]]){
    assert.ok(!walls.clear(along(z+s*.95)))
    assert.ok(walls.clear(along(z+s*1.5)))
  }
  // The host polygon extends past the statue. A solid parcel would
  // silently close the central avenue and the paths between parterres.
  assert.ok(!walls.clear({x:261.78,z:-304}))
  assert.ok(!walls.clear({x:263.39,z:-269}))
  for(const s of [-1,1]){
    assert.ok(!walls.clear({x:263.39+s*6.645,z:-269}))
    assert.ok(walls.clear({x:263.39+s*6.645,z:-263}))
    for(let d=4;d<=29;d++) assert.ok(walls.clear({x:263.39+s*d*.035,z:-269+s*d}))
  }
})
