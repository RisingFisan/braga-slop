import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {blcs} from '../sites/blcs.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const snapshot=loadWorld(),host=snapshot.byId.get(121590158),ring=host.rings[0]
const [ax,az,bx,bz]=ring.slice(14,18)
const site={x:(ax+bx)/2,z:(az+bz)/2,angle:Math.atan2(az-bz,ax-bx)}
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const point=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})
const floor=(x,z)=>snapshot.height(x,z)
const mesh=blcs(site,host,floor)

test('BLCS keeps the original roof outline and nine projecting sunshades',()=>{
  const {positions:p,colors,indices,masonry,blocks}=mesh
  assert.deepEqual(blocks[0].rings,host.rings)
  assert.equal(p.length,colors.length)
  assert.ok(p.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(masonry.length,p.length/3)
  assert.deepEqual(new Set(masonry),new Set([Finish.plain,Finish.carved,Finish.ashlar,Finish.plaster,Finish.glass,Finish.earth]))
  assert.ok(indices.length>0&&indices.length<6000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<p.length/3))
  let roof=0,area=0
  const y=floor(site.x,site.z),blades=new Set()
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)
    area+=(ring[j]*ring[i+1]-ring[i]*ring[j+1])/2
  for(let i=0;i<indices.length;i+=3){
    const tri=indices.slice(i,i+3).map(n=>n*3)
    if(tri.every(j=>p[j+1]===y+12.09)){
      const [a,b,c]=tri
      assert.equal(masonry[a/3],Finish.carved)
      roof+=((p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]))/2
    }
    // Each blade has a broad, vertical leading edge ahead of the glass.
    if(tri.every(j=>Math.abs((p[j+2]-site.z)*c-(p[j]-site.x)*s-1.32)<.001)){
      assert.equal(masonry[tri[0]/3],Finish.carved)
      blades.add(Math.min(...tri.map(j=>p[j+1])))
    }
  }
  assert.ok(Math.abs(roof-Math.abs(area))<.001)
  assert.equal(blades.size,9)
})

test('BLCS keeps the glazed lobby and reading room visible between the concrete blades',()=>{
  const ray=landmarkRay(mesh,site,floor(site.x,site.z))
  assert.equal(ray(-13,1.67),Finish.glass)
  assert.equal(ray(.9,1.65),Finish.glass)
  assert.equal(ray(.4,1.26),Finish.plain)
  assert.equal(ray(9,1.67),Finish.plaster)
  assert.equal(ray(-4.7,4.7),Finish.glass)
  assert.equal(ray(-4.7,4.04,.89,0,1,0),Finish.carved)
  assert.equal(ray(-4.8,1.7,1.48,0,1,0),Finish.carved)
  assert.equal(ray(8.2,1.7,.85,0,1,0),Finish.plaster)
  assert.equal(ray(-19.91,5,-2.62,0,-1,0),Finish.earth)
})

test('BLCS blocks the sill, columns and Roman stones but leaves the São Paulo footway clear',()=>{
  const walls=new Walls(mesh.blocks)
  assert.ok(!walls.clear(point(0,-35)))
  assert.ok(!walls.clear(point(9,-8)))
  assert.ok(walls.clear(point(9,-20)))
  for(const u of [-9.771,-4.195,.293,5.136]){
    assert.ok(!walls.clear(point(u,1)))
    assert.ok(walls.clear(point(u,1.1)))
  }
  assert.ok(!walls.clear(point(10,.78)))
  assert.ok(walls.clear(point(10,.85)))
  assert.ok(new Walls([host]).clear({x:-258.48,z:239.49}))
  assert.ok(!walls.clear({x:-258.48,z:239.49}))
  assert.ok(!walls.clear({x:-259.11,z:240.27}))
  assert.ok(walls.clear({x:-259.27,z:240.46}))
  // Snapshot footway around the rounded west corner and under the cantilever.
  const path=[[-263.1,239.5],[-261.8,243.1],[-259.3,244.5],[-253.7,241.4],[-252.6,240.8],[-227.8,224.8]]
  for(const way of [path,path.toReversed()]) for(let i=1;i<way.length;i++){
    const [x,z]=way[i-1],[u,v]=way[i]
    const end=walls.move({x,z},u-x,v-z,false)
    assert.ok(Math.hypot(end.x-u,end.z-v)<.001)
  }
})

test('BLCS follows its site after a ring reorder and seats the ruins on their own grade',()=>{
  const local=[]
  for(let i=0;i<ring.length;i+=2){
    const x=ring[i]-site.x,z=ring[i+1]-site.z
    local.unshift([x*c+z*s,z*c-x*s])
  }
  const source={rings:[[...local.slice(3),...local.slice(0,3)].flat()]}
  const changed=blcs({x:0,z:0,angle:0},source,x=>x<-18?2:5)
  const walls=new Walls(changed.blocks)
  assert.ok(!walls.clear({x:-19.37,z:-2.6}))
  assert.ok(walls.clear({x:0,z:1.1}))
  assert.ok(!walls.clear({x:0,z:1}))
  const p=changed.positions
  assert.ok(p.some((x,i)=>i%3===0&&x<-18&&p[i+2]<0&&p[i+1]<3&&changed.masonry[i/3]===Finish.ashlar))
})
