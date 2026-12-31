import {Walls} from './walk.js'
import layouts from '../world/malls.json' with {type:'json'}
import {world} from './world.js'
import {cell} from './cells.js'
import {computeNormals,grade,type HeightGrid} from './terrain.js'
import type {Block} from './cafe.js'
import type {Building,Packet} from './buildings.js'
import type {Overrides} from './authoring.js'
import {storeMesh,containsPoint,stairSteps} from '../sites/mallGeometry.mjs'
import {northExit,mallPlanFrame} from '../sites/bragaNorthExit.mjs'

export const categories=['Fashion','Beauty','Technology','Home','Market','Gifts','Dining','Services'] as const
export const shopFinishes=['Oak','Slats','Tile','Stone','Metal'] as const
export const shopDisplays=['Open','Showcase','Corner'] as const
export const shopFrontages=['Flush','Recessed','Window','Corner'] as const
export const shopStock=['Sparse','Standard','Full'] as const
export type Tenant={name:string;category:typeof categories[number];tint:number;
  finish?:typeof shopFinishes[number];display?:typeof shopDisplays[number];
  frontage?:typeof shopFrontages[number];stock?:typeof shopStock[number]}
export function floorName(id:string,level:number){
  return 'Floor '+(id==='bragaparque'?level+1:level)
}
export type StoreEdit={kind:'store';tenant:Tenant|null}
type Layout={level:number;u:number;v:number;w:number;d:number;a:number;plan?:number[];kiosk?:boolean;name?:string;category?:string;tint?:number;finish?:string;display?:string;frontage?:string;stock?:string}
export type Unit=Layout & {key:string;mall:string;row:number;building:number;x:number;z:number;angle:number;tenant:Tenant|null}
export type Gallery={doors:{u:number;v:number}[];holes:number[][][];id:string;base:number;rise:number;ring:number[];floors:Block[][];stairs:number[][]}
export const malls=new Map(world.malls.map(plan=>{
  const site=world.commercial.find(s=>s.id===plan.id)!
  const name=world.centre.sights.find(s=>s.id===site.id)!.name
  return [site.building,{site,name,plan}]
}))
export const units=new Map<string,Unit>()
const owners=new Map<string,Unit[]>()
const accents=[0x23575a,0x972d39,0x222631,0x3c465e,0x975139,0x365568,0x593449,0x295344]
for(const [building,{site,plan}] of malls){
  const c=Math.cos(site.angle),s=Math.sin(site.angle),[du,dv]=plan.origin as [number,number]
  const angle=site.angle+plan.rotation
  const entries:Record<string,Layout>=layouts[plan.id as keyof typeof layouts]
  for(const [id,q] of Object.entries(entries)){
    const key='store/'+site.id+'/'+id
    const x=site.x+c*du-s*dv+q.u*Math.cos(angle)-q.v*Math.sin(angle)
    const z=site.z+s*du+c*dv+q.u*Math.sin(angle)+q.v*Math.cos(angle)
    const category=categories.find(v=>v===q.category)
    const finish=shopFinishes.find(v=>v===q.finish),display=shopDisplays.find(v=>v===q.display)
    const frontage=shopFrontages.find(v=>v===q.frontage),stock=shopStock.find(v=>v===q.stock)
    if(q.finish!==finish||q.display!==display||q.frontage!==frontage||q.stock!==stock) throw Error('Invalid shop fit-out '+key)
    if(![q.u,q.v,q.w,q.d,q.a].every(Number.isFinite)||!Number.isInteger(q.level)||q.level<0||
      q.level>=plan.levels||q.name&&!category||q.w<=0||q.d<=0||q.plan&&(q.plan.length<6||
      q.plan.length%2||!q.plan.every(Number.isFinite))) throw Error('Invalid unit '+key)
    const tint=q.tint??accents[Math.abs(Math.round(q.u+q.v))%accents.length]!
    // Negative rows are transient render handles only. Drafts always use the unit key.
    const unit={...q,key,building,mall:site.id,row:-1-units.size,x,z,angle:angle+q.a,
      tenant:q.name&&category?{name:q.name,category,tint,...finish&&{finish},...display&&{display},
        ...frontage&&{frontage},...stock&&{stock}}:null}
    units.set(key,unit)
    // An anchor can be deeper than a cell. Include every cell it touches,
    // with project() deduplicating the same unit across seams.
    const ring=unitRing(unit),xs=ring.filter((_,i)=>!(i%2)),zs=ring.filter((_,i)=>i%2)
    const [left,top]=cell(Math.min(...xs),Math.min(...zs)),[right,bottom]=cell(Math.max(...xs),Math.max(...zs))
    for(let i=left;i<=right;i++) for(let j=top;j<=bottom;j++){
      const k=i+','+j
      if(!owners.has(k)) owners.set(k,[])
      owners.get(k)!.push(unit)
    }
  }
}

export function unitRing(q:Unit){
  const h=q.w/2,r=q.plan??[-h,0,h,0,h,-q.d,-h,-q.d],p=[]
  const c=Math.cos(q.angle),s=Math.sin(q.angle)
  for(let i=0;i<r.length;i+=2) p.push(q.x+c*r[i]!-s*r[i+1]!,q.z+s*r[i]!+c*r[i+1]!)
  return p
}
export function unitY(q:Unit,floor:(x:number,z:number)=>number){
  const {site,plan}=malls.get(q.building)!
  return floor(site.x,site.z)+plan.sill+plan.rise*q.level
}
export function tenantFor(q:Unit,edits:Overrides){
  const edit=edits.get(q.key)
  return edit?.kind==='store'?edit.tenant:q.tenant
}
export function bakeStore(q:Unit,y:number,tenant:Tenant|null):Packet{
  const {positions,colors,masonry,indices,blocks,emission}=storeMesh(q,y,tenant)
  const rings=[unitRing(q)]
  const source:Building={id:q.building,store:q.key,row:q.row,base:y,low:y,rings,height:5.8,floors:1,roof:false}
  const p=new Float32Array(positions),i=new Uint32Array(indices)
  let fixtures:Packet['fixtures']
  if(tenant){
    const v=q.kiosk?-q.d*.5:-Math.min(q.d*.45,2.2)
    const fx=q.x-Math.sin(q.angle)*v,fz=q.z+Math.cos(q.angle)*v
    const fy=y+(q.kiosk?2.55:3.15)
    const tint=tenant.category==='Dining'||tenant.category==='Fashion'||tenant.category==='Gifts'?0xffd28e:0xfff2dc
    fixtures=[{x:fx,y:fy,z:fz,indoor:true,mall:true,tint}]
  }
  return {source,row:q.row,rings,positions:p,colors:new Float32Array(colors),normals:computeNormals(p,i),
    indices:i,walk:blocks,masonry,emission,tenant,fixtures}
}
export function cellStores(key:string,grid:HeightGrid){
  return (owners.get(key)??[]).map(q=>bakeStore(q,unitY(q,(x,z)=>grade(grid,x,z)),q.tenant))
}

export function galleryAt(galleries:Gallery[],x:number,z:number){
  return galleries.find(g=>containsPoint(g.ring,x,z))
}
export function levelAt(g:Gallery,support?:number){
  return Math.max(0,Math.min(g.floors.length-1,Math.round(((support??g.base)-g.base)/g.rise)))
}
export function galleryHeight(g:Gallery,x:number,z:number,support?:number){
  const level=levelAt(g,support)
  for(const run of g.stairs){
    const [l,a,b,u,v,width=3.1]=run as [number,number,number,number,number,number?]
    if(level!==l&&level!==l+1) continue
    const dx=u-a,dz=v-b,len=Math.hypot(dx,dz)
    const t=((x-a)*dx+(z-b)*dz)/(len*len)
    // Paired escalator runs carry the starting fraction of the open
    // underpass. A rider has already reached the upper layer at that point.
    if(run[6]!==undefined&&level===l&&t>=run[6]) continue
    if(t>=0&&t<=1&&Math.abs((z-b)*dx-(x-a)*dz)<width*.5*len)
      return g.base+g.rise*(l+Math.ceil(t*stairSteps)/stairSteps)
  }
  return g.base+g.rise*level
}

export function mallFloors(records:Packet[]){
  const galleries=records.flatMap(p=>p.mall?[p.mall]:[])
  const stores=records.filter(p=>p.source.store)
  const ground=records.flatMap(p=>p.source.store&&units.get(p.source.store)!.level?[]:p.walk??[p])
  const upper=new Map(galleries.map(g=>[g,g.floors.map((walls,l)=>l?
    new Walls([...walls,...stores.flatMap(p=>{
      const q=units.get(p.source.store!)!
      return q.mall===g.id&&q.level===l?p.walk??[]:[]
    })]):undefined)]))
  function walls(p:{x:number;z:number},support?:number){
    const g=galleryAt(galleries,p.x,p.z)
    return g&&upper.get(g)?.[levelAt(g,support)]
  }
  function label(g:Gallery,p:{x:number;z:number},support?:number){
    const level=levelAt(g,support)
    let name='',distance=3.5
    for(const shop of stores){
      const q=units.get(shop.source.store!)!
      if(!shop.tenant||q.mall!==g.id||q.level!==level) continue
      if(containsPoint(shop.rings[0]!,p.x,p.z)) return shop.tenant.name
      const d=Math.hypot(q.x-p.x,q.z-p.z)
      if(d<distance){name=shop.tenant.name;distance=d}
    }
    return name||floorName(g.id,level)
  }
  const plans=new Map(galleries.map(g=>[g,g.floors.map((_,l)=>floorPlan(g,l,stores))]))
  function map(g:Gallery,support?:number){return plans.get(g)?.[levelAt(g,support)]}
  return {galleries,ground,walls,label,map}
}

// Keep the map in the same frame and collision layer as the player. A new
// closure on publication also invalidates a stationary minimap after an edit.
function floorPlan(g:Gallery,l:number,stores:Packet[]){
  const shops=stores.filter(p=>{
    const unit=units.get(p.source.store!)!
    return unit.mall===g.id&&unit.level===l&&(!unit.kiosk||p.tenant)
  })
  const perimeter=l===2&&g.id==='nova'?world.commercial.find(s=>s.id===g.id)!.crown!:g.ring
  return (c:CanvasRenderingContext2D,X:(x:number)=>number,Z:(z:number)=>number)=>{
    c.save()
    function shape(r:number[],fill:string){
      c.beginPath()
      for(let i=0;i<r.length;i+=2) c.lineTo(X(r[i]!),Z(r[i+1]!))
      c.closePath()
      c.fillStyle=fill
      c.fill()
      c.strokeStyle='#26292c'
      c.lineWidth=1.6
      c.stroke()
    }
    shape(perimeter,'#737679')
    c.clip()
    for(const rim of g.holes[l]!) shape(rim,'#1c2024')
    for(const p of shops){
      shape(p.rings[0]!,p.tenant?'#364348':'#494b50')
      if(!p.tenant) continue
      const r=p.rings[0]!
      c.beginPath()
      c.moveTo(X(r[0]!),Z(r[1]!))
      c.lineTo(X(r[2]!),Z(r[3]!))
      c.strokeStyle=p.tenant.category==='Dining'?'#ffbf68':'#8fc5ba'
      c.lineWidth=2.3
      c.stroke()
    }
    for(const [level,x,z,u,v,span=3.1] of g.stairs as [number,number,number,number,number,number?][]){
      if(l!==level&&l!==level+1) continue
      c.save()
      c.translate(X(x),Z(z))
      c.rotate(Math.atan2(v-z,u-x))
      const length=Math.hypot(X(u)-X(x),Z(v)-Z(z)),width=Math.abs(X(x+span)-X(x))
      c.fillStyle='#24282c'
      c.fillRect(0,-width/2,length,width)
      c.fillStyle='#f1d29e'
      for(let j=1;j<10;j++) c.fillRect(length*j/10,-width*.4,length/22,width*.8)
      c.restore()
    }
    c.restore()
    if(!l) for(const {u,v} of g.doors){
      c.fillStyle='#a1f2c7'
      c.fillRect(X(u)-5,Z(v)-5,10,10)
    }
    if(l===northExit.level&&g.id===northExit.mall){
      const entry=malls.get(northExit.building)
      if(entry){
        const [x,z]=mallPlanFrame(entry.site,entry.plan).at(northExit.u,northExit.v)
        c.fillStyle='#a1f2c7'
        c.fillRect(X(x)-5,Z(z)-5,10,10)
      }
    }
  }
}
