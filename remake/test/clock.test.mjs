import test from 'node:test'
import assert from 'node:assert/strict'
import {DistrictClock,schedule} from '../dist/clock.js'

test('opening is inclusive, closing exclusive and the day rolls over',()=>{
  assert.equal(schedule(28799).open,false)
  assert.equal(schedule(28800).open,true)
  assert.equal(schedule(64799).open,true)
  assert.equal(schedule(64800).open,false)
  assert.equal(schedule(86400).label,'Day 2 · 00:00')
})

test('fixed steps and waits agree across opening, closing and overnight',()=>{
  const live=new DistrictClock(28740),skip=new DistrictClock(28740)
  live.tick(49)
  assert.equal(live.seconds,28740)
  live.tick(2951)
  skip.wait('change')
  assert.deepEqual(live.current,skip.current)
  for(const hours of [10,14]){
    skip.wait('change')
    for(let i=0;i<hours;i++) live.wait('hour')
    assert.deepEqual(live.current,skip.current)
  }
  assert.equal(skip.current.label,'Day 2 · 08:00')
})
