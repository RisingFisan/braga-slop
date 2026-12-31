import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {world} from '../dist/world.js'
import {brasileira} from '../sites/brasileira.mjs'

test('A Brasileira wraps both street faces and retains the closed snapshot footprint',()=>{
  const host=loadWorld().byId.get(108252055)
  const site=world.brasileira
  const base=10
  const mesh=brasileira(site,host,(x,z)=>{
    assert.deepEqual([x,z],[site.x,site.z])
    return base
  })
  assert.deepEqual(mesh.blocks,[{rings:host.rings}])
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.length<18000*3)
  assert.ok(mesh.indices.every(n=>Number.isInteger(n)&&n>=0&&n<mesh.positions.length/3))
  const vertices=[]
  for(let i=0;i<mesh.positions.length;i+=3)vertices.push(mesh.positions.slice(i,i+3))
  assert.ok(Math.abs(Math.max(...vertices.map(v=>v[1]))-base-site.facade.height-1.9)<.15)
  const r=host.rings[0]
  for(const i of [0,2]){
    const [x,z,u,v]=r.slice(i,i+4),width=Math.hypot(u-x,v-z)
    // The full-length balcony rails must face out towards the pavement.
    const bars=vertices.filter(([a,h,c])=>Math.abs(h-base-4.4-1.32*(site.facade.height-4.4)/6.9)<.001 &&
      Math.abs(((a-x)*(v-z)-(c-z)*(u-x))/width-.58)<.001)
    assert.equal(bars.length,2*(Math.round((width-.2)/.17)+1))
  }
})
