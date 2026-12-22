import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,DirectionalLight} from 'three'
import {distribution,summarize} from '../profile-report.mjs'
import {installProbe} from '../profile-page.mjs'
import {parseBackend} from '../dist/display.js'
import {daylight} from '../dist/daylight.js'

test('shadow frustum snaps to light-space texels to prevent shadow shimmer',()=>{
  const scene=new Scene()
  const light=daylight(scene)
  light.set(false)
  const sun=scene.children.find(o=>o instanceof DirectionalLight)
  assert.ok(sun)
  light.centre(10,0,20)
  const first=sun.target.position.clone()
  // Tiny horizontal movement inside one shadow texel (~9.3 cm) keeps target locked.
  light.centre(10.01,0,20.01)
  assert.ok(sun.target.position.distanceTo(first)<1e-3)
  // Larger movement shifts the shadow frustum along with the player.
  light.centre(25,0,20)
  assert.ok(sun.target.position.distanceTo(first)>14)
  assert.ok(Math.abs(sun.position.distanceTo(sun.target.position)-195)<1e-6)
})

test('backend query parsing defaults to WebGPU and honours WebGL 2 and post overrides',()=>{
  assert.deepEqual(parseBackend(''),{forceWebGL:false,post:true})
  assert.deepEqual(parseBackend('?backend=webgpu'),{forceWebGL:false,post:true})
  assert.deepEqual(parseBackend('?backend=webgl'),{forceWebGL:true,post:true})
  assert.deepEqual(parseBackend('?backend=webgl2'),{forceWebGL:true,post:true})
  assert.deepEqual(parseBackend('?webgl=1'),{forceWebGL:true,post:true})
  assert.deepEqual(parseBackend('?post=0'),{forceWebGL:false,post:false})
  assert.deepEqual(parseBackend('?backend=webgl&post=off'),{forceWebGL:true,post:false})
})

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
    assert.equal(probe.device.backend,'webgl2')
  }finally{delete globalThis.window}
})

test('WebGPU probe reads drawCalls, drawing buffer size, memory programs and timestamps',async()=>{
  let width=300,height=150,resolves=0
  const backend={
    isWebGPUBackend:true,trackTimestamp:true,parameters:{antialias:true},
    device:{adapterInfo:{vendor:'amd',architecture:'rdna-2',device:'',description:''}}
  }
  const renderer={
    isWebGPURenderer:true,backend,samples:4,shadowMap:{enabled:true},
    domElement:{get width(){return width},get height(){return height}},
    getDrawingBufferSize(target){return target.set(width,height).floor()},
    info:{render:{calls:99,drawCalls:42,triangles:1200},memory:{geometries:3,textures:2,programs:5}},
    resolveTimestampsAsync(){resolves++;return Promise.resolve(1.25)}
  }
  globalThis.window={ready:true,activity:{agents:[]},stats:{x:1,z:2,cells:9,walking:true,clear:true}}
  try{
    installProbe()
    const probe=window.probe
    probe.init(renderer,{traverse(){}})
    assert.equal(probe.device.backend,'webgpu')
    assert.equal(probe.device.gpu,'amd rdna-2')
    assert.equal(probe.device.timer,true)
    assert.equal(backend.trackTimestamp,false)
    width=1920;height=1080
    probe.end(true,0)
    assert.deepEqual(probe.device.size,[1920,1080])
    assert.equal(probe.snapshot().programs,5)
    assert.equal(resolves,0)
  }finally{delete globalThis.window}
})

test('WebGPURenderer WebGL 2 fallback probe reports webgl2 backend and disjoint timer',()=>{
  const gl={drawingBufferWidth:1280,drawingBufferHeight:720,getExtension:()=>null,
    getParameter:()=>'ANGLE Test',getContextAttributes:()=>({antialias:true})}
  const backend={isWebGLBackend:true,gl,trackTimestamp:true,disjoint:{}}
  const renderer={
    isWebGPURenderer:true,backend,samples:4,shadowMap:{enabled:true},
    info:{render:{calls:1,drawCalls:12,triangles:400},memory:{programs:4}}
  }
  globalThis.window={ready:true,stats:{x:1,z:2,cells:9,walking:true,clear:true}}
  try{
    installProbe()
    const probe=window.probe
    probe.init(renderer,{traverse(){}})
    assert.equal(probe.device.backend,'webgl2')
    assert.equal(probe.device.gpu,'ANGLE Test')
    assert.equal(probe.device.timer,true)
    assert.equal(backend.trackTimestamp,false)
    probe.end(true,0)
    assert.deepEqual(probe.device.size,[1280,720])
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
