import test from 'node:test'
import assert from 'node:assert/strict'
import {cellBaker} from '../dist/cellBaker.js'
import {bake} from '../dist/buildings.js'
import {columns,rows} from '../dist/terrain.js'
import {world} from '../dist/world.js'

test('Sé survives repeated cell transfers and rebakes for a new grid',()=>{
  const grid=new Array(columns*rows).fill(0)
  const build=cellBaker(grid)
  const source={id:world.cathedral.building,row:1,rings:[[0,0,1,0,1,1]]}
  const expected=bake(source,grid)
  let walk
  for(const row of [1,2,1]){
    const record={...source,row,rings:structuredClone(source.rings)}
    const packet=build(record)
    walk??=packet.walk
    assert.equal(packet.walk,walk)
    assert.equal(packet.source,record)
    assert.equal(packet.rings,record.rings)
    const transfer=[packet.positions,packet.colors,packet.normals,packet.indices].map(a=>a.buffer)
    const received=structuredClone(packet,{transfer})
    assert.deepEqual(received,{...expected,source:record,row,rings:record.rings})
  }
  const raised=cellBaker(new Array(columns*rows).fill(5))(source)
  assert.ok(Math.abs(raised.positions[1]-expected.positions[1]-5)<1e-4)
})
