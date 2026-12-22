import test from 'node:test'
import assert from 'node:assert/strict'
import {distribution,summarize} from '../profile-report.mjs'
import {installProbe} from '../profile-page.mjs'

test('startup records the first playable drawing buffer after the canvas resize',()=>{
  const gl={drawingBufferWidth:300,drawingBufferHeight:150,getExtension:()=>null,
    getParameter:()=>'',getContextAttributes:()=>({antialias:true})}
  globalThis.window={ready:true,stats:{x:1,z:2,cells:9,walking:true,clear:true}}
  try{
    installProbe()
    const probe=window.probe
    probe.init({getContext:()=>gl,shadowMap:{enabled:true},info:{render:{calls:1}}},{})
    gl.drawingBufferWidth=1920
    gl.drawingBufferHeight=1080
    probe.end(true,0)
    assert.deepEqual(probe.device.size,[1920,1080])
  }finally{delete globalThis.window}
})

test('frame percentiles retain stalls and unsupported GPU samples stay absent',()=>{
  assert.equal(distribution([undefined,null,NaN]),null)
  assert.deepEqual(distribution([120,...Array(99).fill(10)]),
    {samples:100,p50:10,p95:10,p99:10,max:120})
})

test('wall time, coverage, residency and teleports are measured separately',()=>{
  const frame={phase:'drive',dt:5,cells:9,clear:true,triangles:30,calls:1,queue:0}
  const lap={frames:[frame,{...frame,dt:195}],legs:[{name:'drive',reached:true,skips:0}],
    commits:[{phase:'',ms:200},{phase:'drive',ms:10}],jobs:[],jumps:[{ms:700,skips:5}],
    resources:{outstanding:0,x:0,z:0,cells:9,sceneBytes:100},heap:{usedSize:300},
    retained:{usedSize:100,backingStorageSize:100}}
  const result=summarize(lap,lap)
  assert.equal(result.movement.fps,10)
  assert.equal(result.movement.over100,1)
  assert.equal(result.stream.publish.max,10)
  assert.deepEqual(result.problems,[])
  const next=structuredClone(lap)
  next.retained.usedSize+=40
  next.frames[1].clear=false
  next.resources.outstanding=2
  next.legs[0].skips++
  next.legs[0].reached=false
  const report=summarize(next,lap)
  assert.equal(report.residency.heldChangePct,20)
  assert.equal(report.problems.length,4)
  const pending=Array.from({length:15},()=>({...frame,x:20,z:18,ready:false}))
  assert.deepEqual(summarize({...lap,frames:pending},lap).problems,['Car frozen during cell handover'])
  pending.at(-1).z=17.6
  assert.deepEqual(summarize({...lap,frames:pending},lap).problems,[])
  assert.throws(()=>summarize({...lap,frames:[]},lap),/Missing frame/)
})
