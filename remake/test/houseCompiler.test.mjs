import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,encode,identity,ownerKey} from '../dist/authoring.js'
import {world} from '../dist/world.js'
import {compatible,distribute,spatialIndex} from '../world-compiler.mjs'
import {reconcile} from '../compiler/reconcile.mjs'

const ring=[0,0,10,0,10,8,0,8]
const host={id:12345,rings:[ring,[2,2,2,5,5,5,5,2]],row:1,floors:2,base:0,low:0,roof:false,height:7}
// Reviewed house records must carry an explicit directed front edge copied
// exactly from the snapshot exterior ring (either ring direction is honoured).
const house={kind:'house',archetype:'classic-pitched',front:{edge:[0,0,10,0]},massing:{homes:2,eaves:7.2}}
const facade={kind:'facade',tint:123}
// The 3x3 window around the owner cell '0,0', plus one far cell.
const keys=['-1,-1','0,-1','1,-1','-1,0','0,0','1,0','-1,1','0,1','1,1','5,5']
const near=keys.slice(0,9)
const index=(...hosts)=>spatialIndex(new Map(keys.map(key=>[key,{buildings:key==='0,0'?hosts:[],roads:[]}])))

test('house edits distribute through owner cells and neighbours exactly like facade edits',()=>{
  const sources=index(host)
  const a=distribute(sources,keys,new Map([['house/12345',house]]))
  const b=distribute(sources,keys,new Map([['building/12345',facade]]))
  for(const key of near){
    assert.deepEqual(a.get(key)['house/12345'],house,key)
    assert.deepEqual(b.get(key)['building/12345'],facade,key)
  }
  assert.deepEqual(a.get('5,5'),{})
  assert.deepEqual(b.get('5,5'),{})
  const filled=cells=>[...cells.keys()].filter(key=>Object.keys(cells.get(key)).length)
  assert.deepEqual(filled(a),filled(b))
})

test('anonymous house ring keys resolve through the exact exterior-ring fallback',()=>{
  const anonymous={...host,id:0}
  const id=identity(anonymous)
  assert.equal(id,'building/'+ring.join(','))
  const key='house/ring:'+ring.join(',')
  assert.equal(ownerKey(key),id)
  const cells=distribute(index(anonymous),keys,new Map([[key,house]]))
  for(const cell of near) assert.deepEqual(cells.get(cell)[key],house,cell)
  // A ring that does not match the snapshot exterior exactly is a missing source.
  assert.throws(()=>distribute(index(anonymous),keys,
    new Map([['house/ring:0,0,10,0,10,8,0,9',house]])),/missing or ambiguous/)
})

test('house edits reject missing, ambiguous, landmark, venue and store owners',()=>{
  assert.throws(()=>distribute(index(host),keys,new Map([['house/999',house]])),/missing or ambiguous/)
  assert.throws(()=>distribute(index(host,{...host}),keys,new Map([['house/12345',house]])),/ambiguous/)
  const landmark={...host,id:world.cathedral.building}
  assert.throws(()=>distribute(index(landmark),keys,
    new Map([['house/'+world.cathedral.building,house]])),/landmark uses a replacement model/)
  assert.throws(()=>distribute(index({...host,venue:{}}),keys,
    new Map([['house/12345',house]])),/walk-in venue keeps its interior fit/)
  assert.equal(compatible({ring,landmark:false,editable:false,cells:[]},house),true)
  assert.equal(compatible({ring,landmark:true,editable:false,cells:[]},house),false)
  assert.equal(compatible({landmark:false,editable:false,cells:[]},house),false)
  assert.equal(compatible({ring,landmark:false,editable:true,cells:[]},house),false)
  assert.equal(compatible({store:true,cells:[]},house),false)
})

test('house records require an explicit directed front edge matching an exterior edge',()=>{
  const owner={ring,landmark:false,editable:false,cells:[]}
  const noEdge={kind:'house',archetype:'classic-pitched'}
  assert.equal(compatible(owner,noEdge),false)
  assert.throws(()=>distribute(index(host),keys,new Map([['house/12345',noEdge]])),
    /explicit directed front edge/)
  const malformed={kind:'house',archetype:'classic-pitched',front:{edge:[0,0,10]}}
  assert.equal(compatible(owner,malformed),false)
  const mismatched={kind:'house',archetype:'classic-pitched',front:{edge:[0,0,10,1]}}
  assert.equal(compatible(owner,mismatched),false)
  assert.throws(()=>distribute(index(host),keys,new Map([['house/12345',mismatched]])),
    /must match one exterior edge/)
  // An interior courtyard edge is not an exterior edge of the owner ring.
  const interior={kind:'house',archetype:'classic-pitched',front:{edge:[2,2,2,5]}}
  assert.equal(compatible(owner,interior),false)
  // The reverse ring direction is accepted: the baker honours the record's
  // direction instead of silently mirroring.
  const reverse={kind:'house',archetype:'classic-pitched',front:{edge:[10,0,0,0]}}
  assert.equal(compatible(owner,reverse),true)
  assert.deepEqual(distribute(index(host),keys,new Map([['house/12345',reverse]])).get('0,0')['house/12345'],reverse)
})

test('house-wins precedence drops a rival facade record loudly instead of baking both',()=>{
  const sources=index(host)
  const edits=new Map([['house/12345',house],['building/12345',facade]])
  const warnings=[]
  const original=console.warn
  console.warn=(...args)=>warnings.push(args.join(' '))
  let cells
  try{cells=distribute(sources,keys,edits)}finally{console.warn=original}
  assert.equal(warnings.length,1)
  assert.match(warnings[0],/House edit house\/12345 wins on building\/12345/)
  assert.match(warnings[0],/facade record building\/12345 is not distributed/)
  for(const key of near){
    assert.deepEqual(cells.get(key)['house/12345'],house,key)
    assert.equal(cells.get(key)['building/12345'],undefined,key)
  }
  // Controls: each record alone still distributes normally.
  assert.deepEqual(distribute(sources,keys,new Map([['building/12345',facade]])).get('0,0')['building/12345'],facade)
  assert.deepEqual(distribute(sources,keys,new Map([['house/12345',house]])).get('0,0')['house/12345'],house)
})

test('reconcile carries house keys through and flags house/facade conflicts for review',()=>{
  const sources=index(host)
  const only=new Map([['house/12345',house]])
  const result=reconcile(sources,only)
  assert.deepEqual(result.issues,[])
  assert.deepEqual(result.changes,[])
  assert.deepEqual(result.proposal,only)
  assert.deepEqual([...decode(encode(result.proposal))],[...only])

  const conflict=reconcile(sources,new Map([['house/12345',house],['building/12345',facade]]))
  assert.equal(conflict.proposal,undefined)
  assert.ok(conflict.issues.some(issue=>issue.id==='building/12345'&&
    issue.key==='house/12345'&&/takes precedence/.test(issue.reason)))

  const missing=reconcile(sources,new Map([['house/999',house]]))
  assert.equal(missing.proposal,undefined)
  assert.equal(missing.issues[0].reason,'Missing or ambiguous source')

  const landmark=reconcile(index({...host,id:world.cathedral.building}),
    new Map([['house/'+world.cathedral.building,house]]))
  assert.equal(landmark.proposal,undefined)
  assert.equal(landmark.issues[0].reason,'Incompatible source')

  const anonymous={...host,id:0}
  const ringKey='house/ring:'+ring.join(',')
  assert.deepEqual(reconcile(index(anonymous),new Map([[ringKey,house]])).proposal,new Map([[ringKey,house]]))
})

test('all 25 authored house records distribute against their real snapshot owners',async()=>{
  const edits=decode(readFileSync(new URL('../world/authored/city.json',import.meta.url),'utf8'))
  const houses=[...edits].filter(([,edit])=>edit.kind==='house')
  assert.equal(houses.length,25)
  let index,keys
  if(process.env.BRAGA_TEST_IMPORT){
    const saved=JSON.parse(readFileSync(process.env.BRAGA_TEST_IMPORT+'/index.json','utf8'))
    index=saved.index,keys=saved.keys
  }else{
    const {loadImport}=await import('../world-compiler.mjs')
    const loaded=await loadImport()
    index=loaded.base.index,keys=loaded.base.keys
  }
  for(const [key,edit] of houses){
    const owner=index[ownerKey(key)]
    assert.ok(owner,key+' has no snapshot owner')
    assert.ok(!owner.ambiguous,key+' owner is ambiguous')
    assert.ok(compatible(owner,edit),key+' is incompatible with its owner')
    assert.notEqual(edits.get(ownerKey(key))?.kind,'facade',key+' has a facade rival')
  }
  const cells=distribute(index,keys,edits)
  for(const [key,edit] of houses)
    assert.ok([...cells.values()].some(records=>records[key]===edit),key+' was not distributed')
})
