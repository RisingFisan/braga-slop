import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode,propCells,propFootprint,gardenModels,resolveGarden} from '../dist/authoring.js'
import {furniture} from '../dist/scenery.js'
import {placements} from '../dist/placements.js'
import {Walls} from '../dist/walk.js'
import {cell,cellSize,windowAt} from '../dist/cells.js'
import {grade} from '../dist/terrain.js'
import {spatialIndex,distribute} from '../world-compiler.mjs'
import {importCity} from './compiled-city.mjs'

const {metadata:{grid}}=importCity()
const UUID='prop/11111111-2222-4333-8444-555555555555'
const KEY2='prop/99999999-8888-4777-8666-555555555555'
// Sol Nascente coordinates (inside the prototype district).
const base={kind:'prop',model:'gardenWall',x:-1397.5,z:2657.7,heading:137.4,length:4}
const roundtrip=rec=>decode(encode(new Map([[UUID,rec]]))).get(UUID)
const bake=prop=>furniture(grid,[prop])
const same=(a,b)=>Buffer.compare(Buffer.from(a.buffer),Buffer.from(b.buffer))===0

test('garden prop records round-trip with optional validated dimensions',()=>{
  const cases=[
    {...base,height:1.4},
    {...base,model:'gardenGate',variant:'car',length:3.9,height:1.34,tint:0xb1b7bc},
    {...base,model:'gardenGate',variant:'wicket',length:1.03},
    {...base,model:'pool',variant:'rectangular',length:6.8,depth:2.4,tint:0x5ebed8},
    {...base,model:'pool',variant:'circular',length:3.384},
    {...base,model:'gardenShed',variant:'leanToRibbed',length:3.364,depth:3.684,height:2.176,tint:0xd4c4a8},
    {kind:'prop',model:'planting',x:base.x,z:base.z,heading:base.heading,variant:'tree',scale:1},
    {kind:'prop',model:'planting',x:base.x,z:base.z,heading:base.heading,variant:'tree',scale:1,index:25},
    {kind:'prop',model:'planting',x:base.x,z:base.z,heading:base.heading,variant:'shrub',scale:1.4,tint:0x658842},
    {...base,variant:'vine',depth:.19,height:1.444},
    {...base,variant:'white',height:1.45},
    {...base,variant:'rail',height:1.432},
    {...base,variant:'portal',height:1.389},
    {...base,variant:'screen',height:1.587},
    {...base,scale:2},
    {...base,model:'gardenShed',variant:'leanTo',length:3.364,depth:3.684,height:2.176,index:3},
    {...base,index:21},
    {...base,variant:'sloped',length:1.3773,height:1.36,tint:0xede6d5},
    {...base,model:'gardenGate',variant:'panel',length:.9786,height:1.42,tint:0xd7d2c5},
    // Bare drafts: omitted fields stay omitted (defaults resolve at bake time).
    {kind:'prop',model:'gardenWall',x:base.x,z:base.z,heading:base.heading},
    {kind:'prop',model:'pool',x:base.x,z:base.z,heading:base.heading},
    {kind:'prop',model:'planting',x:base.x,z:base.z,heading:base.heading},
  ]
  for(const rec of cases){
    const out=roundtrip(rec)
    // Only provided fields are stored: decode preserves the exact shape.
    assert.deepEqual(out,rec)
    // Encode(decode) is stable.
    assert.deepEqual(roundtrip(out),out)
  }
})

test('decoder rejects invalid garden dimensions, enums, fields and keys',()=>{
  const bad=[
    ['wall length too small',{...base,length:.1}],
    ['wall length too large',{...base,length:100}],
    ['wall bad variant',{...base,variant:'picket'}],
    ['wall bad height',{...base,height:9}],
    ['gate with depth',{...base,model:'gardenGate',variant:'car',depth:1}],
    ['pool circular with depth',{...base,model:'pool',variant:'circular',depth:2}],
    ['pool bad variant',{...base,model:'pool',variant:'oval',depth:2}],
    ['shed bad variant',{...base,model:'gardenShed',variant:'barn',depth:2}],
    ['planting with length',{...base,model:'planting',length:2}],
    ['planting bad scale',{...base,model:'planting',scale:9}],
    ['planting negative index',{kind:'prop',model:'planting',x:base.x,z:base.z,heading:base.heading,index:-1}],
    ['planting fractional index',{kind:'prop',model:'planting',x:base.x,z:base.z,heading:base.heading,index:1.5}],
    ['planting oversized index',{kind:'prop',model:'planting',x:base.x,z:base.z,heading:base.heading,index:1000}],
    ['wall negative index',{...base,index:-1}],
    ['wall oversized index',{...base,index:1000}],
    ['gate bad variant',{...base,model:'gardenGate',variant:'picket'}],
    ['shed negative index',{...base,model:'gardenShed',index:-1}],
    ['shed fractional index',{...base,model:'gardenShed',index:2.5}],
    ['legacy bench with length',{kind:'prop',model:'bench',x:-1397,z:2657,heading:0,length:2}],
    ['legacy tree with tint',{kind:'prop',model:'tree',x:-1397,z:2657,heading:0,tint:0x123456}],
    ['bad tint negative',{...base,tint:-1}],
    ['bad tint too large',{...base,tint:0x1000000}],
    ['bad tint fractional',{...base,tint:1.5}],
    ['heading 360',{...base,heading:360}],
    ['non-finite x',{...base,x:NaN}],
  ]
  for(const [name,rec] of bad)
    assert.throws(()=>roundtrip(rec),undefined,name)
  assert.throws(()=>decode(encode(new Map([['prop/not-a-uuid',base]]))),undefined,'bad key')
  // Legacy furniture decodes to exactly its four fields, nothing added.
  const legacy=roundtrip({kind:'prop',model:'bench',x:-1397.5,z:2657.7,heading:66})
  assert.deepEqual(legacy,{kind:'prop',model:'bench',x:-1397.5,z:2657.7,heading:66})
})

test('bare garden drafts bake finite geometry from documented defaults',()=>{
  for(const model of gardenModels){
    const rec={kind:'prop',model,x:-1397.5,z:2657.7,heading:137.4}
    const out=roundtrip(rec)
    assert.deepEqual(out,rec,model+' bare record keeps its exact shape')
    const g=resolveGarden(out)
    const mesh=bake({kind:model,x:out.x,z:out.z,a:out.heading*Math.PI/180,scale:1})
    assert.ok(mesh.positions.length>0&&mesh.positions.every(Number.isFinite),model+' finite geometry')
    assert.equal(mesh.blocks.length,1,model+' collision ring')
    assert.equal(new Walls(mesh.blocks).clear({x:out.x,z:out.z}),false,model+' blocks its centre')
    // Exact footprint cells cover the resolved extent, scale included.
    const keys=propCells(out)
    if(model==='planting'){
      assert.deepEqual(keys,[cell(out.x,out.z).join(',')])
    }else{
      assert.ok(keys.length>=1,model+' footprint cells')
      // Both half-length endpoints sit strictly inside the footprint, so their
      // cells must be covered.
      const a=out.heading*Math.PI/180,h=g.length*g.scale/2
      for(const t of [-1,1])
        assert.ok(keys.includes(cell(out.x+Math.cos(a)*h*t,out.z+Math.sin(a)*h*t).join(',')),
          model+' covers an endpoint cell')
    }
  }
  // Scale stretches both the bake and the footprint cells. The record now
  // round-trips through decode (scale is valid on garden models), closing the
  // old evidence gap where scaled-wall tests bypassed the decoder.
  const scaled=roundtrip({kind:'prop',model:'gardenWall',x:90,z:480,heading:0,length:10,scale:3})
  const g=resolveGarden(scaled)
  assert.equal(g.length*g.scale,30)
  const scaledKeys=propCells(scaled)
  assert.ok(scaledKeys.includes('1,5'),'scaled footprint reaches the far endpoint cell (x=105)')
  assert.ok(scaledKeys.includes('0,5'),'scaled footprint reaches the near endpoint cell (x=75)')
  const mesh=bake({kind:'gardenWall',x:90,z:480,a:0,scale:3,length:10})
  const xs=mesh.blocks[0].rings[0].filter((_,i)=>i%2===0)
  assert.ok(Math.max(...xs)-90>=15-1e-6,'scaled bake half-length')
})

test('legacy furniture geometry and collision rings are unchanged',()=>{
  const a=66*Math.PI/180,x=-1457.9,z=2694.8
  const mesh=bake({kind:'bench',x,z,a,scale:1})
  // Independent recomputation of the documented bench ring formula.
  const ca=Math.cos(a),sa=Math.sin(a)
  const expected=[[-.97,-.32],[-.97,.32],[.97,.32],[.97,-.32]].flatMap(([u,t])=>
    [x+ca*u-sa*t,z+sa*u+ca*t])
  assert.equal(mesh.blocks.length,1)
  const ring=mesh.blocks[0].rings[0]
  assert.equal(ring.length,8)
  for(let i=0;i<8;i++) assert.ok(Math.abs(ring[i]-expected[i])<1e-9,'bench ring point '+i)
  // Deterministic across bakes.
  const again=bake({kind:'bench',x,z,a,scale:1})
  assert.ok(same(mesh.positions,again.positions))
  assert.ok(same(mesh.indices,again.indices))
  // Bin/bollard/lamp/tree rings keep their documented radii.
  for(const [kind,r] of [['bin',.24],['bollard',.13],['classicLamp',.2],['tree',.22]]){
    const m=bake({kind,x,z,a,scale:1})
    const pts=m.blocks[0].rings[0]
    const d=Math.hypot(pts[0]-x,pts[1]-z)
    assert.ok(Math.abs(d-r)<1e-9,kind+' radius '+d)
  }
})

test('every garden model emits finite deterministic geometry with matching collision',()=>{
  const props=[
    {kind:'gardenWall',variant:'cream',length:4,height:1.4,depth:.19},
    {kind:'gardenWall',variant:'white',length:8,height:1.45},
    {kind:'gardenWall',variant:'vine',length:8,height:1.444},
    {kind:'gardenWall',variant:'rail',length:8,height:1.432},
    {kind:'gardenWall',variant:'portal',length:6,height:1.389},
    {kind:'gardenWall',variant:'screen',length:8,height:1.587},
    {kind:'gardenGate',variant:'wicket',length:1.03,height:1.42},
    {kind:'gardenGate',variant:'car',length:3.99,height:1.34,tint:0xb1b7bc},
    {kind:'gardenGate',variant:'panel',length:.9786,height:1.42,tint:0xd7d2c5},
    {kind:'gardenWall',variant:'sloped',length:1.3773,height:1.36,tint:0xede6d5},
    {kind:'gardenWall',variant:'vine',length:8.0191,height:1.444,depth:.187,index:21},
    {kind:'pool',variant:'rectangular',length:6.8,depth:2.4},
    {kind:'pool',variant:'circular',length:3.384},
    {kind:'gardenShed',variant:'leanTo',length:4,depth:3,height:2.331},
    {kind:'gardenShed',variant:'leanToRibbed',length:3.364,depth:3.684,height:2.176,tint:0xd4c4a8},
    {kind:'gardenShed',variant:'leanTo',length:4,depth:3,index:0},
    {kind:'gardenShed',variant:'leanToRibbed',length:3.364,depth:3.684,index:3},
    {kind:'planting',variant:'tree',scale:1},
    {kind:'planting',variant:'shrub',scale:1.2},
  ]
  const x=-1397.5,z=2657.7,a=137.4*Math.PI/180
  for(const p of props){
    const prop={...p,x,z,a,scale:p.scale??1}
    const first=bake(prop),second=bake(prop)
    assert.ok(first.positions.length>0,p.kind+p.variant)
    assert.ok(first.positions.every(Number.isFinite),p.kind+p.variant)
    assert.ok(same(first.positions,second.positions)&&same(first.indices,second.indices),p.kind+' deterministic')
    assert.equal(first.blocks.length,1,p.kind+' one collision ring')
    const ring=first.blocks[0].rings[0]
    assert.ok(ring.length>=4&&ring.every(Number.isFinite))
    // Ring stays within the expected footprint half-extents in the local frame.
    const ca=Math.cos(a),sa=Math.sin(a)
    let maxU=0,maxT=0
    for(let i=0;i<ring.length;i+=2){
      const dx=ring[i]-x,dz=ring[i+1]-z
      maxU=Math.max(maxU,Math.abs(dx*ca+dz*sa))
      maxT=Math.max(maxT,Math.abs(-dx*sa+dz*ca))
    }
    const L=(p.length??1)*(p.scale??1)
    if(p.kind===gardenModels[0]||p.kind==='gardenGate')
      assert.ok(Math.abs(maxU-L/2)<1e-6,p.kind+' ring length '+maxU)
    if(p.kind==='pool'&&p.variant==='circular'){
      // 14-gon approximation of the source collider ring: every vertex sits
      // on the radius, and the polygon stays within it.
      for(let i=0;i<ring.length;i+=2)
        assert.ok(Math.abs(Math.hypot(ring[i]-x,ring[i+1]-z)-L/2)<1e-9,'circular pool ring radius')
      assert.ok(maxU<=L/2+1e-9&&maxT<=L/2+1e-9,'circular pool ring within radius')
    }
    if(p.kind==='gardenShed'||(p.kind==='pool'&&p.variant==='rectangular')){
      assert.ok(Math.abs(maxU-L/2)<1e-6&&Math.abs(maxT-(p.depth*(p.scale??1))/2)<1e-6,p.kind+' ring depth')
    }
    // Collision: the structure blocks its centre; the open street 6 m across
    // the wall line stays walkable (public pavement).
    const walls=new Walls(first.blocks)
    assert.equal(walls.clear({x,z}),false,p.kind+' blocks its centre')
    const street={x:x+Math.sin(a)*6,z:z-Math.cos(a)*6}
    if(p.kind!=='planting') assert.equal(walls.clear(street),true,p.kind+' street stays open')
  }
  // Gate collision: the ring blocks the gate line; the garden-side check
  // passes via the player clearance radius reaching the ring from .2 m out
  // (the original's continuous frontage strip is not replicated ring-for-ring).
  const gate=bake({kind:'gardenGate',variant:'wicket',length:1.03,height:1.42,x,z,a,scale:1})
  const gw=new Walls(gate.blocks)
  const behind={x:x-Math.sin(a)*.2,z:z+Math.cos(a)*.2}
  assert.equal(gw.clear(behind),false,'gate blocks the garden side (original frontage strip)')
  assert.equal(gw.clear({x:x+Math.sin(a)*2,z:z-Math.cos(a)*2}),true,'street side of gate open')
})

test('planting and vine walls keep source-scale heights',()=>{
  const span=mesh=>{let lo=Infinity,hi=-Infinity
    for(let i=1;i<mesh.positions.length;i+=3){lo=Math.min(lo,mesh.positions[i]);hi=Math.max(hi,mesh.positions[i])}
    return hi-lo}
  // Source smallTree: H=2.741+.31*sin(.63*seed), r=1.341+.302*cos(seed*9.993),
  // top crown blob centred at H+1.498 with half-height r*.734.
  const x=-1404.5295,z=2657.1268
  const seed=Math.abs(Math.round(31*x+47*z))
  const H=2.741+.31*Math.sin(.63*seed),r=1.341+.302*Math.cos(seed*9.993)
  const h1=span(bake({kind:'planting',variant:'tree',x,z,a:0,scale:1}))
  const expected=H+1.498+r*.734
  assert.ok(Math.abs(h1-expected)<.6,`young tree height ${h1.toFixed(2)} m vs source ~${expected.toFixed(2)} m`)
  // Scale applies exactly once (no double-multiplied heights).
  const h2=span(bake({kind:'planting',variant:'tree',x,z,a:0,scale:2}))
  assert.ok(Math.abs(h2-2*h1)<.15,`scaled tree ${h2.toFixed(2)} m vs 2x ${h1.toFixed(2)} m`)
  // Source identity: a reviewed record carries the smallTree argument i
  // (groups row n*23+i); the bake derives seed=i*31+7 and crown angle i*.361
  // exactly as solnascenteGardens.js smallTree, not the position hash.
  const sourceTop=i=>{const s=i*31+7
    const H=2.741+.31*Math.sin(.63*s),r=1.341+.302*Math.cos(s*9.993)
    return H+1.498+r*.734}
  const indexed=span(bake({kind:'planting',variant:'tree',x,z,a:0,scale:1,index:25}))
  assert.ok(Math.abs(indexed-sourceTop(25))<.6,
    `index 25 tree ${indexed.toFixed(2)} m vs source seed 782 ~${sourceTop(25).toFixed(2)} m`)
  const indexed27=span(bake({kind:'planting',variant:'tree',x,z,a:0,scale:1,index:27}))
  assert.ok(Math.abs(indexed27-sourceTop(27))<.6,
    `index 27 tree ${indexed27.toFixed(2)} m vs source seed 844 ~${sourceTop(27).toFixed(2)} m`)
  // The index overrides the position hash: the same index at the two smoke
  // positions bakes identical local X/Z offsets (only terrain height differs).
  const p1=bake({kind:'planting',variant:'tree',x:-1404.5295,z:2657.1268,a:0,scale:1,index:25})
  const p2=bake({kind:'planting',variant:'tree',x:-1396.7405,z:2649.5896,a:0,scale:1,index:25})
  assert.equal(p1.positions.length,p2.positions.length,'same index, same vertex count')
  // Float32 world coordinates near 1400 m round to ~2e-4, so compare offsets
  // with a tolerance well above that but far below any geometric difference.
  let offsetsMatch=true
  for(let i=0;i<p1.positions.length;i+=3){
    if(Math.abs(p1.positions[i]+1404.5295-(p2.positions[i]+1396.7405))>1e-3) offsetsMatch=false
    if(Math.abs(p1.positions[i+2]-2657.1268-(p2.positions[i+2]-2649.5896))>1e-3) offsetsMatch=false
  }
  assert.ok(offsetsMatch,'source index drives geometry independent of position')
  // Crown angle follows i*.361, not seed*.361: this position's hash seed
  // equals 25*31+7=782, so with no index the bake uses the same sizes but
  // seed-based crown angles; the two meshes must therefore differ.
  const hx=-702.52,hz=480
  assert.equal(Math.abs(Math.round(31*hx+47*hz)),782,'hash seed at the isolation position')
  const hashed=bake({kind:'planting',variant:'tree',x:hx,z:hz,a:0,scale:1})
  const sourced=bake({kind:'planting',variant:'tree',x:hx,z:hz,a:0,scale:1,index:25})
  assert.ok(!same(hashed.positions,sourced.positions),'crown angle follows the source index, not the seed')
  // Source partition() gives vine rows three foliage ellipses per section on
  // top of the coloured wall (solnascenteGardens.js) — real geometry above
  // the wall, not just a wall colour.
  const vineMesh=bake({kind:'gardenWall',variant:'vine',x,z,a:0,scale:1,length:8,height:1.444})
  const plainMesh=bake({kind:'gardenWall',variant:'cream',x,z,a:0,scale:1,length:8,height:1.444})
  assert.ok(vineMesh.positions.length>plainMesh.positions.length+500,
    'vine row carries source foliage geometry above the wall')
  const hv=span(vineMesh),plain=span(plainMesh)
  assert.ok(hv>plain+.2,`vine foliage rises above the plain wall (${hv.toFixed(2)} m vs ${plain.toFixed(2)} m)`)
})

test('walls split into source sections and pools keep water below the rim',()=>{
  const x=-1397.5,z=2657.7,a=137.4*Math.PI/180
  // partition(): ceil(worldLength/5.276) sections — smoke row 20 (8.372 m)
  // splits into two ~4.186 m sections, doubling the section geometry.
  const short=bake({kind:'gardenWall',variant:'cream',x,z,a,scale:1,length:4,height:1.4})
  const long=bake({kind:'gardenWall',variant:'cream',x,z,a,scale:1,length:8.372,height:1.416})
  assert.ok(long.positions.length>short.positions.length*1.5,
    'row 20 (8.372 m) splits into two ~4.186 m sections')
  // Circular pool (solnascenteCourts.js): basin top .8605, ivory rim beams at
  // .846 and ladder rails to ~1.17 all stand above the .762 water plane.
  const pool=bake({kind:'pool',variant:'circular',x,z,a,scale:1,length:3.384})
  let hi=-Infinity
  for(let i=1;i<pool.positions.length;i+=3) hi=Math.max(hi,pool.positions[i])
  const ground=grade(grid,x,z)+.02
  assert.ok(hi>ground+.762+.05,'circular pool rim stands above the water plane')
  // Rectangular pool: coping centred .654 (top ~.696) and the source ladder
  // rails rising to ~.944 — the old bake protruded walls to .77 with no ladder.
  const rect=bake({kind:'pool',variant:'rectangular',x,z,a,scale:1,length:6.8,depth:2.4})
  let rhi=-Infinity
  for(let i=1;i<rect.positions.length;i+=3) rhi=Math.max(rhi,rect.positions[i])
  assert.ok(rhi>ground+.9&&rhi<ground+1.0,'rectangular pool ladder rails rise to ~.94 per source')
  // Shed rows are index-driven (solnascenteCourts.js leanTo): i=0 keeps the
  // chimney and the taller H=2.331 body; i=3 is the low ribbed H=2.176 row.
  const spanOf=m=>{let lo=Infinity,hi2=-Infinity
    for(let i=1;i<m.positions.length;i+=3){lo=Math.min(lo,m.positions[i]);hi2=Math.max(hi2,m.positions[i])}
    return hi2-lo}
  const s0=spanOf(bake({kind:'gardenShed',variant:'leanTo',x,z,a,scale:1,length:4,depth:3,index:0}))
  const s3=spanOf(bake({kind:'gardenShed',variant:'leanToRibbed',x,z,a,scale:1,length:3.364,depth:3.684,index:3}))
  assert.ok(s0>s3+.3,'shed row i=0 (chimney, H=2.331) stands taller than i=3 (H=2.176)')
})

test('source special cases: row 21 panels, solid gates, pool ladders and steps',()=>{
  const x=-1397.5,z=2657.7,a=137.4*Math.PI/180
  const ground=grade(grid,x,z)+.02
  const bakeP=p=>furniture(grid,[{x,z,a,scale:1,...p}])
  // Local frame extents of a baked mesh (inverse of the prop transform).
  const extents=m=>{
    const ca=Math.cos(a),sa=Math.sin(a)
    let maxU=0,maxT=0,maxY=-Infinity
    for(let i=0;i<m.positions.length;i+=3){
      const dx=m.positions[i]-x,dz=m.positions[i+2]-z
      maxU=Math.max(maxU,Math.abs(dx*ca+dz*sa))
      maxT=Math.max(maxT,Math.abs(-dx*sa+dz*ca))
      maxY=Math.max(maxY,m.positions[i+1]-ground)
    }
    return {maxU,maxT,maxY}
  }
  // walls[] row 21 (index 21): pale metal panels — no fence, piers or foliage.
  const row21=bakeP({kind:'gardenWall',variant:'vine',length:8.0191,height:1.444,depth:.187,index:21})
  const vineRow=bakeP({kind:'gardenWall',variant:'vine',length:8.0191,height:1.444,depth:.187})
  assert.ok(row21.positions.length<vineRow.positions.length/2,
    'row 21 skips fence, piers and vine foliage')
  // 2 sections x (panel + 3 rails + 2 posts) x 24 box vertices.
  assert.equal(row21.positions.length/3,2*6*24,'row 21 panel geometry count')
  // Generic wicket: solid slab (24) + 5 zero-thickness baluster quads (4
  // verts each) + 2 stiles + handle + top rail (24 each) = 140 vertices.
  const wicket=bakeP({kind:'gardenGate',variant:'wicket',length:1.03,height:1.42})
  assert.equal(wicket.positions.length/3,140,'wicket solid slab and overlay count')
  // forecourt33 pedestrian gate: solid panel + 3 vertical + 2 horizontal frames.
  const panel=bakeP({kind:'gardenGate',variant:'panel',length:.9786,height:1.42,tint:0xd7d2c5})
  assert.equal(panel.positions.length/3,6*24,'pedestrian gate solid panel and frame count')
  // Pools: ladder rails and zinc steps in BOTH variants (source pool()).
  const circ=extents(bakeP({kind:'pool',variant:'circular',length:3.384}))
  assert.ok(Math.abs(circ.maxY-1.168)<.01,'circular pool ladder top at ~1.17')
  assert.ok(Math.abs(circ.maxT-(3.384/2+.1545))<.01,'circular pool steps reach r+.1545')
  const rect=extents(bakeP({kind:'pool',variant:'rectangular',length:6.8,depth:2.4}))
  assert.ok(Math.abs(rect.maxY-.944)<.01,'rectangular pool ladder top at ~.94')
  assert.ok(Math.abs(rect.maxT-(2.4/2+.1545))<.01,'rectangular pool steps reach D/2+.1545')
})

test('long walls distribute across cell seams and survive eviction without duplicates',()=>{
  // Cell size 96 m: a 60 m wall centred at x=90 crosses the x=96 seam.
  const keys=[]
  for(let cx=-1;cx<=3;cx++) for(let cz=4;cz<=6;cz++) keys.push(cx+','+cz)
  const index=spatialIndex(new Map(keys.map(k=>[k,{buildings:[],roads:[]}])))
  const wall={kind:'prop',model:'gardenWall',x:90,z:480,heading:0,length:60,height:1.4,variant:'cream'}
  const bench={kind:'prop',model:'bench',x:90,z:480,heading:0}
  const cells=distribute(index,keys,new Map([[UUID,wall],[KEY2,bench]]))
  const has=(k,id)=>cells.get(k)?.[id]!==undefined
  // Exact footprint cells only: the wall's capstone depth straddles the z=480
  // seam, so it covers four cells; the legacy bench keeps its centre cell.
  assert.ok(has('0,5',UUID)&&has('1,5',UUID),'wall covers both seam cells')
  assert.ok(has('0,4',UUID)&&has('1,4',UUID),'wall depth crosses the z seam')
  assert.ok(!has('2,5',UUID),'no distribution past the exact footprint')
  assert.ok(has('0,5',KEY2)&&!has('1,5',KEY2)&&!has('-1,5',KEY2),'legacy bench keeps its centre cell only')
  // propCells drives both distribution and streaming residency.
  assert.deepEqual(propCells(bench),['0,5'])
  assert.deepEqual(propCells(wall).sort(),['0,4','0,5','1,4','1,5'])
  // placements(): resident while ANY touched cell is resident.
  const edits=new Map([[UUID,wall]])
  const resident=ks=>new Map(ks.map(k=>[k,{}]))
  const baked=placements(grid,resident(['0,5']),edits,new Map())
  assert.equal(baked.size,1,'baked from the west cell')
  const mesh=baked.get(UUID).mesh
  assert.ok(mesh.positions.length>0&&mesh.blocks.length===1)
  const east=placements(grid,resident(['1,5']),edits,new Map())
  assert.equal(east.size,1,'baked from the east cell')
  assert.ok(same(mesh.positions,east.get(UUID).mesh.positions),'identical buffers from either side')
  assert.equal(placements(grid,resident(['0,4']),edits,new Map()).size,1,'baked from the depth-side cell')
  assert.equal(placements(grid,resident(['2,5']),edits,new Map()).size,0,'retired when untouched cells only')
  assert.equal(placements(grid,resident([]),edits,new Map()).size,0,'retired when evicted')
  // Cache reuse and re-bake determinism across eviction.
  const again=placements(grid,resident(['0,5','1,5']),edits,baked)
  assert.equal(again.get(UUID),baked.get(UUID),'unchanged record reuses the cached mesh')
  const moved=placements(grid,resident(['0,5','1,5']),new Map([[UUID,{...wall,length:40}]]),baked)
  assert.notEqual(moved.get(UUID),baked.get(UUID),'changed dimension re-bakes')
  const fresh=placements(grid,resident(['0,5','1,5']),edits,new Map())
  assert.ok(same(fresh.get(UUID).mesh.positions,mesh.positions),'re-bake after eviction is deterministic')
  assert.equal(fresh.size,1,'exactly one copy per stable ID (no duplicates)')
})

test('a wall crossing a cell between its endpoints stays live and distributed there',()=>{
  // Regression: this wall's centre and endpoints fall only in cells -16,27 and
  // -15,26, but its body crosses -15,27 (centreline clip fraction
  // 0.6178511301977583..0.8535533905932747). Sample-based residency dropped
  // the wall when only -15,27 was resident even though the compiler had
  // distributed the record there. Exact footprint cells close the gap on both
  // paths through the shared propCells.
  const wall={kind:'prop',model:'gardenWall',x:-1445,z:2607,heading:315,length:60,scale:1}
  assert.deepEqual(propCells(wall).sort(),['-15,26','-15,27','-16,27'])
  const edits=new Map([[UUID,wall]])
  const resident=ks=>new Map(ks.map(k=>[k,{}]))
  assert.equal(placements(grid,resident(['-15,27']),edits,new Map()).size,1,'live from the crossed cell')
  assert.equal(placements(grid,resident(['-16,27']),edits,new Map()).size,1,'live from the centre cell')
  assert.equal(placements(grid,resident(['-15,26']),edits,new Map()).size,1,'live from the far endpoint cell')
  assert.equal(placements(grid,resident(['-16,26']),edits,new Map()).size,0,'retired from the untouched diagonal cell')
  assert.equal(placements(grid,resident(['-14,27']),edits,new Map()).size,0,'retired one cell past the end')
  // The compiler distributes the record to exactly the same cells.
  const keys=[]
  for(let cx=-17;cx<=-14;cx++) for(let cz=25;cz<=28;cz++) keys.push(cx+','+cz)
  const index=spatialIndex(new Map(keys.map(k=>[k,{buildings:[],roads:[]}])))
  const cells=distribute(index,keys,new Map([[UUID,wall]]))
  for(const key of propCells(wall))
    assert.ok(cells.get(key)?.[UUID]!==undefined,'distributed to '+key)
  assert.ok(cells.get('-16,26')?.[UUID]===undefined,'not distributed to the untouched diagonal cell')
})

test('garden smoke proposal decodes, distributes, bakes and dedups against houses',()=>{
  const text=readFileSync(new URL('../../.cache/remake/proposals/solnascente-garden-smoke.json',import.meta.url),'utf8')
  const edits=decode(text)
  assert.ok(edits.size>=8,'smoke proposal record count')
  for(const [key,edit] of edits){
    assert.ok(key.startsWith('prop/'))
    assert.ok(gardenModels.includes(edit.model),key+' garden model')
  }
  let index,keys
  if(process.env.BRAGA_TEST_IMPORT){
    const saved=JSON.parse(readFileSync(process.env.BRAGA_TEST_IMPORT+'/index.json','utf8'))
    index=saved.index; keys=saved.keys
  }else{
    const {chunks}=importCity()
    index=spatialIndex(chunks); keys=[...chunks.keys()]
  }
  const cells=distribute(index,keys,edits)
  let placements=0
  for(const records of cells.values()) placements+=Object.keys(records).length
  assert.ok(placements>=edits.size,'every smoke prop distributed')
  // Every prop bakes finite geometry with a collision ring.
  for(const [key,edit] of edits){
    const mesh=furniture(grid,[{kind:edit.model,x:edit.x,z:edit.z,a:edit.heading*Math.PI/180,
      scale:edit.scale??1,...edit.length!==undefined&&{length:edit.length},
      ...edit.height!==undefined&&{height:edit.height},...edit.depth!==undefined&&{depth:edit.depth},
      ...edit.variant!==undefined&&{variant:edit.variant},...edit.tint!==undefined&&{tint:edit.tint},
      ...edit.index!==undefined&&{index:edit.index}}])
    assert.ok(mesh.positions.length>0&&mesh.positions.every(Number.isFinite),key)
    assert.equal(mesh.blocks.length,1,key+' collision ring')
  }
  // Dedup: no prop FOOTPRINT point inside a house ring from the validated
  // full proposal (centre-only checks missed edge overlaps). Sample points
  // come from the shared propFootprint extents, mirroring the generator.
  const full=JSON.parse(readFileSync(new URL('../../.cache/remake/proposals/solnascente-house-full.json',import.meta.url),'utf8'))
  const inside=(ring,x,z)=>{
    let inside=false
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const ax=ring[j],az=ring[j+1],bx=ring[i],bz=ring[i+1]
      if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside
    }
    return inside
  }
  const samplePoints=edit=>{
    const fp=propFootprint(edit)
    if(fp.kind==='point') return [[edit.x,edit.z]]
    if(fp.kind==='disc') return [[edit.x,edit.z],[edit.x+fp.r,edit.z],[edit.x-fp.r,edit.z],[edit.x,edit.z+fp.r],[edit.x,edit.z-fp.r]]
    const a=edit.heading*Math.PI/180,c=Math.cos(a),s=Math.sin(a),pts=[[edit.x,edit.z]]
    for(const u of [-1,1]) for(const t of [-1,1])
      pts.push([edit.x+c*fp.halfL*u-s*fp.halfT*t,edit.z+s*fp.halfL*u+c*fp.halfT*t])
    return pts
  }
  for(const [key,edit] of edits){
    for(const houseKey of Object.keys(full.edits)){
      const owner=index[houseKey.replace('house/','building/')]
      if(owner?.ring) for(const [px,pz] of samplePoints(edit))
        assert.equal(inside(owner.ring,px,pz),false,key+' footprint inside '+houseKey)
    }
  }
})
