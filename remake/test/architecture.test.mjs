import test from 'node:test'
import assert from 'node:assert/strict'
import {decode,encode,identity} from '../dist/authoring.js'
import {bake} from '../dist/buildings.js'
import {locateCafe} from '../dist/cafe.js'
import {project} from '../dist/preview.js'
import {finishes,roofs} from '../dist/architecture.js'

const source={base:0,low:0,id:101,row:5,height:10,floors:3,roof:false,rings:[[-6,-14,6,-14,6,0,-6,0]]}
const edit={kind:'facade',tint:0xe0b75e}
const changes=options=>decode(encode(new Map([[identity(source),{...edit,...options}]])))

test('architectural finishes round-trip, preserve room collision and invalidate only the edited preview',()=>{
  const rings=[[-6,-14,0,-15,6,-14,6,0,-6,0]]
  const base=bake({...source,rings,venue:locateCafe(rings[0],()=>0)})
  const other=bake({...source,id:102,row:6})
  const tiles=[{roads:[],packets:[base,other]},{roads:[],packets:[base]}]
  let previous=new Map(),last
  for(const options of [{},...finishes.map(finish=>({finish})),
    {finish:finishes[2],balconies:'Shared'},{finish:finishes[2],balconies:'None'},
    {finish:finishes[2],balconies:'None',roofFinish:'Red tile'}]){
    const edits=changes(options)
    const {active}=project(tiles,edits,previous)
    const packet=active.get(5)
    assert.equal(active.get(6),other)
    assert.notEqual(packet,last)
    assert.deepEqual(packet.walk,base.walk)
    assert.equal(packet.positions.length,packet.colors.length)
    assert(packet.positions.every(Number.isFinite))
    assert.equal(project(tiles,edits,active).active.get(5),packet)
    if(last) assert.notDeepEqual(packet.colors,last.colors)
    if(options.balconies==='None') assert.equal(packet.positions.some((n,i)=>i%3===2&&n>.5&&packet.positions[i-1]>3.2),false)
    if(options.balconies==='Shared') assert(packet.positions.some((n,i)=>i%3===2&&n>.5&&packet.positions[i-1]>3.2))
    previous=active
    last=packet
  }
  assert.equal(project(tiles,new Map(),previous).active.get(5),base)
  assert.equal(base.source.finish,undefined)
})

test('roof finishes respect the footprint and flat terrace override',()=>{
  const height=packet=>packet.positions.reduce((top,v,i)=>i%3===1?Math.max(top,v):top,-Infinity)
  for(const roofFinish of roofs){
    const packet=bake({...source,roof:true,roofFinish})
    assert.equal(height(packet)>source.height,roofFinish!=='Flat terrace')
    const concave={...source,rings:[[0,0,9,0,2,2,0,9]],roofFinish}
    assert.equal(height(bake(concave)),source.height)
  }
  for(const bad of [{finish:'bad'},{roofFinish:null},{balconies:1}]) assert.throws(()=>changes(bad))
})
