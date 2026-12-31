import {identity,profile,type Overrides} from './authoring.js'
import type {Road,Point} from './terrain.js'

type Profile=NonNullable<ReturnType<typeof profile>>
type End={inner:number;outer:number}
type Strip=Profile & {start:End;finish:End}
type Arm={angle:number;width:number;reverse:boolean;strips?:ReadonlyMap<number,Strip>}
type Section=readonly [Point,Point]
export type Piece={from:Section;to:Section;rings:number[][]}
export type Kerb={road:Road;pieces:Piece[]}

// Distances at a node are measured away from the node on both arms.
// Intersect the two offset lines separately for the inner and outer mitres.
function corner(a:Arm,b:Arm){
  // Each arm offers the strip on the side facing this sector, if it is edged.
  const right=a.strips?.get(a.reverse?-1:1)
  const left=b.strips?.get(b.reverse?1:-1)
  if(!right&&!left) return
  const angle=(b.angle-a.angle+2*Math.PI)%(2*Math.PI)
  const sin=Math.sin(angle),cos=Math.cos(angle)
  const intersection=(w:number,v:number)=>Math.abs(sin)<1e-6?
    (cos<0&&Math.abs(w-v)<1e-6?0:Infinity):(v+w*cos)/sin
  const offsets=(p:Strip,q:Strip):End=>({
    outer:intersection(p.road.width/2,q.road.width/2),
    inner:intersection(p.road.width/2-p.inset,q.road.width/2-q.inset)
  })
  const fits=(p:Strip,reverse:boolean,{inner,outer}:End)=>{
    // Don't extend a mitre into an opening or past the opposite corner.
    const tip=Math.max(inner,outer,0)
    return Math.max(tip,-inner,-outer)<=p.len*.42&&
      !p.cuts.some(c=>(reverse?p.len-c.end:c.start)<tip+.1)
  }
  if(right&&left&&angle>=Math.PI/3&&angle<=1.5*Math.PI){
    const u=offsets(right,left),v=offsets(left,right)
    if(fits(right,a.reverse,u)&&fits(left,b.reverse,v)){
      right[a.reverse?'finish':'start']=u
      left[b.reverse?'finish':'start']=v
      return
    }
  }
  // An unpaired edge must leave the mouth of a side street open.
  if(angle>=Math.PI||sin<1e-6) return
  function trim(p:Strip,reverse:boolean,width:number){
    const half=p.road.width/2
    // At an obtuse bend the infinite lines may meet behind the branch.
    const limit=cos<0?-half*sin/cos:Infinity
    // Keep the same reach limit as a mitre so a mouth never consumes a short segment whole.
    const gap=Math.min(Math.max(p.gap,Math.min(limit,Math.max(intersection(half,width/2),intersection(half-p.inset,width/2)))),p.len*.42)
    p[reverse?'finish':'start']={inner:gap,outer:gap}
  }
  if(right) trim(right,a.reverse,b.width)
  if(left) trim(left,b.reverse,a.width)
}

function split({start,finish,cuts,len,section}:Strip){
  const pieces:Piece[]=[]
  let from=start
  const add=(to:End)=>{
    if(Math.min(to.inner-from.inner,to.outer-from.outer)<.05) return
    const a=section(from.inner)[0],b=section(from.outer)[1]
    const c=section(to.inner)[0],d=section(to.outer)[1]
    pieces.push({from:[a,b],to:[c,d],rings:[[...a,...b,...d,...c]]})
  }
  const end={inner:len-finish.inner,outer:len-finish.outer}
  for(const cut of cuts){
    if(cut.start>=Math.max(end.inner,end.outer)) break
    if(cut.end<=Math.min(from.inner,from.outer)) continue
    add({inner:cut.start,outer:cut.start})
    const after=Math.max(from.inner,from.outer,cut.end)
    from={inner:after,outer:after}
  }
  add(end)
  return pieces
}

// The snapshot row plus directed segment identifies a single resident copy.
// Only the portable override lookup uses a source identity.
export const segmentKey=(r:Road)=>[r.id,r.x,r.z,r.u,r.v].join(',')

export function kerbLayout(roads:Iterable<Road>,edits:Overrides){
  const strips=new Map<string,Strip[]>(),nodes=new Map<string,Arm[]>()
  const sources=new Map<string,Road>()
  for(const r of roads){
    const key=segmentKey(r)
    if(sources.has(key)) continue
    sources.set(key,r)
    const edit=edits.get(identity(r))
    if(edit?.kind!=='kerb') continue
    // A side of 0 edges both sides of the segment with the same inset.
    const list:Strip[]=[],sides:readonly(0|1|-1)[]=edit.side===0?[1,-1]:[edit.side]
    for(const side of sides){
      const p=profile(r,side===edit.side?edit:{...edit,side})
      if(p) list.push({...p,start:{inner:p.gap,outer:p.gap},finish:{inner:p.gap,outer:p.gap}})
    }
    if(!list.length) continue
    strips.set(key,list)
    nodes.set(r.x+','+r.z,[])
    nodes.set(r.u+','+r.v,[])
  }
  // Include unedited arms so that a through pair never bridges a branch.
  for(const [key,{x,z,u,v,width}] of sources){
    if(x===u&&z===v) continue
    const bySide=new Map(strips.get(key)?.map(strip=>[strip.side,strip] as const))
    nodes.get(x+','+z)?.push({angle:Math.atan2(v-z,u-x),width,reverse:false,strips:bySide})
    nodes.get(u+','+v)?.push({angle:Math.atan2(z-v,x-u),width,reverse:true,strips:bySide})
  }
  for(const arms of nodes.values()){
    if(arms.length<2) continue
    arms.sort((a,b)=>a.angle-b.angle)
    arms.forEach((arm,i)=>corner(arm,arms[(i+1)%arms.length]!))
  }
  const kerbs=new Map<string,Kerb>()
  for(const [key,list] of strips){
    const pieces=list.flatMap(strip=>split(strip))
    if(!pieces.length) continue
    const first=list[0]!
    // Both sides share one network record; each edge keeps its own sign.
    const road=list.length>1?{...first.road,edge2:list.find(strip=>strip.side===-1)?.road.edge}:first.road
    kerbs.set(key,{road,pieces})
  }
  return kerbs
}
