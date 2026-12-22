import test from 'node:test'
import assert from 'node:assert/strict'
import { cell, Stream, windowAt } from '../dist/cells.js'
import { BakerQueue } from '../dist/bakerQueue.js'

test('negative coordinates and exact edges have unambiguous ownership', () => {
  assert.deepEqual(cell(-0.1, -96), [-1, -1])
  assert.deepEqual(cell(96, 0), [1, 0])
  assert.throws(() => windowAt(NaN, 0), RangeError)
  assert.throws(() => windowAt(Number.MAX_VALUE, 0), RangeError)
})

test('crossing one edge loads three cells and evicts three', async () => {
  const stream = new Stream()
  const calls = []
  const load = async key => calls.push(key)
  await stream.move(0, 0, load)
  await stream.move(96, 0, load)
  assert.equal(calls.length, 12)
  assert.deepEqual([...stream.resident.keys()], windowAt(96, 0))
})

test('motion can cross a seam during handover but cannot outrun published collision',async()=>{
  const stream=new Stream()
  assert.equal(stream.covers(-1,1,8),false)
  await stream.move(-1,1,async key=>key)
  const pending=stream.move(1,1,async key=>key)
  assert.equal(stream.covers(1,1,8),true)
  assert.equal(stream.covers(90,1,8),false)
  assert.equal(stream.covers(600,1,8),false)
  await pending
  assert.equal(stream.covers(90,1,8),true)
  assert.equal(stream.covers(-90,1,8),false)
})

test('a late result cannot overwrite a teleport and failure preserves coverage', async () => {
  const stream = new Stream()
  let release
  const deferred = new Promise(resolve => { release = resolve })
  const old = stream.move(0, 0, () => deferred)
  await stream.move(8000, 0, async key => key)
  release()
  assert.equal(await old, false)
  await assert.rejects(stream.move(0, 0, async () => { throw Error('missing') }), /missing/)
  assert.deepEqual([...stream.resident.keys()], windowAt(8000, 0))
})

test('four rapid teleports discard queued cells before they reach the worker',async()=>{
  const stream=new Stream(),sent=[]
  const queue=new BakerQueue((id,key)=>sent.push({id,key}))
  const moves=[100,500,900,-500].map(x=>stream.move(x,0,queue.load))
  assert.equal(sent.length,2)
  assert.equal(queue.size,9)
  // Even the first two cells already in flight no longer belong to the window.
  for(let i=0;i<11;i++){
    const {id,key}=sent[i]
    queue.complete(id,key)
    assert.ok(sent.length-i-1<=2)
  }
  assert.deepEqual(await Promise.all(moves),[false,false,false,true])
  assert.deepEqual(sent.slice(2).map(job=>job.key),windowAt(-500,0))
  assert.deepEqual([...stream.resident.values()],windowAt(-500,0))
  assert.equal(queue.size,0)
})

test('a failed worker rejects both posted and queued cells without losing coverage',async()=>{
  const stream=new Stream(),queue=new BakerQueue(()=>{})
  await stream.move(0,0,async key=>key)
  const move=stream.move(400,0,queue.load)
  queue.fail(new Error('worker stopped'))
  await assert.rejects(move,/worker stopped/)
  assert.equal(queue.size,0)
  assert.deepEqual([...stream.resident.keys()],windowAt(0,0))
})
