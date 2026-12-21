import test from 'node:test'
import assert from 'node:assert/strict'
import { cell, Stream, windowAt } from '../dist/cells.js'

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
