import test from 'node:test'
import assert from 'node:assert/strict'
import {columns,grade,north,step,west} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import {districtSamples,readSurvey} from '../compiler/terrainSurvey.mjs'
import {fitSameiro} from '../compiler/sameiroGrade.mjs'
import {sameiroFloor,sameiroSteps,sameiroKeys,point,sections} from '../sites/sameiroSteps.mjs'
import {landmarkRay} from './landmark-ray.mjs'
import {edgeSamples} from './landmark-elevation.mjs'

const reference=districtSamples(readSurvey()),grid=reference.slice(),fixed=new Uint8Array(grid.length)
// Mirror a previously fitted road strip, including a small crossfall.
const locked=new Map()
for(let z=855;z<=882;z+=step) for(let x=4398;x<=4416;x+=step){
  const u=(x-4406.48778)*.98191365+(z-869.56632)*.18932929
  const v=(z-869.56632)*.98191365-(x-4406.48778)*.18932929
  if(Math.abs(u)>3.7) continue
  const k=(z-north)/step*columns+(x-west)/step
  fixed[k]=1
  grid[k]=347.893-.038675*v+.012*u
  locked.set(k,grid[k])
}
fitSameiro(null,reference,grid,fixed)
const terrain=(x,z)=>grade(grid,x,z)
const site={x:4406.48778,z:869.56632,angle:Math.asin(.178)}
const meshes=sameiroKeys.map(k=>sameiroSteps(k,terrain))
const rays=meshes.map(mesh=>landmarkRay(mesh,site,0))
const walls=new Walls(meshes.flatMap(m=>m.blocks))

test('Sameiro flights climb the measured profile and clear the MDT through every landing',()=>{
  assert.equal(sections.filter(r=>r.n>1).length,25)
  for(const [s,width] of [[-74.201,6],[177.999,3]]) for(let t=-width;t<=width;t+=.1){
    const [x,z]=point(s,t)
    assert.ok(sameiroFloor(x,z)-terrain(x,z)<.18)
  }
  for(const {a,b,y,h,n,left,right,owner} of sections){
    for(const t of [left+1.1,0,right-1.1]){
      for(const [x,z] of edgeSamples(point(a+.0001,t),point(b-.0001,t),.08)){
        const height=sameiroFloor(x,z)
        assert.ok(height-terrain(x,z)>.03,JSON.stringify({x,z,height,ground:terrain(x,z)}))
        assert.ok(walls.clear({x,z}))
      }
    }
    for(let i=0;i<(n||1);i++){
      const s=a+(b-a)*(i+.5)/(n||1),expected=n?y+(h-y)*(i+1)/n:(y+h)/2
      const hit=rays[owner].hit(s,expected+2,0,0,-1,0)
      assert.ok(Math.abs(hit?.y-expected)<.001,'Missing tread at '+s)
      assert.equal(hit.finish,n?Finish.carved:Finish.slabs)
      assert.ok(Math.abs(sameiroFloor(...point(s,0))-expected)<.001)
      if(n) assert.ok((h-y)/n<=.185)
    }
  }
  for(const sign of [-1,1]){
    let previous
    for(let i=0;i<=2520;i++){
      const [x,z]=point(sign>0?-74.15+i*.1:177.85-i*.1,0)
      const y=sameiroFloor(x,z)
      if(i) assert.ok((y-previous)*sign>=-.001&&(y-previous)*sign<=.185)
      previous=y
    }
  }
})

test('Avenida João Paulo II remains open from either portal beneath the separate landing',()=>{
  assert.ok(locked.size>10)
  for(const [index,y] of locked) assert.equal(grid[index],y)
  const ray=rays[0]
  for(const s of [-2,0,2]){
    for(const side of [-1,1]){
      for(const y of [349,352.5]) assert.equal(ray(s,y,side*14,0,0,-side),undefined)
      for(let d=-14;d<=14;d+=.25){
        const [x,z]=point(s,d*side)
        assert.ok(walls.clear({x,z}))
        assert.ok(Math.abs(terrain(x,z)-(347.893-.038675*d*side))<.1)
      }
      assert.equal(ray(0,355.55,side*13,0,0,-side),Finish.carved)
    }
    const ceiling=ray.hit(s,349,0,0,1,0)
    assert.equal(ceiling.finish,Finish.plaster)
    assert.ok(ceiling.y-terrain(...point(s,0))>6)
  }
  assert.ok(Math.abs(sameiroFloor(...point(0,0))-356.9)<.04)
})

test('Sameiro packets reproduce after eviction and keep finite sloping footings',()=>{
  for(const [i,key] of sameiroKeys.entries()){
    const mesh=meshes[i]
    assert.deepEqual(sameiroSteps(key,terrain),mesh)
    assert.equal(mesh.positions.length,mesh.colors.length)
    assert.equal(mesh.positions.length,3*mesh.masonry.length)
    assert.ok(mesh.indices.every(n=>n>=0&&n<mesh.masonry.length))
    const slope=sameiroSteps(key,(x,z)=>340+.12*(x-4300)-.025*(z-860))
    assert.ok(slope.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  }
  assert.equal(sameiroSteps('0,0',terrain),undefined)
})

