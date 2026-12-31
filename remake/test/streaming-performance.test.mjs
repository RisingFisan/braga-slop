import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh} from 'three'
import {meshCache,meshBytes} from '../dist/streaming/meshCache.js'
import {skylineLoader} from '../dist/streaming/packages.js'
import {splitManifest} from '../world-compiler.mjs'
import {Stream,cellSize} from '../dist/cells.js'
import {spatialLayer,segmentBounds} from '../dist/mapIndex.js'

test('spatial queries match a linear scan in original order across seams and wide views',()=>{
  const roads=[[189,0,191,0,5],[-194,0,195,0,3],[192,0,192,50,1]]
  for(let i=-500;i<500;i++) roads.push([i*45,i*7,i*45+60,i*7-8,3])
  const visible=spatialLayer(roads,segmentBounds)
  for(const [x,z,r] of [[192,0,1],[0,0,50],[-192,-9,10],[0,0,30000],[192,200,30]]){
    const brute=roads.filter(([a,b,c,d,w])=>Math.max(a,c)+w>=x-r&&Math.min(a,c)-w<=x+r&&
      Math.max(b,d)+w>=z-r&&Math.min(b,d)-w<=z+r)
    assert.deepEqual(visible(x-r,z-r,x+r,z+r),brute)
  }
})

test('detached mesh cache accounts for ground pixels, transfer, replacement and eviction',()=>{
  const make=()=>{
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute([0,1,2],3))
    g.setIndex([0,0,0])
    const mesh=new Mesh(g)
    mesh.userData.layer=0
    mesh.material.map={image:{data:new Uint8Array(8)}}
    return mesh
  }
  const retired=[],cache=meshCache(m=>retired.push(m),52)
  const a=make(),b=make(),c=make()
  assert.equal(meshBytes(a),26)
  cache.store('a',[a])
  cache.store('b',[b])
  cache.store('c',[c])
  assert.deepEqual(retired,[a])
  assert.deepEqual(cache.take('b'),[b])
  cache.store('c',[b])
  assert.equal(cache.bytes,26)
  cache.clear()
  assert.deepEqual(retired,[a,c,b])
  assert.equal(cache.bytes,0)
})

test('offline packages round-trip overlapping sectors, landmarks and the map without mutating portable data',async()=>{
  const tile={blocks:[]},landmark={blocks:[Array(12).fill(0)]}
  const skyline={'-1,0':tile,'16,0':tile,'160,0':tile,'-240,0':landmark}
  const files=new Map()
  const boot=splitManifest({skyline,overview:[[1,2]],routing:{nodes:3}},(file,data)=>{
    files.set(file,data)
    return file
  })
  assert.equal(boot.overview,undefined)
  assert.deepEqual(files.get(boot.packages.map).overview,[[1,2]])
  assert.deepEqual(Object.keys(boot.skyline),['-240,0'])
  const requests=[]
  const ensure=skylineLoader(boot.skyline,boot.packages,async file=>{
    requests.push(file)
    return files.get(file)
  })
  await Promise.all([ensure(0,0),ensure(-1,0)])
  assert.equal(requests.length,2)
  assert.equal(boot.skyline['160,0'],undefined)
  await ensure(160*cellSize,0)
  assert.deepEqual(boot.skyline,skyline)
})

test('a failed background package retains the old collision window and permits retry',async()=>{
  const stream=new Stream()
  const load=async key=>key
  await stream.move(0,0,load)
  const old=stream.resident
  let attempts=0,commits=0
  const ensure=skylineLoader({},{span:16,sectors:{'10,0':'east'}},async()=>{
    if(!attempts++) throw Error('missing sector')
    return {}
  })
  const cross=()=>stream.move(160*cellSize,0,load,()=>commits++,ensure(160*cellSize,0))
  await assert.rejects(cross(),/missing sector/)
  assert.equal(commits,0)
  assert.equal(stream.resident,old)
  await cross()
  assert.equal(commits,1)
  assert.ok(stream.covers(160*cellSize,0,1))
})
