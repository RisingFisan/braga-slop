import test from 'node:test'
import assert from 'node:assert/strict'
import {santiago} from '../sites/santiago.mjs'
import {Walls} from '../dist/walk.js'

test('Santiago gate allows walking both ways between solid piers',()=>{
  const site={x:-128.137,z:222.389,angle:-.398}
  const {x,z,angle}=site,c=Math.cos(angle),s=Math.sin(angle)
  const point=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v})
  const mesh=santiago(site,{rings:[]},()=>7)
  assert.ok(mesh.positions.length>0&&mesh.positions.every(Number.isFinite))
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.every(i=>i>=0&&i<mesh.positions.length/3))
  assert.ok(mesh.indices.length<12000*3)
  assert.equal(mesh.blocks.length,28)
  const walls=new Walls(mesh.blocks)
  for(const u of [7.14,9.14,11.14]){
    for(const direction of [-1,1]){
      const from=point(u,-10.397-6*direction),to=point(u,-10.397+6*direction)
      assert.ok(walls.clear(from)&&walls.clear(to))
      const end=walls.move(from,to.x-from.x,to.z-from.z)
      assert.ok(Math.hypot(end.x-to.x,end.z-to.z)<1e-6)
    }
  }
  for(const u of [6.1,12.1]) assert.ok(!walls.clear(point(u,-10.397)))
  for(const v of [0,-9,-14.5]) assert.ok(!walls.clear(point(0,v)))
  assert.ok(walls.clear(point(0,-15.5)))
})

test('Santiago has outward-facing masonry above both arch openings and a downward vault',()=>{
  const mesh=santiago({x:0,z:0,angle:0},{rings:[]},()=>0)
  const faces=new Set()
  for(let i=0;i<mesh.indices.length;i+=3){
    const [a,b,c]=mesh.indices.slice(i,i+3).map(n=>mesh.positions.slice(n*3,n*3+3))
    if(![a,b,c].every(([x,y,z])=>Math.abs(x-9.14)<2.626&&y>=3.32&&Math.abs(Math.abs(z+10.397)-2.5355)<.0001)) continue
    const nz=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    const ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
    if(ny<0) faces.add('vault')
    if(nz*(a[2]+10.397)>0) faces.add(nz>0?'south':'north')
  }
  assert.deepEqual(faces,new Set(['north','south','vault']))
})
