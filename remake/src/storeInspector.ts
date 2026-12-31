import {categories,malls,units,shopFinishes,shopDisplays,shopFrontages,shopStock,floorName,unitRing,unitY,tenantFor,type Unit} from './malls.js'
import type {History,Overrides} from './authoring.js'

export function storeInspector(unit:Unit,fields:HTMLElement,history:History,edits:Overrides,
  select:(q:Unit)=>void,change:(fn:()=>void)=>void,floor:(x:number,z:number)=>number){
  const mall=malls.get(unit.building)!
  const list=[...units.values()].filter(q=>q.mall===unit.mall)
  const current=tenantFor(unit,edits)
  const level=document.createElement('select'),directory=document.createElement('select')
  const label=(title:string,input:HTMLElement,parent=fields)=>{
    const row=document.createElement('label')
    input.setAttribute('aria-label',title)
    row.append(title,input)
    parent.append(row)
  }
  for(let i=0;i<mall.plan.levels;i++) level.add(new Option(floorName(unit.mall,i),String(i)))
  level.value=String(unit.level)
  level.onchange=()=>select(list.find(q=>q.level===Number(level.value))!)
  label('Level',level)
  const entries=list.filter(q=>q.level===unit.level)
  const occupied=document.createElement('optgroup'),available=document.createElement('optgroup')
  const choices=entries.map((q,i)=>({q,number:(q.kiosk?'K':'U')+(i+1),tenant:tenantFor(q,edits)}))
  const collator=new Intl.Collator('pt',{sensitivity:'base',numeric:true})
  for(const {q,number,tenant} of choices.sort((a,b)=>collator.compare(a.tenant?.name??'',b.tenant?.name??''))){
    const option=new Option((tenant?.name??(q.kiosk?'Vacant kiosk':'Vacant shop'))+' · '+number,q.key)
    if(tenant) occupied.append(option)
    else available.append(option)
  }
  available.label='Vacant units ('+available.childElementCount+')'
  occupied.label='Stores ('+occupied.childElementCount+')'
  if(available.childElementCount) directory.append(available)
  if(occupied.childElementCount) directory.append(occupied)
  directory.value=unit.key
  directory.onchange=()=>select(units.get(directory.value)!)
  label('Unit',directory)
  const vacant=list.find(q=>q.level===unit.level&&!tenantFor(q,edits))??list.find(q=>!tenantFor(q,edits))
  if(current&&vacant){
    const button=document.createElement('button')
    button.textContent='Find vacant unit'
    button.onclick=()=>select(vacant)
    level.parentElement!.after(button)
    button.className='vacancy'
  }
  const info=document.createElement('p')
  info.textContent=(unit.kiosk?'Kiosk':'Shop')+' · '+unit.w.toFixed(1)+' m frontage · '+unit.d.toFixed(1)+' m deep'
  fields.append(info)
  const name=document.createElement('input'),color=document.createElement('input'),category=document.createElement('select')
  name.type='text'
  name.maxLength=52
  name.placeholder='Store name'
  name.value=current?.name??''
  label('Name',name)
  for(const kind of categories) category.add(new Option(kind))
  category.value=current?.category??'Fashion'
  label('Type',category)
  color.type='color'
  color.value='#'+(current?.tint??0x23575a).toString(16).padStart(6,'0')
  label('Shopfront',color)
  const fitout=document.createElement('div')
  fitout.className='fitout'
  fields.append(fitout)
  function choice(title:string,values:readonly string[],value?:string){
    const select=document.createElement('select')
    select.add(new Option('Automatic',''))
    for(const option of values) select.add(new Option(option))
    select.value=value??''
    label(title,select,fitout)
    return select
  }
  const finish=choice('Finish',shopFinishes,current?.finish)
  const display=choice('Display',shopDisplays,current?.display)
  const frontage=choice('Frontage',shopFrontages,current?.frontage)
  const stock=choice('Stock',shopStock,current?.stock)
  frontage.title='Entrance or counter shape. Shared walls stay closed.'
  stock.title='How much merchandise to display'
  const actions=document.createElement('div')
  actions.className='row'
  const save=document.createElement('button')
  save.textContent=current?'Save changes':'Add store'
  const validate=()=>{
    save.disabled=!name.value.trim()||!!current&&current.name===name.value.trim()&&
      current.category===category.value&&finish.value===(current.finish??'')&&
      frontage.value===(current.frontage??'')&&stock.value===(current.stock??'')&&
      display.value===(current.display??'')&&current.tint===parseInt(color.value.slice(1),16)
  }
  name.oninput=color.oninput=category.onchange=finish.onchange=display.onchange=frontage.onchange=stock.onchange=validate
  validate()
  save.onclick=()=>change(()=>{
    history.set(unit.key,{kind:'store',tenant:{name:name.value.trim(),tint:parseInt(color.value.slice(1),16),
      category:categories[category.selectedIndex]!,
      ...finish.value&&{finish:shopFinishes[finish.selectedIndex-1]!},
      ...frontage.value&&{frontage:shopFrontages[frontage.selectedIndex-1]!},
      ...stock.value&&{stock:shopStock[stock.selectedIndex-1]!},
      ...display.value&&{display:shopDisplays[display.selectedIndex-1]!}}})
  })
  name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing) save.click()}
  actions.append(save)
  if(current){
    const remove=document.createElement('button')
    remove.textContent='Remove store'
    remove.onclick=()=>change(()=>history.set(unit.key,{kind:'store',tenant:null}))
    actions.append(remove)
  }
  fields.append(actions)
  const r=unitRing(unit),y=unitY(unit,floor),points=[]
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    for(const k of [j,i]) points.push(r[k]!,y+.1,r[k+1]!)
  }
  for(const k of [0,2]) points.push(r[k]!,y+.1,r[k+1]!,r[k]!,y+3.99,r[k+1]!)
  points.push(r[0]!,y+3.99,r[1]!,r[2]!,y+3.99,r[3]!)
  return points
}
