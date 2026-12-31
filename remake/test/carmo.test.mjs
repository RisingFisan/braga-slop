import test from 'node:test'
import assert from 'node:assert/strict'
import {carmo} from '../sites/carmo.mjs'
import {Walls} from '../dist/walk.js'

test('Carmo keeps the approach open and blocks the portal, nave, side doors and narrower sacristy',()=>{
  const site={x:-52.524,z:-444.301,angle:.165,building:365911749}
  const mesh=carmo(site,{rings:[]},()=>9)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.every(i=>i>=0&&i<mesh.positions.length/3))
  const tower=Math.max(...mesh.positions.filter((_,i)=>i%3===1))-9
  assert.ok(tower>31&&tower<32)
  const walls=new Walls(mesh.blocks)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const point=(u,v)=>({x:site.x+u*c-v*s,z:site.z+u*s+v*c})
  assert.ok(!walls.clear(point(0,0)))
  assert.ok(!walls.clear(point(0,1.15)))
  assert.ok(!walls.clear(point(0,-29.7)))
  assert.ok(!walls.clear(point(0,-42)))
  for(const sign of [-1,1]){
    assert.ok(!walls.clear(point(sign*1.89,.9)))
    assert.ok(!walls.clear(point(sign*7.4,-15)))
    assert.ok(walls.clear(point(sign*6,-36)))
  }
  const a={x:-49,z:-412},b=point(0,1.4)
  for(const [from,to] of [[a,b],[b,a]]){
    const end=walls.move(from,to.x-from.x,to.z-from.z,false)
    assert.ok(Math.hypot(end.x-to.x,end.z-to.z)<1e-6)
  }
})

test('both parish fronts add shallow timber panels and fanlights without new walk obstacles',async()=>{
  const {vicente}=await import('../sites/vicente.mjs')
  for(const [build,height,width,count] of [[carmo,14.359,13.386,19],[vicente,12.58,16.521,25]]){
    const mesh=build({x:0,z:0,angle:0},{rings:[]},()=>0)
    assert.equal(mesh.blocks.length,count)
    assert.ok(mesh.indices.length<22000*3)
    const has=(x,y,z)=>mesh.positions.some((n,i,p)=>i%3===0&&Math.abs(n-x)<.001&&
      Math.abs(p[i+1]-y)<.001&&Math.abs(p[i+2]-z)<.001)
    for(const s of [-1,1]){
      const x=s*width*.267
      assert.ok(has(x,height*.739-.8735,.196))
      assert.ok(has(s*.631+.853/2,.564,.391))
    }
  }
})
