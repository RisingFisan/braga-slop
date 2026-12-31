import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {diogo} from '../sites/diogo.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const snapshot=loadWorld(),host=snapshot.byId.get(108351556)
const site={x:-196.19,z:409.39,angle:1.219}
const c=Math.cos(site.angle),s=Math.sin(site.angle),base=snapshot.height(site.x,site.z)
const point=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})
const mesh=diogo(site,host,(x,z)=>snapshot.height(x,z))
const {positions,colors,masonry,indices,blocks}=mesh
const walls=new Walls(blocks)
const ray=landmarkRay(mesh,site,base)

test('Diogo de Sousa keeps the two gallery roofs and the open rear recess on the imported outline',()=>{
  assert.deepEqual(blocks[0].rings,host.rings)
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(masonry.length,positions.length/3)
  assert.ok(indices.length>0&&indices.length<12000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
  for(const [u,d] of [[-21,-24],[.5,-21],[6,-21],[31,-24],[3,-5],[18,9]]){
    assert.ok(!walls.clear(point(u,d)))
    const deck=ray.hit(u,15,d,0,-1,0)
    assert.ok(Math.abs(deck.y-6.99)<.001)
    assert.equal(deck.finish,Finish.carved)
  }
  for(const [u,d] of [[3,-7],[3,-25],[-11,-27.5],[20,-27.5],[22.5,4]]){
    assert.ok(walls.clear(point(u,d)))
    assert.equal(ray.hit(u,15,d,0,-1,0),undefined)
  }
  for(const u of [-10.9,19]) assert.equal(ray(u,15,-14.5,0,-1,0),Finish.glass)
  for(const u of [-3,9]) assert.equal(ray(u,5.46,-30,0,0,1),Finish.glass)
  // The slot has a solid end wall, but the passage beside the projecting
  // wing must stay open with the neighbouring building in place.
  const end=ray.hit(3,1.7,-30,0,0,1)
  assert.ok(Math.abs(end.z+6)<.04)
  assert.equal(end.finish,Finish.plaster)
  const passage=new Walls([...blocks,{rings:snapshot.byId.get(439194283).rings}])
  for(let d=1;d<=12;d++) for(const u of [21.9,23.4]) assert.ok(passage.clear(point(u,d)))
})

test('The glazed doors are closed but the approach and the space under the museum canopy stay clear',()=>{
  const start=point(0,18),target=point(0,-2)
  const stop=walls.move(start,target.x-start.x,target.z-start.z)
  const sill=ray.hit(0,.08,6)
  assert.equal(sill.finish,Finish.carved)
  assert.ok(Math.abs(Math.hypot(stop.x-site.x,stop.z-site.z)-sill.z-.36)<.001)
  assert.ok(!walls.clear(point(0,1.6)))
  assert.ok(walls.clear(point(0,1.7)))
  // Upward views under the cantilever alternate between stone and metal.
  assert.equal(ray(.6,1.7,1.55,0,1,0),Finish.carved)
  assert.equal(ray(.6,1.7,2.1,0,1,0),Finish.plain)
  assert.equal(ray(-10,1.7,1.57,0,1,0),Finish.carved)
  for(const side of [-1,1]){
    const glass=ray.hit(side*.8,1.6,6),stone=ray.hit(side*10,1.6,6)
    assert.equal(glass.finish,Finish.glass)
    assert.equal(stone.finish,Finish.ashlar)
    assert.equal(ray(side*.8,3.6,6),Finish.glass)
    assert.equal(ray(side*3.6,1.6,6),Finish.glass)
    assert.equal(ray(side*.232,1.24,6),Finish.plain)
    assert.ok(glass.z>.9&&glass.z<stone.z)
    assert.ok(!walls.clear(point(side*10,stone.z+.3)))
    assert.ok(walls.clear(point(side*10,stone.z+.4)))
    assert.ok(!walls.clear(point(side*5.7,2.62)))
    assert.ok(!walls.clear(point(side*7.858,2.7)))
    assert.ok(walls.clear(point(side*7.858,3.6)))
  }
  for(const u of [-7,0,7]){
    const beam=ray.hit(u,1.7,5.66,0,1,0)
    assert.ok(beam.y>4&&beam.y<4.4)
    assert.ok(walls.clear(point(u,5.66)))
  }
  for(let d=2;d<=18;d+=.5) for(const u of [-4,0,4]) assert.ok(walls.clear(point(u,d)))
})
