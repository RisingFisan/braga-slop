import assert from 'node:assert/strict'
import test from 'node:test'
import {cellBaker} from '../dist/cellBaker.js'
import {cell,cellSize,Stream,windowAt} from '../dist/cells.js'
import {grade} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'
import {Finish} from '../sites/finishes.mjs'
import {platformFloor} from '../sites/station.mjs'
import {importCity} from './compiled-city.mjs'
import {edgeSamples,elevationProbe,footingRange} from './landmark-elevation.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const {chunks,metadata:{grid}}=importCity()
const support=elevationProbe(grid,chunks)
const site=world.station.exteriors.find(s=>s.building===267328255)
const c=Math.cos(site.angle),s=Math.sin(site.angle),base=grade(grid,site.x,site.z)
const at=(u,v)=>[site.x+c*u-s*v,site.z+s*u+c*v]
const local=(x,z)=>[(x-site.x)*c+(z-site.z)*s,(z-site.z)*c-(x-site.x)*s]
const source=chunks.get(cell(site.x,site.z).join(',')).buildings.find(b=>b.id===site.building)
const packet=cellBaker(grid)(source),ray=landmarkRay(packet,site,base)
const down=(u,v)=>ray.hit(u,1,v,0,-1,0)

test('all 35 old station thresholds meet the paved landing, including both ends of each sill',()=>{
  function threshold(u,v,du,dv){
    const sill=down(u,v),paving=down(u+du,v+dv)
    assert.equal(sill.finish,Finish.carved)
    assert.equal(paving.finish,Finish.slabs)
    const walk=support(...at(u+du,v+dv))
    assert.ok(Math.abs(walk.y-base-paving.y)<.001&&walk.y>walk.terrain)
    assert.ok(sill.y>paving.y&&sill.y-paving.y<=.111)
  }
  for(const offset of [-.78,0,.78]){
    threshold(-30.15,-.06+offset,-.4,0)
    for(const [left,right,front,n] of [[-30,-12.9,5.12,5],[-12.9,12.4,8.25,7],[12.4,29.86,5.36,5]]){
      for(let i=0;i<n;i++){
        const u=left+(i+.5)*(right-left)/n+offset
        threshold(u,-5.39,0,-.4)
        threshold(u,front+.15,0,.4)
      }
    }
  }
  for(const {rings:[ring]} of packet.walk){
    const fit=footingRange(ring,(x,z)=>({y:grade(grid,x,z)}),base-4.8,base+.15)
    assert.ok(fit.gap<=0&&fit.reveal>0,JSON.stringify(fit))
  }
  // The footway bends close to the descending steps on the car park side.
  for(let u=-33.5;u< -31;u+=.1) for(let v=6;v<9;v+=.1){
    const {paving,outdoor}=support(...at(u,v))
    assert.ok(paving===undefined||outdoor===undefined,'Tread competes with the footway at '+[u,v])
  }
})

test('the stairs, continuous platform, seam and car park return stay walkable after eviction',async()=>{
  const paths=[
    [[-36,-.06],[-30.7,-.06],[-30.7,-7],[30.6,-7],[34,-7]],
    [[-30.7,-.06],[-30.7,6],[-13.65,6],[-13.65,9],[13.2,9],[13.2,6],[30.6,6],[30.6,-7]],
    [[0,-12],[0,-6]],[[0,12.5],[0,9]]
  ]
  const stream=new Stream()
  const load=async key=>{
    const host=chunks.get(key)?.buildings.find(b=>b.row===source.row)
    if(host) return cellBaker(grid)(host)
  }
  const resident=()=>[...stream.resident.values()].find(Boolean)
  await stream.move(...at(-30.7,-.06),load)
  const north=resident()
  await stream.move(site.x+4*cellSize,site.z,load)
  assert.equal(resident(),undefined)
  await stream.move(...at(30.6,-7),load)
  const south=resident()
  assert.notEqual(south,north)
  for(const mesh of [north,south]){
    assert.deepEqual(mesh.positions,packet.positions)
    assert.deepEqual(mesh.masonry,packet.masonry)
    const walls=new Walls(mesh.walk)
    let seams=0
    for(const path of paths) for(const points of [path,[...path].reverse()]){
      for(let i=1;i<points.length;i++){
        const a=at(...points[i-1]),b=at(...points[i])
        const end=walls.move({x:a[0],z:a[1]},b[0]-a[0],b[1]-a[1],false)
        assert.ok(Math.hypot(end.x-b[0],end.z-b[1])<.001)
        let last=support(...a).y
        for(const [x,z] of edgeSamples(a,b,.08)){
          const {y}=support(x,z)
          assert.ok(Math.abs(y-last)<=.161,'Excess rise at '+[x,z])
          last=y
          if(Math.abs(z-2*cellSize)<1e-6){
            seams++
            for(const key of [cell(x,z-.01),cell(x,z+.01)])
              assert.equal(support(x,z,key.join(',')).y,y)
          }
          assert.ok(windowAt(x,z).some(key=>chunks.get(key).buildings.some(b=>b.row===source.row)))
        }
      }
    }
    assert.ok(seams>=4)
  }
  for(const [u,v,du,dv] of [[-31.5,0,-1,0],[31.4,-7,1,0],[0,-9.5,0,-1],[0,10,0,1]]){
    for(let i=0;i<7;i++){
      const a=u+i*.3*du,b=v+i*.3*dv,tread=down(a,b)
      assert.equal(tread.finish,Finish.carved)
      const {terrain,y}=support(...at(a,b))
      assert.ok(Math.abs(y-Math.max(terrain,base+tread.y))<.001)
      // A sloping bank can bury individual lower risers.
      const slope=(x,z)=>base+.04*(x-site.x)-.02*(z-site.z)
      const p=at(a,b),land=slope(...p)
      assert.ok(Math.abs((platformFloor(site,...p,slope)??land)-Math.max(land,base+tread.y))<.001)
    }
  }
})

test('six buffer ends and the full station track face clear terrain, paving and the outermost tread',()=>{
  const tracks=[...chunks.values()].flatMap(t=>t.railway??[]).filter(t=>t[1]<210)
  assert.equal(tracks.filter(t=>!t[5]).length,6)
  const edge=ray.hit(0,-1.1,-15,0,0,1).z
  for(const [x,z,u,v,h,,first,last] of tracks){
    for(let i=0;i<=48;i++) for(const d of [-1.64,-.834,0,.834,1.64]){
      const f=i/48,a=first+(last-first)*f
      const px=x+(u-x)*f+d*Math.cos(a),pz=z+(v-z)*f-d*Math.sin(a)
      assert.ok(Math.abs(support(px,pz).y-h)<.002,'Buried or floating bed at '+[px,pz])
      const [along,across]=local(px,pz)
      if(Math.abs(along)<33.5) assert.ok(across<edge-.22,'Ballast touches platform')
    }
  }
})
