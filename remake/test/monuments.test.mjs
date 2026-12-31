import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {computeNormals} from '../dist/terrain.js'
import {Walls,radius} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import {monuments} from '../sites/monuments.mjs'
import {edgeSamples,footingRange} from './landmark-elevation.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

import {world} from '../dist/world.js'
const snapshot=loadWorld(),ground=(x,z)=>snapshot.height(x,z)
const sites=world.monuments

function scene(site,floor=ground){
  const {x,z,angle}=site,c=Math.cos(angle),s=Math.sin(angle)
  const point=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v})
  const host=snapshot.byId.get(site.building),mesh=monuments(site,host,floor)
  const ray=landmarkRay(mesh,site,floor(x,z))
  return {mesh,host,ray,point,walls:new Walls(mesh.blocks)}
}

for(const site of sites) test(site.id+' retains finite geometry and metre-scale finishes after packing',()=>{
  const {mesh}=scene(site)
  const {positions:p,colors,masonry,indices:f}=mesh
  assert.ok(p.length===colors.length&&p.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array&&masonry.length===p.length/3)
  assert.ok(!masonry.includes(Finish.plain))
  assert.ok(f.length>0&&f.length<40000*3&&f.every(i=>Number.isSafeInteger(i)&&i>=0&&i<masonry.length))
  const positions=Float32Array.from(p),indices=Uint32Array.from(f)
  const normals=mesh.normals??computeNormals(positions,indices)
  assert.ok(normals.every(Number.isFinite))
  // Collapsed dome poles give NaN. Conical turret roofs must reduce
  // their tile repeats as the radius tapers towards the finial.
  const scale=landmarkUVScale({...mesh,positions,indices,normals},()=>true)
  assert.ok(scale.edges===f.length&&scale.maxRepeatsPerMetre<1.05,JSON.stringify(scale))
  assert.deepEqual(scene(site).mesh.blocks,mesh.blocks)
})

const doors={
  victor:[.6,.895,1.549],frutuoso:[-11.55,10.595,1.549],
  tibaes:[.6,1.7305,12.184],falperra:[.6,.895,1.549],chica:[2,19.475,1.995]
}

for(const site of sites.slice(0,5)) test(site.id+' grounds its closed entrance and blocks the projecting sill',()=>{
  const [u,v,half]=doors[site.id]
  const centre=site.id==='chica'?2.5:u-.6
  for(const floor of [ground,(x,z)=>28+.094*(x-site.x)-.071*(z-site.z)]){
    const {mesh,point,walls,ray}=scene(site,floor)
    const start=point(u,v+5),end=point(u,v-1)
    const stop=walls.move(start,end.x-start.x,end.z-start.z)
    assert.ok(Math.abs(Math.hypot(stop.x-end.x,stop.z-end.z)-1-radius)<.002)
    assert.ok(walls.clear(point(u,v+.4))&&!walls.clear(point(u,v+.3)))
    const block=mesh.blocks.find(({rings:[r]})=>{
      const p=point(centre+half,v)
      return r.length===8&&Math.hypot(p.x-r[4],p.z-r[5])<.003
    })
    assert.ok(block,'Missing sill')
    const ring=block.rings[0],ys=[]
    const {positions:p}=mesh
    for(let i=0;i<p.length;i+=3)
      if(Math.hypot(p[i]-ring[4],p[i+2]-ring[5])<.0001) ys.push(p[i+1])
    const bottom=Math.min(...ys),top=Math.max(...ys)
    const fit=footingRange(ring,(x,z)=>({y:floor(x,z)}),bottom,top)
    assert.ok(fit.gap<-.2,JSON.stringify(fit))
    // At Tibães the long stair spans a hillside. Check the door width
    // independently of the two ends of the first tread.
    for(const dx of [-1,0,1]){
      const p=point(centre+dx,v)
      assert.ok(top>floor(p.x,p.z)+.01)
    }
    const local=top-floor(site.x,site.z)
    const sill=ray.hit(u,local-.04,v+2)
    assert.ok(Math.abs(sill.z-v)<.002&&[Finish.carved,Finish.ashlar].includes(sill.finish))
    assert.equal(ray(u,local+1.4,v+2),Finish.timber)
  }
})

test('São Victor and Falperra have glazed oculi and roofed rear wings with matching collision',()=>{
  for(const [id,x,z,y] of [['victor',8,-35,10.85],['falperra',-8,-18,7.45]]){
    const {point,walls,ray}=scene(sites.find(s=>s.id===id))
    assert.equal(ray(.35,y,4),Finish.glass)
    assert.equal(ray(x,25,z,0,-1,0),Finish.roof)
    assert.ok(!walls.clear(point(x,z)))
  }
})

test('São Victor seats both side doors independently on a falling cross street',()=>{
  const site=sites[0],v=-15.073532
  const floor=(x,z)=>6-.22*((x-site.x)*Math.cos(site.angle)+(z-site.z)*Math.sin(site.angle))
  const {point,walls,ray}=scene(site,floor)
  for(const s of [-1,1]){
    const u=s*8.544,p=point(u,v),y=floor(p.x,p.z)-6
    const hit=ray.hit(u+s*2,y+.09,v+.46,-s,0,0)
    assert.ok(Math.abs(hit.x-u)<.001&&hit.finish===Finish.carved)
    assert.equal(ray(u+s*2,y+1.3,v+.46,-s,0,0),Finish.timber)
    assert.ok(!walls.clear(point(u+s*.3,v))&&walls.clear(point(u+s*.4,v)))
  }
})

test('São Frutuoso retains four arms, a slit window and its higher neighbouring bell tower',()=>{
  const {point,walls,ray}=scene(sites[1])
  for(const [x,z] of [[0,5],[0,-5],[5,0],[-5,0]]) assert.ok(!walls.clear(point(x,z)))
  assert.equal(ray(0,3.2,12),Finish.glass)
  assert.equal(ray(1.7,3.2,12),Finish.carved)
  assert.equal(ray(1,18,0,0,-1,0),Finish.roof)
  assert.ok(ray.hit(-18.35,30,7.85,0,-1,0).y>22)
  for(const p of snapshot.points.query(sites[1].x,sites[1].z,24)) if(p.kind===0) assert.ok(walls.clear(p))
})

test('São Frutuoso blind arches have stone up to both jambs and the crown on all three exposed arms',()=>{
  const {ray}=scene(sites.find(s=>s.id==='frutuoso'))
  for(const [c,s] of [[1,0],[-1,0],[0,-1]]){
    const face=(x,y)=>ray.hit(x*c-7*s,y,x*s+7*c,s,0,-c)
    assert.equal(face(0,3).finish,Finish.glass)
    for(const x of [-1.678,0,1.678]) for(const [dx,y] of [[-.58,3],[.58,3],[0,4.65]]){
      const hit=face(x+dx,y)
      assert.equal(hit.finish,Finish.carved)
      assert.ok(Math.abs(hit.distance-.789)<.001)
    }
  }
})

test('Falperra keeps both tower lights clear of the gable and seats the pinnacles on stone',()=>{
  const {ray}=scene(sites.find(s=>s.id==='falperra'),()=>0)
  for(const s of [-1,1]){
    const tower=s*14.639*.373
    for(const dx of [-.32,.32]){
      for(const y of [10.44,10.96,11.21]) assert.equal(ray(tower+dx,y),Finish.glass)
      assert.equal(ray(s*3.2+dx,5.57),Finish.glass)
      assert.equal(ray(s*3.2+dx,4.28),Finish.glass)
    }
    // The old pediment beam pierced the plaster beside the outer jamb.
    assert.equal(ray(s*5,7.99),Finish.plaster)
    assert.equal(ray(s*3.2,7.75),Finish.carved)
    for(const y of [12.18,12.24,12.37,12.51,12.54,12.6]){
      const hit=ray.hit(tower,y)
      assert.ok(hit.z>.68&&[Finish.carved,Finish.plaster].includes(hit.finish))
    }
  }
})

test('Tibães leaves all four mapped cloisters open through the pitched roof',()=>{
  const {point,host,mesh,walls,ray}=scene(sites[2])
  assert.deepEqual(mesh.blocks[0].rings,host.rings)
  for(const [u,v] of [[6,-20],[40,-55],[5,-60],[1,-80]]){
    assert.ok(walls.clear(point(u,v)))
    assert.equal(ray(u,40,v,0,-1,0),undefined)
  }
  for(const [u,v] of [[-7,-31],[60,-21],[21,-8]]){
    assert.ok(!walls.clear(point(u,v)))
    assert.equal(ray(u,40,v,0,-1,0),Finish.roof)
  }
  assert.equal(ray(45.7,1.5,4),Finish.timber)
})

test('Dona Chica has four separate conical roofs, seated round turrets and upper glazing',()=>{
  const {point,mesh,walls,ray}=scene(sites[4])
  assert.equal(ray(1.5,7.6,25),Finish.metal)
  assert.equal(ray(1.72,7.3,25),Finish.glass)
  for(const [i,[u,v,h]] of [[-6.64,11.5,17.766],[10.23,4.81,15.817],[-9.04,-9.83,19.372],[3.1,-13.21,21.227]].entries()){
    assert.ok(!walls.clear(point(u,v)))
    const finial=ray.hit(u,35,v,0,-1,0)
    assert.ok(finial.y>h+7&&finial.finish===Finish.carved)
    assert.equal(ray(u+1,35,v,0,-1,0),Finish.roof)
    const ring=mesh.blocks[i+3].rings[0]
    assert.equal(ring.length,64)
  }
})

test('Dona Chica keeps both lights in each wall bay clear of the projecting turrets',()=>{
  const {ray}=scene(sites.find(s=>s.id==='chica'),()=>0)
  for(const [c,s,bays] of [[1,0,[-3.13,7.65]],[0,1,[-4.65,-.85,2.95,6.75,10.55]],
    [-1,0,[-8.66,3.2,7.15]],[0,-1,[-11.12,1.04,4.67,8.3,11.93]]]){
    for(const x of bays) for(const dx of [-.61,.61]) for(const y of [2.16,8.71]){
      const u=x+dx,hit=ray.hit(u*c-22*s,y,u*s+22*c,s,0,-c)
      assert.equal(hit.finish,Finish.glass,[c,s,x,dx,y].join(','))
      assert.ok(Math.abs(hit.distance-(22-(s?10.36:13.8)-.018))<.004)
    }
  }
  for(const y of [2.16,8.71]) assert.equal(ray(-7.98,y,20),Finish.plaster)
  // No side-facing frame should emerge through the wall behind a turret.
  for(const x of [-.87,7.07]) assert.equal(ray(x,8.1,-19,0,0,1),Finish.plaster)
  // The short eastern turret meets the hip across the rear light.
  // Its three outward openings still have room for a full arch.
  assert.equal(ray(10.47,13.95,.5,0,0,1),Finish.plaster)
  for(const k of [5,6,7]){
    const c=Math.cos(k*Math.PI/4),s=Math.sin(k*Math.PI/4)
    assert.equal(ray(10.23-5*s+.34*c,12.41,4.81+5*c+.34*s,s,0,-c),Finish.glass)
  }
})

test('Mamoa de Lamas fits inside the circular snapshot footpath and exposes the burial passage',()=>{
  const {point,walls,ray}=scene(sites[5])
  const path=snapshot.roads.find(r=>r.kind===8&&r.p[0]===-550.3&&r.p[1]===5180.4&&r.p.length>20)
  for(let i=2;i<path.p.length;i+=2)
    for(const [x,z] of edgeSamples(path.p.slice(i-2,i),path.p.slice(i,i+2))) assert.ok(walls.clear({x,z}))
  assert.ok(!walls.clear(point(-1.05,1.4)))
  assert.equal(ray(-1.05,8,1.4,0,-1,0),Finish.grass)
  assert.equal(ray(-1.05,1.8,9),Finish.rock)
  assert.equal(ray(-1.05,.08,9),Finish.earth)
  assert.equal(ray(-1.05,1,9),Finish.rock)
})
