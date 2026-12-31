import assert from 'node:assert/strict'
import test from 'node:test'
import {loadWorld} from '../../tools/snapshot.mjs'
import {grade,sampleGrid} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {guadalupe} from '../sites/guadalupe.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const site={x:572.926,z:-376.348,angle:.979}
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const point=(u,v)=>({x:site.x+u*c-v*s,z:site.z+u*s+v*c})

test('Guadalupe grounds both wings on the hill and keeps the stepped portal clear of the approach',()=>{
  const city=loadWorld(),source=city.byId.get(260268773)
  assert.ok(source.minX<576&&source.maxX>576&&source.minZ< -384&&source.maxZ> -384)
  const grid=sampleGrid((x,z)=>city.height(x,z))
  const floor=(x,z)=>grade(grid,x,z)
  const {positions,colors,masonry,indices,blocks}=guadalupe(site,source,floor)
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.equal(masonry.length,positions.length/3)
  assert.ok(masonry.includes(Finish.ashlar)&&masonry.includes(Finish.carved)&&masonry.includes(Finish.plain))
  assert.ok(indices.length>0&&indices.length<16000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
  const key=(x,z)=>[x.toFixed(5),z.toFixed(5)].join(',')
  const footings=new Map()
  const y=floor(site.x,site.z)
  let peak=-Infinity
  for(let i=0;i<positions.length;i+=3){
    const k=key(positions[i],positions[i+2])
    peak=Math.max(peak,positions[i+1]-y)
    footings.set(k,Math.min(footings.get(k)??Infinity,positions[i+1]))
  }
  assert.ok(peak>10.8&&peak<11)
  for(const {rings:[ring]} of blocks) for(let j=0;j<ring.length;j+=2){
    const x=ring[j],z=ring[j+1]
    assert.ok(footings.get(key(x,z))<floor(x,z))
  }
  const walls=new Walls(blocks)
  for(const side of [-1,1]){
    assert.ok(!walls.clear(point(side*8.83,-7.34)))
    assert.ok(walls.clear(point(side*9.4,-7.34)))
    assert.ok(walls.clear(point(side*7,-3.3)))
    assert.ok(!walls.clear(point(side*3.53,.61)))
    assert.ok(!walls.clear(point(side*1.63,.88)))
    assert.ok(walls.clear(point(side*2.67,.88)))
  }
  assert.ok(!walls.clear(point(0,-23.6)))
  assert.ok(walls.clear(point(0,-24.3)))
  assert.ok(!walls.clear(point(0,1.58)))
  const stop=point(0,1.75),view={x:562.14,z:-369.1}
  for(const [a,b] of [[view,stop],[stop,view]]){
    const end=walls.move(a,b.x-a.x,b.z-a.z,false)
    assert.ok(Math.hypot(end.x-b.x,end.z-b.z)<1e-6)
  }
  // The door fields, cross rails, fanlight and oculus all sit inside stone reveals.
  const finish=landmarkRay({positions,indices,masonry},site,y)
  assert.equal(finish(.45,.52),Finish.timber)
  assert.equal(finish(.45,.965),Finish.board)
  assert.equal(finish(.24,2.8),Finish.glass)
  assert.equal(finish(.99,2.51),Finish.carved)
  assert.equal(finish(0,3.43),Finish.carved)
  assert.equal(finish(.35,5.53),Finish.glass)
  assert.equal(finish(.73,5.36),Finish.carved)
  assert.equal(finish(2.34,2.16),Finish.plaster)
  assert.equal(finish(0,10,-4,0,-1,0),Finish.roof)
  for(const sign of [-1,1]) assert.equal(finish(sign*10,3.48,-7.2,-sign,0,0),Finish.glass)
})
