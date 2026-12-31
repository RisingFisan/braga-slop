import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {Batch} from '../shared/render/geometry.js'
import {Finish} from '../sites/finishes.mjs'
import {landmarkMesh} from '../sites/masonry.mjs'
import {sanctuaryChapel} from '../sites/sanctuaryChapel.mjs'
import {computeNormals} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

// Two independent placement frames in one worker batch, at the scale of
// the staircase and garden. Neither position is a claim about a real site.
const sites=[
  {x:3843.448,z:-512.172,angle:1.442,base:179.12,radius:3.7},
  {x:3954.573,z:-488.202,angle:-.126,base:216.6,radius:4.9}
]
function packed(){
  const b=new Batch(),blocks=[]
  for(const site of sites){
    const first=b.index.length
    sanctuaryChapel(b,blocks,site)
    assert.ok((b.index.length-first)/3<3500)
    assert.deepEqual(b.xyz(1,2,3),[1,2,3])
  }
  const mesh=landmarkMesh(b,blocks)
  mesh.positions=Float32Array.from(mesh.positions)
  mesh.indices=Uint32Array.from(mesh.indices)
  mesh.normals=computeNormals(mesh.positions,mesh.indices)
  return mesh
}

test('the first hits on both chapels distinguish grille, glazing, pediment, roof, plaster and rear timber',()=>{
  const mesh=packed()
  for(const site of sites){
    const ray=landmarkRay(mesh,site,site.base),r=site.radius
    const front=(u,y,tag,side=1)=>{
      const hit=ray.hit(u*r,y*r,side*1.3*r,0,0,-side)
      assert.equal(hit?.finish,tag,[site.radius,u,y,side].join(','))
      return side*hit.z/r
    }
    const glass=front(.028,.45,Finish.glass)
    assert.ok(front(0,.45,Finish.metal)>glass)
    assert.ok(front(.03,.623,Finish.metal)>glass)
    assert.ok(front(.19,.67,Finish.carved)>glass)
    assert.ok(front(0,1.135,Finish.carved)>glass)
    assert.ok(front(.28,.6,Finish.plaster)<glass)
    front(.42,.825,Finish.ashlar)
    assert.ok(front(0,2.1,Finish.carved)>front(0,2.7,Finish.carved))
    front(0,3.1,Finish.carved)
    front(.07,.6,Finish.timber,-1)
    assert.ok(front(0,1.31,Finish.metal,-1)>front(.043,1.3,Finish.glass,-1))
  }
})

test('the whole textured chapel survives packing and rebuilding without collapsed triangles',()=>{
  const mesh=packed(),{positions:p,indices,colors,masonry,normals}=mesh
  assert.deepEqual(packed(),mesh)
  assert.equal(p.length,colors.length)
  assert.equal(masonry.length*3,p.length)
  assert.ok(p.every(Number.isFinite)&&colors.every(Number.isFinite)&&normals.every(Number.isFinite))
  assert.ok(!masonry.includes(Finish.plain))
  const a=new Vector3(),b=new Vector3(),c=new Vector3()
  for(let i=0;i<indices.length;i+=3){
    a.fromArray(p,indices[i]*3)
    b.fromArray(p,indices[i+1]*3).sub(a)
    c.fromArray(p,indices[i+2]*3).sub(a)
    assert.ok(b.cross(c).lengthSq()>0,'collapsed triangle '+i/3)
  }
  for(const tag of new Set(masonry)){
    const uv=landmarkUVScale(mesh,finish=>finish===tag)
    assert.ok(uv.edges>0&&uv.maxRepeatsPerMetre>.1&&uv.maxRepeatsPerMetre<1,JSON.stringify(uv))
  }
})

test('each solid follows all six edges of the rotated granite footing on its own platform',()=>{
  const mesh=packed(),walls=new Walls(mesh.blocks,.001)
  assert.equal(mesh.blocks.length,sites.length)
  for(const [index,site] of sites.entries()){
    const ring=mesh.blocks[index].rings[0],distance=site.radius*Math.cos(Math.PI/6)
    assert.equal(ring.length,12)
    for(let i=0;i<6;i++){
      const angle=site.angle+i*Math.PI/3
      const at=d=>({x:site.x-d*Math.sin(angle),z:site.z+d*Math.cos(angle)})
      assert.ok(!walls.clear(at(distance-.002))&&walls.clear(at(distance+.002)))
      const ray=landmarkRay(mesh,{...site,angle},site.base)
      const edge=ray.hit(0,.02,distance+.15)
      assert.ok(edge?.finish===Finish.ashlar&&Math.abs(edge.z-distance)<.001)
      const px=ring[2*i],pz=ring[2*i+1]
      let low=Infinity,high=-Infinity
      for(let j=0;j<mesh.positions.length;j+=3){
        const x=mesh.positions[j],z=mesh.positions[j+2]
        if(Math.hypot(x-site.x,z-site.z)>2*site.radius) continue
        const outward=(z-site.z)*Math.cos(angle)-(x-site.x)*Math.sin(angle)
        assert.ok(outward<=distance+.001)
        if(Math.hypot(x-px,z-pz)>.001) continue
        low=Math.min(low,mesh.positions[j+1])
        high=Math.max(high,mesh.positions[j+1])
      }
      assert.ok(low<site.base&&high>site.base)
    }
  }
})
