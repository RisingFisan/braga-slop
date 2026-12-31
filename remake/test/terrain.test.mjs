import {BufferAttribute,BufferGeometry} from 'three'
import {bake} from '../dist/buildings.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {computeNormals,sampleGrid,groundMesh,roadMesh,grade} from '../dist/terrain.js'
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

test('door panels, roofs and foundations face outward in either winding',()=>{
  for(const ring of [[0,0,0,8,8,8,8,0],[0,0,8,0,8,8,0,8]]){
    const packet=bake({row:0,rings:[ring],height:7,base:3,low:1,floors:2,roof:true})
    const {positions:p,normals:n,colors:c,indices:idx}=packet
    assert.ok(idx.length>p.length/3,'indexed quads share vertices')
    let doors=0,roofTris=0
    for(let t=0;t<idx.length;t+=3){
      const a=idx[t]*3,b=idx[t+1]*3,d=idx[t+2]*3
      // Roof faces sit at or above base + height and must point upward (+Y).
      if(p[a+1]>=10-1e-6&&p[b+1]>=10-1e-6&&p[d+1]>=10-1e-6){
        roofTris++
        assert.ok(n[a+1]>0,'hip roof normal must point upward')
      }
      // Select dark brown door triangles by linear red component (2 per door).
      if(Math.abs(c[a]-.0953)>.001) continue
      doors++
      const cx=(p[a]+p[b]+p[d])/3,cz=(p[a+2]+p[b+2]+p[d+2])/3
      assert.ok(n[a]*(cx-4)+n[a+2]*(cz-4)>0,'door normal must point outward')
      assert.ok(Math.min(p[a+1],p[b+1],p[d+1])<1)
    }
    assert.equal(doors,8)
    assert.ok(roofTris>=6)
  }
})

test('worker computeNormals matches BufferGeometry.computeVertexNormals for indexed and non-indexed meshes',()=>{
  const positions=new Float32Array([0,0,0, 1,0,0, 1,2,1, 0,1,1])
  const indices=new Uint16Array([0,1,2, 0,2,3])
  for(const idx of [undefined,indices]){
    const pos=idx?positions:new Float32Array([0,0,0, 1,0,0, 1,2,1, 0,0,0, 1,2,1, 0,1,1])
    const geo=new BufferGeometry()
    geo.setAttribute('position',new BufferAttribute(pos,3))
    if(idx) geo.setIndex(new BufferAttribute(idx,1))
    geo.computeVertexNormals()
    const expected=geo.getAttribute('normal').array
    const actual=computeNormals(pos,idx)
    assert.equal(actual.length,expected.length)
    for(let i=0;i<actual.length;i++) assert.ok(Math.abs(actual[i]-expected[i])<1e-5)
  }
})
