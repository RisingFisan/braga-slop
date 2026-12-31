import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {rolao} from '../sites/rolao.mjs'

test('Casa Rolão keeps the rear setback and blocks the raised Avenida Central doorstep',()=>{
  const snapshot=loadWorld(),host=snapshot.byId.get(363504378)
  const [ax,az,bx,bz]=host.rings[0]
  const site={x:(ax+bx)/2,z:(az+bz)/2,angle:Math.atan2(az-bz,ax-bx)}
  const mesh=rolao(site,host,(x,z)=>snapshot.height(x,z))
  assert.deepEqual(mesh.blocks[0].rings,host.rings)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.length<12000*3)
  assert.ok(mesh.indices.every(n=>Number.isInteger(n)&&n>=0&&n<mesh.positions.length/3))
  const walls=new Walls(mesh.blocks,.36)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const point=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})
  assert.ok(!walls.clear(point(0,1.45)))
  assert.ok(walls.clear(point(0,1.6)))
  for(const u of [-4.72,-2.36,2.36,4.72]){
    assert.ok(!walls.clear(point(u,.58)))
    assert.ok(walls.clear(point(u,.75)))
  }
  assert.ok(!walls.clear(point(5,-9)))
  assert.ok(walls.clear(point(5,-15)))
})
