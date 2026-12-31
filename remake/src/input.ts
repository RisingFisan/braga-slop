const pending=new WeakSet<HTMLCanvasElement>()
export function lockPointer(canvas:HTMLCanvasElement){
  if(globalThis.navigator?.webdriver||globalThis.matchMedia?.('(pointer:coarse)').matches) return
  pending.add(canvas)
  if(document.pointerLockElement!==canvas){
    try{Promise.resolve(canvas.requestPointerLock?.()).catch(()=>{})}catch{}
  }
}
export function bindInput(canvas:HTMLCanvasElement,press:(code:string)=>void,look:(dx:number,dy:number)=>void,
  menu:{paused:boolean;key:(code:string)=>void},canLock=()=>true){
  const keys=new Set<string>()
  const stick=document.querySelector?.<HTMLElement>('#stick')
  const prompt=document.querySelector?.<HTMLButtonElement>('#prompt')
  if(prompt) prompt.onclick=()=>{
    const key=prompt.dataset.command
    if(!menu.paused&&!prompt.hidden&&canLock()&&(key==='KeyE'||key==='KeyC')) press(key)
  }
  const knob=stick?.querySelector('i')
  let finger:number|undefined,right=0,forward=0
  let camera:{id:number;x:number;y:number}|undefined
  const resetTouch=()=>{
    finger=undefined
    right=forward=0
    if(knob) knob.style.transform=''
  }
  if(stick&&knob){
    const steer=(e:PointerEvent)=>{
      if(e.pointerId!==finger) return
      const box=stick.getBoundingClientRect()
      const radius=(box.width-knob.offsetWidth)/2
      if(radius<=0) return resetTouch()
      const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
      const distance=Math.hypot(x,y)
      const scale=distance<radius*.1?0:1/Math.max(radius,distance)
      right=x*scale
      forward=-y*scale
      knob.style.transform=`translate(${right*radius}px,${-forward*radius}px)`
    }
    stick.onpointerdown=e=>{
      if(finger!==undefined||menu.paused||!canLock()) return
      stick.setPointerCapture(e.pointerId)
      finger=e.pointerId
      steer(e)
    }
    stick.onpointermove=steer
    stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
      if(e.pointerId===finger) resetTouch()
    }
  }
  const clear=()=>{keys.clear();resetTouch();camera=undefined}
  let locked=false,releasing=false
  const release=()=>{
    if(document.pointerLockElement===canvas){
      releasing=true
      document.exitPointerLock?.()
    }
  }
  document.addEventListener?.('pointerlockchange',()=>{
    const active=document.pointerLockElement===canvas
    if(active){locked=true;releasing=false;pending.delete(canvas);return}
    const external=locked&&!releasing
    locked=false
    releasing=false
    if(external&&!menu.paused&&canLock()){
      pending.add(canvas)
      clear()
      menu.key('Escape')
    }
  })
  window.onkeydown=e=>{
    if(menu.paused){
      clear()
      release()
      if(!e.repeat&&(e.code==='Escape'||(e.code==='KeyM'&&!(e.target instanceof HTMLInputElement)))){
        e.preventDefault()
        menu.key(e.code)
      }
      return
    }
    if((e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)&&e.code!=='Escape'&&(e.code!=='KeyP'||e.target instanceof HTMLInputElement&&e.target.type==='text')) return
    if(e.target instanceof HTMLButtonElement&&e.code==='Space') return
    keys.add(e.code)
    if(e.repeat) return
    const wasAllowed=canLock()
    press(e.code==='KeyY'?'bicycle':e.code==='KeyU'?'scooter':e.code==='KeyJ'?'delivery':e.code==='KeyG'?'tour':e.code)
    if(menu.paused||!canLock()){clear();release()}
    else if(!wasAllowed) lockPointer(canvas)
    else if(pending.has(canvas)&&e.code!=='Escape') lockPointer(canvas)
  }
  window.onkeyup=e=>keys.delete(e.code)
  window.onblur=()=>{clear();release()}
  canvas.onpointerdown=e=>{
    if(e.pointerType==='touch'){
      if(camera||menu.paused||!canLock()) return
      camera={id:e.pointerId,x:e.clientX,y:e.clientY}
    }else if(!menu.paused&&e.button===0&&canLock()) lockPointer(canvas)
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onlostpointercapture=e=>{if(camera?.id===e.pointerId) camera=undefined}
  canvas.onpointermove=e=>{
    if(e.pointerType==='touch'){
      if(camera&&camera.id===e.pointerId&&!menu.paused){
        look((e.clientX-camera.x)*.004,(e.clientY-camera.y)*.004)
        camera.x=e.clientX
        camera.y=e.clientY
      }
      return
    }
    if(!menu.paused&&(document.pointerLockElement===canvas||e.buttons))
      look(e.movementX*.004,e.movementY*.004)
  }
  const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
  return ()=>({
    forward:axis('KeyW','KeyS')||forward,right:axis('KeyD','KeyA')||right,
    turn:axis('ArrowRight','ArrowLeft'),tilt:axis('ArrowUp','ArrowDown'),rise:axis('KeyE','KeyQ'),
    fast:keys.has('ShiftLeft')||keys.has('ShiftRight'),brake:keys.has('Space'),rear:keys.has('KeyX')
  })
}
export type InputFrame=ReturnType<ReturnType<typeof bindInput>>
