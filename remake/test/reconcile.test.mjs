import test from 'node:test'
import assert from 'node:assert/strict'
import {decode,encode,identity} from '../dist/authoring.js'
import {project} from '../dist/preview.js'
import {Walls} from '../dist/walk.js'
import {spatialIndex,distribute} from '../world-compiler.mjs'
import {reconcile} from '../compiler/reconcile.mjs'

const old={id:1,way:42,kind:2,x:76,z:10,u:116,v:10,width:6}
const west={...old,id:5,u:96},east={...old,id:6,x:116,u:96}
const edit={kind:'kerb',side:1,inset:.65,openings:[{kind:'crossing',at:10},{kind:'driveway',at:34}]}
const original=new Map([[identity(old),edit]])
const index=(...roads)=>spatialIndex(new Map([['0,0',{roads,buildings:[]}]]))

test('a split with reversed second half preserves physical side, openings and seam collision',()=>{
  const sources=index(east,west)
  const {proposal,changes}=reconcile(sources,original)
  assert.deepEqual(changes,[{id:identity(old),targets:[identity(west),identity(east)]}])
  const saved=decode(encode(proposal))
  assert.deepEqual(saved.get(identity(east)),{...edit,side:-1,openings:[{kind:'driveway',at:6}]})
  assert.deepEqual(saved.get(identity(west)).openings,[edit.openings[0]])
  assert.deepEqual(reconcile(sources,saved).proposal,saved)
  assert.equal(Object.keys(distribute(sources,['0,0'],saved).get('0,0')).length,2)
  const layout=project([{roads:[east,west],packets:[]}],saved,new Map())
  const walls=new Walls([...layout.kerbs.values()].flatMap(k=>k.pieces))
  for(const x of [86,110]) assert(walls.clear({x,z:12.7}))
  for(const x of [90,96,103]) assert(!walls.clear({x,z:12.7}))
})

test('row churn leaves edits alone and moved endpoints rescale opening stations',()=>{
  assert.deepEqual(reconcile(index({...old,id:100}),original).proposal,original)
  const moved={...old,u:117}
  const result=reconcile(index(moved),original)
  assert.equal(result.proposal.get(identity(moved)).openings[0].at,10.25)
  assert.equal(edit.openings[0].at,10)
})

test('unsafe replacements block the whole proposal',()=>{
  for(const roads of [[west],[west,{...east,u:97}],[west,east,{...west,id:9}],
    [west,east,{...old,u:115}],[{...old,u:119}],[{...old,way:43}],
    [{...old,kind:3}],[{...old,width:3}],[{...west,u:87},{...east,u:87}]]){
    assert.equal(reconcile(index(...roads),original).proposal,undefined)
  }
  const both=new Map([...original,[identity(west),{...edit,openings:[]}]])
  assert.match(reconcile(index(west,east),both).issues[0].reason,/Conflicting/)
  assert.equal(reconcile(index(west,east),new Map([[identity({...old,way:0}),edit]])).proposal,undefined)
  assert.equal(reconcile({},new Map([['building/1',{kind:'facade',tint:1}]])).proposal,undefined)
})

test('roads without way metadata require both original endpoints',()=>{
  const draft=new Map([[identity({...old,way:0}),edit]])
  const a={...west,way:0},b={...east,way:0}
  assert.equal(reconcile(index(a,b),draft).proposal.size,2)
  const moved={...a,x:75.9}
  const result=reconcile(index(moved,b),draft)
  assert.equal(result.proposal,undefined)
  assert.deepEqual(result.issues[0].candidates,[identity(moved),identity(b)])
})
