import test from 'node:test'
import assert from 'node:assert/strict'
import {cellBaker} from '../dist/cellBaker.js'
import {sampleGrid} from '../dist/terrain.js'
import {world} from '../dist/world.js'
import {graniteMap,stoneCoords} from '../dist/granite.js'
import {landmarkUVScale} from './landmark-ray.mjs'
import {masonry} from '../sites/masonry.mjs'
import {Finish} from '../sites/finishes.mjs'
import {S} from '../../src/render/surfaces.js'
import {Batch} from '../../src/render/geometry.js'
import {stone} from '../../src/scenery/architecture.js'

test('granite joints stay off carved trim, stucco, doors and windows',()=>{
  const b=new Batch()
  for(const tag of [S.ashlar,S.granite,S.plain,S.stucco,S.door,S.window]) b.panel(0,0,0,1,1,stone,tag)
  assert.deepEqual([...masonry(b)],[Finish.ashlar,Finish.ashlar,Finish.carved,Finish.plaster,Finish.timber,Finish.glass].flatMap(n=>Array(4).fill(n)))
  const map=graniteMap(),pixels=map.image.data
  assert.ok(pixels[0]<pixels[2]&&pixels[1]<pixels[3])
  assert.ok(map.generateMipmaps)
  map.dispose()
})

test('São Marcos retains its finishes and projected coordinates after worker transfer',()=>{
  const bake=cellBaker(sampleGrid(()=>0))
  const source={id:world.saoMarcos.building,row:1,base:0,low:0,rings:[[0,0,1,0,1,1]]}
  const first=bake(source)
  const transferred=structuredClone(first,{transfer:[first.masonry.buffer]})
  const next=bake(source)
  assert.deepEqual(next.masonry,transferred.masonry)
  assert.equal(next.masonry.length,next.positions.length/3)
  const uv=new Float32Array(next.positions.length+3)
  stoneCoords(uv,3,next)
  for(const id of [1,2]) assert.ok(uv.includes(-id))
  assert.ok(uv.every(Number.isFinite))
  const again=new Float32Array(next.positions.length)
  stoneCoords(again,0,transferred)
  assert.deepEqual(uv.subarray(3),again)
})

test('connected glass strips share one constant seed per window and keep UV scale bounded',()=>{
  const positions=new Float32Array([
    // Joined window made of two adjacent quads with duplicated seam vertices (multi-strip arch).
    0,1,0, 0.5,1,0, 0.5,2.4,0, 0,2.4,0,
    0.5,1,0, 1.0,1,0, 1.0,2.4,0, 0.5,2.4,0,
    // Separate window 3 m away.
    4.0,1,0, 5.0,1,0, 5.0,2.4,0, 4.0,2.4,0,
  ])
  const normals=new Float32Array(positions.length)
  for(let i=2;i<normals.length;i+=3) normals[i]=1
  const indices=new Uint16Array([
    0,1,2, 0,2,3,
    4,5,6, 4,6,7,
    8,9,10, 8,10,11,
  ])
  const masonry=new Uint8Array(positions.length/3).fill(Finish.glass)
  const record={positions,normals,indices,masonry}
  const uv=new Float32Array(positions.length)
  stoneCoords(uv,0,record)
  const joinedSeed=uv[0]
  for(let v=0;v<8;v++){
    assert.equal(uv[v*3],joinedSeed,'joined glass strips must share one constant seed')
    assert.ok(uv[v*3+1]>=0&&uv[v*3+1]<=1,'window V must lie in [0,1]')
    assert.equal(uv[v*3+2],-Finish.glass)
  }
  const otherSeed=uv[8*3]
  for(let v=8;v<12;v++){
    assert.equal(uv[v*3],otherSeed,'separate window vertices must share their own seed')
    assert.ok(uv[v*3+1]>=0&&uv[v*3+1]<=1)
  }
  assert.notEqual(joinedSeed,otherSeed)
  const {maxRepeatsPerMetre}=landmarkUVScale(record,()=>true)
  assert.ok(maxRepeatsPerMetre<1.01,'glass UV scale exceeded limit: '+maxRepeatsPerMetre)
})
