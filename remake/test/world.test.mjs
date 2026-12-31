import test from 'node:test'
import assert from 'node:assert/strict'
import {world,validateWorld} from '../dist/world.js'
import {spatialIndex,distribute} from '../world-compiler.mjs'
import {janeiro} from '../compiler/scenery.mjs'
import {identity} from '../dist/authoring.js'

test('world schema rejects mismatched units, versions, invalid sites and extents',()=>{
  validateWorld(world)
  for(const patch of [{version:2},{units:'feet'},{district:{...world.district,east:-10}},
    {spawn:{...world.spawn,x:1e6}},{cafe:{...world.cafe,edge:-1}},
    {crossing:{...world.crossing,end:1}},{drives:[]}]){
    assert.throws(()=>validateWorld({...world,...patch}))
  }
})
test('dependency index follows shared features across seams and rejects ambiguous reimports',()=>{
  const road={id:1,way:21,x:90,z:6,u:110,v:8,kind:2,width:6}
  const keys=['-1,0','0,0','1,0','2,1','3,0']
  const chunks=new Map(keys.map(key=>[key,{roads:[],buildings:[]}]))
  for(const key of ['0,0','1,0']) chunks.get(key).roads.push(road)
  const id=identity(road),edits=new Map([[id,{kind:'kerb',side:1,inset:.45}]])
  const cells=distribute(spatialIndex(chunks),keys,edits)
  for(const key of keys.slice(0,4)) assert.equal(cells.get(key)[id],edits.get(id))
  assert.deepEqual(cells.get('3,0'),{})
  chunks.get('1,0').roads.push({...road,id:2})
  assert.throws(()=>distribute(spatialIndex(chunks),keys,edits),/ambiguous/)
  assert.throws(()=>distribute({},keys,edits),/missing/)
})

test('street layout follows its directed approach rather than a snapshot row',()=>{
  const {name,approach:p}=world.temporaryLayout
  assert(janeiro({name,p,index:42}))
  assert(!janeiro({name,p:[...p].reverse(),index:6926}))
})
