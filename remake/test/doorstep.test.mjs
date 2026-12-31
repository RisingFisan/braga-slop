import test from 'node:test'
import assert from 'node:assert/strict'
import {cellBaker} from '../dist/cellBaker.js'
import {grade,sampleGrid} from '../dist/terrain.js'
import {world} from '../dist/world.js'
import {Walls,radius} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import {importCity} from './compiled-city.mjs'
import {edgeSamples,elevationProbe,footingRange} from './landmark-elevation.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const {chunks,metadata:{grid}}=importCity()
const doors=[
  [world.biscainhos,2,0,1.595],[world.convertidas,3,-6.226,1.303],
  [world.diogo,7,0,1.66],...world.sete.map(site=>[site,1,0,.68])
]
const hosts=new Map()
for(const tile of chunks.values()) for(const row of tile.buildings)
  if(doors.some(([s])=>s.building===row.id)) hosts.set(row.id,row)

function checkStep(site,block,centre,half,mesh,base,support){
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const local=(x,z)=>[(x-site.x)*c+(z-site.z)*s,(z-site.z)*c-(x-site.x)*s]
  const point=(u,v)=>[site.x+c*u-s*v,site.z+s*u+c*v]
  const ring=mesh.walk[block].rings[0],ray=landmarkRay(mesh,site,base)
  const corners=[]
  for(let i=0;i<ring.length;i+=2) corners.push(local(ring[i],ring[i+1]))
  const toe=Math.max(...corners.map(p=>p[1]))
  const finish=world.sete.includes(site)?Finish.ashlar:Finish.carved
  const top=ray.hit(centre,1,toe-.025,0,-1,0)
  assert.equal(top?.finish,finish)
  const riser=ray.hit(centre,top.y-.025,toe+.1)
  const bottom=Math.min(...[riser.face.a,riser.face.b,riser.face.c].map(i=>mesh.positions[3*i+1]))
  const fit=footingRange(ring,support,bottom,base+top.y,.04)
  assert.ok(fit.gap<0&&fit.reveal>.025,JSON.stringify({id:site.building,fit}))
  const outside=Math.max(...corners.map(([u])=>Math.abs(u-centre)))
  let reveal=Infinity
  // Use the exposed face, including both chamfers on the water houses.
  for(let j=0;j<corners.length;j++){
    const a=corners[j],b=corners[(j+1)%corners.length]
    if(Math.min(a[1],b[1])<toe-.2) continue
    for(const [x,z] of edgeSamples(point(...a),point(...b),.06)){
      const [u,v]=local(x,z),h=support(x,z).y-base
      reveal=Math.min(reveal,top.y-h)
      // Avoid firing exactly along the side of a packed Float32 face.
      if(Math.abs(u-centre)>outside-.01) continue
      const face=ray.hit(u,h+.025,v+.12)
      assert.equal(face?.finish,finish)
      assert.ok(Math.abs(face.z-v)<.001)
      const tread=ray.hit(u,1,v-.025,0,-1,0)
      assert.ok(Math.abs(tread.y-top.y)<.001)
    }
  }
  // The high end still has a visible riser, without adding a second step.
  assert.ok(reveal>.065&&reveal<.21,JSON.stringify({id:site.building,reveal}))
  const walls=new Walls(mesh.walk)
  for(const u of [centre-half+.06,centre,centre+half-.06]){
    const [x,z]=point(u,toe+1),[X,Z]=point(u,toe-.2)
    assert.ok(walls.clear({x,z}))
    const stop=walls.move({x,z},X-x,Z-z,false)
    assert.ok(Math.abs(local(stop.x,stop.z)[1]-toe-radius)<.001)
    const back=walls.move(stop,x-stop.x,z-stop.z)
    assert.ok(Math.hypot(back.x-x,back.z-z)<.001)
  }
}

test('Biscainhos exposes timber leaves, plaster, glass, sash rails and ironwork from the street',()=>{
  const site=world.biscainhos,mesh=cellBaker(grid)(hosts.get(site.building))
  const ray=landmarkRay(mesh,site,grade(grid,site.x,site.z))
  assert.equal(ray(.48,1),Finish.timber)
  assert.equal(ray(2,2),Finish.plaster)
  assert.equal(ray(4.3,2.2),Finish.glass)
  assert.equal(ray(4.3,1.94),Finish.board)
  assert.equal(ray(0,5.75),Finish.metal)
  assert.equal(ray(0,9.93),Finish.glass)
})

for(const [name,terrain] of [['district',grid],['crossfall',sampleGrid((x,z)=>.054*x-.021*z)]]){
  test('Closed doorsteps clear the final walking triangles across their full width on '+name,()=>{
    const support=elevationProbe(terrain,chunks),bake=cellBaker(terrain)
    for(const [site,block,centre,half] of doors){
      const source=hosts.get(site.building),mesh=bake(source),base=grade(terrain,site.x,site.z)
      checkStep(site,block,centre,half,mesh,base,support)
      const reload=cellBaker(terrain)(source)
      assert.deepEqual(reload.positions,mesh.positions)
      assert.deepEqual(reload.walk,mesh.walk)
    }
  })
}

test('Diogo de Sousa has continuous footings below the downhill facing and gallery returns',()=>{
  const site=world.diogo,mesh=cellBaker(grid)(hosts.get(site.building))
  const base=grade(grid,site.x,site.z),ray=landmarkRay(mesh,site,base)
  const support=elevationProbe(grid,chunks),c=Math.cos(site.angle),s=Math.sin(site.angle)
  for(const [index,front,finish] of [[1,.651,Finish.carved],[4,1.532,Finish.ashlar]]){
    const ring=mesh.walk[index].rings[0]
    const face=ray.hit(13,1,front+.05)
    assert.equal(face.finish,finish)
    const bottom=Math.min(...[face.face.a,face.face.b,face.face.c].map(i=>mesh.positions[3*i+1]))
    const fit=footingRange(ring,support,bottom,base+3.94)
    assert.ok(fit.gap<0,JSON.stringify(fit))
    for(let u=9;u<15.5;u+=.1){
      const h=support(site.x+c*u-s*front,site.z+s*u+c*front).y-base
      const stone=ray.hit(u,h+.025,front+.05)
      assert.ok(Math.abs(stone.z-front)<.001)
      assert.equal(stone.finish,finish)
    }
  }
  const ring=mesh.walk[0].rings[0]
  for(let i=0;i<ring.length;i+=2){
    const j=(i+2)%ring.length,dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1],len=Math.hypot(dx,dz)
    const du=(dz*c-dx*s)/len,dv=(-dx*c-dz*s)/len
    for(const [x,z] of edgeSamples([ring[i],ring[i+1]],[ring[j],ring[j+1]],.3)){
      const h=support(x,z).y-base
      if(h>=0) continue
      const u=(x-site.x)*c+(z-site.z)*s,v=(z-site.z)*c-(x-site.x)*s
      if(Math.hypot(x-ring[i],z-ring[i+1])<.01||Math.hypot(x-ring[j],z-ring[j+1])<.01) continue
      const wall=ray.hit(u+du*.03,h+.02,v+dv*.03,-du,0,-dv)
      assert.ok(Math.abs(wall?.distance-.03)<.001)
    }
  }
})
