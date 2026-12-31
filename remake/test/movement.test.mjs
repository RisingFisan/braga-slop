import assert from 'node:assert/strict'
import test from 'node:test'
import {movePlayer} from '../dist/movement.js'
import {bindInput} from '../dist/input.js'
import {Walls,eyeHeight,radius} from '../dist/walk.js'

const walls=new Walls([{rings:[[0,0,1,0,1,10,0,10]]}])
const keys={forward:0,right:1,fast:true,rise:1}
test('walking needs coverage and clearance from both actors and walls',()=>{
  const p={x:-2,z:5}
  const move=(covered,allowed)=>movePlayer(p,true,eyeHeight,0,1,keys,covered,walls,()=>allowed)
  move(false,true)
  move(true,false)
  assert.deepEqual(p,{x:-2,z:5})
  assert.equal(move(true,true),eyeHeight)
  assert(Math.abs(p.x+radius)<.001&&walls.clear(p))
})
test('flight normalizes diagonals and caps altitude independently of walking collision',()=>{
  const p={x:0,z:0}
  const fly=rise=>movePlayer(p,false,39,0,1,{...keys,forward:1,rise},false,walls,()=>false)
  assert.equal(fly(1),80)
  assert(Math.abs(Math.hypot(p.x,p.z)-42)<.001)
  assert.equal(fly(-1),eyeHeight)
})
test('pointer lock captures on canvas click, turns without holding a button, and releases for UI',t=>{
  let locked=null,exits=0,locks=0,onLockChange
  const prevWindow=globalThis.window,prevDoc=globalThis.document
  const prevSelect=globalThis.HTMLSelectElement,prevInput=globalThis.HTMLInputElement,prevButton=globalThis.HTMLButtonElement
  t.after(()=>{
    globalThis.window=prevWindow;globalThis.document=prevDoc
    globalThis.HTMLSelectElement=prevSelect;globalThis.HTMLInputElement=prevInput;globalThis.HTMLButtonElement=prevButton
  })
  globalThis.window={}
  globalThis.HTMLSelectElement=class{}
  globalThis.HTMLInputElement=class{}
  globalThis.HTMLButtonElement=class{}
  globalThis.document={
    get pointerLockElement(){return locked},
    addEventListener(type,fn){if(type==='pointerlockchange') onLockChange=fn},
    exitPointerLock(){exits++;locked=null;onLockChange?.()}
  }
  const canvas={
    setPointerCapture(){},
    requestPointerLock(){locks++;locked=canvas;onLockChange?.()}
  }
  let dx=0,dy=0,inspectorOpen=false,escapes=0
  const menu={paused:false,key(code){if(code==='Escape'){escapes++;this.paused=!this.paused}}}
  bindInput(canvas,code=>{if(code==='KeyP') inspectorOpen=!inspectorOpen},(x,y)=>{dx+=x;dy+=y},menu,()=>!inspectorOpen)
  canvas.onpointerdown({button:0,pointerId:1})
  assert.equal(locks,1)
  canvas.onpointermove({buttons:0,movementX:100,movementY:50})
  assert.ok(Math.abs(dx-.4)<1e-6&&Math.abs(dy-.2)<1e-6)
  // Browser Esc unlock (pointerlockchange to null) pauses the game immediately.
  locked=null
  onLockChange()
  assert.equal(escapes,1)
  assert.equal(menu.paused,true)
  menu.paused=false
  canvas.onpointerdown({button:0,pointerId:2})
  // Opening the inspector releases pointer lock without triggering pause.
  globalThis.window.onkeydown({code:'KeyP',repeat:false,target:{}})
  assert.equal(exits,1)
  assert.equal(locked,null)
  assert.equal(escapes,1)
  assert.equal(menu.paused,false)
  canvas.onpointerdown({button:0,pointerId:3})
  assert.equal(locks,2)
  // Without pointer lock, buttonless moves are ignored; dragging still works.
  canvas.onpointermove({buttons:0,movementX:100,movementY:0})
  assert.ok(Math.abs(dx-.4)<1e-6)
  canvas.onpointermove({buttons:1,movementX:50,movementY:0})
  assert.ok(Math.abs(dx-.6)<1e-6)
  // Closing the inspector with P regains pointer lock automatically.
  globalThis.window.onkeydown({code:'KeyP',repeat:false,target:{}})
  assert.equal(locked,canvas)
  assert.equal(locks,3)
  // If Esc unpause could not relock immediately, the next movement key regains lock.
  locked=null
  onLockChange()
  assert.equal(menu.paused,true)
  menu.paused=false
  globalThis.window.onkeydown({code:'KeyW',repeat:false,target:{}})
  assert.equal(locked,canvas)
  assert.equal(locks,4)
  // Automated browser runs (navigator.webdriver) must never lock the OS cursor.
  const prevNav=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  Object.defineProperty(globalThis,'navigator',{value:{webdriver:true},configurable:true})
  try{
    locked=null
    canvas.onpointerdown({button:0,pointerId:4})
    assert.equal(locked,null)
    assert.equal(locks,4)
  }finally{
    if(prevNav) Object.defineProperty(globalThis,'navigator',prevNav)
    else delete globalThis.navigator
  }
})
