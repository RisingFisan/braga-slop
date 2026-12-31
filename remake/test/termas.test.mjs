import test from 'node:test'
import assert from 'node:assert/strict'
import {Walls} from '../dist/walk.js'
import {termas} from '../sites/termas.mjs'

test('Termas repeats its broken masonry and leaves open gaps under the roof trusses',()=>{
  const site={x:0,z:0,angle:0}
  const mesh=termas(site,{},()=>0)
  assert.deepEqual(mesh.positions,termas(site,{},()=>0).positions)
  const courses=new Set(),braces=new Set()
  for(let i=0;i<mesh.positions.length;i+=3){
    const [x,y,z]=mesh.positions.slice(i,i+3)
    if(Math.abs(x)<11&&Math.abs(z)<14&&y>.14&&y<1.4)courses.add(Math.round(y*100))
    if(Math.abs(z)>14&&y>5.7&&y<6.95)braces.add(Math.round(x))
  }
  for(let t=0;t<mesh.indices.length;t+=3){
    const vertices=mesh.indices.slice(t,t+3).map(n=>mesh.positions.slice(n*3,n*3+3))
    if(vertices.every(([x,y,z])=>Math.abs(z)>14&&y>3.8&&y<5.8)){
      const xs=vertices.map(v=>v[0]),ys=vertices.map(v=>v[1])
      if(Math.max(...xs)-Math.min(...xs)>20)assert.ok(Math.max(...ys)-Math.min(...ys)<.2)
    }
  }
  assert.ok(courses.size>12)
  assert.ok(braces.size>=8)
})

test('Termas keeps the excavation and projecting steps solid but leaves the sides clear',()=>{
  const site={x:22,z:-31,angle:-.288}
  const floor=(x,z)=>x*.1-z*.05
  const mesh=termas(site,{rings:[]},floor)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.length<18000*3)
  assert.ok(mesh.indices.every(n=>n>=0&&n<mesh.positions.length/3))
  const ys=mesh.positions.filter((_,i)=>i%3===1)
  const ridge=Math.max(...ys)-floor(site.x,site.z)
  assert.ok(ridge>7.18&&ridge<7.3)
  const walls=new Walls(mesh.blocks,.36)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const clear=(u,v)=>walls.clear({x:site.x+u*c-v*s,z:site.z+u*s+v*c})
  assert.ok(!clear(0,0))
  assert.ok(!clear(0,16.3))
  assert.ok(clear(0,16.8))
  for(const sign of [-1,1]){
    assert.ok(clear(sign*12,16.3))
    assert.ok(!clear(sign*12.7,0))
    assert.ok(clear(sign*13.2,0))
  }
  assert.ok(!clear(0,-15.5))
  assert.ok(clear(0,-16))
})

test('only the excavation gets a shelter when two imported rows share the baths ID',async()=>{
  const {loadWorld}=await import('../../tools/snapshot.mjs')
  const {world,landmarkKey}=await import('../dist/world.js')
  const {cellBaker}=await import('../dist/cellBaker.js')
  const {sampleGrid}=await import('../dist/terrain.js')
  const rows=loadWorld().allBuildings.filter(b=>b.id===world.termas.building)
  assert.equal(rows.length,2)
  const bake=cellBaker(sampleGrid(()=>0))
  const packets=rows.map((b,row)=>bake({...b,row,base:0,low:0}))
  assert.equal(packets.filter(p=>landmarkKey(p.source)===world.termas.building).length,1)
  assert.equal(packets.filter(p=>p.walk?.length===2).length,1)
  assert.notEqual(packets[0].positions.length,packets[1].positions.length)
})
