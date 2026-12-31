import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Batch} from '../../src/render/geometry.js'
import {longuinhos} from '../sites/longuinhos.mjs'
import {landmarkMesh} from '../sites/masonry.mjs'
import {Finish} from '../sites/finishes.mjs'
import {computeNormals} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

// Arbitrary terrace frame far from the origin to exercise Float32 packing.
const site={x:3964.59,z:-509.1,base:216.6,angle:-.1492}
function packed(){
  const b=new Batch(),blocks=[]
  longuinhos(b,blocks,site)
  assert.deepEqual(b.xyz(1,2,3),[1,2,3])
  const mesh=landmarkMesh(b,blocks)
  mesh.positions=Float32Array.from(mesh.positions)
  mesh.indices=Uint32Array.from(mesh.indices)
  mesh.normals=computeNormals(mesh.positions,mesh.indices)
  return mesh
}
const mesh=packed(),ray=landmarkRay(mesh,site,site.base)
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' vs '+b)

test('São Longuinhos keeps the six-metre silhouette and stone and iron finishes on reload',()=>{
  assert.deepEqual(mesh,packed())
  const {positions:p,indices,colors,masonry,normals}=mesh
  assert.ok(indices.length/3<5000&&p.length/3<6500)
  assert.equal(p.length,colors.length)
  assert.equal(p.length,3*masonry.length)
  assert.ok(p.every(Number.isFinite)&&colors.every(Number.isFinite)&&normals.every(Number.isFinite))
  assert.deepEqual(new Set(masonry),new Set([Finish.carved,Finish.ashlar,Finish.metal]))
  let high=-Infinity
  for(let i=1;i<p.length;i+=3) high=Math.max(high,p[i])
  near(high-site.base,6)
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3()
  for(let i=0;i<indices.length;i+=3){
    const u=3*indices[i],v=3*indices[i+1],w=3*indices[i+2]
    a.fromArray(p,u)
    b.fromArray(p,v).sub(a)
    c.fromArray(p,w).sub(a)
    b.cross(c)
    const facing=b.dot(n.fromArray(normals,u))+b.dot(n.fromArray(normals,v))+b.dot(n.fromArray(normals,w))
    assert.ok(facing>0,'collapsed or inverted triangle '+i/3)
  }
  for(const tag of new Set(masonry)){
    const uv=landmarkUVScale(mesh,finish=>finish===tag)
    assert.ok(uv.edges>0&&uv.maxRepeatsPerMetre>.22&&uv.maxRepeatsPerMetre<1.05,JSON.stringify(uv))
  }
})

test('the rider faces forward with a left shield, right lance, iron bridle and one lifted foreleg',()=>{
  const face=ray.hit(-.012,5.47,.5),brow=ray.hit(0,4.984,2)
  assert.ok(face?.finish===Finish.carved&&face.z>.081)
  assert.ok(brow?.finish===Finish.carved&&brow.z>1.1)
  assert.equal(ray(0,4.651,2),Finish.metal)
  const shield=ray.hit(1,5.06,.06,-1,0,0)
  assert.ok(shield?.finish===Finish.carved&&shield.x>.45)
  for(const [h,z] of [[5.674,-.525],[4.23,1.515]]){
    const lance=ray.hit(-1,h,z,1,0,0)
    assert.ok(lance?.finish===Finish.metal&&lance.x<-.3)
  }
  const rock=ray.hit(.175,3.257,.61,0,-1,0),raised=ray.hit(.175,3.257,.61,0,1,0)
  assert.ok(raised.y-rock.y>.2&&raised.y-rock.y<.24)
  for(const [side,z] of [[1,-.636],[-1,-.347],[-1,.578]]){
    const hoof=ray.hit(side,rock.y+.011,z,-side,0,0)
    assert.ok(hoof?.finish===Finish.carved&&side*hoof.x>.236)
  }
})

test('the dressed oval and its low relief stay inside a single grounded walk block with a clear circuit',()=>{
  assert.equal(mesh.blocks.length,1)
  const {positions:p}=mesh,solid=new Walls(mesh.blocks,.0005),walk=new Walls(mesh.blocks)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const at=(u,v)=>({x:site.x+u*c-v*s,z:site.z+u*s+v*c})
  for(let i=0;i<p.length;i+=3) if(p[i+1]>=site.base&&p[i+1]<site.base+1.8){
    assert.ok(!solid.clear({x:p[i],z:p[i+2]}),'unblocked pedestal vertex '+i/3)
  }
  for(const sign of [-1,1]){
    near(sign*ray.hit(sign*2,.05,0,-sign,0,0).x,.975)
    near(sign*ray.hit(0,.05,sign*2,0,0,-sign).z,1.6)
    assert.ok(!solid.clear(at(sign*.973,0))&&solid.clear(at(sign*.977,0)))
    assert.ok(!solid.clear(at(0,sign*1.598))&&solid.clear(at(0,sign*1.602)))
  }
  const circle=i=>at(2.15*Math.sin(i*Math.PI/12),2.15*Math.cos(i*Math.PI/12))
  for(let i=0;i<24;i++){
    const a=circle(i),b=circle(i+1),to=walk.move(a,b.x-a.x,b.z-a.z,false)
    near(to.x,b.x)
    near(to.z,b.z)
  }
})
