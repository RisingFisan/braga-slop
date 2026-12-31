import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {markPartyWalls} from '../compiler/party-walls.mjs'
import {bake} from '../dist/buildings.js'
import {facade,identity} from '../dist/authoring.js'
import {windowAt} from '../dist/cells.js'

function house(row,ring,extra={}){
  return {id:10000+row,row,rings:[ring],base:5,low:4.7,height:10,floors:3,roof:true,...extra}
}
const west=()=>house(0,[0,0,8,0,8,10,0,10])
const east=()=>house(1,[8,0,14,0,14,10,8,10])
const mark=(...buildings)=>markPartyWalls(new Map([['0,0',{buildings}]]),{})

test('only opposite interiors on the exact same line share a wall',()=>{
  const a=west(),b=east()
  mark(a,b)
  assert.deepEqual(a.hiddenEdges,[1])
  assert.deepEqual(b.hiddenEdges,[3])
  // Reverse the winding of the neighbour. Both directed edges now run south.
  const reversed=house(2,[8,0,8,10,14,10,14,0])
  mark(a,reversed)
  assert.deepEqual(reversed.hiddenEdges,[0])
  assert.deepEqual(a.hiddenEdges,[1])
  for(const other of [
    house(1,[8.1,0,14,0,14,10,8.1,10]), // narrow alley
    house(1,[8,0,14,0,14,10,8.1,10]),   // corner only
    house(1,[8,0,14,0,14,10,8.01,10]),  // off the snapshot grid
    house(1,[0,0,0,10,8,10,8,0]),       // same footprint, opposite winding
    house(1,[3,0,8,0,8,10,3,10]),       // coincident edge, same interior side
    {...b,row:a.row}                    // snapshot duplicate
  ]){
    mark(a,other)
    assert.equal(a.hiddenEdges,undefined)
    assert.equal(other.hiddenEdges,undefined)
  }
})

test('sloped or vertical lines require continuous coverage, including across splits',()=>{
  const a=house(1,[0,0,6,3,2,11,-4,8]),b=house(2,[6,3,12,6,8,14,2,11,4,7])
  mark(a,b)
  assert.deepEqual(a.hiddenEdges,[1])
  assert.deepEqual(b.hiddenEdges,[3,4])
  const long=west(),short=house(3,[8,0,13,0,13,4,8,4])
  const gap=house(4,[8,4.1,15,4.1,15,10,8,10])
  mark(long,short,gap)
  assert.equal(long.hiddenEdges,undefined)
  assert.deepEqual(short.hiddenEdges,[3])
  assert.deepEqual(gap.hiddenEdges,[3])
  mark(long,short,house(5,[8,4,15,4,15,10,8,10]))
  assert.deepEqual(long.hiddenEdges,[1])
})

test('skip landmarks, venues, courtyards, low sheds and incompatible grades',()=>{
  const a=west(),b=east()
  for(const manifest of [{church:{building:b.id}},{station:{exteriors:[{building:b.id}]}},
    {venues:[{building:b.id}]},{mercyHouse:{building:b.id}}]){
    markPartyWalls(new Map([['0,0',{buildings:[a,b]}]]),manifest)
    assert.equal(a.hiddenEdges,undefined)
    assert.equal(b.hiddenEdges,undefined)
  }
  for(const other of [{...b,venue:{}},{...b,height:2.5},{...b,base:13,low:12.5}]){
    mark(a,other)
    assert.equal(a.hiddenEdges,undefined)
    assert.equal(other.hiddenEdges,undefined)
  }
  const courtyard=house(3,[-5,-5,20,-5,20,20,-5,20])
  courtyard.rings.push(a.rings[0])
  mark(a,courtyard)
  assert.equal(courtyard.hiddenEdges,undefined)
  assert.equal(a.hiddenEdges,undefined)
})

test('snapshot row tags are deterministic across seams, reload and removal',()=>{
  const a=west(),b=east(),copy={...a}
  const chunks=new Map([['0,0',{buildings:[copy]}],['1,0',{buildings:[a,b]}]])
  for(let i=0;i<2;i++){
    markPartyWalls(chunks,{})
    assert.deepEqual(copy.hiddenEdges,[1])
    assert.deepEqual(a.hiddenEdges,[1])
  }
  chunks.delete('1,0')
  markPartyWalls(chunks,{})
  assert.equal(copy.hiddenEdges,undefined)
})

test('party walls retain the high gable, roof, street detail and deliberate split façades',()=>{
  const a=west(),b={...east(),height:5}
  mark(a,b)
  assert.deepEqual(a.hiddenEdges,[1])
  for(const source of [a,facade(a,{kind:'facade',finish:'Granite shopfront',tint:0xe6d4ae,height:13,storeys:4})]){
    const original=bake({...source,hiddenEdges:undefined}),pared=bake(source)
    assert.ok(pared.positions.length<original.positions.length)
    assert.equal(pared.rings,source.rings)
    const wall=pared.positions
    let high=false
    for(let i=0;i<wall.length;i+=3){
      const x=wall[i],y=wall[i+1],z=wall[i+2]
      if(x===8&&y===source.base+source.height&&z===10)high=true
      if(z>1&&z<9&&y<source.base+source.height-.5)assert.ok(x<=8)
    }
    assert.ok(high)
    const street=m=>{
      let n=0
      for(let i=2;i<m.positions.length;i+=3)if(m.positions[i]<0&&m.positions[i-2]>1&&m.positions[i-2]<7)n++
      return n
    }
    assert.ok(street(original)>0)
    assert.equal(street(original),street(pared))
  }
  const front=facade(a,{kind:'facade',tint:0xefefef,finish:'Granite shopfront',
    secondFront:{front:[8,0,8,10],fraction:.5,tint:0xabcdef,finish:'Green azulejo',storeys:3}})
  assert.equal(bake(front).positions.length,bake({...front,hiddenEdges:undefined}).positions.length)
})

// Opt in after a world build. The regular unit suite does not require cells.
if(process.env.PARTY_WALL_STATS==='1')test('measure compiled party walls',()=>{
  const read=file=>readFileSync(new URL('../dist/world'+file,import.meta.url),'utf8')
  const {world,grid,files}=JSON.parse(read('manifest.js').slice('window.fixture='.length))
  const resident=new Set(windowAt(...world.centre.walk[4]))
  const seen=new Set(),local=new Set(),chunks=new Map(),edits=new Map()
  let bytes=0
  for(const [key,file] of Object.entries(files)){
    const [,raw,reviewed]=JSON.parse('['+read(file).slice('document.currentScript.receive('.length,-1)+']')
    const {buildings}=JSON.parse(raw)
    for(const b of buildings){
      if(resident.has(key))local.add(b.row)
      if(b.hiddenEdges)bytes+=',"hiddenEdges":'.length+JSON.stringify(b.hiddenEdges).length
      const edit=reviewed[identity(b)]
      if(edit)edits.set(b.row,edit)
    }
    chunks.set(key,{buildings})
  }
  const count=()=>({rows:0,tagged:0,walls:0,triangles:0,removed:0,verticesSaved:0,bytesSaved:0})
  const district=count(),authored=count(),se=count()
  const bytesOf=p=>p.positions.byteLength+p.normals.byteLength+p.colors.byteLength+p.indices.byteLength
  for(const {buildings} of chunks.values())for(const b of buildings){
    if(seen.has(b.row))continue
    seen.add(b.row)
    const source=edits.has(b.row)?facade(b,edits.get(b.row)):b
    const before=bake({...source,hiddenEdges:undefined},grid)
    const after=b.hiddenEdges?bake(source,grid):before
    const groups=[district]
    if(local.has(b.row))groups.push(se)
    if(edits.has(b.row))groups.push(authored)
    for(const group of groups){
      group.rows++
      if(b.hiddenEdges){group.tagged++;group.walls+=b.hiddenEdges.length}
      group.triangles+=before.indices.length/3
      group.removed+=(before.indices.length-after.indices.length)/3
      group.verticesSaved+=(before.positions.length-after.positions.length)/3
      group.bytesSaved+=bytesOf(before)-bytesOf(after)
    }
  }
  console.log({district,authored,se,rawMetadataBytes:bytes})
  assert.ok(district.removed>authored.removed&&authored.removed>0)
})
