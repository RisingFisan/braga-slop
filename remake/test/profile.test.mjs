import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,DirectionalLight} from 'three'
import {distribution,summarize,firstMovement} from '../tools/profile-report.mjs'
import {installProbe} from '../tools/profile-page.mjs'
import {parseBackend} from '../dist/display.js'
import {daylight,lightingAt} from '../dist/daylight.js'

test('daily light and lamps fade through sunrise and sunset and repeat after midnight',()=>{
  const scene=new Scene(),light=daylight(scene)
  const sun=scene.children.find(o=>o instanceof DirectionalLight)
  const at=h=>lightingAt(h*3600)
  assert.deepEqual([6,7,8,17,18,19,24].map(h=>at(h).name),['Night','Sunrise','Day','Day','Sunset','Night','Night'])
  for(let m=0;m<=120;m++){
    const level=at(17+m/60).level
    assert.ok(Math.abs(at(8-m/60).level-level)<1e-8)
    assert.ok(at(17+(m+1)/60).level>=level)
  }
  light.set(at(18.5).level)
  assert.ok(light.glass.emissiveIntensity>0)
  const dusk=sun.intensity
  light.set(at(24).level)
  assert.ok(sun.intensity<dusk)
  light.set(at(32).level)
  assert.equal(light.glass.emissiveIntensity,0)
  assert.equal(sun.intensity,2.55)
})

test('indoor fixtures survive distant venue culling, eviction and dawn while streetlights are handled separately',()=>{
  const scene=new Scene(),light=daylight(scene)
  const points=scene.children.filter(o=>o.isPointLight)
  light.set(2)
  const street={x:15,y:7,z:0}
  const nearIndoor={x:13,y:2.5,z:0,indoor:true}
  light.publish([street,nearIndoor])
  light.nearby(0,0)
  assert.ok(points.every(p=>p.position.x!==street.x||p.intensity===0),'outdoor streetlights are shaded via lampGrid, not PointLight pool')
  assert.ok(points.some(p=>p.visible&&p.position.x===nearIndoor.x&&p.intensity>0))
  light.publish([])
  light.nearby(0,0)
  assert.ok(points.every(p=>!p.intensity))
  light.publish([{x:1,y:2.5,z:0,indoor:true}])
  light.nearby(0,0)
  assert.ok(points.some(p=>p.intensity>0&&p.distance<=8))
  light.set(0)
  assert.ok(points.every(p=>p.visible&&p.intensity===0))
  assert.equal(light.lampGain.value,0)
})

test('shadow frustum snaps to light-space texels to prevent shadow shimmer',()=>{
  const scene=new Scene()
  const light=daylight(scene)
  light.set(0)
  const sun=scene.children.find(o=>o instanceof DirectionalLight)
  assert.ok(sun)
  light.centre(10,0,20)
  const first=sun.target.position.clone()
  // Tiny horizontal movement inside half a shadow texel from the snapped target keeps it locked.
  light.centre(first.x+.01,first.y,first.z+.01)
  assert.ok(sun.target.position.distanceTo(first)<1e-3)
  // Larger movement shifts the shadow frustum along with the player.
  light.centre(25,0,20)
  assert.ok(sun.target.position.distanceTo(first)>14)
  assert.ok(Math.abs(sun.position.distanceTo(sun.target.position)-195)<1e-6)
})

test('backend query parsing defaults to WebGPU without post-processing and honours overrides',()=>{
  assert.deepEqual(parseBackend(''),{forceWebGL:false,post:false,ao:undefined,bloom:undefined})
  assert.deepEqual(parseBackend('?backend=webgpu'),{forceWebGL:false,post:false,ao:undefined,bloom:undefined})
  assert.deepEqual(parseBackend('?backend=webgl'),{forceWebGL:true,post:false,ao:undefined,bloom:undefined})
  assert.deepEqual(parseBackend('?backend=webgl2'),{forceWebGL:true,post:false,ao:undefined,bloom:undefined})
  assert.deepEqual(parseBackend('?webgl=1'),{forceWebGL:true,post:false,ao:undefined,bloom:undefined})
  assert.deepEqual(parseBackend('?post=0'),{forceWebGL:false,post:false,ao:false,bloom:false})
  assert.deepEqual(parseBackend('?post=1'),{forceWebGL:false,post:true,ao:true,bloom:true})
  assert.deepEqual(parseBackend('?backend=webgl&post=on'),{forceWebGL:true,post:true,ao:true,bloom:true})
  assert.deepEqual(parseBackend('?post=true'),{forceWebGL:false,post:true,ao:true,bloom:true})
  assert.deepEqual(parseBackend('?ao=1&bloom=0'),{forceWebGL:false,post:false,ao:true,bloom:false})
  assert.deepEqual(parseBackend('?post=1&bloom=0'),{forceWebGL:false,post:true,ao:true,bloom:false})
  assert.deepEqual(parseBackend('?post=0&ao=1'),{forceWebGL:false,post:false,ao:true,bloom:false})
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
    probe.end(true,1)
    assert.equal(probe.snapshot().outstanding,1,'an offline read can precede worker dispatch')
    probe.end(true,0)
    assert.equal(probe.snapshot().outstanding,0)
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

test('the first sprint fails on a stall, a missed draw or an incomplete leg',()=>{
  const lap={byLeg:{sprint:{over100:0}},legs:[{name:'sprint',reached:true,skips:0}]}
  assert.equal(firstMovement(lap),true)
  assert.equal(firstMovement({...lap,byLeg:{sprint:{over100:1}}}),false)
  for(const change of [{skips:1},{reached:false},{name:'drive'}])
    assert.equal(firstMovement({...lap,legs:[{...lap.legs[0],...change}]}),false)
})

test('stream timing separates work done ahead of the crossing from its first draw and cleanup',()=>{
  const lap={frames:[{t:30,phase:'drive',dt:37,render:18,dispose:2,buffers:8,bytes:1024,cells:9,clear:true,triangles:2,calls:1,queue:0}],
    commits:[{phase:'drive',key:'0,1',ms:6,prepare:1,commit:5,t:29}],stages:[{ms:9}],legs:[],jobs:[],jumps:[],
    resources:{outstanding:0,x:0,z:0,cells:9,sceneBytes:100},heap:{usedSize:300},
    retained:{usedSize:100,backingStorageSize:100}}
  const {movement,stream}=summarize(lap,lap)
  assert.equal(stream.staging.max,9)
  assert.equal(stream.prepare.max,1)
  assert.equal(stream.commit.max,5)
  assert.deepEqual(stream.transitions[0],{...lap.commits[0],draw:18,dispose:2,buffers:8,bytes:1024,frame:37})
  assert.equal(movement.over33,1)
  assert.equal(movement.over100,0)
})
