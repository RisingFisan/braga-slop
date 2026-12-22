export function bindInput(canvas:HTMLCanvasElement,press:(code:string)=>void,look:(dx:number,dy:number)=>void){
  const keys=new Set<string>()
  window.onkeydown=e=>{
    if((e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)&&e.code!=='Escape'&&e.code!=='KeyP') return
    if(e.target instanceof HTMLButtonElement&&e.code==='Space') return
    keys.add(e.code)
    if(e.repeat) return
    press(e.code)
  }
  window.onkeyup=e=>keys.delete(e.code)
  window.onblur=()=>keys.clear()
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove=e=>{if(e.buttons) look(e.movementX*.004,e.movementY*.004)}
  const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
  return ()=>({
    forward:axis('KeyW','KeyS'),right:axis('KeyD','KeyA'),
    turn:axis('ArrowRight','ArrowLeft'),tilt:axis('ArrowUp','ArrowDown'),rise:axis('KeyE','KeyQ'),
    fast:keys.has('ShiftLeft')||keys.has('ShiftRight'),brake:keys.has('Space'),rear:keys.has('KeyX')
  })
}
export type InputFrame=ReturnType<ReturnType<typeof bindInput>>
