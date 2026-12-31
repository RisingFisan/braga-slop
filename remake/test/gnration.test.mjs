import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {gnration} from '../sites/gnration.mjs'
import {Walls} from '../dist/walk.js'
import {world,landmarkKey} from '../dist/world.js'
import {bake} from '../dist/buildings.js'

test('gnration retains its courtyard and a clear approach beneath the canopy between planters',()=>{
  const snapshot=loadWorld(),site=world.gnration,host=snapshot.byId.get(site.building)
  const base=snapshot.height(site.x,site.z)
  const mesh=gnration(site,host,()=>base)
  assert.equal(landmarkKey(host),site.building)
  const packet=bake({...host,base,row:1})
  assert.deepEqual(packet.walk,mesh.blocks)
  assert.deepEqual(packet.positions,new Float32Array(mesh.positions))
  assert.equal(packet.positions.length,packet.colors.length)
  assert.ok(packet.positions.every(Number.isFinite)&&packet.colors.every(Number.isFinite))
  assert.ok(packet.indices.length>0&&packet.indices.every(i=>i<packet.positions.length/3))
  const walls=new Walls(packet.walk)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const point=(u,v)=>({x:site.x+u*c-v*s,z:site.z+u*s+v*c})
  assert.ok(walls.clear({x:-106,z:-360}))
  assert.ok(!walls.clear(point(0,.35)))
  for(const u of [-6.452,6.452]) assert.ok(!walls.clear(point(u,2.764)))
  for(const v of [1,2.764,3.2,14]) assert.ok(walls.clear(point(0,v)))
  // The roof must leave the same courtyard open as collision.
  let area=0
  for(let i=0;i<mesh.indices.length;i+=3){
    const [a,b,c]=mesh.indices.slice(i,i+3).map(n=>n*3),p=mesh.positions
    if([a,b,c].every(j=>p[j+1]===base+11.79))
      area+=((p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]))/2
  }
  const ringArea=r=>{
    let total=0
    for(let i=0,j=r.length-2;i<r.length;j=i,i+=2) total+=r[j]*r[i+1]-r[i]*r[j+1]
    return Math.abs(total/2)
  }
  assert.ok(Math.abs(area-ringArea(host.rings[0])+ringArea(host.rings[1]))<.001)
})
