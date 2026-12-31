import controls from '../world/bridge-profiles.json' with {type:'json'}
import landings from '../world/bridge-landings.json' with {type:'json'}
import {columns,rows,west,north,step} from '../dist/terrain.js'
import {sourcePath,profileHeight,fitStrip} from './streetGrade.mjs'
import {landmarkPath,bridgePaving} from './sidewalk-plan.mjs'

// The MDT describes a single ground surface. Preserve the separate returns
// on bridges, including short stretches of adjoining ways at the abutments.
// All distances refer to the uncut way, independent of the streaming grid.
export function bridgeProfiles(world){
  const decks=new Map(),nodes=new Map(),parts=[]
  function node(part,end){
    const {x,z,dx,dz,deck}=part,p=end?deck.profile.at(-1):deck.profile[0]
    const a=x+p[0]*dx,b=z+p[0]*dz,key=a.toFixed(3)+','+b.toFixed(3)
    if(!nodes.has(key)) nodes.set(key,[])
    nodes.get(key).push({part,end,p,a,b,tx:end?-dx:dx,tz:end?-dz:dz})
  }
  for(const d of [...controls.decks,...landings.decks]){
    // The full stair and its masonry arch replace this narrow centreline.
    if(d.way===146227470) continue
    const {road,p}=sourcePath(world,{...d,from:d.start,to:d.end})
    if(road.underground||d.profile.length<2||
      d.profile.some(([s,y],i)=>!Number.isFinite(s+y)||i&&s<=d.profile[i-1][0]))
      throw Error('Invalid bridge profile on '+d.evidence)
    const path=landmarkPath(road),segments=decks.get(road.index)??new Map()
    decks.set(road.index,segments)
    let s=0
    for(let i=2;i<p.length;i+=2){
      const x=p[i-2],z=p[i-1],len=Math.hypot(p[i]-x,p[i+1]-z)
      const lo=d.profile[0][0]-s,hi=d.profile.at(-1)[0]-s
      // Landings rounded to millimetres still meet the exact source node.
      const a=lo<.001?0:lo,b=hi>len-.001?len:hi
      if(b-a>.001){
        const profile=[[a,profileHeight(d.profile,s+a)]]
        for(const [t,h] of d.profile) if(t>s+a+.001&&t<s+b-.001) profile.push([t-s,h])
        profile.push([b,profileHeight(d.profile,s+b)])
        const reverse=p[0]!==path[0]||p[1]!==path[1],j=reverse?p.length-i:i
        if(reverse){
          profile.reverse()
          for(const pt of profile) pt[0]=len-pt[0]
        }
        if(segments.has(j)) throw Error('Overlapping bridge profiles on '+d.evidence)
        const deck={profile}
        // The station crossings and Largo do Areal have raised footways
        // beside the deck. Their legacy kerbs followed the cutting.
        if(road.kind===2&&['Rua do Cruzeiro','Rua Padre Cruz','Avenida São Pedro de Maximinos',
          'Rua Nova da Estação','Largo do Areal'].includes(road.name)) deck.verge=1.65
        if(d.retaining) deck.retaining=d.retaining
        segments.set(j,deck)
        const part={road,x:path[j-2],z:path[j-1],u:path[j],v:path[j+1],dx:(path[j]-path[j-2])/len,dz:(path[j+1]-path[j-1])/len,deck}
        parts.push(part)
        node(part,false)
        node(part,true)
      }
      s+=len
    }
    if(!segments.size) throw Error('Empty bridge profile on '+d.evidence)
  }
  const ends=[]
  for(const joints of nodes.values()) for(const joint of joints){
    const {part,end,p,tx,tz}=joint
    const joined=joints.filter(j=>Math.abs(j.p[1]-p[1])<.85)
    if(joined.length===1){ends.push(joint);continue}
    // At a shared node use one surveyed elevation and bisect the bend.
    // A three-way landing uses a level cap instead of an unbounded mitre.
    const y=joined.reduce((sum,j)=>sum+j.p[1],0)/joined.length
    for(const j of joined) j.p[1]=y
    const other=joined.find(j=>j!==joint)
    const dot=tx*other.tx+tz*other.tz
    const k=joined.length===2&&dot<.8?(tx*other.tz-tz*other.tx)/(1-dot):0
    const span=j=>j.part.deck.profile.at(-1)[0]-j.part.deck.profile[0][0]
    const limit=Math.min(...joined.map(j=>.85*span(j)/(j.part.road.width+2*(j.part.deck.verge??.25))),1.5)
    part.deck[end?'end':'start']=Math.min(limit,Math.max(-limit,k))
    // Outside corners at multi-arm junctions, changes in width and short
    // bevels need the same round end as a ground street. Give one arm the
    // patch so its walking, wheel and visible triangles cannot disagree.
    if(joined.length>2||Math.abs(k)>limit||part.road.width!==other.part.road.width){
      const owner=joined.reduce((a,b)=>a.part.road.width>=b.part.road.width?a:b)
      owner.part.deck[owner.end?'capEnd':'capStart']=true
    }
  }
  bridgePaving(parts,world)
  return {decks,ends,parts}
}

export function fitBridges({parts,ends},ground,fixed){
  for(const {points,width} of controls.lower){
    const p=[],profile=[]
    let s=0
    for(const [x,z,y] of points){
      if(p.length) s+=Math.hypot(x-p.at(-2),z-p.at(-1))
      p.push(x,z)
      profile.push([s,y])
    }
    fitStrip(p,width,profile,ground,fixed,1.5,4)
  }
  // Join the open, landward end to the road. Do not pull up the lower
  // carriageway through a railway or a river crossing.
  for(const {part:{road},a,b,tx,tz,p} of ends){
    const d=road.kind<6?3:1.5
    fitStrip([a-d*tx,b-d*tz,a,b],road.width,[[0,p[1]],[d,p[1]]],ground,fixed,1.4,4)
  }
  // Some sections are classified as ground as well as bridge. Remove
  // residual humps under the deck without excavating the open approaches.
  for(const {road,x,z,dx,dz,deck} of parts){
    const from=deck.profile[0][0],to=deck.profile.at(-1)[0]
    const pad=road.width/2+step*.85
    const l=Math.max(0,Math.ceil((x+Math.min(0,dx*to)-pad-west)/step))
    const t=Math.max(0,Math.ceil((z+Math.min(0,dz*to)-pad-north)/step))
    const right=Math.min(columns-1,(x+Math.max(0,dx*to)+pad-west)/step)
    const bottom=Math.min(rows-1,(z+Math.max(0,dz*to)+pad-north)/step)
    for(let j=t;j<=bottom;j++) for(let i=l;i<=right;i++){
      const k=i+j*columns,a=west+i*step-x,b=north+j*step-z
      if(fixed[k]||Math.abs(dx*b-dz*a)>pad) continue
      const s=a*dx+b*dz
      if(s<from-1||s>to+1) continue
      const y=profileHeight(deck.profile,s)-.14
      if(ground[k]>y) ground[k]=y
    }
  }
}

// A central strip in a cutting can still intersect a diagonal triangle
// after its neighbours have been adjusted. Project only the protruding
// portion back below the wearing surface, leaving lower roads untouched.
export function clearDecks({parts},grid){
  for(const {road,x,z,dx,dz,deck} of parts){
    const start=deck.profile[0][0],finish=deck.profile.at(-1)[0]
    const n=Math.ceil((finish-start)/.6),m=Math.ceil(road.width/1.1)
    for(let i=0;i<=n;i++){
      const s=start+(finish-start)*i/n,y=profileHeight(deck.profile,s)
      for(let j=0;j<=m;j++){
        const w=(j/m-.5)*road.width,u=(x+dx*s-dz*w-west)/step,v=(z+dz*s+dx*w-north)/step
        if(u<0||v<0||u>=columns-1||v>=rows-1) continue
        const a=u-Math.floor(u),b=v-Math.floor(v),k=Math.floor(v)*columns+Math.floor(u)
        const l=k+columns+1,r=k+(a>b?1:columns)
        const A=1-Math.max(a,b),B=Math.min(a,b),C=Math.abs(a-b)
        const excess=A*grid[k]+B*grid[l]+C*grid[r]-y
        if(excess<.003) continue
        const move=(excess+.01)/(A*A+B*B+C*C)
        grid[k]-=move*A
        grid[l]-=move*B
        grid[r]-=move*C
      }
    }
  }
}
