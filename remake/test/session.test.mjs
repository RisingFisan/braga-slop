import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Simulation} from '../dist/game/simulation.js'
import {DistrictClock} from '../dist/clock.js'
import {decodeProfile,payCafe} from '../dist/game/profile.js'
import {movePlayer} from '../dist/movement.js'
import {world} from '../dist/world.js'
import {Walls} from '../dist/walk.js'
import {Stream} from '../dist/cells.js'

test('fixed steps share time across walking and the café schedule through stalls and pauses',()=>{
  function run(frames){
    const simulation=new Simulation(),clock=new DistrictClock(28780)
    const p={...world.spawn},walls=new Walls([])
    const step=dt=>{
      movePlayer(p,true,1.7,0,dt,{forward:1,right:0,turn:0,fast:false},true,walls,()=>true)
      clock.tick(dt*1000)
    }
    simulation.advance(60000,false,step)
    for(const frame of frames) simulation.advance(frame,true,step)
    return {p,time:clock.seconds}
  }
  const fast=run(Array(100).fill(10))
  assert.deepEqual(run(Array(10).fill(100)),fast)
  assert.deepEqual(run(Array(5).fill(3400)),fast)
  assert.ok(Math.abs(world.spawn.z-fast.p.z-1.75)<1e-8)
  assert.equal(fast.time,28800)
})

test('historical payments retain their amount and replay is idempotent after a wait and reload',()=>{
  const pose={...world.spawn,a:0,lower:false}
  const record={version:2,seconds:28780,progress:{paid:2,index:0,stage:'free'},player:pose,ria:pose,driving:false}
  const session=decodeProfile(JSON.stringify(record))
  assert.equal(session.ledger.balance,24)
  session.ledger=payCafe(session.ledger,3,17)
  const clock=new DistrictClock(session.seconds)
  clock.wait('change')
  session.seconds=clock.seconds
  const restored=decodeProfile(JSON.stringify({...session,progress:{...session.progress,paid:3}}))
  assert.equal(restored.ledger.balance,41)
  assert.equal(payCafe(restored.ledger,3,17),restored.ledger)
  assert.throws(()=>payCafe(restored.ledger,5,12))
  assert.throws(()=>decodeProfile(JSON.stringify(session)))
})

test('publication failure keeps prior coverage and permits retry',async()=>{
  const stream=new Stream(),load=async key=>key
  await stream.move(0,0,load)
  const before=stream.resident
  await assert.rejects(stream.move(500,500,load,()=>{throw Error('Rejected candidate')}))
  assert.equal(stream.resident,before)
  assert.ok(stream.covers(0,0,8))
  assert.ok(!stream.covers(500,500,8))
  assert.ok(await stream.move(500,500,load))
})

test('the session pays once across a closing wait and reload and respects a newer tab',async()=>{
  const {createSession}=await import('../dist/game/session.js')
  const pose={...world.spawn,a:0,lower:false}
  const position=()=>({player:pose,ria:pose,driving:false})
  let raw=JSON.stringify({...position(),version:2,seconds:64799,progress:{paid:2,index:0,stage:'counter'}})
  const storage={getItem:()=>raw,setItem:(_,s)=>{raw=s}}
  const session=()=>createSession(false,()=>{},storage)
  const current=session(),other=session()
  const trip={p:pose,indoors:true,route:[pose],driving:false}
  current.wait('change')
  assert.ok(current.change('use',trip,position))
  assert.equal(current.balance,36)
  other.save(position)
  assert.ok(!other.storage)
  const loaded=session()
  assert.equal(loaded.clock.seconds,64800)
  assert.equal(loaded.balance,36)
  assert.ok(!loaded.change('use',trip,position))
  assert.equal(loaded.balance,36)
})

test('resident records, collision and lane state are prepared without a renderer',async()=>{
  const {prepareWorld,validateEdit}=await import('../dist/world/resident.js')
  const building={row:1,source:{id:12345,rings:[[0,0,10,0,10,10,0,10]]},rings:[[0,0,10,0,10,10,0,10]]}
  const tile={packets:[building],roads:[],parked:[],reviewed:{},scenery:{blocks:[]}}
  const candidate=resident=>prepareWorld({resident,drafts:new Map(),current:new Map(),placed:new Map(),
    grid:[],clearance:1,tracks:[],source:{venues:{},venueEdits:{}}})
  const cells=new Map([['0,0',tile],['0,1',tile]])
  const loaded=candidate(cells),evicted=candidate(new Map()),reload=candidate(cells)
  const inside={x:5,z:5},outside={x:20,z:20}
  const occupants={player:outside,walking:true,lower:false,parked:{car:{fits:w=>w.clear(outside)},lower:false}}
  const car={fits:w=>w.clear(inside)}
  validateEdit(loaded,occupants)
  assert.throws(()=>validateEdit(loaded,{...occupants,player:inside}),/Move clear/)
  assert.throws(()=>validateEdit(loaded,{...occupants,walking:false,car}),/Move clear/)
  assert.throws(()=>validateEdit(loaded,{...occupants,saved:{walking:true,pos:inside,lower:false}}),/return position/)
  assert.throws(()=>validateEdit(loaded,{...occupants,parked:{car,lower:false}}),/parked Ria/)
  assert.equal(loaded.active.size,1)
  for(const world of [loaded,reload]){
    assert.equal(world.nextFeet.clear({x:5,z:5}),false)
    assert.equal(world.nextCars.clear({x:5,z:5}),false)
    assert.deepEqual(world.streets.lanes,[])
  }
  assert.equal(evicted.nextFeet.clear({x:5,z:5}),true)
})
