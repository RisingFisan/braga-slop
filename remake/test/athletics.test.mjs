import assert from 'node:assert/strict'
import test from 'node:test'
import {loadWorld} from '../../tools/snapshot.mjs'
import {frame} from '../../src/core/math.js'
import {MAIO,MUNICIPAL,fieldXY} from '../../src/world/sites/pitches.js'
import {U,V,R} from '../../src/world/sites/radical.js'
import {rodoviaRamps} from '../../src/world/sites/rodovia.js'
import {athletics,athleticsFloor} from '../sites/athletics.mjs'
import {districtTerrain} from '../compiler/districtTerrain.mjs'
import {cell,windowAt} from '../dist/cells.js'
import {computeNormals,grade} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'
import {Finish} from '../sites/finishes.mjs'
import {footingRange} from './landmark-elevation.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

const snapshot=loadWorld(),{grid,decks}=districtTerrain(snapshot)
const floor=(x,z)=>grade(grid,x,z)
function bake(site,ground=floor){
  const mesh=athletics(site,null,ground),walls=new Walls(mesh.blocks)
  const base=site.level??ground(site.x,site.z),ray=landmarkRay(mesh,site,base)
  const at=frame(site.x,site.z,site.angle)
  function clear(u,v){
    const [x,z]=at(u,v)
    return walls.clear({x,z})
  }
  function contact(u,v,tolerance=.002){
    const [x,z]=at(u,v)
    const walk=athleticsFloor(site,x,z,ground),hit=ray.hit(u,5,v,0,-1,0)
    assert.ok(hit&&Number.isFinite(walk),site.id+' missing deck at '+[u,v])
    assert.ok(Math.abs(hit.y+base-walk)<tolerance,JSON.stringify({u,v,walk,hit,base}))
    assert.ok(hit.y+base>ground(x,z),'grade crosses '+site.id+' at '+[u,v])
    return hit
  }
  return {site,mesh,ray,at,base,clear,contact}
}
const parts=new Map(world.athletics.map(s=>[s.part??s.id,bake(s)]))

test('Athletics meshes keep all ground solids within streaming range and preserve shared finishes',()=>{
  assert.equal(parts.size,8)
  for(const [name,{site,mesh}] of parts){
    const {positions:p,colors,masonry,blocks}=mesh
    assert.ok(site.inferred)
    assert.ok(p.every(Number.isFinite)&&colors.every(Number.isFinite))
    assert.equal(p.length,colors.length)
    assert.equal(masonry.length*3,p.length)
    assert.ok(masonry.length<=65535,name)
    assert.ok(masonry.every(x=>x!==Finish.plain),name)
    assert.ok(mesh.indices.length>0&&mesh.indices.length<25000*3,name)
    assert.ok(mesh.indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
    const positions=new Float32Array(p),indices=new Uint32Array(mesh.indices)
    const normals=computeNormals(positions,indices)
    const uv=landmarkUVScale({positions,indices,normals,masonry},()=>true)
    assert.ok(uv.edges>0&&uv.maxRepeatsPerMetre<1.01,JSON.stringify({name,uv}))
    const owner=cell(site.x,site.z).join(',')
    for(const {rings} of blocks) for(const ring of rings)
      for(let i=0;i<ring.length;i+=2) assert.ok(windowAt(ring[i],ring[i+1]).includes(owner),name)
    const reloaded=athletics(site,null,floor)
    assert.deepEqual(reloaded.blocks,blocks)
    assert.deepEqual(reloaded.positions,p)
    assert.deepEqual(reloaded.masonry,masonry)
  }
})

test('Both stadiums retain the source axes, open ends, grass, nets and stepped stands',()=>{
  for(const [id,pitch] of [['stadium',MUNICIPAL],['primeiro',MAIO]]){
    const {site,at,clear,contact,ray}=parts.get(id)
    assert.deepEqual(at(34,52.5),fieldXY(pitch,34,52.5))
    for(const u of [-33,0,33]) for(const v of [-52,4,52]){
      assert.ok(clear(u,v))
      assert.equal(contact(u,v).finish,Finish.grass)
    }
    for(const side of [-1,1]){
      assert.ok(!clear(0,side*54.47)&&clear(0,side*53.1))
      assert.ok(!clear(side*53,0)&&clear(side*38,0))
      assert.equal(ray(side*53,10,0,0,-1,0),Finish.carved)
    }
    for(let v=-100;v<0;v++) assert.ok(clear(11,v),id)
    const ring=[[-40,-63],[40,-63],[40,63],[-40,63]].flatMap(p=>at(...p))
    const fit=footingRange(ring,(x,z)=>({y:floor(x,z)}),site.level-.04,site.level+.04)
    assert.ok(fit.gap<0&&fit.reveal>.03,JSON.stringify(fit))
  }
})

test('All four goals have crossed netting on the roof and sides and an open mouth',()=>{
  for(const id of ['stadium','primeiro']) for(const end of [-1,1]){
    const {ray,clear}=parts.get(id)
    const at=t=>end*(52.5+1.97*t)
    const turf=ray.hit(.11,1,at(.5),0,-1,0)
    assert.equal(turf.finish,Finish.grass)
    const foot=turf.y+.002
    const rear=ray.hit(.11,foot,at(.5),0,0,end)
    assert.equal(rear?.finish,Finish.metal)
    assert.ok(Math.abs(rear.z-at(1))<.025)
    for(const s of [-1,1]){
      const base=ray.hit(4*s,foot,at(.5),-s,0,0)
      assert.equal(base?.finish,Finish.metal)
      assert.ok(Math.abs(base.x-s*3.661)<.025)
    }
    for(const t of [1/9,4/9,8/9]){
      const h=.048+2.44-.53*t
      const across=ray.hit(.11,3,at(t),0,-1,0)
      assert.equal(across?.finish,Finish.metal)
      assert.ok(Math.abs(across.y-h)<.011)
      for(const s of [-1,1]){
        const side=ray.hit(4*s,1.12,at(t),-s,0,0)
        assert.equal(side?.finish,Finish.metal)
        assert.ok(Math.abs(side.x-s*3.661)<.01)
      }
    }
    for(const x of [-3.661/2,0,3.661/2]){
      const along=ray.hit(x,1,at(.5),0,1,0)
      assert.equal(along?.finish,Finish.metal)
      assert.ok(Math.abs(along.y-(.048+2.175))<.01)
      const back=ray.hit(x,1.12,at(-.5),0,0,end)
      assert.ok(Math.abs(back.z-at(1))<.01&&clear(x,at(0)))
    }
    assert.equal(ray(.11,3,at(.5),0,-1,0),Finish.grass)
  }
})

test('Municipal has two finished catenary roof faces, an open slot and exposed quarry rock',()=>{
  const {ray,clear}=parts.get('stadium')
  for(const x of [-35,35]){
    const over=ray.hit(x,49,1,0,-1,0),under=ray.hit(x,1,1,0,1,0)
    assert.equal(over.finish,Finish.carved)
    assert.equal(under.finish,Finish.carved)
    assert.ok(Math.abs(over.y-under.y-.4)<.001)
  }
  assert.equal(ray(0,1,1,0,1,0),undefined)
  assert.equal(ray(15,11,60,0,0,1),Finish.rock)
  assert.equal(ray(0,15,65,0,0,1),Finish.glass)
  assert.ok(clear(0,67)&&!clear(0,74))
})

test('1.º de Maio track and curved stand meet both straights with the infield open',()=>{
  const {clear,contact}=parts.get('primeiro'),curve=parts.get('curve')
  assert.equal(contact(46,0).finish,Finish.carved)
  assert.equal(curve.ray(0,21,59,0,-1,0),Finish.carved)
  assert.equal(curve.ray(0,11,76),Finish.ashlar)
  for(const s of [-1,1]){
    assert.ok(!clear(s*59,57.7)&&!curve.clear(s*59,.2))
    assert.ok(clear(s*45,57.7)&&curve.clear(s*45,.2))
  }
  assert.ok(curve.clear(0,46)&&!curve.clear(0,48))
})

test('Cividade has a continuous sunken bowl, rolled metal edge and supported banks',()=>{
  const {contact,clear,ray}=parts.get('cividade')
  assert.equal(contact(U,V).finish,Finish.carved)
  assert.equal(contact(U,V+R+.04).finish,Finish.metal)
  assert.ok(Math.abs(contact(U,V+R+.04).y-contact(U,V).y-1.24)<.001)
  for(let i=-25;i<=25;i++) contact(U+i*.19,V,.017)
  for(const [u,v] of [[8,6],[16,2],[28.19,3],[27.58,11],[37.16,4.1]]) contact(u,v)
  assert.ok(clear(U,V)&&!clear(20,.37)&&clear(43,5))
  assert.equal(ray(20,3.8,4),Finish.ashlar)
})

test('Cividade apron clears grade between vertices, including the downhill side of the bowl',()=>{
  const {mesh}=parts.get('cividade'),{positions:p,indices,masonry}=mesh
  let samples=0,min=Infinity
  for(let i=0;i<indices.length;i+=3){
    if(masonry[indices[i]]!==Finish.carved) continue
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2]
    for(let j=0;j<=6;j++) for(let k=0;k<=6-j;k++){
      const axis=h=>p[a+h]+((p[b+h]-p[a+h])*j+(p[c+h]-p[a+h])*k)/6
      min=Math.min(min,axis(1)-floor(axis(0),axis(2)))
      samples++
    }
  }
  assert.ok(samples>0&&min>.01,JSON.stringify({samples,min}))
})

test('Rodovia keeps the through passage in the replaced infill and both skate profiles',()=>{
  const {site,ray,clear}=parts.get('radical')
  assert.deepEqual(snapshot.allBuildings.find(b=>b.seed===site.replaceSeeds[0]).rings[0],site.replaceRings[0])
  for(let v=-8;v<=8;v+=.25) assert.ok(clear(0,v))
  for(const s of [-1,1]) assert.ok(!clear(s*3,0))
  assert.ok(ray.hit(0,1,0,0,1,0).y>6.8)
  const skate=parts.get('skate')
  const tilted=bake(skate.site,(x,z)=>.085*(x-skate.site.x)-.112*(z-skate.site.z))
  for(const model of [skate,tilted]){
    for(let k=-15;k<=15;k++) model.contact(k*.58,-.8)
    for(const {u,v,W,D} of rodoviaRamps){
      model.contact(u,v)
      model.contact(u+W*.41,v-D*.444)
    }
    assert.ok(!model.clear(5.47,30.398))
  }
})

test('Ecovia railings match the fitted deck and leave both landings clear',()=>{
  const {site,ray,clear,at,base}=parts.get('ecovia')
  const road=snapshot.roads.find(r=>r.meta?.[0]===site.way)
  assert.deepEqual(decks.get(road.index).get(2).profile,site.profile)
  const [[,a],[len,b]]=site.profile
  assert.ok(Math.hypot(...at(0,len).map((value,i)=>value-road.p[i+2]))<.001)
  for(let z=-2;z<len+2;z+=.2) for(const u of [-.57,0,.57]) assert.ok(clear(u,z))
  for(const z of [.3,len/2,len-.3]){
    for(const s of [-1,1]){
      const hit=ray.hit(s*1.073,3,z,0,-1,0)
      assert.equal(hit.finish,Finish.metal)
      assert.ok(Math.abs(base+hit.y-a-(b-a)*z/len-1.18)<.01)
      assert.ok(!clear(s*1.073,z))
    }
    assert.equal(athleticsFloor(site,...at(0,z),floor),undefined)
  }
})

test('Via portal retains an open approach, closed recess and clear rear pavement on a slope',()=>{
  const via=parts.get('via')
  for(const {ray,clear} of [via,bake(via.site,(x,z)=>.08*x+.12*z)]){
    for(let z=-16;z<=3;z+=.25) assert.ok(clear(0,z))
    assert.ok(!clear(0,4)&&clear(0,7))
    for(const x of [-2.3,0,2.3]){
      const rear=ray.hit(x,2,7,0,0,-1)
      assert.equal(rear.finish,Finish.ashlar)
      assert.ok(Math.abs(rear.z-4.395)<.001)
      assert.ok(!clear(x,4.39)&&clear(x,5))
    }
    assert.equal(ray(0,1,1,0,1,0),Finish.carved)
    assert.equal(ray(0,1,1,1,0,0),Finish.metal)
    assert.ok(Math.abs(ray.hit(0,1,-1,0,0,1).z-4.04)<.001)
  }
})
