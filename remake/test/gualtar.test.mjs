import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {frame} from '../../src/core/math.js'
import manifest from '../world/manifest.json' with {type:'json'}
import {gualtar} from '../sites/gualtar.mjs'
import {Finish} from '../sites/finishes.mjs'
import {districtTerrain} from '../compiler/districtTerrain.mjs'
import {compileScenery} from '../compiler/scenery.mjs'
import {windowAt} from '../dist/cells.js'
import {computeNormals} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'
import {edgeSamples,elevationProbe,footingRange} from './landmark-elevation.mjs'

const snapshot=loadWorld(),{grid,height:grade}=districtTerrain(snapshot)
const sites=manifest.gualtar
function model(site,floor=grade){
  const source=snapshot.byId.get(site.building),at=frame(site.x,site.z,site.angle)
  const mesh=gualtar(site,source,floor),walls=new Walls(mesh.blocks)
  const base=floor(site.x,site.z)
  const ray=landmarkRay(mesh,site,base)
  const clear=(u,v)=>{
    const [x,z]=at(u,v)
    return walls.clear({x,z})
  }
  return {source,mesh,base,ray,clear,walls}
}
const main=id=>sites.find(s=>s.id===id&&!s.part)

test('Gualtar hosts, arcade parts and superseded footprints match the snapshot',()=>{
  assert.deepEqual(sites.filter(s=>!s.part).map(s=>s.id).sort(),['campus','confianca','hospital','inl','library','medicine'])
  for(const s of sites){
    assert.ok(s.inferred)
    if(s.building) assert.equal(snapshot.allBuildings.filter(h=>h.id===s.building).length,1)
    if(s.parts) assert.deepEqual(s.parts,snapshot.byId.get(s.building).parts)
    if(s.replace) assert.deepEqual(s.connector??s.bulkhead,snapshot.byId.get(s.replace[0]).rings)
    if(s.replaceSeeds) assert.deepEqual(s.replaceRings,s.replaceSeeds.map(seed=>snapshot.allBuildings.find(h=>h.seed===seed).rings[0]))
  }
})

test('All elevations pack deterministic geometry, metre-scale finishes and collision',()=>{
  for(const site of sites){
    const {mesh,source}=model(site),{positions,indices,colors,masonry,blocks}=mesh
    assert.ok(positions.length===colors.length&&positions.every(Number.isFinite)&&colors.every(Number.isFinite))
    assert.ok(masonry instanceof Uint8Array&&masonry.length*3===positions.length)
    assert.ok(masonry.every(Boolean)&&masonry.includes(Finish.carved)&&masonry.includes(Finish.glass)&&masonry.includes(Finish.metal))
    assert.ok(indices.length>0&&indices.length<16000*3&&indices.length%3===0)
    assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
    const packed=Float32Array.from(positions)
    const uv=landmarkUVScale({...mesh,positions:packed,normals:computeNormals(packed,indices)},()=>true)
    assert.ok(uv.edges===indices.length&&uv.maxRepeatsPerMetre<1.1,site.id)
    assert.ok(blocks.length&&blocks.every(b=>b.rings.every(r=>r.length>=6&&r.every(Number.isFinite))))
    const again=gualtar(site,source,grade)
    assert.deepEqual(again.blocks,blocks)
    assert.deepEqual(again.positions,positions)
  }
})

// Find the actual two bottom vertices of each outward wall panel. Checking
// the lowest vertex of the whole building would miss a gap on another edge.
const key=(x,z)=>Math.round(1000*x)+','+Math.round(1000*z)
function wallBases({positions:p,indices}){
  const bases=new Map()
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
    if(p[a+1]!==p[b+1]||p[c+1]<=p[a+1]) continue
    const id=[key(p[a],p[a+2]),key(p[b],p[b+2])].sort().join('/')
    bases.set(id,Math.min(p[a+1],bases.get(id)??Infinity))
  }
  return bases
}
test('Every ground wall and courtyard descends below terrain across the compiled grid and on a crossfall',()=>{
  for(const site of sites) for(const floor of [grade,(x,z)=>.034*(x-site.x)-.048*(z-site.z)]){
    const {mesh}=model(site,floor),bases=wallBases(mesh)
    const count=site.parts?.length??1
    for(const block of mesh.blocks.slice(0,count)) for(const r of block.rings){
      for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
        const id=[key(r[j],r[j+1]),key(r[i],r[i+1])].sort().join('/')
        const y=bases.get(id)
        for(const [x,z] of edgeSamples([r[j],r[j+1]],[r[i],r[i+1]],.5))
          assert.ok(y<floor(x,z),site.id+' '+id+' '+y+' above '+floor(x,z))
      }
    }
  }
})

test('Portaria Sul preserves the clear lane under the canopy and the level red plinth',()=>{
  const site=main('campus'),[x,z,angle]=site.gate,at=frame(x,z,angle)
  for(const floor of [grade,(x,z)=>.08*x-.05*z]){
    const {mesh,base,ray,walls}=model(site,floor)
    const marker=mesh.blocks[0].rings[0]
    const top=ray.hit(1,8,.46,0,-1,0)
    assert.equal(top.finish,Finish.carved)
    const low=wallBases(mesh).get([key(...marker.slice(0,2)),key(...marker.slice(2,4))].sort().join('/'))
    const fit=footingRange(marker,(x,z)=>({y:floor(x,z)}),low,base+top.y)
    assert.ok(fit.gap<0&&fit.reveal>.09)
    assert.equal(ray(1,1.8,5),Finish.metal)
    for(let d=-7;d<=7;d+=.25){
      const [x,z]=at(6,d)
      assert.ok(walls.clear({x,z}))
    }
    const gate=landmarkRay(mesh,{x,z,angle},floor(x,z))
    assert.equal(gate(6,1.6,1,0,1,0),Finish.carved)
    assert.equal(gate(-1.6,2.1,7),Finish.glass)
  }
})

test('The library keeps the covered through passage and garden fountain. The school retains all six courts',()=>{
  const site=main('library'),{clear,ray,mesh,base,walls}=model(site)
  for(let u=-19;u<=21;u+=.25) assert.ok(clear(u,-3.15))
  assert.equal(ray(.5,1.6,-3.15,0,1,0),Finish.carved)
  assert.equal(ray(.5,8,6),Finish.glass)
  assert.ok(!clear(-7.12,.36))
  const [x,z]=site.basin
  assert.ok(!walls.clear({x,z}))
  assert.equal(landmarkRay(mesh,{x,z,angle:0},base)(2,5,0,0,-1,0),Finish.water)
  const school=model(main('medicine'))
  assert.equal(school.source.rings.length,7)
  for(const ring of school.source.rings.slice(1)){
    let x=0,z=0
    for(let i=0;i<ring.length;i+=2){ x+=2*ring[i]/ring.length; z+=2*ring[i+1]/ring.length }
    assert.ok(school.walls.clear({x,z}))
    assert.equal(landmarkRay(school.mesh,{x,z,angle:0},school.base).hit(0,40,0,0,-1,0),undefined)
  }
})

test('Closed entrance glazing, hospital soffit, lab drum and factory roof have their visible finishes',()=>{
  for(const [id,d] of [['library',.25],['medicine',1.8],['hospital',2.2],['confianca',1]]){
    const {clear,ray}=model(main(id))
    const hit=ray.hit(.5,1.8,5)
    assert.equal(hit.finish,Finish.glass,id)
    assert.ok(!clear(.5,hit.z)&&clear(.5,d),id)
  }
  assert.equal(model(main('hospital')).ray(.5,1.6,2,0,1,0),Finish.metal)
  assert.equal(model(main('medicine')).ray(.5,1.6,2,0,1,0),Finish.carved)
  const lab=model(main('inl'))
  // The head of the curtain wall is 257 mm deep. A missing depth argument
  // used to span the whole approach with a soffit above the trees.
  const ring=lab.source.rings[0]
  for(const axis of [0,1]){
    const values=ring.filter((_,i)=>i%2===axis)
    const lo=Math.min(...values)-4,hi=Math.max(...values)+4
    for(let i=axis*2;i<lab.mesh.positions.length;i+=3)
      assert.ok(lab.mesh.positions[i]>=lo&&lab.mesh.positions[i]<=hi)
  }
  assert.ok(lab.mesh.blocks[0].rings[0].length>lab.source.rings[0].length)
  assert.equal(lab.ray(.5,1.8,5),Finish.glass)
  assert.equal(lab.ray(-.75,7,5),Finish.glass)
  assert.equal(lab.ray(4,7,5),Finish.plaster)
  const factory=model(main('confianca'))
  assert.equal(factory.ray(.5,1.6,.6,0,1,0),Finish.carved)
  assert.equal(factory.ray(.5,10,5),Finish.plaster)
  for(const side of [-1,1]) for(let i=0;i<5;i++)
    assert.equal(factory.ray(side*(4.067+(i+.5)*6.7152),18,-7,0,-1,0),Finish.roof)
})

test('Confiança balcony posts meet the slab below and rail above',()=>{
  const {ray}=model(main('confianca'))
  const posts=[-1.493,1.493,...Array.from({length:17},(_,i)=>(i-8)*.153)]
  for(const x of posts) for(const h of [5.202,5.928]){
    const hit=ray.hit(x,h)
    assert.equal(hit?.finish,Finish.carved)
    assert.ok(hit.z>1.13&&hit.z<1.19,'Missing balcony joint at '+[x,h])
  }
})

test('Library pool water meets the recessed stone lip around the full basin',()=>{
  const site=main('library'),[x,z]=site.basin
  for(const floor of [grade,(u,v)=>.06*(u-x)-.08*(v-z)]){
    const {mesh}=model(site,floor),ray=landmarkRay(mesh,{x,z,angle:0},floor(x,z))
    const water=ray.hit(2,3,0,0,-1,0)
    assert.equal(water.finish,Finish.water)
    for(let i=0;i<8;i++){
      const a=(i+.04)*Math.PI/4,c=Math.cos(a),s=Math.sin(a)
      const top=ray.hit(4.4*c,3,4.4*s,0,-1,0)
      assert.equal(top.finish,Finish.carved)
      assert.ok(Math.abs(top.y-water.y-.12)<.001)
      const inner=ray.hit(4*c,water.y+.01,4*s,c,0,s)
      assert.equal(inner?.finish,Finish.carved)
      assert.ok(Math.abs(inner.distance-.18)<.006)
      const edge=ray.hit(4.17*c,3,4.17*s,0,-1,0)
      assert.equal(edge.finish,Finish.water)
      assert.ok(Math.abs(edge.y-water.y)<.001)
    }
  }
})

test('Confiança threshold clears the raised footway along Rua Nova de Santa Cruz',()=>{
  const site=main('confianca'),at=frame(site.x,site.z,site.angle)
  const chunks=new Map(windowAt(site.x,site.z).map(key=>[key,{}]))
  compileScenery(snapshot,chunks)
  const support=elevationProbe(grid,chunks),{ray,base}=model(site)
  for(const u of [-1.25,-.65,0,.65,1.25]){
    const surface=support(...at(u,.31))
    const sill=ray.hit(u,.5,.31,0,-1,0)
    assert.ok(surface.paving>surface.terrain)
    assert.equal(sill.finish,Finish.carved)
    const rise=base+sill.y-surface.y
    assert.ok(rise>.025&&rise<.11,'Doorstep rise '+rise)
  }
})
