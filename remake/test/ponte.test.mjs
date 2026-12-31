import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {ponte} from '../sites/ponte.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

// Use the original terrain and front edge so this also exercises the
// downhill end without depending on the extent of the compiled grid.
const snapshot=loadWorld(),host=snapshot.byId.get(121590142)
const [ax,az,bx,bz]=host.rings[0].slice(-4)
const site={x:(ax+bx)/2,z:(az+bz)/2,angle:Math.atan2(az-bz,ax-bx)}
const floor=(x,z)=>snapshot.height(x,z)
const mesh=ponte(site,host,floor)

test('São João da Ponte keeps its low slate roof and continuous downhill foundations',()=>{
  const {positions,colors,masonry,indices,blocks}=mesh
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(masonry.length,positions.length/3)
  assert.deepEqual(new Set(masonry),new Set([Finish.plain,Finish.carved,Finish.ashlar,Finish.plaster,
    Finish.timber,Finish.board,Finish.roof,Finish.glass]))
  assert.ok(indices.length>0&&indices.length<8000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
  const y=floor(site.x,site.z)
  const cross=Math.max(...positions.filter((_,i)=>i%3===1))-y
  const rear=Math.max(...positions.filter((_,i)=>i%3===1&&positions[i+1]<host.minZ+4))-y
  // The lower chancel roof fits under the nave's west slope.
  assert.ok(cross>7.5&&cross<8&&rear>6.1&&rear<6.5)
  assert.deepEqual(blocks[0].rings,host.rings)
  // Every corner of the footprint, step and column bases has to reach
  // both above and below grade, even at the low rear corner.
  for(const {rings:[ring]} of blocks) for(let i=0;i<ring.length;i+=2){
    const x=ring[i],z=ring[i+1],heights=[]
    for(let j=0;j<positions.length;j+=3)
      if(Math.hypot(positions[j]-x,positions[j+2]-z)<1e-5) heights.push(positions[j+1])
    assert.ok(Math.min(...heights)<floor(x,z)&&Math.max(...heights)>floor(x,z))
  }
})

test('São João da Ponte keeps timber fields, horizontal rails and glass within the granite portal',()=>{
  const ray=landmarkRay(mesh,site,floor(site.x,site.z))
  for(const sign of [-1,1]){
    const leaf=ray.hit(sign*.397,1.28),jamb=ray.hit(sign*.91,1.2)
    assert.equal(leaf.finish,Finish.timber)
    assert.equal(jamb.finish,Finish.ashlar)
    assert.ok(jamb.z>leaf.z+.1)
    assert.equal(ray(sign*.397,1.479),Finish.board)
    assert.equal(ray(sign*.15,1.35),Finish.plain)
    assert.equal(ray(sign*.272,2.52),Finish.glass)
  }
  assert.equal(ray(8,2.41,-5,-1,0,0),Finish.glass)
  assert.equal(ray(3,1.37),Finish.plaster)
  for(const x of [0,1.5]) assert.equal(ray(x,9,-3,0,-1,0),Finish.roof)
})

test('the closed chapel step and pillars block walking while the chancel setback stays clear',()=>{
  const walls=new Walls(mesh.blocks),c=Math.cos(site.angle),s=Math.sin(site.angle)
  const clear=(u,v)=>walls.clear({x:site.x+u*c-v*s,z:site.z+u*s+v*c})
  assert.ok(!clear(0,1.6)&&clear(0,1.7))
  for(const side of [-1,1]){
    assert.ok(!clear(side*1.69,.8)&&clear(side*1.69,.95))
    assert.ok(!clear(side*3,.3)&&clear(side*3,.45))
  }
  assert.ok(!clear(3,-14)&&clear(3,-17))
  assert.ok(!clear(-3,-17)&&clear(-3,-21))
  const ring=host.rings[0]
  const shifted={rings:[[...ring.slice(4),...ring.slice(0,4)]]}
  const rebuilt=ponte(site,shifted,floor)
  assert.deepEqual(rebuilt.positions,mesh.positions)
  assert.deepEqual(rebuilt.masonry,mesh.masonry)
})
