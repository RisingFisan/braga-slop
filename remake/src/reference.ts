// Screen-space tracing aid. Keep the file and its transform out of city edits.
export function reference(button:HTMLButtonElement){
  const file=document.querySelector<HTMLInputElement>('#image-file')!
  const image=document.querySelector<HTMLImageElement>('#reference')!
  const panel=document.querySelector<HTMLElement>('#align')!
  const slider=(name:string)=>panel.querySelector<HTMLInputElement>('input[name="'+name+'"]')!
  const opacity=slider('opacity'),scale=slider('scale'),rotation=slider('rotation')
  const drag=panel.querySelector<HTMLButtonElement>('[data-drag]')!
  let x=0,y=0,locked=false
  function update(){
    image.style.opacity=String(opacity.valueAsNumber/100)
    image.style.transform='translate('+x+'px,'+y+'px) rotate('+rotation.value+'deg) scale('+scale.valueAsNumber/100+')'
    image.style.pointerEvents=locked?'none':'auto'
    image.style.cursor='move'
    drag.textContent=locked?'Align image':'Lock image'
  }
  function reset(){
    x=y=0
    for(const input of [opacity,scale,rotation]) input.value=input.defaultValue
    update()
  }
  function remove(){
    if(image.src) URL.revokeObjectURL(image.src)
    image.removeAttribute('src')
    panel.hidden=image.hidden=true
    button.textContent='Reference'
  }
  button.onclick=()=>file.click()
  file.onchange=()=>{
    const source=file.files?.[0]
    file.value=''
    if(!source) return
    remove()
    if(!['image/png','image/jpeg','image/webp'].includes(source.type)) return
    image.src=URL.createObjectURL(source)
    locked=false
    reset()
    panel.hidden=image.hidden=false
    button.textContent='Replace image'
  }
  image.onerror=remove
  image.draggable=false
  image.onpointerdown=e=>image.setPointerCapture(e.pointerId)
  image.onpointermove=e=>{
    if(!image.hasPointerCapture(e.pointerId)) return
    x+=e.movementX
    y+=e.movementY
    update()
  }
  panel.oninput=update
  drag.onclick=()=>{locked=!locked;update()}
  panel.querySelector<HTMLButtonElement>('[data-reset]')!.onclick=reset
  panel.querySelector<HTMLButtonElement>('[data-remove]')!.onclick=remove
  return (open:boolean)=>{panel.hidden=!open||image.hidden}
}
