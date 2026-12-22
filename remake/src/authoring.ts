import type {Building} from './buildings.js'
import type {Road} from './terrain.js'
import {across,along,end,half,span} from './crossing.js'

export type Feature=Building|Road
export type Edit={kind:'facade';tint:number;door?:number}|{kind:'kerb';side:1|-1;inset:number}
export type Overrides=ReadonlyMap<string,Edit>
export const storageKey='braga.remake.city-tools.v1'

// No array indices or cell coordinates in saved edits. A moved or split
// segment needs reconciliation, so retain its old record until reviewed.
export function identity(item:Feature){
  if('rings' in item) return 'building/'+(item.id||item.rings[0]!.join(','))
  return 'road/'+[item.way??0,item.kind,item.x,item.z,item.u,item.v].join(',')
}

export function encode(edits:Overrides){
  return JSON.stringify({version:1,units:'metres',edits:Object.fromEntries(edits)},null,2)
}
export function decode(text:string):Overrides {
  const data=JSON.parse(text)
  if(data?.version!==1||data.units!=='metres'||!data.edits||typeof data.edits!=='object'||Array.isArray(data.edits))
    throw Error('Expected city edits version 1 in metres.')
  const result=new Map<string,Edit>()
  for(const [key,value] of Object.entries(data.edits)){
    const edit=value as Edit
    if(edit?.kind==='facade'&&/^building\/[-0-9.,]+$/.test(key)&&Number.isInteger(edit.tint)&&
      edit.tint>=0&&edit.tint<=0xffffff&&(edit.door===undefined||
        (Number.isFinite(edit.door)&&edit.door>=1.2&&edit.door<=2.8))){
      result.set(key,{kind:'facade',tint:edit.tint,door:edit.door})
    }else if(edit?.kind==='kerb'&&/^road\/[-0-9.,]+$/.test(key)&&
      (edit.side===1||edit.side===-1)&&Number.isFinite(edit.inset)&&edit.inset>=.25&&edit.inset<=.85){
      result.set(key,{kind:'kerb',side:edit.side,inset:edit.inset})
    }else throw Error('Invalid building or road edit.')
  }
  return result
}
export function facade(source:Building,edit:Edit):Building{
  if(edit.kind!=='facade') throw Error('Expected façade')
  const cafe=source.cafe&&{...source.cafe,door:edit.door??2}
  return {...source,cafe,tint:edit.tint}
}

export function canEdge(r:Road){
  const n=Math.hypot(r.u-r.x,r.v-r.z)
  if(n<4||r.width<3.8) return false
  // Do not lay a surface kerb across the cut of a ramp.
  const s=[along(r.x,r.z),along(r.u,r.v)],t=[across(r.x,r.z),across(r.u,r.v)]
  if(Math.min(...t)>half+r.width||Math.max(...t)<-half-r.width) return true
  return ![1,-1].some(k=>Math.min(...s.map(a=>k*a))<end+r.width&&Math.max(...s.map(a=>k*a))>span-r.width)
}

// A raised edge takes space out of the carriageway. Keep the centre-line
// nodes for connectivity, and move traffic to the centre of the usable width.
export function profile(r:Road,edit:Edit){
  if(edit.kind!=='kerb'||!canEdge(r)) return
  const {x,z,u,v,width}=r,dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
  const at=(s:number,t:number):[number,number]=>[x+(dx*s-dz*t)/len,z+(dz*s+dx*t)/len]
  const outer=edit.side*width/2,inner=outer-edit.side*edit.inset
  const gap=Math.min(2,len*.2)
  const section=(s:number)=>[at(s,inner),at(s,outer)] as const
  const [a,b]=section(gap),[c,d]=section(len-gap)
  const block={rings:[[...a,...b,...d,...c]]}
  const road={...r,edge:edit.side*edit.inset}
  return {road,block,section,gap,len}
}

export class History {
  private before:Overrides[]=[]
  private after:Overrides[]=[]
  constructor(public edits:Overrides,private preview:(next:Overrides)=>void){}
  get canUndo(){return this.before.length>0}
  get canRedo(){return this.after.length>0}
  set(item:Feature,edit?:Edit){
    const next=new Map(this.edits)
    if(edit) next.set(identity(item),edit)
    else next.delete(identity(item))
    this.replace(next)
  }
  replace(next:Overrides){
    this.preview(next)
    this.before.push(this.edits)
    this.after=[]
    this.edits=next
  }
  private restore(from:Overrides[],to:Overrides[]){
    const next=from.at(-1)
    if(!next) return
    this.preview(next)
    to.push(this.edits)
    this.edits=from.pop()!
  }
  undo(){this.restore(this.before,this.after)}
  redo(){this.restore(this.after,this.before)}
}
