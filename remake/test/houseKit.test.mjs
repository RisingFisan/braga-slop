import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Color} from 'three'
import {Finish} from '../finishes.mjs'
import {bake} from '../dist/buildings.js'
import {bakeHouse,houseEditFor,resolveHouse} from '../dist/houseKit.js'
import {decode,encode,houseKey,identity,ownerKey} from '../dist/authoring.js'
import {houseKit} from '../dist/houseCatalog.js'
import {project} from '../dist/preview.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'
import {compatible,distribute} from '../world-compiler.mjs'

const ring=[0,0,12,0,12,9,0,9]
const source={id:12345,rings:[ring],row:1,base:0,low:0,floors:2,roof:true,height:7}
const archetypes=['modern-flat','classic-pitched','terrace-bold','brick-pier','brick-tower','corner-villa','garden-shed']
// Records carry an explicit directed front edge (ring edge 0, forward).
const record=a=>decode(encode(new Map([['house/12345',{kind:'house',archetype:a,front:{edge:[0,0,12,0]}}]]))).get('house/12345')
const same=(a,b)=>Buffer.compare(Buffer.from(a.buffer),Buffer.from(b.buffer))===0

// Distance from a point to the ring polygon: 0 inside, else nearest edge.
function outsideDistance(ring,x,z){
  let inside=false,best=Infinity
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const ax=ring[j],az=ring[j+1],bx=ring[i],bz=ring[i+1]
    const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz
    const t=l2?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2)):0
    best=Math.min(best,Math.hypot(x-ax-t*dx,z-az-t*dz))
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside
  }
  return inside?0:best
}

test('all seven archetypes bake finite, nonempty, deterministic packets',()=>{
  for(const a of archetypes){
    const r=record(a)
    const first=bakeHouse(source,r),second=bakeHouse(source,r)
    assert.ok(first.positions.length>0,a)
    assert.ok(first.positions.every(Number.isFinite),a)
    assert.ok(first.colors.every(Number.isFinite),a)
    assert.ok(first.normals.every(Number.isFinite),a)
    assert.equal(first.masonry.length,first.positions.length/3,a)
    assert.equal(first.indices.length%3,0,a)
    // Same input gives identical buffers across two bakes and after eviction.
    assert.ok(same(first.positions,second.positions),a)
    assert.ok(same(first.colors,second.colors),a)
    assert.ok(same(first.indices,second.indices),a)
    const rebaked=bakeHouse(source,r)
    assert.ok(same(first.positions,rebaked.positions),a+' rebake')
    // The packet keeps the source rings and marks its derived source.
    assert.deepEqual(first.rings,source.rings,a)
    assert.equal(first.original,source,a)
    assert.equal(first.source.house,JSON.stringify(r),a)
    assert.equal(first.source.height,resolveHouse(r).eaves,a)
  }
})

test('house geometry stays near the snapshot ring and collision is unchanged',()=>{
  for(const a of archetypes){
    const r=record(a),resolved=resolveHouse(r)
    const pkt=bakeHouse(source,r)
    const pos=pkt.positions
    // Roof offset vertices are miter-clamped to 2*maxOverhang+.01 from their
    // ring vertex; facade elements (fins, piers, porches, stairs, eaves)
    // project at most 2 m. Collision itself derives from the rings alone.
    const bound=Math.max(2*Math.max(resolved.overhangFront,resolved.overhangSide)+.01,2)+1e-6
    for(let i=0;i<pos.length;i+=3)
      assert.ok(outsideDistance(ring,pos[i],pos[i+2])<=bound,
        a+' vertex '+i/3+' escapes the ring bound')
    // Every ring vertex appears as a wall-bottom vertex: walls sit on the ring.
    for(let i=0;i<ring.length;i+=2){
      let found=false
      for(let k=0;k<pos.length;k+=3)
        if(Math.abs(pos[k]-ring[i])<1e-6&&Math.abs(pos[k+2]-ring[i+1])<1e-6&&
          Math.abs(pos[k+1]-(source.low-.1))<1e-6){found=true;break}
      assert.ok(found,a+' ring vertex '+i/2+' has no wall bottom')
    }
    // Collision derives from the packet rings, identical to the source building.
    const probes=[]
    for(let x=-2;x<=14;x+=2) for(let z=-2;z<=11;z+=2) probes.push({x,z})
    const fromPacket=new Walls([pkt]),fromSource=new Walls([source])
    for(const p of probes) assert.equal(fromPacket.clear(p),fromSource.clear(p),a+' collision at '+p.x+','+p.z)
  }
})

test('the directed front edge drives orientation; a reversed edge never silently mirrors',()=>{
  // Asymmetric two-home record with per-home entrances. Ring edge 0 runs
  // (0,0)->(12,0) with outward -z, so physical right viewed from the street
  // is -x. entrances[home] is the original garage/driveway side (physical
  // right when positive); the door sits opposite. Door handles are the
  // 0xe4b665 panels at out=.1 (z=-.1), giving independently computable x.
  const base={kind:'house',archetype:'classic-pitched',massing:{homes:2,eaves:7.2},entrances:[1,-1]}
  const fwd=decode(encode(new Map([['house/12345',{...base,front:{edge:[0,0,12,0]}}]]))).get('house/12345')
  const rev=decode(encode(new Map([['house/12345',{...base,front:{edge:[12,0,0,0]}}]]))).get('house/12345')
  const handle=new Color(0xe4b665)
  const handles=pkt=>{
    const xs=[]
    for(let i=0;i<pkt.positions.length;i+=3){
      const k=i/3
      if(Math.abs(pkt.positions[i+2]+.1)>1e-6) continue
      if(Math.abs(pkt.colors[i]-handle.r)>1e-6||Math.abs(pkt.colors[i+1]-handle.g)>1e-6||
        Math.abs(pkt.colors[i+2]-handle.b)>1e-6) continue
      xs.push(pkt.positions[i])
    }
    // Cluster the two handle panels (each spans .08 in x).
    xs.sort((a,b)=>a-b)
    const centres=[]
    for(const x of xs){
      const last=centres[centres.length-1]
      if(last!==undefined&&x-last[1]<.2) last[1]=x
      else centres.push([x,x])
    }
    return centres.map(([a,b])=>(a+b)/2)
  }
  // Forward edge [0,0,12,0]: uRec=+x, mirrorRec=-1 (physical right is -x).
  // home 0 (cu=3, entrances 1): door at 3+1.32=4.32, handle centre 4.66.
  // home 1 (cu=9, entrances -1): door at 9-1.32=7.68, handle centre 8.02.
  assert.deepEqual(handles(bakeHouse(source,fwd)).map(v=>Math.round(v*100)/100),[4.66,8.02])
  // Reversed edge [12,0,0,0]: flip=true, uRec=-x, mirrorRec=+1, S(u)=12-u.
  // home 0: door record-u 1.68 -> x 10.32, handle centre 9.98.
  // home 1: door record-u 10.32 -> x 1.68, handle centre 1.34.
  assert.deepEqual(handles(bakeHouse(source,rev)).map(v=>Math.round(v*100)/100),[1.34,9.98])
  // The two bakes genuinely differ: the record direction changed the layout.
  assert.ok(!same(bakeHouse(source,fwd).positions,bakeHouse(source,rev).positions))
})

test('side and rear elevations carry deterministic windows, not blank walls',()=>{
  const pkt=bakeHouse(source,record('classic-pitched'))
  const pos=pkt.positions,mas=pkt.masonry
  // Ring [0,0,12,0,12,9,0,9], front edge 0 (z=0). Side edge 1 outward +x,
  // rear edge 2 outward +z, side edge 3 outward -x. Window glass sits at
  // out=.07 from each edge.
  let sidePlus=0,rear=0,sideMinus=0
  for(let i=0;i<pos.length;i+=3){
    if(mas[i/3]!==Finish.glass) continue
    const x=pos[i],z=pos[i+2]
    if(x>12.05&&x<12.2) sidePlus++
    if(z>9.05&&z<9.2) rear++
    if(x<-.05&&x>-.2) sideMinus++
  }
  assert.ok(sidePlus>0,'no windows on the +x side elevation')
  assert.ok(rear>0,'no windows on the rear elevation')
  assert.ok(sideMinus>0,'no windows on the -x side elevation')
  // The garden shed (windowStyle none) keeps its elevations closed.
  const shed=bakeHouse(source,record('garden-shed'))
  let shedGlass=0
  for(let i=0;i<shed.positions.length;i+=3)
    if(shed.masonry[i/3]===Finish.glass&&shed.positions[i+2]>9.05) shedGlass++
  assert.equal(shedGlass,0)
})

test('multi-home rows show party-wall piers at internal lot boundaries',()=>{
  const r=decode(encode(new Map([['house/12345',{kind:'house',archetype:'classic-pitched',
    front:{edge:[0,0,12,0]},massing:{homes:3,eaves:7.2}}]]))).get('house/12345')
  const pkt=bakeHouse(source,r)
  const pos=pkt.positions
  // Lot width 4; internal boundaries at x=4 and x=8 with piers at out=.045
  // (z=-.045) running the full height.
  for(const bx of [4,8]){
    let found=false
    for(let i=0;i<pos.length;i+=3)
      if(Math.abs(pos[i]-bx)<.08&&Math.abs(pos[i+2]+.045)<1e-6&&pos[i+1]>3){found=true;break}
    assert.ok(found,'no party pier at x='+bx)
  }
})

test('brick and ceramic records never collapse to all-plain flat walls',()=>{
  // Brick reads as coursed masonry (Finish.ashlar courses with joints).
  const brick=bakeHouse(source,record('brick-pier'))
  let ashlar=0,plain=0
  for(const m of brick.masonry){if(m===Finish.ashlar)ashlar++;if(m===Finish.plain)plain++}
  assert.ok(ashlar>0,'brick record produced no coursed masonry vertices')
  assert.ok(plain<brick.masonry.length,'brick record is all plain')
  // Ceramic walls carry glazed-tile cladding (azulejos.ts tile patterns).
  const ceramicRec=decode(encode(new Map([['house/12345',{kind:'house',archetype:'terrace-bold',
    variant:'oxide',front:{edge:[0,0,12,0]}}]]))).get('house/12345')
  const ceramic=bakeHouse(source,ceramicRec)
  assert.ok(ceramic.tiles&&ceramic.tiles.length>0,'ceramic record produced no tile cladding')
  for(const t of ceramic.tiles){
    assert.ok(t.start>=0&&t.start<ceramic.positions.length/3)
    assert.ok(t.pattern>=1&&t.pattern<=3)
  }
})

test('brick-pier bakes an octagonal porthole, recessed balconies and a deep eave',()=>{
  const r=decode(encode(new Map([['house/12345',{kind:'house',archetype:'brick-pier',
    front:{edge:[0,0,12,0]},massing:{homes:1,eaves:8.05}}]]))).get('house/12345')
  const pkt=bakeHouse(source,r)
  const pos=pkt.positions,mas=pkt.masonry
  // Octagonal porthole on the pier face (out=.39): glass fan vertices at
  // z=-(.39+.06)..-(.39+.07); 8 triangles give well over 16 glass vertices.
  let porthole=0
  for(let i=0;i<pos.length;i+=3)
    if(mas[i/3]===Finish.glass&&Math.abs(pos[i+2]+.45)<.02) porthole++
  assert.ok(porthole>=16,'porthole did not produce an octagonal glass fan')
  // Recessed balcony spandrel bands project at out=.34 (z=-.34) on upper floors.
  let bands=0
  for(let i=0;i<pos.length;i+=3)
    if(Math.abs(pos[i+2]+.34)<1e-6&&pos[i+1]>2) bands++
  assert.ok(bands>0,'no projecting balcony spandrel bands')
  // Deep ivory eave projects ~1.4 m at the top of the front edge.
  let eave=0
  for(let i=0;i<pos.length;i+=3)
    if(pos[i+2]<-1.3&&pos[i+1]>7) eave++
  assert.ok(eave>0,'no deep front eave')
})

test('brick-tower rises a stair tower through the eaves and lays PV on the roof',()=>{
  const pkt=bakeHouse(source,record('brick-tower'))
  const pos=pkt.positions,mas=pkt.masonry
  const h=resolveHouse(record('brick-tower')).eaves
  // Stair tower breaks through the eaves near the wall plane (z in -.6..-.3).
  let tower=0
  for(let i=0;i<pos.length;i+=3)
    if(pos[i+1]>h+.2&&pos[i+2]<-.3&&pos[i+2]>-.6) tower++
  assert.ok(tower>0,'no stair tower above the eaves')
  // PV array: glass-finish vertices raised above the roof surface.
  let pv=0
  for(let i=0;i<pos.length;i+=3)
    if(mas[i/3]===Finish.glass&&pos[i+1]>h+.05) pv++
  assert.ok(pv>0,'no PV panels above the roof')
})

test('modern-flat recesses its garage door behind the wall plane',()=>{
  const pkt=bakeHouse(source,record('modern-flat'))
  const pos=pkt.positions,mas=pkt.masonry
  // The recessed garage door sits at out=-.22, i.e. INSIDE the ring (z>0).
  let recessed=0
  for(let i=0;i<pos.length;i+=3)
    if(mas[i/3]===Finish.board&&pos[i+2]>.2) recessed++
  assert.ok(recessed>0,'garage door is not recessed behind the wall plane')
})

test('preview dispatch selects house over facade and removal restores the generic packet',()=>{
  const generic=bake(source)
  const tiles=[{roads:[],packets:[generic]}]
  const house=record('classic-pitched')
  const facade={kind:'facade',tint:0xd9c215}
  const houseEdits=decode(encode(new Map([['house/12345',house]])))
  const both=decode(encode(new Map([['house/12345',house],['building/12345',facade]])))
  const facadeOnly=decode(encode(new Map([['building/12345',facade]])))
  // House record bakes through the kit path.
  const first=project(tiles,houseEdits,new Map()).active.get(1)
  assert.equal(first.source.house,JSON.stringify(houseEdits.get('house/12345')))
  assert.ok(!same(first.positions,generic.positions))
  // House wins over a facade record on the same source.
  const rival=project(tiles,both,new Map()).active.get(1)
  assert.ok(same(rival.positions,first.positions))
  // A facade record alone still takes the facade path.
  const facaded=project(tiles,facadeOnly,new Map()).active.get(1)
  assert.equal(facaded.source.house,undefined)
  assert.ok(!same(facaded.positions,first.positions))
  // Unchanged record reuses the cached packet.
  const again=project(tiles,houseEdits,new Map([[1,first]])).active.get(1)
  assert.equal(again,first)
  // Removal from a house packet re-bakes the generic packet.
  const houseTiles=[{roads:[],packets:[first]}]
  const removed=project(houseTiles,new Map(),new Map()).active.get(1)
  assert.ok(same(removed.positions,generic.positions))
  assert.equal(removed.source.house,undefined)
  // Undo back to the house record restores the house buffers.
  const undone=project(houseTiles,houseEdits,new Map([[1,removed]])).active.get(1)
  assert.ok(same(undone.positions,first.positions))
  // A facade draft on a house packet rebakes the facade, not the house.
  const backToFacade=project(houseTiles,facadeOnly,new Map([[1,first]])).active.get(1)
  assert.ok(same(backToFacade.positions,facaded.positions))
})

test('house dispatch never targets landmarks, walk-in venues or store units',()=>{
  const get=()=>record('modern-flat')
  assert.ok(houseEditFor(source,get))
  assert.equal(houseEditFor({...source,venue:{}},get),undefined)
  assert.equal(houseEditFor({...source,store:'store/x/1'},get),undefined)
  assert.equal(houseEditFor({...source,id:world.cathedral.building},get),undefined)
  // Key translation round-trips between identity, house key and owner key.
  assert.equal(houseKey(identity(source)),'house/12345')
  assert.equal(ownerKey(houseKey(identity(source))),identity(source))
  const anonymous={...source,id:0}
  assert.equal(houseKey(identity(anonymous)),'house/ring:'+ring.join(','))
  assert.equal(ownerKey(houseKey(identity(anonymous))),identity(anonymous))
})

// Independent source data: the original plot table and the pilot extraction.
const plotsSrc=readFileSync(new URL('../../src/world/sites/solnascentePlots.js',import.meta.url),'utf8')
const pilot=JSON.parse(readFileSync(new URL('../../.cache/remake/house-kit/solnascente-pilot.json',import.meta.url),'utf8'))
const smoke=JSON.parse(readFileSync(new URL('../../.cache/remake/proposals/solnascente-house-smoke.json',import.meta.url),'utf8'))
const colours={stone:0xe6d7bf,bone:0xf5ebd6,white:0xf4f3ec}
const table=new Map()
for(const m of plotsSrc.matchAll(/\[(\d+),'(\w+)',([^,]+),(\d+),([\d.]+),(0x[0-9a-fA-F]+|\w+)(?:,(-?[\d.]+))?\]/g)){
  const face=Function('return '+m[3].replace(/pi/g,'Math.PI'))()
  const tint=m[6].startsWith('0x')?parseInt(m[6],16):colours[m[6]]
  table.set(Number(m[1]),{treatment:m[2],face,homes:Number(m[4]),eaves:Number(m[5]),tint,gate:m[7]===undefined?null:Number(m[7])})
}

test('smoke records match the original plot table and pilot extraction',()=>{
  assert.equal(Object.keys(smoke.edits).length,7)
  for(const [key,record] of Object.entries(smoke.edits)){
    const id=Number(key.slice(6)),row=table.get(id)
    assert.ok(row,key+' missing from solnascentePlots.js')
    assert.equal(record.archetype,houseKit.treatmentToArchetype[row.treatment],key)
    assert.equal(record.variant,row.treatment,key)
    assert.equal(record.massing.homes,row.homes,key)
    assert.equal(record.massing.eaves,row.eaves,key)
    // The original derive rule: shed=1, eaves>=7.4 -> 3, else 2.
    assert.equal(record.massing.floors,row.treatment==='shed'?1:row.eaves>=7.4?3:2,key)
    assert.equal(record.facade.tint,row.tint,key)
    assert.equal(record.front.angleRad,Math.round(row.face*10000)/10000,key)
    if(row.gate===null) assert.equal(record.garden,undefined,key)
    else assert.equal(record.garden.gateAlignment,row.gate,key)
    // Cross-check against the independent pilot extraction.
    const plot=pilot.plots.find(p=>p.key===key)
    assert.ok(plot,key+' missing from pilot')
    assert.equal(plot.massing.eaves,row.eaves,key)
    assert.equal(plot.massing.homes,row.homes,key)
    assert.equal(plot.facade.tint,row.tint,key)
    // Resolved parameters honour the record overrides over archetype defaults.
    const resolved=resolveHouse(decode(encode(new Map([[key,record]]))).get(key))
    assert.equal(resolved.eaves,row.eaves,key)
    assert.equal(resolved.homes,row.homes,key)
    assert.equal(resolved.tint,row.tint,key)
  }
  // Ribbon and the flagged non-plot structures are deliberately absent.
  for(const excluded of ['house/1354968109','house/1546809005'])
    assert.equal(smoke.edits[excluded],undefined)
})

test('smoke records decode and distribute against the real snapshot owners',async()=>{
  const text=readFileSync(new URL('../../.cache/remake/proposals/solnascente-house-smoke.json',import.meta.url),'utf8')
  const edits=decode(text)
  assert.equal(edits.size,7)
  let index,keys
  if(process.env.BRAGA_TEST_IMPORT){
    const saved=JSON.parse(readFileSync(process.env.BRAGA_TEST_IMPORT+'/index.json','utf8'))
    index=saved.index
    keys=saved.keys
  }else{
    const {loadImport}=await import('../world-compiler.mjs')
    const loaded=await loadImport()
    index=loaded.base.index
    keys=loaded.base.keys
  }
  for(const [key,edit] of edits){
    const owner=index[ownerKey(key)]
    assert.ok(owner,key+' has no snapshot owner')
    assert.ok(!owner.ambiguous,key+' owner is ambiguous')
    assert.ok(compatible(owner,edit),key+' is incompatible with its owner')
  }
  const cells=distribute(index,keys,edits)
  let placements=0
  for(const records of cells.values()) placements+=Object.keys(records).length
  assert.ok(placements>=7)
})

test('a real snapshot plot bakes through the kit with its resolved eaves',async()=>{
  const text=readFileSync(new URL('../../.cache/remake/proposals/solnascente-house-smoke.json',import.meta.url),'utf8')
  const edits=decode(text)
  let base
  if(process.env.BRAGA_TEST_IMPORT){
    const dir=process.env.BRAGA_TEST_IMPORT
    const index=JSON.parse(readFileSync(dir+'/index.json','utf8'))
    base={index:index.index,keys:index.keys,directory:dir}
  }else{
    const {loadImport}=await import('../world-compiler.mjs')
    const loaded=await loadImport()
    base={index:loaded.base.index,keys:loaded.base.keys,directory:loaded.directory}
  }
  // Find the quarry plot building in the import chunks and bake it.
  const key='house/1354968119'
  const owner=base.index[ownerKey(key)]
  assert.ok(owner)
  let building
  for(const cell of owner.cells){
    const tile=JSON.parse(readFileSync(base.directory+'/'+cell+'.json','utf8'))
    building=tile.buildings.find(b=>b.id===1354968119)
    if(building) break
  }
  assert.ok(building,'plot building missing from import chunks')
  const pkt=bakeHouse(building,edits.get(key))
  assert.equal(pkt.source.height,8.321)
  assert.equal(pkt.source.tint,0xcbc8c0)
  assert.ok(pkt.positions.length>0&&pkt.positions.every(Number.isFinite))
  assert.deepEqual(pkt.rings,building.rings)
  // The generic baker produces a different packet for the same building.
  assert.ok(!same(pkt.positions,bake(building).positions))
})
