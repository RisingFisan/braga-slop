import test from 'node:test'
import assert from 'node:assert/strict'
import {identity} from '../dist/authoring.js'
import {world} from '../dist/world.js'
import {compatible,distribute,spatialIndex} from '../world-compiler.mjs'
import {reconcile} from '../compiler/reconcile.mjs'

const ring=[0,0,10,0,10,8,0,8]
const host={id:12345,rings:[ring,[2,2,2,5,5,5,5,2]]}
const facade={kind:'facade',tint:123}
const keys=['0,0','1,0']
function check(building,edit,issue){
  const id=identity(building)
  const chunks=new Map(keys.map(key=>[key,{buildings:[building],roads:[]}]))
  const index=JSON.parse(JSON.stringify(spatialIndex(chunks)))
  const edits=new Map([[id,edit]])
  assert.equal(compatible(index[id],edit),!issue)
  const result=reconcile(index,edits)
  if(issue){
    assert.throws(()=>distribute(index,keys,edits),issue)
    assert.equal(result.proposal,undefined)
    assert.equal(result.issues[0].id,id)
  }else{
    assert.deepEqual(result.proposal,edits)
    for(const records of distribute(index,keys,edits).values()) assert.deepEqual(records[id],edit)
  }
}

for(const key of ['secondFront','frontage']) test(key+' follows a unique directed exterior edge on reimport',()=>{
  const front=[0,8,0,0]
  const edit={...facade,[key]:{front}}
  check(host,edit)
  check({...host,rings:[[10,8,0,8,0,0,10,0]]},edit)
  for(const changed of [
    [0,0,0,8,10,8,10,0],
    [0,0,10,0,10,8,0,8,0,4],
    [0,0,10,0,10,8,0,8,0,0,10,1,0,8]
  ]) check({...host,rings:[changed]},edit,/building\/12345.*directed exterior edge/)
  check(host,{...facade,[key]:{front:[2,2,2,5]}},/directed exterior edge/)
  check({...host,venue:{}},edit,/conflicts with the walk-in venue/)
})

test('only walk-in sites accept access controls and custom landmarks never accept façade edits',()=>{
  check(host,facade)
  for(const options of [{steps:0},{offset:0},{door:1.6}]){
    check(host,{...facade,...options},/entrance requires/)
    check({...host,venue:{}},{...facade,...options})
  }
  check({...host,id:world.cathedral.building},facade,/landmark uses a replacement model/)
})
