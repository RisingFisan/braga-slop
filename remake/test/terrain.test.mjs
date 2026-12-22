import {bake} from '../dist/buildings.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {sampleGrid,groundMesh,roadMesh,grade} from '../dist/terrain.js'
import {loadWorld} from '../../tools/snapshot.mjs'

test('historic centre follows original elevation and rises eastward',()=>{
  const world=loadWorld(),grid=sampleGrid((x,z)=>world.height(x,z))
  for(let x=-381;x<96;x+=3)
    assert.ok(Math.abs(grade(grid,x,-27)-world.height(x,-27))<.001)
  assert.ok(grade(grid,3,-27)-grade(grid,-378,-27)>12)
  const {indices,positions}=groundMesh(grid)
  assert.ok(indices.every(i=>i>=0 && i<positions.length/3))
})

test('bends and junctions stay on the terrain even across nonplanar grid squares',()=>{
  const grid=sampleGrid((x,z)=>Math.sin(x)*Math.cos(z))
  const p=roadMesh(grid,[{x:-18,z:-9,u:8,v:4,width:6},{x:8,z:4,u:4,v:-9,width:4}])
  assert.ok(p.length>0)
  for(let i=0;i<p.length;i+=9){
    const mid=k=>(p[i+k]+p[i+k+3]+p[i+k+6])/3
    assert.ok(Math.abs(mid(1)-grade(grid,mid(0),mid(2)))<1e-8)
    const up=(p[i+5]-p[i+2])*(p[i+6]-p[i])-(p[i+3]-p[i])*(p[i+8]-p[i+2])
    assert.ok(up>0)
  }
})

test('mapped widths survive tessellation and duplicate points add no geometry',()=>{
  const grid=sampleGrid(()=>0)
  const segment={x:-10,z:-10,u:10,v:-10,width:5.8}
  const zs=roadMesh(grid,[segment]).filter((_,i)=>i%3===2)
  assert.ok(Math.abs(Math.max(...zs)-Math.min(...zs)-5.8)<1e-8)
  assert.deepEqual(roadMesh(grid,[{...segment,u:-10}]),[])
})

test('door panels and foundations reach below the lowest ground in either winding',()=>{
  for(const ring of [[0,0,0,8,8,8,8,0],[0,0,8,0,8,8,0,8]]){
    const packet=bake({row:0,rings:[ring],height:7,base:3,low:1,floors:2})
    const {positions:p,colors:c}=packet
    let doors=0
    for(let i=0;i<p.length;i+=18){
      // Select dark brown door quads by linear red component.
      if(Math.abs(c[i]-.0953)>.001) continue
      doors++
      assert.ok(p[i+1]<1&&p[i+4]<1)
      const nx=p[i+2]-p[i+5],nz=p[i+3]-p[i]
      assert.ok(nx*(p[i]-4)+nz*(p[i+2]-4)>0)
    }
    assert.equal(doors,4)
  }
})
