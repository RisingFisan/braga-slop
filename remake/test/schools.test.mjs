import test from 'node:test'
import assert from 'node:assert/strict'
import {world} from '../dist/world.js'
import {frame} from '../../src/core/math.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {computeNormals} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import {filteredSurvey,readSurvey,outsideHeight} from '../compiler/terrainSurvey.mjs'
import {schools} from '../sites/schools.mjs'
import {footingRange} from './landmark-elevation.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

const sites=world.schools
const snapshot=loadWorld(),survey=filteredSurvey(readSurvey(undefined,snapshot))
const terrain=(x,z)=>outsideHeight(survey,x,z)
const bySeed=new Map(snapshot.allBuildings.filter(h=>!h.id).map(h=>[h.seed,h]))
const host=site=>site.building?snapshot.byId.get(site.building):bySeed.get(site.seed)
const key=site=>site.building??-site.seed
const meshes=new Map(sites.map(s=>[key(s),schools(s,host(s),terrain)]))

// Locate both faces at an actual packed footing corner. A low point on a
// different wing cannot establish that this individual support meets grade.
function checkFit(mesh,floor,label){
  const p=mesh.positions
  let doors=0
  for(const block of mesh.blocks) for(const ring of block.rings){
    let bottom=Infinity,top=-Infinity
    for(let i=0;i<p.length;i+=3){
      if(Math.abs(p[i]-ring[0])>.0003||Math.abs(p[i+2]-ring[1])>.0003) continue
      bottom=Math.min(bottom,p[i+1])
      top=Math.max(top,p[i+1])
    }
    const fit=footingRange(ring,(x,z)=>({y:floor(x,z)}),bottom,top)
    assert.ok(fit.gap<=0&&fit.reveal>0,label+' '+JSON.stringify(fit))
    // The sliding doors sit on 57 cm deep stone sills. Even at the downhill
    // corner, the exposed stone should be no taller than one step.
    if(floor===terrain&&ring.length===8&&Math.abs(Math.hypot(ring[0]-ring[2],ring[1]-ring[3])-.57)<1e-5){
      doors++
      const step=footingRange(ring,(x,z)=>({y:floor(x,z)}),top,top)
      assert.ok(step.gap<.23,label+' '+JSON.stringify(step))
    }
  }
  return doors
}

test('school exteriors use unique snapshot outlines, seated solids and metre-scale finishes',()=>{
  assert.equal(meshes.size,sites.length)
  let triangles=0
  for(const site of sites){
    const source=host(site),mesh=meshes.get(key(site))
    const {indices,positions,colors,masonry,blocks}=mesh
    assert.ok(site.inferred)
    if(site.seed) assert.deepEqual(site.ring,source.rings[0])
    if(site.passage) assert.ok(blocks.length>=4&&blocks.every(b=>b.rings!==source.rings))
    else assert.deepEqual(blocks[0].rings,source.rings)
    assert.ok(positions.length===colors.length&&positions.every(Number.isFinite)&&colors.every(Number.isFinite))
    assert.ok(masonry.length===positions.length/3&&!masonry.includes(Finish.plain))
    assert.ok(indices.length>0&&indices.length<22000*3&&indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
    triangles+=indices.length/3
    const packed=Float32Array.from(positions)
    const normals=computeNormals(packed,indices)
    const uv=landmarkUVScale({positions:packed,indices,masonry,normals},()=>true)
    assert.ok(uv.edges>0&&uv.maxRepeatsPerMetre<1.1,key(site)+' '+JSON.stringify(uv))
    const doors=checkFit({...mesh,positions:packed},terrain,key(site))
    if(site.front!==undefined&&!site.court&&site.building!==479536579) assert.ok(doors,key(site))
  }
  assert.ok(triangles<200000)
})

test('inferred entrances remain visible, grounded and solid on slopes',()=>{
  const walls=new Walls([...meshes.values()].flatMap(mesh=>mesh.blocks))
  for(const site of sites.filter(s=>s.front!==undefined)){
    const mesh=meshes.get(key(site)),at=frame(site.x,site.z,site.angle)
    const ray=landmarkRay(mesh,site,terrain(site.x,site.z))
    const [u,v,expected=Finish.glass]=({
      383776702:[.33,8],560197455:[5.75,1.3],276002401:[.33,2.4,Finish.timber],
      473728998:[-5.8,1.5],159965008:[1.9,1.7],2021693617:[3.4,1.65],
      479536579:[.33,7.7,Finish.plaster],479539557:[-1.42,1.7]
    })[site.building??site.seed]??[.33,1.48]
    const hit=ray.hit(u,1.78,v+.6)
    assert.equal(hit?.finish,expected,site.id)
    const clear=z=>{const [x,y]=at(u,z);return walls.clear({x,z:y})}
    assert.ok(clear(v)&&clear(v+.6)&&!clear(hit.z-.09),site.id)
    const slope=(x,z)=>23+.034*(x-site.x)-.048*(z-site.z)
    checkFit(schools(site,host(site),slope),slope,key(site))
  }
})

test('Dona Maria II terminates both downhill mullions at the stone plinth',()=>{
  const site=sites.find(s=>s.building===473728998)
  const ray=landmarkRay(meshes.get(site.building),site,terrain(site.x,site.z))
  for(const x of [1,5].map(i=>i*20.217/14)){
    for(const direction of [-1,1]){
      const base=ray.hit(x+direction*.4,.26,.71,-direction,0,-1)
      assert.equal(base.finish,Finish.ashlar)
      assert.ok(Math.abs(base.z-.31)<.001)
    }
    assert.equal(ray(x,.29,.8),Finish.metal)
    assert.equal(ray(x+.17,.36,.8),Finish.glass)
  }
  assert.equal(ray(-1.3,.19,.8),Finish.glass)
})

test('Conservatório lower plaster panels meet at the snapshot corners under the frieze',()=>{
  const site=sites.find(s=>s.building===479536579),r=host(site).rings[0]
  const {positions:p,masonry,colors}=meshes.get(site.building)
  const band=terrain(site.x,site.z)+4.3
  for(const k of [8,10,12,14]){
    let joins=0
    for(let i=0;i<masonry.length;i++){
      if(masonry[i]!==Finish.plaster||colors[3*i]<2*colors[3*i+1]) continue
      if(Math.hypot(p[3*i]-r[k],p[3*i+1]-band,p[3*i+2]-r[k+1])<.001) joins++
    }
    assert.equal(joins,2,'Each turn needs two coincident orange panel ends')
  }
})

test('school-specific roof, clock, ceramic frieze, sunshades and guitar survive a rebake',()=>{
  for(const [id,u,h,v,finish,part] of [
    [383776702,0,9,-10.853,Finish.roof,'roof'],
    [276002401,.68,16.96,4,Finish.metal,'court'],
    [479536579,.33,8.5,14,Finish.carved],
    [473728998,4.12,4.341,5,Finish.metal],
    [159965008,.12,1.4,4,Finish.metal,'guitar']
  ]){
    const site=sites.find(s=>s.building===id)
    const [x,z,angle]=part==='court'||part==='guitar'?site[part]:[site.x,site.z,site.angle]
    const fresh=schools(site,host(site),terrain)
    const original=meshes.get(id)
    assert.deepEqual(fresh.blocks,original.blocks)
    assert.deepEqual(fresh.positions,original.positions)
    const ray=landmarkRay(fresh,{x,z,angle},terrain(x,z))
    assert.equal(part==='roof'?ray(u,h,v,0,-1,0):ray(u,h,v),finish,id)
  }
})

test('covered walks stay open between the buildings in both directions',()=>{
  const covered=new Set(sites.filter(s=>s.passage).map(s=>s.seed))
  const walls=new Walls([...snapshot.allBuildings.filter(h=>!covered.has(h.seed)),
    ...[...meshes.values()].flatMap(mesh=>mesh.blocks)])
  for(const site of sites) for(const [x,z,a,d] of site.covers??[]){
    const at=frame(x,z,a)
    // The ends overlap the closed doorways. Test between the door aprons.
    for(const s of [-1,1]){
      const [x,z]=at(0,s*(d/2-2.6)),[u,v]=at(0,-s*(d/2-2.6))
      assert.ok(walls.clear({x,z}))
      const p=walls.move({x,z},u-x,v-z,false)
      assert.ok(Math.hypot(p.x-u,p.z-v)<.001,site.id+' '+[x,z])
    }
  }
})
