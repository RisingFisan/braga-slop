import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {raio} from '../sites/raio.mjs'
import {traje} from '../sites/traje.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const city=loadWorld(),host=city.byId.get(146342994),r=host.rings[0]
const site={x:(r[0]+r[6])/2,z:(r[1]+r[7])/2,angle:Math.atan2(r[7]-r[1],r[6]-r[0])}
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const point=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})
const floor=(x,z)=>city.height(x,z),mesh=traje(site,host,floor)

test('Museu do Traje retains the rear wing, a solid doorstep and two planters on the slope',()=>{
  assert.deepEqual(mesh.blocks[0].rings,host.rings)
  const palace=raio({x:204.1,z:194.35,angle:-.7600760502002244},city.byId.get(269246992),floor)
  const walls=new Walls([...mesh.blocks,...palace.blocks,city.byId.get(146342987)])
  assert.ok(!walls.clear(point(0,-26)))
  assert.ok(walls.clear(point(0,-27.1)))
  for(const u of [-1,1]){
    assert.ok(!walls.clear(point(u*1.831,1.53)))
    assert.ok(walls.clear(point(u*1.831,1.62)))
    assert.ok(!walls.clear(point(u*2.78,.53)))
    assert.ok(walls.clear(point(u*2.78,.61)))
  }
  const start=point(0,10.5)
  assert.ok(walls.clear(start))
  const stop=walls.move(start,s*16,-c*16,false)
  const end=point(0,1.108)
  assert.ok(Math.hypot(stop.x-end.x,stop.z-end.z)<.001)
})

test('Museum stone relief frames the timber door and recessed glazing without covering them',()=>{
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.length<9000*3)
  assert.ok(mesh.indices.every(n=>Number.isInteger(n)&&n>=0&&n<mesh.positions.length/3))
  assert.equal(mesh.masonry.length,mesh.positions.length/3)
  const ray=landmarkRay(mesh,site,floor(site.x,site.z))
  assert.equal(ray(.415,1.11,10.5),Finish.timber)
  assert.equal(ray(.95,1.11,10.5),Finish.carved)
  assert.equal(ray(3.41,.63,10.5),Finish.ashlar)
  assert.equal(ray(.2,2.53),Finish.board)
  assert.equal(ray(.14,2.78),Finish.glass)
  assert.equal(ray(1.37,4.05),Finish.plaster)
  const pane=ray.hit(.31,5.98,10.5),jamb=ray.hit(.76,5.98,10.5)
  assert.equal(pane.finish,Finish.glass)
  assert.equal(jamb.finish,Finish.carved)
  assert.ok(jamb.z-pane.z>.16)
  assert.equal(ray(0,5.98),Finish.timber)
  assert.equal(ray(.31,5.689),Finish.board)
  assert.equal(ray(.21,12,-7,0,-1,0),Finish.roof)
  // The soil, leaves and flowers share a planter but retain separate finishes.
  for(const sign of [-1,1]){
    assert.equal(ray(sign*1.831,2,.93,0,-1,0),Finish.earth)
    assert.equal(ray(sign*1.831,2,1.2,0,-1,0),Finish.foliage)
    assert.equal(ray(sign*1.831,2,1.096,0,-1,0),Finish.plain)
  }
})
