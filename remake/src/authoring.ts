import {inside} from './district.js'
import {balconies,finishes,roofs,type Architecture} from './architecture.js'
import {entrance,type EntranceOptions} from './shopfront.js'
import type {Building} from './buildings.js'
import type {Road} from './terrain.js'
import {across,along,end,half,span} from './crossing.js'

export type Feature=Building|Road
export type Opening={kind:'crossing'|'driveway';at:number}
export const openingWidth={crossing:2.4,driveway:4}
export const models=['bench','bin','bollard','tree','lamp','classicLamp'] as const
export type Placement={kind:'prop';model:typeof models[number];x:number;z:number;heading:number}
export type Edit=Placement|({kind:'facade';tint:number}&EntranceOptions&Architecture)|{kind:'pavement';pavement:number}|{kind:'kerb';side:1|-1;inset:number;openings?:Opening[];pavement?:number}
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
    if(edit?.kind==='prop'&&/^prop\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(key)&&models.includes(edit.model)&&
      Number.isFinite(edit.x)&&Number.isFinite(edit.z)&&inside(edit.x,edit.z)&&
      Number.isFinite(edit.heading)&&edit.heading>=0&&edit.heading<360){
      const {model,x,z,heading}=edit
      result.set(key,{kind:'prop',model,x,z,heading})
    }else if(edit?.kind==='facade'&&/^building\/[-0-9.,]+$/.test(key)&&Number.isInteger(edit.tint)&&
      edit.tint>=0&&edit.tint<=0xffffff&&(edit.door===undefined||
        (Number.isFinite(edit.door)&&edit.door>=1.2&&edit.door<=2.8))){
      const record:Edit={kind:'facade',tint:edit.tint,door:edit.door}
      if(edit.finish!==undefined){
        if(!finishes.includes(edit.finish)) throw Error('Invalid façade finish.')
        record.finish=edit.finish
      }
      if(edit.balconies!==undefined){
        if(!balconies.includes(edit.balconies)) throw Error('Invalid balcony layout.')
        record.balconies=edit.balconies
      }
      if(edit.roofFinish!==undefined){
        if(!roofs.includes(edit.roofFinish)) throw Error('Invalid roof finish.')
        record.roofFinish=edit.roofFinish
      }
      if(edit.offset!==undefined){
        if(!Number.isFinite(edit.offset)||Math.abs(edit.offset)>.6) throw Error('Invalid door offset.')
        record.offset=edit.offset
      }
      if(edit.steps!==undefined){
        if(![0,1,2].includes(edit.steps)) throw Error('Invalid entrance steps.')
        record.steps=edit.steps
      }
      result.set(key,record)
    }else if(edit?.kind==='pavement'&&/^road\/[-0-9.,]+$/.test(key)&&pavementWidths.includes(edit.pavement)){
      result.set(key,{kind:'pavement',pavement:edit.pavement})
    }else if(edit?.kind==='kerb'&&/^road\/[-0-9.,]+$/.test(key)&&
      (edit.side===1||edit.side===-1)&&Number.isFinite(edit.inset)&&edit.inset>=.25&&edit.inset<=.85){
      const kerb:Edit={kind:'kerb',side:edit.side,inset:edit.inset}
      if(edit.pavement!==undefined){
        if(!pavementWidths.includes(edit.pavement)) throw Error('Invalid pavement width.')
        kerb.pavement=edit.pavement
      }
      if(edit.openings!==undefined){
        const [,,x,z,u,v]=key.slice(5).split(',').map(Number)
        const length=Math.hypot(u!-x!,v!-z!)
        if(!Array.isArray(edit.openings)||!Number.isFinite(length)) throw Error('Invalid kerb openings.')
        kerb.openings=edit.openings.map(o=>{
          if((o?.kind!=='crossing'&&o?.kind!=='driveway')||!Number.isFinite(o.at)||o.at<0||o.at>length)
            throw Error('Invalid kerb opening.')
          return {kind:o.kind,at:o.at}
        })
      }
      result.set(key,kerb)
    }else throw Error('Invalid building, road or prop edit.')
  }
  return result
}
export function facade(source:Building,edit:Edit):Building{
  if(edit.kind!=='facade') throw Error('Expected façade')
  const venue=source.venue&&entrance(source.venue,edit)
  return {...source,venue,tint:edit.tint,finish:edit.finish,balconies:edit.balconies,roofFinish:edit.roofFinish}
}

export function canEdge(r:Road){
  const n=Math.hypot(r.u-r.x,r.v-r.z)
  if(n<4||r.width<3.8) return false
  // Do not lay a surface kerb across the cut of a ramp.
  const s=[along(r.x,r.z),along(r.u,r.v)],t=[across(r.x,r.z),across(r.u,r.v)]
  if(Math.min(...t)>half+r.width||Math.max(...t)<-half-r.width) return true
  return ![1,-1].some(k=>Math.min(...s.map(a=>k*a))<end+r.width&&Math.max(...s.map(a=>k*a))>span-r.width)
}

// Each pavement uses part of the existing road footprint. Keep the outer
// boundary fixed so a draft cannot require records from a new owner cell.
export const pavementWidths=[1,1.2,1.5,1.8,2,2.5,3]
export function fitsPavement(r:{kind:number;width:number},width:number){
  return r.kind>=2&&r.kind<=4&&r.width-2*width>=3.8-1e-8
}
export function carriageway(r:Road,edit:Edit|undefined){
  const pavement=edit&&'pavement' in edit&&edit.pavement
  if(!pavement||!canEdge(r)||!fitsPavement(r,pavement)) return r
  return {...r,width:Math.max(3.8,r.width-2*pavement),pavement}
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
  const cuts=edit.openings?.map(({kind,at})=>{
    const half=openingWidth[kind]/2
    return {start:at-half,end:at+half}
  })??[]
  for(const crossing of r.crossings??[]){
    // Project the whole kerb strip onto the crossing's longitudinal axis.
    // An oblique zebra meets opposite edges at different stations.
    const sin=Math.sin(crossing.dir),cos=Math.cos(crossing.dir)
    const rate=(sin*dx-cos*dz)/len
    if(Math.abs(rate)<.5) continue
    const positions=section(0).map(([a,b])=>((crossing.x-a)*sin-(crossing.z-b)*cos)/rate)
    const half=(crossing.length/2+.15)/Math.abs(rate)
    const start=Math.min(...positions)-half,end=Math.max(...positions)+half
    if(start<len&&end>0) cuts.push({start,end})
  }
  cuts.sort((a,b)=>a.start-b.start)
  const road={...r,edge:edit.side*edit.inset}
  return {road,section,gap,len,cuts,side:edit.side,inset:edit.inset}
}

export class History {
  private before:Overrides[]=[]
  private after:Overrides[]=[]
  constructor(public edits:Overrides,private preview:(next:Overrides)=>void){}
  get canUndo(){return this.before.length>0}
  get canRedo(){return this.after.length>0}
  set(item:Feature|string,edit?:Edit){
    const key=typeof item==='string'?item:identity(item)
    const next=new Map(this.edits)
    if(edit) next.set(key,edit)
    else next.delete(key)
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
