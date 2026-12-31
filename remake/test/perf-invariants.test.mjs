import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {DataTexture} from 'three/webgpu'
import {packGrid} from '../world-compiler.mjs'
import {reconstructGrid,unpackGrid,columns,west,north,step,grade,groundNormal,groundMesh} from '../dist/terrain.js'
import {sidewalkHeight} from '../dist/sidewalk.js'
import {Network,tracksAt} from '../dist/lanes.js'
import {trackAt} from '../dist/movement.js'
import {cityFinishes} from '../dist/materials.js'
import {paving} from '../dist/paving.js'
import {BakerQueue} from '../dist/bakerQueue.js'

function bruteSidewalkHeight(layers,x,z,start=0){
  for(let index=start;index<start+3;index++){
    const p=layers[index]
    if(!p) continue
    for(let i=0;i<p.length;i+=9){
      const ax=p[i],bx=p[i+3],cx=p[i+6]
      if(x<Math.min(ax,bx,cx)||x>Math.max(ax,bx,cx)) continue
      const az=p[i+2],bz=p[i+5],cz=p[i+8]
      const det=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
      if(!det) continue
      const b=((x-ax)*(cz-az)-(cx-ax)*(z-az))/det
      const c=((bx-ax)*(z-az)-(x-ax)*(bz-az))/det
      if(b>=-1e-6&&c>=-1e-6&&b+c<=1.000001)
        return p[i+1]*(1-b-c)+p[i+4]*b+p[i+7]*c
    }
  }
}

function bruteTrackAt(lines,p){
  for(let i=0;i<lines.length;i+=5){
    const x=lines[i],z=lines[i+1],dx=lines[i+2]-x,dz=lines[i+3]-z
    const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz)))
    if(Math.hypot(p.x-x-t*dx,p.z-z-t*dz)<=lines[i+4]/2) return true
  }
  return false
}

test('packGrid and reconstructGrid round-trip bit-exactly including negative values and int16 overflows',async()=>{
  const cols=16,rows=12
  const source=new Array(cols*rows)
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    source[j*cols+i]=Math.round((-153.719+i*0.42+j*0.31+Math.sin(i*0.9)*1.7)*1000)/1000
  }
  // Force exact -32768 sentinel, < -32768, and > 32767 residuals in row 0, col 0, and interior.
  source[3]=Math.round((source[2]-32.768)*1000)/1000
  source[cols*2]=-99.123
  source[cols*5+7]=Math.round((source[cols*5+6]+source[cols*4+7]-source[cols*4+6]+45.678)*1000)/1000
  source[cols*8+11]=Math.round((source[cols*8+10]+source[cols*7+11]-source[cols*7+10]-41.234)*1000)/1000
  const packed=packGrid(source,cols,rows)
  assert.ok(packed.overflow.length>=6,'expected overflow entries for sentinel and large deltas')
  const raw=gunzipSync(Buffer.from(packed.data,'base64'))
  const ab=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)
  const compact=reconstructGrid(ab,packed.overflow,cols,rows,true)
  assert.equal(compact.byteLength,source.length*4)
  assert.deepEqual(Array.from(compact,x=>x/1000),Array.from(source))
  // Check all three height consumers against the original floating grid
  // on both sides of a cell boundary and on the shared vertices.
  const mm=Int32Array.from({length:columns*8},(_,k)=>Math.round(3700*Math.sin(k*.023))-3200)
  const metres=Float64Array.from(mm,h=>h/1000)
  const seam=west+96
  for(const left of [seam-96,seam]){
    const area={left,right:left+96,top:north+step,bottom:north+5*step}
    assert.deepEqual(groundMesh(mm,area),groundMesh(metres,area))
  }
  for(const x of [seam-.25,seam,seam+.25]) for(const z of [north+3*step,north+3.4*step]){
    assert.equal(grade(mm,x,z),grade(metres,x,z))
    assert.deepEqual(groundNormal(mm,x,z),groundNormal(metres,x,z))
  }
  const syncOut=reconstructGrid(ab,packed.overflow,cols,rows)
  const asyncOut=(await unpackGrid(packed)).grid
  assert.ok(asyncOut instanceof Int32Array)
  assert.deepEqual(asyncOut,compact)
  for(let i=0;i<source.length;i++){
    assert.equal(syncOut[i],source[i],`mismatch at index ${i}`)
    assert.equal(asyncOut[i]/1000,source[i],`async mismatch at index ${i}`)
  }
})

test('sidewalkHeight spatial grid matches brute-force scan across dense overlapping layers',()=>{
  const buildLayer=(ox,oz,count,yBase)=>{
    const arr=new Float32Array(count*9)
    for(let t=0;t<count;t++){
      const gx=(t%20)*4.5+ox,gz=Math.floor(t/20)*4.5+oz
      const y=yBase+t*0.001
      const o=t*9
      arr.set([gx,y,gz,gx+5,y+0.02,gz,gx,y+0.01,gz+5],o)
    }
    return arr
  }
  const layers=[buildLayer(-192,-96,400,10),buildLayer(-191,-95,200,10.5),new Float32Array()]
  for(let i=0;i<400;i++){
    const x=-195+(i*3.71)%98
    const z=-99+(i*5.13)%98
    assert.equal(sidewalkHeight(layers,x,z,0),bruteSidewalkHeight(layers,x,z,0),`mismatch at ${x},${z}`)
  }
  // Misses outside bounds
  assert.equal(sidewalkHeight(layers,-500,-500,0),undefined)
  // Small layer below grid threshold
  const small=[new Float32Array([0,2,0,4,2,0,0,2,4])]
  assert.equal(sidewalkHeight(small,1,1,0),2)
  assert.equal(sidewalkHeight(small,3,3,0),undefined)
})

test('tracksAt, Network and trackAt match brute-force on large city-wide track arrays',()=>{
  const tracks=[]
  for(let i=0;i<60;i++){
    const x=-400+i*14,z=-120+(i%7)*38
    tracks.push(x,z,x+18,z+(i%2?9:-6),2.4)
  }
  assert.ok(tracks.length>=100)
  for(let i=0;i<200;i++){
    const p={x:-420+i*4.6,z:-150+(i*17.3)%320}
    assert.equal(trackAt(tracks,p),bruteTrackAt(tracks,p),`trackAt mismatch at ${p.x},${p.z}`)
  }
  assert.ok(tracksAt(tracks,-400,-120)?.includes(0))
  assert.equal(tracksAt(tracks,9999,9999),undefined)
  const roads=[]
  for(let i=0;i<40;i++){
    const x=-400+i*14,z=-120+(i%7)*38
    roads.push({id:i+1,kind:6,x,z,u:x+18,v:z+(i%2?9:-6),width:3,activity:{flags:0,info:0,lanes:1,sides:0,limit:0}})
    roads.push({id:100+i,kind:6,x:x+5,z:z-12,u:x+5,v:z+14,width:3,activity:{flags:0,info:0,lanes:1,sides:0,limit:0}})
  }
  const netFast=new Network([{roads}],undefined,tracks)
  const netBrute=new Network([{roads}],undefined,tracks.slice(0,95))
  assert.ok(netFast.lanes.length<netBrute.lanes.length,'expected collinear footpath pruning against cycle tracks')
  // Verify every surviving lane fails brute-force overlap check
  for(const lane of netFast.lanes){
    const mx=(lane.start.x+lane.end.x)/2,mz=(lane.start.z+lane.end.z)/2
    const dx=lane.end.x-lane.start.x,dz=lane.end.z-lane.start.z
    const len=Math.hypot(dx,dz)
    for(let i=0;i<tracks.length;i+=5){
      const u=tracks[i],v=tracks[i+1],a=tracks[i+2]-u,b=tracks[i+3]-v,d=Math.hypot(a,b)
      if(!d||Math.abs((dx/len)*a+(dz/len)*b)<.85*d) continue
      const t=((mx-u)*a+(mz-v)*b)/(d*d)
      assert.ok(!(t>=0&&t<=1&&Math.abs((mx-u)*b-(mz-v)*a)<d*tracks[i+4]/2),'lane overlaps cycle track')
    }
  }
})

test('finishes.ground instances share one shader cache key with distinct textures',()=>{
  const finishes=cityFinishes(paving(),paving(true))
  const m1=new DataTexture(new Uint8Array(16),2,2)
  const m2=new DataTexture(new Uint8Array(16),2,2)
  const g1=finishes.ground(m1)
  const g2=finishes.ground(m2)
  assert.equal(g1.customProgramCacheKey(),g2.customProgramCacheKey())
  assert.equal(g1.map,m1)
  assert.equal(g2.map,m2)
  assert.notEqual(g1.map,g2.map)
})

test('BakerQueue honours custom maxActive and exposes has(id)',async()=>{
  const sent=[]
  const queue=new BakerQueue((id,key)=>sent.push({id,key}),4)
  const ac=new AbortController()
  const p=[1,2,3,4,5,6].map(i=>queue.load('c'+i,ac.signal))
  assert.equal(sent.length,4)
  assert.equal(queue.has(sent[0].id),true)
  assert.equal(queue.has(999),false)
  for(let i=0;i<6;i++) queue.complete(sent[i].id,sent[i].key)
  assert.deepEqual(await Promise.all(p),['c1','c2','c3','c4','c5','c6'])
  assert.equal(queue.has(sent[0].id),false)
})

test('BakerQueue release frees aborted unposted slots so later jobs dispatch',async()=>{
  const sent=[]
  const queue=new BakerQueue((id,key)=>sent.push({id,key}),2)
  const first=new AbortController(),second=new AbortController()
  const p1=queue.load('old1',first.signal).catch(()=>'cancelled')
  const p2=queue.load('old2',first.signal).catch(()=>'cancelled')
  first.abort()
  const p3=queue.load('new1',second.signal)
  const p4=queue.load('new2',second.signal)
  assert.equal(sent.length,2)
  queue.release(sent[0].id)
  queue.release(sent[1].id)
  assert.equal(sent.length,4)
  queue.complete(sent[2].id,'new1')
  queue.complete(sent[3].id,'new2')
  assert.deepEqual(await Promise.all([p1,p2,p3,p4]),['cancelled','cancelled','new1','new2'])
})

test('initial cell dispatch overlaps scene setup then restores normal queue bounds',async()=>{
  const sent=[]
  const queue=new BakerQueue((id,key)=>sent.push({id,key}),2)
  const boot=queue.prime(Array.from({length:9},(_,i)=>'tile'+i))
  assert.equal(sent.length,9)
  for(const {id,key} of sent) queue.complete(id,key)
  assert.deepEqual(await Promise.all(boot.values()),[...boot.keys()])
  const next=[1,2,3].map(n=>queue.load('next'+n,new AbortController().signal))
  assert.equal(sent.length,11)
  for(let i=9;i<12;i++) queue.complete(sent[i].id,sent[i].key)
  assert.deepEqual(await Promise.all(next),['next1','next2','next3'])
})
