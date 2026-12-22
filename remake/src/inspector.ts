import * as T from 'three'
import {canEdge,decode,encode,History,identity,storageKey,type Feature,type Overrides} from './authoring.js'
import {plaster} from './buildings.js'
import {roadAt} from './preview.js'
import type {Tile} from './worker.js'

export function inspector(canvas:HTMLCanvasElement,camera:T.Camera,scene:T.Scene,
  targets:()=>{buildings:Map<number,T.Mesh>;surfaces:Map<string,T.Mesh[]>;tiles:ReadonlyMap<string,Tile>},
  floor:(x:number,z:number)=>number,apply:(next:Overrides)=>void){
  const panel=document.querySelector<HTMLElement>('#tools')!
  const find=(attr:string)=>panel.querySelector<HTMLElement>('[data-'+attr+']')!
  const button=(attr:string)=>find(attr) as HTMLButtonElement
  const fields=find('fields'),feedback=find('feedback')
  const file=panel.querySelector('input')!
  let selected:Feature|undefined,initial:Overrides=new Map(),storage=true
  try{
    const saved=localStorage.getItem(storageKey)
    if(saved) initial=decode(saved)
  }catch{storage=false}
  const history=new History(initial,apply)
  const ray=new T.Raycaster()
  const outline=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffae42,depthTest:false,transparent:true}))
  outline.renderOrder=90
  outline.visible=false
  scene.add(outline)

  function message(){
    const n=history.edits.size
    feedback.textContent=n+' local edit'+(n===1?'':'s')+(storage?' · saved in this browser':' · export to keep changes')
  }
  function change(action:()=>void){
    try{
      action()
      if(storage) try{localStorage.setItem(storageKey,encode(history.edits))}catch{storage=false}
      render()
    }catch(error){
      render()
      feedback.textContent=error instanceof Error?error.message:String(error)
    }
  }
  function choose(label:string,values:string[],value:string,commit:(value:string)=>void){
    const row=document.createElement('label'),select=document.createElement('select')
    row.textContent=label
    for(const text of values) select.add(new Option(text,text))
    select.value=value
    select.onchange=()=>change(()=>commit(select.value))
    row.append(select)
    fields.append(row)
  }
  function render(){
    const item=selected,edit=item&&history.edits.get(identity(item))
    button('undo').disabled=!history.canUndo
    button('redo').disabled=!history.canRedo
    button('revert').disabled=!edit
    fields.replaceChildren()
    const title=panel.querySelector('h2')!,meta=find('meta')
    title.textContent='Inspector'
    meta.textContent='Click a building or road to inspect it. Drag to look around. Press P to close.'
    message()
    outline.visible=!!item&&!panel.hidden
    if(!item) return
    const points:number[]=[]
    if('rings' in item){
      title.textContent=item.cafe?'Café':'Building'
      meta.textContent=(item.id?'Source '+item.id:'Local footprint')+' · '+item.height.toFixed(1)+' m · '+item.floors+' floors'
      const tint=edit?.kind==='facade'?edit.tint:plaster[item.row*13%plaster.length]!
      const door=edit?.kind==='facade'?edit.door:undefined
      const palette=document.createElement('div')
      palette.className='palette'
      fields.append('Façade colour',palette)
      plaster.forEach((value,i)=>{
        const swatch=document.createElement('button')
        swatch.style.backgroundColor='#'+value.toString(16).padStart(6,'0')
        swatch.setAttribute('aria-label',['Cream','Sand','Peach','Ochre','Blue','Ivory','Sage','Rose'][i]!)
        swatch.setAttribute('aria-pressed',String(tint===value))
        swatch.onclick=()=>change(()=>history.set(item,{kind:'facade',tint:value,door}))
        palette.append(swatch)
      })
      if(item.cafe) choose('Door width',[1.2,1.6,2,2.4,2.8].map(v=>v.toFixed(1)+' m'),
        (door??2).toFixed(1)+' m',v=>history.set(item,{kind:'facade',tint,door:parseFloat(v)}))
      const top=item.base+item.height
      for(const ring of item.rings) for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
        const x=ring[i]!,z=ring[i+1]!
        points.push(x,top,z,ring[j]!,top,ring[j+1]!,x,floor(x,z),z,x,top,z)
      }
    }else{
      const {x,z,u,v,width}=item
      title.textContent=item.name||'Unnamed segment'
      meta.textContent='Road '+item.id+' · '+width.toFixed(1)+' m wide · '+Math.hypot(u-x,v-z).toFixed(1)+' m long'
      if(canEdge(item)){
        const kerb=edit?.kind==='kerb'?edit:undefined
        choose('Raised kerb',['None','Left','Right'],kerb?(kerb.side<0?'Left':'Right'):'None',
          v=>history.set(item,v==='None'?undefined:{kind:'kerb',side:v==='Left'?-1:1,inset:kerb?.inset??.45}))
        if(kerb) choose('Kerb width',['0.25 m','0.45 m','0.65 m','0.85 m'],kerb.inset.toFixed(2)+' m',
          v=>history.set(item,{...kerb,inset:parseFloat(v)}))
        const help=document.createElement('p')
        help.textContent='The arrow shows the source direction. Kerbs also change collision and lane positions.'
        fields.append(help)
      }else fields.textContent='Read only · narrow, short or layered section'
      const a=Math.atan2(v-z,u-x)
      points.push(x,floor(x,z)+.12,z,u,floor(u,v)+.12,v)
      for(const side of [-.5,.5])
        points.push(u,floor(u,v)+.12,v,u-Math.cos(a+side),floor(u,v)+.12,v-Math.sin(a+side))
    }
    outline.geometry.dispose()
    outline.geometry=new T.BufferGeometry()
    outline.geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  }
  function pick(x:number,y:number){
    const rect=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2),camera)
    const {buildings,surfaces,tiles}=targets()
    const meshes=[...buildings.values(),...[...surfaces.values()].flat().filter(m=>m.userData.layer!==undefined)]
    const hit=ray.intersectObjects(meshes,false)[0]
    selected=undefined
    if(hit){
      const {layer,key,source}=hit.object.userData
      if(source) selected=source
      else if(layer>0) selected=roadAt(tiles.get(key)!.roads,hit.point.x,hit.point.z,layer<=2)
    }
    render()
  }
  let down:PointerEvent|undefined
  canvas.addEventListener('pointerdown',e=>{down=e})
  canvas.addEventListener('pointerup',e=>{
    if(!panel.hidden&&down&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<4) pick(e.clientX,e.clientY)
    down=undefined
  })
  function toggle(){
    panel.hidden=!panel.hidden
    document.body.classList.toggle('editing',!panel.hidden)
    if(panel.hidden){outline.visible=false;selected=undefined}
    else pick(innerWidth/2,innerHeight/2)
  }
  button('close').onclick=toggle
  button('undo').onclick=()=>change(()=>history.undo())
  button('redo').onclick=()=>change(()=>history.redo())
  button('revert').onclick=()=>change(()=>{if(selected) history.set(selected)})
  button('download').onclick=()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([encode(history.edits)],{type:'application/json'}))
    link.download='braga-edits.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  button('load').onclick=()=>file.click()
  file.onchange=async()=>{
    const f=file.files?.[0]
    if(!f) return
    file.value=''
    try{
      const data=await f.text()
      change(()=>history.replace(new Map([...history.edits,...decode(data)])))
    }catch{feedback.textContent='Could not read the file.'}
  }
  return {toggle,history,get open(){return !panel.hidden},refresh(active:Set<string>){
    if(selected&&!active.has(identity(selected))){selected=undefined;render()}
  }}
}
