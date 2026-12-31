import {compatible} from '../world-compiler.mjs'
import {openingWidth,ownerKey} from '../dist/authoring.js'

function segment(id){
  const fields=id.slice(5).split(',')
  if(fields.length!==6||fields.some(f=>!f||!Number.isFinite(Number(f)))) return
  const [way,kind,x,z,u,v]=fields.map(Number)
  const length=Math.hypot(u-x,v-z)
  if(length>0) return {id,way,kind,x,z,u,v,length}
}

// Restrict suggestions to a single connected chain inside a metre-wide
// tolerance on either side of the old line. Never pick a nearest branch.
function replacement(old,roads,edit,candidates){
  const dx=(old.u-old.x)/old.length,dz=(old.v-old.z)/old.length
  const station=(x,z)=>(x-old.x)*dx+(z-old.z)*dz
  const near=(x,z)=>Math.abs((z-old.z)*dx-(x-old.x)*dz)<=1
  const chain=[]
  for(const r of roads){
    if(r.kind!==old.kind||!near(r.x,r.z)||!near(r.u,r.v)) continue
    const a=station(r.x,r.z),b=station(r.u,r.v)
    if(Math.min(a,b)<-1||Math.max(a,b)>old.length+1) continue
    candidates.push(r.id)
    const reverse=a>b
    chain.push({...r,reverse,start:Math.min(a,b),end:Math.max(a,b),
      from:reverse?[r.u,r.v]:[r.x,r.z],to:reverse?[r.x,r.z]:[r.u,r.v]})
  }
  chain.sort((a,b)=>a.start-b.start)
  const first=chain[0],last=chain.at(-1)
  const tolerance=old.way?1:0
  if(!first||Math.hypot(first.from[0]-old.x,first.from[1]-old.z)>tolerance||
    Math.hypot(last.to[0]-old.u,last.to[1]-old.v)>tolerance||
    chain.some((r,i)=>i&&r.from.join()!==chain[i-1].to.join())) return
  const result=new Map()
  for(const r of chain){
    if(edit.kind==='pavement'){result.set(r.id,edit);continue}
    const next={kind:'kerb',side:r.reverse?-edit.side:edit.side,inset:edit.inset}
    if(edit.pavement) next.pavement=edit.pavement
    // Preserve fractional station between the original endpoints and
    // projected split points. A cut across two pieces needs manual review.
    const start=r===first?0:r.start,end=r===last?old.length:r.end
    for(const {kind,at} of edit.openings??[]){
      if(at<start||at>end) continue
      const distance=(at-start)/(end-start)*r.length
      const margin=openingWidth[kind]/2+.1
      if((r!==first&&distance<margin)||(r!==last&&r.length-distance<margin)) return
      next.openings??=[]
      next.openings.push({kind,at:r.reverse?r.length-distance:distance})
    }
    result.set(r.id,next)
  }
  return result
}

export function reconcile(index,edits){
  const ways=new Map(),changes=[],issues=[],proposal=new Map()
  for(const id of Object.keys(index)){
    if(!id.startsWith('road/')) continue
    const road=segment(id)
    if(!road) continue
    if(!ways.has(road.way)) ways.set(road.way,[])
    ways.get(road.way).push(road)
  }
  for(const [id,edit] of edits){
    if(edit.kind==='prop'){proposal.set(id,edit);continue}
    if(edit.kind==='house'){
      // House keys address their building owner directly (id or exterior ring),
      // so a reimport carries them through exactly like facade records. A facade
      // record on the same source conflicts: the house wins at bake time, so the
      // pair is flagged here for the reviewer instead of applying both silently.
      const owner=index[ownerKey(id)]
      if(!owner||owner.ambiguous) issues.push({id,reason:'Missing or ambiguous source'})
      else if(!compatible(owner,edit)) issues.push({id,reason:'Incompatible source'})
      else if(proposal.has(id)) issues.push({id,reason:'Conflicting edits'})
      else proposal.set(id,edit)
      if(edits.get(ownerKey(id))?.kind==='facade')
        issues.push({id:ownerKey(id),key:id,reason:'House edit takes precedence over this facade record; remove one at review'})
      continue
    }
    const candidates=[]
    let targets=new Map([[id,edit]])
    if(!index[id]&&edit.kind!=='facade'){
      const old=segment(id)
      targets=old&&old.length>=4&&replacement(old,ways.get(old.way)??[],edit,candidates)
    }
    if(!targets){
      issues.push({id,candidates,reason:'No unique compatible chain or opening too close to split'})
      continue
    }
    for(const [key,value] of targets){
      const owner=index[key]
      if(!owner||owner.ambiguous) issues.push({id,key,reason:'Missing or ambiguous source'})
      else if(!compatible(owner,value)) issues.push({id,key,reason:'Incompatible source'})
      else if(proposal.has(key)) issues.push({id,key,reason:'Conflicting edits'})
      else proposal.set(key,value)
    }
    if(!targets.has(id)) changes.push({id,targets:[...targets.keys()]})
  }
  return {changes,issues,proposal:issues.length?undefined:proposal}
}
