import test from 'node:test'
import assert from 'node:assert/strict'
import {keep} from '../sites/keep.mjs'
import {castelo} from '../sites/castelo.mjs'
import {Walls} from '../dist/walk.js'
import {bake} from '../dist/buildings.js'
import {grade,sampleGrid} from '../dist/terrain.js'
import {world} from '../dist/world.js'

// Small snapshot fixture, including the two buildings flanking the stair.
const site={building:828265603,x:93.05,z:-149.65,angle:-.315}
const source={id:site.building,row:0,rings:[[87.1,-152.7,96,-155.6,99,-146.6,90.1,-143.7]],
  base:10.45,low:10.4,height:30,floors:9,roof:true}
const neighbours=[
  {rings:[[97.5,-169.9,108.2,-154.3,100.9,-149.3,90.2,-164.9]]},
  {rings:[[104.1,-124.5,100.5,-129.8,109.9,-136.2,100.9,-149.3,108.2,-154.3,119.6,-137.7,113,-133.2,114.2,-131.4]]}
]
test('Torre de Menagem replaces its single snapshot host at sampled grade',()=>{
  assert.equal(world.keep.building,source.id)
  assert.notEqual(world.castelo.building,world.keep.building)
  const grid=sampleGrid((x,z)=>12+x*.006+z*.002)
  const y=grade(grid,site.x,site.z)
  const model=keep(site,y),packet=bake(source,grid)
  assert.equal(packet.positions.length,model.positions.length)
  assert.ok(packet.positions.every((v,i)=>Number.isFinite(v)&&v===Math.fround(model.positions[i])))
  assert.equal(packet.colors.length,packet.positions.length)
  assert.ok(packet.colors.every(Number.isFinite))
  assert.ok(packet.indices.length%3===0&&packet.indices.every(i=>i<packet.positions.length/3))
  assert.equal(packet.walk.length,3)
  assert.deepEqual(packet.walk,model.blocks)
  let peak=-Infinity
  for(let i=1;i<packet.positions.length;i+=3)peak=Math.max(peak,packet.positions[i]-y)
  assert.ok(peak>27.8&&peak<28.1)
})

test('Terreiro turns and stair approach stay open to the first riser',()=>{
  const walls=new Walls([...keep(site,10.45).blocks,...castelo(world.castelo,10.45).blocks,...neighbours])
  for(const [x,z] of [[93,-149.65],[100.6,-144],[98.7,-149.1],[98.2,-148.9]]){
    assert.ok(!walls.clear({x,z}))
  }
  const route=[[97.9,-128.2],[93.6,-135.1],[90.8,-139.2],[88.5,-142.1],[75,-165.3],[77.8,-173.1]]
  for(const line of [route,[...route].reverse()])for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i]
    const end=walls.move({x,z},u-x,v-z,false)
    assert.ok(walls.clear({x,z})&&Math.hypot(end.x-u,end.z-v)<.001)
  }
  const end=walls.move({x:90.8,z:-139.2},3.2,-2.7,false)
  const gap=Math.hypot(end.x-94,end.z+141.9)
  assert.ok(gap>.34&&gap<.47)
  // The old straight west stair would have obstructed this sweep.
  function local(u,v){
    const c=Math.cos(site.angle),s=Math.sin(site.angle)
    return {x:site.x+c*u-s*v,z:site.z+s*u+c*v}
  }
  const a=local(-5.65,-5.7),b=local(-5.65,5.7)
  const stop=walls.move(a,b.x-a.x,b.z-a.z,false)
  assert.ok(Math.hypot(stop.x-b.x,stop.z-b.z)<.001)
})
