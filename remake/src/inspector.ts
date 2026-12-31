import {malls,units,type Unit} from './malls.js'
import {storeInspector} from './storeInspector.js'
import {reference} from './reference.js'
import {landmarkKey} from './world.js'
import {Walls} from './walk.js'
import {inside} from './district.js'
import type {Placed} from './placements.js'
import {canBalcony,storeys,balconies,finishes,roofs} from './architecture.js'
import * as T from 'three'
import {models,type Placement,fitsPavement,pavementWidths,canEdge,decode,encode,History,identity,openingWidth,storageKey,type Feature,type Overrides} from './authoring.js'
import {plaster} from './buildings.js'
import {roadAt} from './preview.js'
import type {Tile} from './worker.js'

export function inspector(canvas:HTMLCanvasElement,camera:T.Camera,scene:T.Scene,
  targets:()=>{placed:Map<string,Placed>;placedMeshes:Map<string,T.Mesh[]>;buildings:Map<string,T.Mesh>;surfaces:Map<string,T.Mesh[]>;tiles:ReadonlyMap<string,Tile>},
  floor:(x:number,z:number)=>number,apply:(next:Overrides)=>void){
  const panel=document.querySelector<HTMLElement>('#tools')!
  const find=(attr:string)=>panel.querySelector<HTMLElement>('[data-'+attr+']')!
  const button=(attr:string)=>find(attr) as HTMLButtonElement
  const showReference=reference(button('reference'))
  const names=['Bench','Bin','Bollard','Tree','Street lamp','Classic lamp']
  let propId:string|undefined,placing=false,model:Placement['model']='bench',heading=0
  function cancelProp(){
    propId=undefined
    placing=false
  }
  const fields=find('fields'),feedback=find('feedback')
  const file=panel.querySelector<HTMLInputElement>('input[type=file]')!
  let unit:Unit|undefined
  let selected:Feature|undefined,initial:Overrides=new Map(),storage=true,station=0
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
  function renderProp(edit?:Placement){
    panel.querySelector('h2')!.textContent=placing?'Place prop':'Street furniture'
    find('meta').textContent=placing?'Click the ground to place. Drag to look around.':'Fictional placement · clockwise from north'
    const current=edit?.model??model,angle=edit?.heading??heading
    choose('Object',names,names[models.indexOf(current)]!,v=>{
      model=models[names.indexOf(v)]!
      if(edit) history.set(propId!,{...edit,model})
    })
    const angles=Array.from({length:24},(_,i)=>i*15)
    if(!angles.includes(angle)) angles.push(angle)
    choose('Heading',angles.map(a=>a+'°'),angle+'°',v=>{
      heading=parseFloat(v)
      if(edit) history.set(propId!,{...edit,heading})
    })
    const row=document.createElement('div')
    row.className='row'
    fields.append(row)
    function action(text:string,fn:()=>void){
      const b=document.createElement('button')
      b.textContent=text
      b.onclick=()=>change(fn)
      row.append(b)
    }
    if(placing) action('Cancel placement',()=>{placing=false})
    else if(edit){
      action('Move prop',()=>{placing=true})
      if(history.edits.has(propId!)) action('Remove draft',()=>history.set(propId!))
    }
    if(edit){
      const ring=targets().placed.get(propId!)!.mesh.blocks[0]!.rings[0]!
      const points=[]
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
        for(const k of [j,i]) points.push(ring[k]!,floor(ring[k]!,ring[k+1]!)+.1,ring[k+1]!)
      }
      outline.geometry.dispose()
      outline.geometry=new T.BufferGeometry()
      outline.geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
      outline.visible=!panel.hidden
    }
  }
  function render(){
    const item=selected,local=item&&history.edits.get(identity(item))
    const id=item&&identity(item)
    const reviewed=id?Array.from(targets().tiles.values(),t=>t.reviewed[id]).find(Boolean):undefined
    const edit=local??reviewed
    button('undo').disabled=!history.canUndo
    button('redo').disabled=!history.canRedo
    button('revert').disabled=!local
    panel.classList.toggle('store-editor',!!unit)
    fields.replaceChildren()
    const title=panel.querySelector('h2')!,meta=find('meta')
    title.textContent='Inspector'
    meta.textContent='Click a building or road to inspect it. Drag to look around. Press P to close.'
    message()
    outline.visible=!!item&&!panel.hidden
    const prop=propId?targets().placed.get(propId)?.edit:undefined
    if(placing||prop){
      button('revert').disabled=!propId||!history.edits.has(propId)
      renderProp(prop)
      return
    }
    if(!item&&!unit) return
    const points:number[]=[]
    if(unit){
      const edits=new Map([...targets().tiles.values()].flatMap(t=>Object.entries(t.reviewed)))
      for(const [key,value] of history.edits) edits.set(key,value)
      title.textContent=malls.get(unit.building)!.name
      meta.textContent='Click a shop or choose a unit.'
      points.push(...storeInspector(unit,fields,history,edits,q=>{unit=q;render()},change,floor))
      outline.visible=!panel.hidden
      button('revert').disabled=!history.edits.has(unit.key)
    }else if(!item) return
    else if('rings' in item){
      title.textContent=item.venue?.name??'Building'
      const tint=edit?.kind==='facade'?edit.tint:item.exterior?.colour||plaster[item.row*13%plaster.length]!
      const settings=edit?.kind==='facade'?edit:{kind:'facade' as const,tint}
      const height=item.venue?item.height:settings.height??item.height
      const floors=item.venue?item.floors:settings.storeys??item.floors
      meta.textContent=(item.id?'Source '+item.id:'Local footprint')+' · '+height.toFixed(1)+' m · '+floors+' floors'
      const {door,offset=0,steps=0}=settings
      const palette=document.createElement('div')
      palette.className='palette'
      fields.append('Façade colour',palette)
      plaster.forEach((value,i)=>{
        const swatch=document.createElement('button')
        swatch.style.backgroundColor='#'+value.toString(16).padStart(6,'0')
        swatch.setAttribute('aria-label',['Cream','Sand','Peach','Ochre','Blue','Ivory','Sage','Rose'][i]!)
        swatch.setAttribute('aria-pressed',String(tint===value))
        swatch.onclick=()=>change(()=>history.set(item,{...settings,tint:value}))
        palette.append(swatch)
      })
      if(height>=2.5) choose('Façade style',['Original',...finishes],settings.finish??'Original',v=>{
        const finish=finishes.find(f=>f===v)
        history.set(item,{...settings,finish,secondFront:finish?settings.secondFront:undefined,frontage:finish?settings.frontage:undefined})
      })
      if(settings.finish&&canBalcony(height,storeys(height,floors)))
        choose('Balconies',[...balconies],settings.balconies??'Individual',
          v=>history.set(item,{...settings,balconies:balconies.find(b=>b===v)}))
      choose('Roof',['Original',...roofs],settings.roofFinish??'Original',
        v=>history.set(item,{...settings,roofFinish:roofs.find(f=>f===v)}))
      if(item.venue){
        choose('Door width',[1.2,1.6,2,2.4,2.8].map(v=>v.toFixed(1)+' m'),
          (door??2).toFixed(1)+' m',v=>history.set(item,{...settings,door:parseFloat(v)}))
        choose('Door offset',[-.6,-.3,0,.3,.6].map(v=>v.toFixed(1)+' m'),offset.toFixed(1)+' m',
          v=>history.set(item,{...settings,offset:parseFloat(v)}))
        choose('Entrance steps',['0','1','2'],String(steps),v=>history.set(item,{...settings,steps:Number(v)}))
      }
      const top=item.base+height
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
        const pavement=edit&&'pavement' in edit?edit.pavement:undefined
        const options=pavementWidths.filter(w=>fitsPavement(item,w))
        const carriage=width-2*(pavement??0)
        if(pavement) meta.textContent+=' · '+carriage.toFixed(1)+' m carriageway'
        choose('Raised kerb',reviewed?.kind==='kerb'?['Left','Right','Both']:['None','Left','Right','Both'],
          kerb?(kerb.side<0?'Left':kerb.side===0?'Both':'Right'):'None',
          v=>history.set(item,v==='None'?(pavement?{kind:'pavement',pavement}:undefined):
            {...kerb,kind:'kerb',side:v==='Left'?-1:v==='Both'?0:1,inset:kerb?.inset??.45,pavement}))
        if(options.length){
          const values=options.map(w=>w.toFixed(1)+' m')
          if(kerb||reviewed?.kind!=='pavement') values.unshift('None')
          choose('Pavement per side',values,pavement?pavement.toFixed(1)+' m':'None',v=>{
            const w=v==='None'?undefined:parseFloat(v)
            history.set(item,kerb?{...kerb,pavement:w}:w?{kind:'pavement',pavement:w}:undefined)
          })
        }
        if(kerb){
          choose('Kerb width',['0.25 m','0.45 m','0.65 m','0.85 m'],kerb.inset.toFixed(2)+' m',
            v=>history.set(item,{...kerb,inset:parseFloat(v)}))
          const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
          const at=station,opens=kerb.openings??[]
          for(const d of kerb.side===0?[-(carriage/2+.3),carriage/2+.3]:[0,kerb.side*(carriage/2+.3)]){
            const a=x+dx*at-dz*d,b=z+dz*at+dx*d
            points.push(a,floor(a,b)+.28,b)
          }
          const info=document.createElement('p'),row=document.createElement('div')
          info.textContent='Click along the road to place a gap. Selected distance from start · '+at.toFixed(1)+' m'
          row.className='row'
          fields.append(info,row)
          for(const kind of ['crossing','driveway'] as const){
            const add=document.createElement('button')
            add.textContent=(kind==='crossing'?'Crossing':'Driveway')+' '+openingWidth[kind]+' m'
            add.disabled=opens.some(o=>o.kind===kind&&o.at===at)
            add.onclick=()=>change(()=>history.set(item,{...kerb,openings:[...opens,{kind,at}]}))
            row.append(add)
          }
          opens.forEach((o,i)=>{
            const remove=document.createElement('button')
            remove.textContent='Remove '+o.kind+' at '+o.at.toFixed(1)+' m'
            remove.onclick=()=>change(()=>history.set(item,{...kerb,openings:opens.filter((_,j)=>j!==i)}))
            row.append(remove)
          })
        }
        const help=document.createElement('p')
        help.textContent=kerb?'Matching edges join at shared corners. Mapped crossings stay open.':
          'The arrow shows the source direction. Kerbs also change collision and lane positions.'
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
    const {buildings,surfaces,tiles,placedMeshes,placed}=targets()
    const meshes=[...[...placedMeshes.values()].flat(),...buildings.values(),...[...surfaces.values()].flat().filter(m=>m.userData.layer!==undefined)]
    const hit=ray.intersectObjects(meshes,false)[0]
    // A ray can pass between bench slats and hit the paving directly below.
    let picked=hit?.object.userData.prop as string|undefined
    if(hit&&hit.object.userData.layer!==undefined){
      for(const [id,{mesh}] of placed){
        if(!new Walls(mesh.blocks,.001).clear(hit.point)){picked=id;break}
      }
    }
    if(placing){
      if(picked||!hit||hit.object.userData.layer===undefined||!inside(hit.point.x,hit.point.z)){
        feedback.textContent='Choose open ground inside the district.'
        return
      }
      const {x,z}=hit.point
      const old=propId?placed.get(propId)?.edit:undefined
      const id=propId??'prop/'+crypto.randomUUID()
      change(()=>{
        history.set(id,{kind:'prop',model:old?.model??model,heading:old?.heading??heading,x,z})
        propId=id
        placing=false
      })
      return
    }
    cancelProp()
    unit=undefined
    selected=undefined
    if(hit){
      const {layer,key,source,buildings:ranges}=hit.object.userData
      let building=source
      if(!building&&ranges&&hit.faceIndex!=null){
        let lo=0,hi=ranges.length-1
        while(lo<hi){
          const mid=(lo+hi)>>1
          if(hit.faceIndex<ranges[mid].end) hi=mid
          else lo=mid+1
        }
        building=ranges[lo]?.source
      }
      if(picked) propId=picked
      else if(building&&malls.has(building.id)){
        const {site,plan}=malls.get(building.id)!
        const level=Math.max(0,Math.min(plan.levels-1,Math.floor((hit.point.y-floor(site.x,site.z)-plan.sill+.05)/plan.rise)))
        unit=units.get(building.store)??[...units.values()].filter(q=>q.building===building.id&&q.level===level)
          .sort((a,b)=>Math.hypot(a.x-hit.point.x,a.z-hit.point.z)-Math.hypot(b.x-hit.point.x,b.z-hit.point.z))[0]
      }
      else if(building&&landmarkKey(building)===undefined) selected=building
      else if(layer>0){
        selected=roadAt(tiles.get(key)!.roads,hit.point.x,hit.point.z,layer<=2||layer===8||layer===10)
        if(selected){
          const {x,z,u,v}=selected,dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
          const along=((hit.point.x-x)*dx+(hit.point.z-z)*dz)/len
          station=Math.max(0,Math.min(len,Math.round(along*10)/10))
        }
      }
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
    showReference(!panel.hidden)
    if(panel.hidden){outline.visible=false;selected=undefined;unit=undefined;cancelProp()}
    else pick(innerWidth/2,innerHeight/2)
  }
  button('add').onclick=()=>{
    selected=undefined
    unit=undefined
    propId=undefined
    placing=true
    render()
  }
  button('close').onclick=toggle
  button('undo').onclick=()=>change(()=>history.undo())
  button('redo').onclick=()=>change(()=>history.redo())
  button('revert').onclick=()=>change(()=>{if(unit) history.set(unit.key);else if(propId) history.set(propId);else if(selected) history.set(selected)})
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
    if(propId&&!targets().placed.has(propId)){cancelProp();render()}
    if(unit&&!active.has('building/'+unit.building)){unit=undefined;render()}
    if(selected&&!active.has(identity(selected))){selected=undefined;render()}
  }}
}
