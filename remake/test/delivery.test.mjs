import test from 'node:test'
import assert from 'node:assert/strict'
import {action,advance,decodeProfile,guide,initial,loop,walk,pickup,bay,profileKey} from '../dist/delivery.js'
import {world,validateWorld} from '../dist/world.js'
import {access,locateVenue} from '../dist/cafe.js'
import {storageKey} from '../dist/authoring.js'

const {centre}=world
const trip={p:pickup,ria:bay,door:bay,driving:false,indoors:false,resident:true}
const room=locateVenue({...world.cafe,edge:0},world.cafe.front,()=>0)
const path=offset=>[pickup,...Object.values(access({...room,offset}))]

test('tour visits all four stops on foot in order and leaves free roam independent',()=>{
  let state=advance(initial,trip,'tour')
  for(const [index,stop] of centre.stops.entries()){
    assert.equal(guide(state,trip).name,stop.name)
    const here={...trip,p:walk[stop.at]}
    assert.equal(advance(state,{...here,driving:true},'frame'),state)
    assert.equal(state.index,index)
    state=advance(state,here,'frame')
  }
  assert.deepEqual(state,initial)
  assert.equal(guide(state,trip),undefined)
  assert.throws(()=>validateWorld({...world,centre:{...centre,turns:[5,3,13]}}))
  assert.throws(()=>validateWorld({...world,centre:{...centre,destination:'bookshop'}}))
})

test('only drive checkpoints and parking unlock service, only a reachable café pays once',()=>{
  let s=advance(initial,trip,'job')
  const counter={...trip,route:path(0),indoors:true,p:path(0).at(-1)}
  assert.equal(advance(s,counter,'use'),s)
  assert.equal(advance(s,{...trip,driving:true},'use'),s)
  s=advance(s,trip,'use')
  assert.equal(s.stage,'drive')
  assert.equal(advance(s,counter,'use'),s)
  for(const turn of centre.turns.slice(0,-1)){
    const here={...trip,p:loop[turn]}
    assert.equal(advance(s,here,'frame'),s)
    s=advance(s,{...here,driving:true},'frame')
  }
  assert.equal(s.stage,'park')
  assert.equal(advance(s,{...trip,ria:loop[2]},'frame'),s)
  s=advance(s,trip,'frame')
  assert.equal(s.stage,'counter')
  assert.equal(guide(s,trip).pin,undefined)
  assert.equal(action(s,{...counter,route:undefined}),undefined)
  assert.equal(action(s,{...counter,indoors:false}),undefined)
  for(const offset of [-.6,.6]){
    const route=path(offset)
    assert.equal(guide(s,{...trip,route}).venue,centre.destination)
    assert.equal(guide(s,{...trip,route}).hint,'Walk back to the café')
    assert.equal(guide(s,{...trip,route,p:route[1]}).hint,'Enter beneath the awning')
    assert.equal(guide(s,{...counter,route}).hint,'Take the beans to the counter')
    assert.deepEqual(guide(s,{...trip,route}).pin,route[2])
    assert.deepEqual(guide(s,{...counter,route}).pin,route[4])
  }
  assert.deepEqual(advance(s,trip,'job'),initial)
  const paid=advance(s,counter,'use')
  assert.deepEqual(paid,{stage:'free',index:0,paid:1})
  assert.equal(advance(paid,counter,'use'),paid)
})

test('profile has an isolated key and rejects corrupted positions, money and progress',()=>{
  assert.notEqual(profileKey,storageKey)
  const pose={...bay,a:0,lower:false}
  const record={version:1,progress:initial,driving:false,player:pose,ria:pose}
  const migrated={...record,version:3,ledger:{balance:0,settled:{cafe:0}},seconds:9*3600}
  assert.deepEqual(decodeProfile(JSON.stringify(record)),migrated)
  for(const seconds of [-1,0.5,null,1e16]) assert.throws(()=>decodeProfile(JSON.stringify({...migrated,seconds})))
  for(const patch of [{version:2},{player:{...pose,x:1e6}},{ria:null},{progress:{...initial,paid:-1}},
    {progress:{...initial,stage:'missing'}},{progress:{...initial,stage:'drive',index:100}}])
    assert.throws(()=>decodeProfile(JSON.stringify({...record,...patch})))
})
