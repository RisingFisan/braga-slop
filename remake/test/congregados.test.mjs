import test from 'node:test'
import assert from 'node:assert/strict'
import {importCity} from './compiled-city.mjs'
import {bake} from '../dist/buildings.js'
import {grade} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'

test('Congregados keeps both belfries and the approach from Avenida Central across the nave seam',()=>{
  const {chunks,metadata:{grid}}=importCity()
  const {building,x,z,angle}=world.congregados
  const c=Math.cos(angle),s=Math.sin(angle),floor=grade(grid,x,z)
  const point=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v})
  const packets=['3,-2','3,-1'].map(key=>{
    const host=chunks.get(key).buildings.find(b=>b.id===building)
    assert.equal(host.id,121590117)
    return bake(host,grid)
  })
  const [{positions,walk,colors,indices},rear]=packets
  assert.deepEqual(rear.positions,positions)
  assert.deepEqual(rear.walk,walk)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(indices.every(i=>i<positions.length/3))
  const walls=new Walls(walk)
  for(const sign of [-1,1]){
    const tower=point(sign*9.906,-2.393)
    assert.ok(positions.some((v,i)=>i%3===1&&v>floor+32&&
      Math.hypot(positions[i-1]-tower.x,positions[i+1]-tower.z)<1))
    assert.ok(!walls.clear(tower))
    assert.ok(!walls.clear(point(sign*11.65,3.389)),'lamp base')
  }
  for(const depth of [1.6,-14,-32,-35])assert.ok(!walls.clear(point(0,depth)))
  const a=point(-14,5),b=point(14,5)
  for(const [from,to] of [[a,b],[b,a]]){
    const end=walls.move(from,to.x-from.x,to.z-from.z,false)
    assert.ok(Math.hypot(end.x-to.x,end.z-to.z)<.001)
  }
})
