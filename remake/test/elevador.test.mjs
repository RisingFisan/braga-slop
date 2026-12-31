import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {inside} from '../shared/core/math.js'
import {INCLINE as I,railY,railXY,railLocal,railOffset,carStart,carEnd,carEye,passengerEye,
  boarding,carriage,elevador,stationFloor,stationAprons} from '../sites/elevador.mjs'
import {parkHeight} from '../compiler/parkTerrain.mjs'
import {computeNormals,grade,west,north,columns,step} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

// Sample only the railway corridor on the game's actual triangular grid.
// The road and bridge have different heights at the same map coordinates.
const source=loadWorld(),height=parkHeight(source),grid=[]
const L=I.length,slope=I.rise/L,site={x:I.x,z:I.z,angle:I.a}
for(let i=Math.floor((I.x-west-18)/step);i*step+west<I.x+L+17;i++){
  for(let j=Math.floor((I.z-north-51)/step);j*step+north<I.z+25;j++){
    grid[i+j*columns]=Math.round(1000*height(west+i*step,north+j*step))/1000
  }
}
const floor=(x,z)=>grade(grid,x,z)
const parts=[0,1,2].map(n=>elevador(n,floor)),rays=parts.map(p=>landmarkRay(p,site,0))
const coach=carriage(),cab=landmarkRay(coach,{x:0,z:0,angle:0},0)
const walls=new Walls(parts.flatMap(p=>p.blocks))
const point=(u,v)=>{
  const [x,z]=railXY(u,v)
  return {x,z}
}

test('the three inclined sections and reusable car have deterministic, fully textured buffers',()=>{
  let triangles=0
  for(const [i,mesh] of [...parts,coach].entries()){
    assert.deepEqual(mesh,i<3?elevador(i,floor):carriage())
    const positions=Float32Array.from(mesh.positions),indices=Uint16Array.from(mesh.indices)
    const {colors,masonry}=mesh
    assert.ok(positions.length===colors.length&&positions.every(Number.isFinite)&&colors.every(Number.isFinite))
    assert.ok(masonry.length===positions.length/3&&!masonry.includes(Finish.plain))
    assert.ok(mesh.indices.every(n=>Number.isInteger(n)&&n>=0&&n<masonry.length))
    assert.ok(masonry.length<65536)
    const normals=computeNormals(positions,indices)
    const {edges,maxRepeatsPerMetre}=landmarkUVScale({positions,indices,normals,masonry},()=>true)
    assert.ok(edges>0&&maxRepeatsPerMetre<=.835)
    triangles+=indices.length/3
  }
  assert.ok(triangles<16000)
})

test('the loaded railway and the two station canopies clear both moving cars',()=>{
  let halfWidth=0,underbody=Infinity
  for(let i=0;i<coach.positions.length;i+=3){
    const [x,y,z]=coach.positions.slice(i,i+3)
    halfWidth=Math.max(halfWidth,Math.abs(z))
    assert.ok(x+carStart>.25&&x+carEnd<L-.25)
    underbody=Math.min(underbody,y-slope*x)
  }
  assert.ok(Math.abs(underbody-.373)<.001,'wheels contact the running surface')
  assert.ok(halfWidth<railOffset-.2)
  for(const s of [-1,1]){
    for(const u of [1,26,L/3-.01,L/3+.01,138,164,2*L/3-.01,2*L/3+.01,175,215,L-1]){
      const ray=rays[Math.floor(3*u/L)]
      for(const wheel of [-.693,.693]){
        const v=railOffset*s+wheel
        const hit=ray.hit(u,railY(u)+.5,v,0,-1,0)
        assert.equal(hit?.finish,Finish.metal)
        assert.ok(Math.abs(hit.y-railY(u)-.373)<.001)
        assert.ok(hit.y>floor(...railXY(u,v))+.21)
      }
    }
    for(const [u,ray] of [[carStart,rays[0]],[carEnd,rays[2]]]){
      for(const x of [-4.82,-2,0,2,4.82]) for(const j of [-1,0,1]){
        const top=railY(u+x)+(j===0?4.291:4.017)
        const canopy=ray.hit(u+x,top,s*railOffset+j*1.392,0,1,0)
        assert.ok(canopy?.distance>.4,'canopy clearance')
      }
    }
  }
})

test('glazing faces out, with clear views through the windscreen and side bays from inside',()=>{
  for(const s of [-1,1]){
    const eye=passengerEye(s>0)
    assert.equal(cab(...eye,s,s*slope,0),undefined)
    assert.equal(cab(s*7,carEye[1]+4.375*s*slope,0,-s,0,0),Finish.glass)
    assert.equal(cab(0,carEye[1],s*2,0,0,-s),Finish.glass)
    assert.equal(cab(0,1.8,s*2,0,0,-s),Finish.board)
    for(const p of [eye,carEye]){
      assert.equal(cab(...p,0,0,s),undefined)
      assert.equal(cab(...p,0,-1,0),Finish.board)
      assert.equal(cab(...p,0,1,0),Finish.board)
    }
  }
})

test('boarding points approach the safety gates, away from moving vehicles and ticket offices',()=>{
  assert.deepEqual(boarding,[railXY(-5,0),railXY(L+2,1.8)])
  for(const [i,[x,z]] of boarding.entries()){
    assert.ok(walls.clear({x,z}))
    const ring=stationAprons[i]
    assert.ok(inside(x,z,[ring]))
    for(let n=0;n<ring.length;n+=2){
      assert.equal(stationFloor(ring[n],ring[n+1]),stationFloor(x,z))
    }
    assert.ok(Math.abs(floor(x,z)-railY(i*L))<.08)
    const {u,v}=railLocal(x,z),paver=rays[i*2].hit(u,railY(i*L)+1,v,0,-1,0)
    assert.ok(Math.abs(paver.y-stationFloor(x,z))<.001)
    assert.equal(paver.finish,i===0?Finish.calcada:Finish.slabs)
  }
  for(let t=0;t<=20;t++){
    assert.ok(walls.clear(point(-9+t*.42,0)))
    assert.ok(walls.clear(point(L+2,4.1-t*.115)))
  }
  for(const v of [-1.71,0,1.71]){
    assert.ok(!walls.clear(point(.25,v))&&!walls.clear(point(L-.25,v)))
  }
  for(const s of [-1,1]){
    assert.ok(!walls.clear(point(-1,7.61*s)))
    assert.equal(rays[0](-5,I.base+.61,7.61*s,1,0,0),Finish.ashlar)
    assert.equal(rays[0](-5,I.base+2.6,7.61*s,1,0,0),Finish.glass)
    assert.equal(rays[0](-5,I.base+3,4.87*s,1,0,0),Finish.metal)
    for(const [i,u] of [[0,2],[2,L-5]]) assert.equal(rays[i](u,railY(u)+15,s*2,0,-1,0),Finish.roof)
  }
  assert.equal(rays[0](-5,I.base+2,0,0,-1,0),Finish.calcada)
  assert.equal(rays[2](L+2,railY(L)+1.27,1.8,-1,0,0),Finish.board)
  // The tapered apron follows the bend, leaving the carriageway clear.
  for(const [u,v] of [[-5,-5],[-5,5],[-8.75,4.76],[L+.8,4.11],[L+4.9,-4.11]]){
    const y=stationFloor(...railXY(u,v))
    const paver=rays[u<0?0:2].hit(u,y+.8,v,0,-1,0)
    assert.ok(Math.abs(paver.y-y)<.001)
  }
  for(const [u,v] of [[-7,-5],[-9.29,0],[L-1,0],[L+1,4.13],[L+5.1,0],[171,0]])
    assert.equal(stationFloor(...railXY(u,v)),undefined)
  for(const u of [L,L+5]) for(const v of [-4.12,0,4.12])
    assert.ok(Math.abs(stationFloor(...railXY(u,v))-railY(L)-.115)<1e-8)
})

test('Estrada de Bom Jesus crosses under the separate iron span, including both road edges',()=>{
  const roads=source.segments.query(...railXY(171.65,0),8).filter(e=>e.road.name==='Estrada de Bom Jesus')
  let samples=0
  for(const {ax,az,bx,bz,len,road} of roads){
    for(let i=0;i<=24;i++) for(const side of [-1,0,1]){
      const off=side*(road.width/2+.24)/len
      const x=ax+(bx-ax)*i/24-(bz-az)*off,z=az+(bz-az)*i/24+(bx-ax)*off
      const {u,v}=railLocal(x,z)
      if(Math.abs(v)>4.02) continue
      assert.ok(walls.clear({x,z}))
      const hit=rays[Math.floor(3*u/L)].hit(u,floor(x,z),v,0,1,0)
      assert.equal(hit?.finish,Finish.metal)
      assert.ok(hit.distance>4.38)
      samples++
    }
  }
  assert.ok(samples>30)
  // The bridge abutments must be solid on both sides of the cutting.
  for(const [u,towards] of [[162.55,-1],[180.8,1]]){
    const x=u-towards*.5,y=floor(...railXY(u,0))
    const ray=rays[Math.floor(3*u/L)]
    assert.equal(ray(x,y+.4,0,towards,0,0),Finish.ashlar)
    assert.equal(ray(x,y+2,0,towards,0,0),Finish.ashlar)
    assert.ok(!walls.clear(point(u+towards*.5,0)))
  }
})

test('each roof knee meets a post, a metal seat and a continuous timber tie on both sides',()=>{
  for(const upper of [false,true]){
    const ray=rays[upper?2:0],post=upper?3.76:4.879,len=upper ? .927 : 1.425
    for(const u of upper?[L-10.81,L-7.24,L-3.67,L-.1]:[-3.23,1.46,6.16,10.85]){
      const eave=upper?railY(u)+5.10:I.base+6.01+(u+3.7)*4.97/15.08
      const tie=eave-.241
      for(const s of [-1,1]){
        for(let i=0;i<=12;i++){
          const a=i/12
          const hit=ray.hit(u-.55,tie-len+len*a,s*(post-len*a),1,0,0)
          assert.ok(hit&&hit.distance<.495,'gap along brace at '+[upper,u,s,i])
          if(!i) assert.equal(hit.finish,Finish.metal)
          if(i>=3&&i<=9) assert.equal(hit.finish,Finish.board)
        }
        for(const v of [0,.89,1.3,1.85,post-len-.23]){
          const hit=ray.hit(u,tie-.8,s*v,0,1,0)
          assert.equal(hit?.finish,Finish.board)
          assert.ok(Math.abs(hit.y-(tie-.1305))<.003,'tie broken over carriage')
        }
      }
    }
  }
})

