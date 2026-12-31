// Phase 3 historic centre corridor regression tests: landmark anchors and
// approach routes from Arco da Porta Nova via Rua Dom Diogo de Sousa, Sé,
// Praça da República and Avenida Central to BragaShopping. Anchors are
// checked against the original 54735f4 records and the manifest, then
// walked with the same collision layers the viewer uses.
import test from 'node:test'
import assert from 'node:assert/strict'
import {world} from '../dist/world.js'
import {Walls} from '../dist/walk.js'
import {windowAt} from '../dist/cells.js'
import {furniture} from '../dist/scenery.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {
  centreAnchors,anchorWorld,siteFrame,
  centreRoadIds
} from './fixtures/centreApproaches.mjs'
import {importCity} from './compiled-city.mjs'

const {chunks,metadata:{grid}}=importCity()
const snapshot=loadWorld()

test('Phase 3 centre anchors resolve to finite world positions with unit approach vectors',()=>{
  for(const anchor of centreAnchors){
    const w=anchorWorld(anchor)
    assert.ok(Number.isFinite(w.x)&&Number.isFinite(w.z),anchor.name+' has non-finite world position')
    assert.ok(Number.isFinite(w.dx)&&Number.isFinite(w.dz),anchor.name+' has non-finite approach vector')
    assert.ok(Math.abs(Math.hypot(w.dx,w.dz)-1)<1e-9,anchor.name+' approach vector not unit length')
  }
})

test('Phase 3 centre anchor records match the manifest and original 54735f4 placements',()=>{
  // Arco da Porta Nova: manifest record matches the original placement.
  const pn=centreAnchors.find(a=>a.id==='porta-nova')
  assert.equal(pn.record.x,-360.94)
  assert.equal(pn.record.z,-26.82)
  assert.ok(Math.abs(pn.record.angle-1.526)<1e-9)
  // Sé: manifest record matches the original cathedral placement.
  const se=centreAnchors.find(a=>a.id==='se-west-front')
  assert.equal(se.record.x,-201.164)
  assert.equal(se.record.z,10.677)
  assert.ok(Math.abs(se.record.angle-1.366)<1e-9)
  // Praça da República fountain: manifest record matches the shared export.
  const rep=centreAnchors.find(a=>a.id==='republica-fountain')
  assert.equal(rep.record.x,159.36)
  assert.equal(rep.record.z,-154.94)
  // Arcada: manifest record matches the original arcade placement.
  const arc=centreAnchors.find(a=>a.id==='arcada-gallery')
  assert.equal(arc.record.x,126.27)
  assert.equal(arc.record.z,-165.35)
  assert.ok(Math.abs(arc.record.angle-(-2.172))<1e-9)
  // BragaShopping: manifest commercial record matches the original shopping().
  const bs=centreAnchors.find(a=>a.id==='bragashopping-avenida')
  assert.equal(bs.record.x,234.65)
  assert.equal(bs.record.z,-206.45)
  assert.equal(bs.record.building,121590171)
})

test('Phase 3 Porta Nova anchors sit on the arch axis with clear approaches both ways',()=>{
  const {x,z,angle}=world.portaNova
  const [owner,...nearby]=windowAt(x,z)
  const bake=key=>furniture(grid,[],key)
  // The passage runs along the site-frame v axis. Both the west (v=+6) and
  // east (v=-6) anchors must be clear of the pier collision blocks.
  const c=Math.cos(angle),s=Math.sin(angle)
  for(const anchor of centreAnchors.filter(a=>a.id.startsWith('porta-nova'))){
    const w=anchorWorld(anchor)
    for(const key of [owner,...nearby]){
      const walls=new Walls(bake(key).blocks)
      assert.ok(walls.clear({x:w.x,z:w.z}),anchor.name+' blocked at '+[w.x,w.z])
    }
  }
  // The pier centres at u=±2.83 must be solid from both approaches.
  const arch=bake(owner)
  const walls=new Walls(arch.blocks)
  for(const side of [-1,1]){
    assert.ok(!walls.clear({x:x+side*2.83*c,z:z+side*2.83*s}))
  }
})

test('Phase 3 Sé west front approach is clear of street furniture',()=>{
  const {x,z}=world.cathedral
  const anchor=centreAnchors.find(a=>a.id==='se-west-front')
  const w=anchorWorld(anchor)
  const [owner,...nearby]=windowAt(x,z)
  const bake=key=>furniture(grid,[],key)
  // The anchor at site-frame (0,8) sits 8 m in front of the west front.
  // It must be clear in every owning cell.
  for(const key of [owner,...nearby]){
    const walls=new Walls(bake(key).blocks)
    assert.ok(walls.clear({x:w.x,z:w.z}),'Sé anchor blocked in cell '+key)
  }
})

test('Phase 3 Praça da República fountain anchor is clear of the basin collision',()=>{
  const {x,z}=world.republica
  const anchor=centreAnchors.find(a=>a.id==='republica-fountain')
  const w=anchorWorld(anchor)
  const [owner,...nearby]=windowAt(x,z)
  const bake=key=>furniture(grid,[],key)
  const mesh=bake(owner)
  const walls=new Walls(mesh.blocks)
  // The anchor at site-frame (0,12) sits outside the 9.59 m outer rim.
  assert.ok(walls.clear({x:w.x,z:w.z}),'Fountain anchor blocked')
  // The basin centre must be solid.
  assert.ok(!walls.clear({x,z}))
  // The perimeter at radius+1 must be clear all around.
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    assert.ok(walls.clear({x:x+10.59*Math.sin(a),z:z+10.59*Math.cos(a)}))
  }
})

test('Phase 3 centre corridor road IDs are valid packed snapshot roads',()=>{
  for(const id of centreRoadIds){
    const road=snapshot.roads[id]
    assert.ok(road,'Missing road '+id)
    assert.ok(Array.isArray(road.p)&&road.p.length>=4,'Road '+id+' has no polyline')
  }
})

test('Phase 3 centre walk polyline segments are clear of streamed furniture',()=>{
  const {walk}=world.centre
  // Check each consecutive pair of walk points against the furniture in
  // the cells covering both endpoints. Building collision is covered by
  // the existing centre.test.mjs path clearance test.
  for(let i=1;i<walk.length;i++){
    const [x,z]=walk[i-1],[u,v]=walk[i]
    const cellKeys=new Set([...windowAt(x,z),...windowAt(u,v)])
    const blocks=[...cellKeys].flatMap(k=>furniture(grid,chunks.get(k).props,k).blocks)
    const walls=new Walls(blocks)
    const steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/0.5))
    for(let j=0;j<=steps;j++){
      const px=x+(u-x)*j/steps,pz=z+(v-z)*j/steps
      assert.ok(walls.clear({x:px,z:pz}),'Walk blocked at '+[px,pz]+' segment '+i)
    }
  }
})

test('Phase 3 siteFrame round-trips world coordinates for all centre anchors',()=>{
  for(const anchor of centreAnchors){
    const f=siteFrame(anchor.record)
    const [x,z]=f.at(anchor.u,anchor.v)
    const [u,v]=f.local(x,z)
    assert.ok(Math.abs(u-anchor.u)<1e-9,anchor.name+' u round-trip failed')
    assert.ok(Math.abs(v-anchor.v)<1e-9,anchor.name+' v round-trip failed')
  }
})
