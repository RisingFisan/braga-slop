import {Color,ShapeUtils,Vector2} from 'three'
import {Finish} from '../sites/finishes.mjs'
import {storeys} from './architecture.js'
import {houseKey,identity,type Edit,type HouseEdit} from './authoring.js'
import {archetypes,houseSchema} from './houseCatalog.js'
import type {Building,Packet} from './buildings.js'
import {computeNormals,grade,type HeightGrid} from './terrain.js'
import {landmarkKey} from './world.js'

// Deterministic single-family house baker (stage 2B1 visual revision). Builds
// inside the snapshot exterior ring so footprint, collision and routing stay
// valid: walls sit exactly on the ring edges, the packet keeps the source
// rings, and only eaves/roof overhangs and facade elements (fins, piers,
// balconies, porches) project out. Collision still derives from the rings
// alone, so ground-level projections are walk-through until stage 3 adds
// garden/porch collision. Patterns are adapted from the remake's own generic
// baker (buildings.ts), roof conventions (roof.ts) and material paths
// (granite.ts courses, azulejos.ts glazed tiles); no original game
// implementation code is copied. Gardens, pools, LODs are stage 3 work.
//
// Front orientation: the record's explicit directed edge [x,z,u,v] defines the
// local front frame. The edge may run in either ring direction; when it runs
// opposite to the ring edge (flip), the local along-front coordinate is
// reversed so lots, doors and garages follow the RECORD's direction, never a
// silent mirror. `front.angleRad` is review metadata only (the original plot
// table's face angle); geometry is driven exclusively by the directed edge,
// which the compiler requires to match an exterior ring edge.

type Point=[number,number,number]
type Groups='massing'|'roof'|'facade'|'openings'|'garden'

export interface ResolvedHouse{
  archetype:string
  homes:number;floors:number;eaves:number
  roofType:string;rise:number|null;overhangFront:number;overhangSide:number
  roofColour:number;parapet:boolean;hipEnds:boolean;chimney:boolean;solar:string
  finish:string;tint:number;trim:string;base:number
  windowStyle:string;windowSpacing:number;door:string;garage:boolean;balcony:string
  wallHeight:number;wallColour:number;wallType:string
  gateAlignment:number|null;gateType:string;driveway:boolean;planting:string
  front:HouseEdit['front'];entrances:number[]|null
}

// Resolution order per parameter: record override, then variant override,
// then archetype defaults, then the catalogue schema default. A null schema
// default (roof.rise, garden.gateAlignment) means derived at bake time.
export function resolveHouse(record:HouseEdit):ResolvedHouse{
  const archetype=archetypes.get(record.archetype)
  if(!archetype) throw Error('Unknown house archetype '+record.archetype)
  const variant=record.variant?archetype.variants[record.variant]:undefined
  const pick=(group:Groups,field:string):unknown=>{
    const override=(record as unknown as Record<string,Record<string,unknown>>)[group]?.[field]
    if(override!==undefined) return override
    const v=(variant as Record<string,Record<string,unknown>>|undefined)?.[group]?.[field]
    if(v!==undefined) return v
    const d=archetype.defaults[group]?.[field]
    if(d!==undefined) return d
    return houseSchema[group]?.[field]?.default
  }
  const num=(group:Groups,field:string)=>pick(group,field) as number
  const str=(group:Groups,field:string)=>pick(group,field) as string
  const bool=(group:Groups,field:string)=>pick(group,field) as boolean
  return {
    archetype:record.archetype,
    homes:num('massing','homes'),floors:num('massing','floors'),eaves:num('massing','eaves'),
    roofType:str('roof','type'),rise:pick('roof','rise') as number|null,
    overhangFront:num('roof','overhangFront'),overhangSide:num('roof','overhangSide'),
    roofColour:num('roof','colour'),parapet:bool('roof','parapet'),hipEnds:bool('roof','hipEnds'),
    chimney:bool('roof','chimney'),solar:str('roof','solar'),
    finish:str('facade','finish'),tint:num('facade','tint'),trim:str('facade','trim'),base:num('facade','base'),
    windowStyle:str('openings','windowStyle'),windowSpacing:num('openings','windowSpacing'),
    door:str('openings','door'),garage:bool('openings','garage'),balcony:str('openings','balcony'),
    wallHeight:num('garden','wallHeight'),wallColour:num('garden','wallColour'),wallType:str('garden','wallType'),
    gateAlignment:pick('garden','gateAlignment') as number|null,gateType:str('garden','gateType'),
    driveway:bool('garden','driveway'),planting:str('garden','planting'),
    front:record.front,entrances:record.entrances??null,
  }
}

// The derived source of a house packet. The house marker keeps preview cache
// comparisons from mistaking it for the generic or facade packet.
export function houseSource(source:Building,record:HouseEdit):Building{
  const r=resolveHouse(record)
  return {...source,tint:r.tint,height:r.eaves,floors:r.floors,house:JSON.stringify(record)}
}

// The reviewed house record for a building, or undefined. Landmarks, walk-in
// venues and store units never take the kit path (the compiler rejects such
// records too; this guard protects drafts and hand-edited payloads).
export function houseEditFor(source:Building,get:(key:string)=>Edit|undefined):HouseEdit|undefined{
  if(source.store||source.venue||landmarkKey(source)!==undefined) return undefined
  const edit=get(houseKey(identity(source)))
  return edit?.kind==='house'?edit:undefined
}

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))

// Catalogue facade finishes mapped to the packet's per-vertex material bytes.
// Brick and ceramic never collapse to Finish.plain: brick reads as coursed
// masonry through Finish.ashlar (granite.ts courses with joints and relief),
// and ceramic walls additionally carry glazed-tile cladding (azulejos.ts).
const wallFinish=(finish:string)=>finish==='glass'?Finish.glass:
  finish==='ashlar'||finish==='limestone'||finish==='brick'||finish==='ceramic'?Finish.ashlar:
  finish==='stucco'?Finish.plaster:Finish.plain

// The front edge: an explicit directed edge matched in either ring direction
// (flip reports when the record runs opposite to the ring edge), else the
// longest exterior edge with a loud warning (draft backstop; the compiler
// rejects reviewed records without a matching directed edge).
function frontEdge(loop:Vector2[],edge:'auto'|number[]|undefined):{index:number;flip:boolean}{
  if(Array.isArray(edge)&&edge.length===4){
    for(let i=0;i<loop.length;i++){
      const p=loop[i]!,q=loop[(i+1)%loop.length]!
      if(p.x===edge[0]&&p.y===edge[1]&&q.x===edge[2]&&q.y===edge[3]) return {index:i,flip:false}
      if(p.x===edge[2]&&p.y===edge[3]&&q.x===edge[0]&&q.y===edge[1]) return {index:i,flip:true}
    }
    console.warn('House front edge does not match the exterior ring; using the longest edge')
  }
  let best=0,length=-1
  for(let i=0;i<loop.length;i++){
    const l=loop[i]!.distanceTo(loop[(i+1)%loop.length]!)
    if(l>length){length=l;best=i}
  }
  return {index:best,flip:false}
}

// Offset a ring outward per edge (front edge may overhang deeper than sides).
// Vertices are intersections of consecutive offset edge lines, miter-clamped.
function offsetRing(loop:Vector2[],dist:(i:number)=>number):Vector2[]{
  const n=loop.length,c=new Vector2()
  for(const p of loop) c.add(p)
  c.divideScalar(n)
  const lines=loop.map((p,i)=>{
    const q=loop[(i+1)%n]!
    let dx=q.x-p.x,dz=q.y-p.y
    const l=Math.hypot(dx,dz)||1
    dx/=l;dz/=l
    let nx=-dz,nz=dx
    const mx=(p.x+q.x)/2,mz=(p.y+q.y)/2
    if((mx-c.x)*nx+(mz-c.y)*nz<0){nx=-nx;nz=-nz}
    const d=dist(i)
    return {x:p.x+nx*d,z:p.y+nz*d,dx,dz}
  })
  const out:Vector2[]=[]
  for(let i=0;i<n;i++){
    const a=lines[(i+n-1)%n]!,b=lines[i]!
    const den=a.dx*b.dz-a.dz*b.dx
    const o=loop[i]!
    if(Math.abs(den)<1e-9){out.push(new Vector2(b.x,b.z));continue}
    const t=((b.x-a.x)*b.dz-(b.z-a.z)*b.dx)/den
    let x=a.x+a.dx*t,z=a.z+a.dz*t
    const dd=Math.hypot(x-o.x,z-o.y)
    const max=2*Math.max(Math.abs(dist((i+n-1)%n)),Math.abs(dist(i)))+.01
    if(dd>max){const k=max/dd;x=o.x+(x-o.x)*k;z=o.y+(z-o.y)*k}
    out.push(new Vector2(x,z))
  }
  return out
}

export function bakeHouse(source:Building,record:HouseEdit,grid?:HeightGrid):Packet{
  const r=resolveHouse(record)
  const {base,low,row,rings}=source
  const foundation=low-base-.1
  const positions:number[]=[],colors:number[]=[],indices:number[]=[],finishes:number[]=[]
  const cladding:NonNullable<Packet['tiles']>=[]
  const color=new Color()
  // Vertices always push in (left,bottom),(right,bottom),(right,up),(left,up)
  // order so glazed-tile UVs (azulejos.ts tileCoords) see a consistent quad;
  // flip reverses only the index winding for clockwise rings.
  function face(tint:number,a:Point,b:Point,c:Point,d?:Point,finish=Finish.plain,flip=false){
    color.setHex(tint)
    const n=positions.length/3
    positions.push(...a,...b,...c)
    if(flip) indices.push(n,n+2,n+1)
    else indices.push(n,n+1,n+2)
    if(d){
      positions.push(...d)
      if(flip) indices.push(n,n+3,n+2)
      else indices.push(n,n+2,n+3)
    }
    for(let i=0;i<(d?4:3);i++){colors.push(color.r,color.g,color.b);finishes.push(finish)}
    return n
  }
  const loops=rings.map(raw=>{
    const points:Vector2[]=[]
    for(let i=0;i<raw.length;i+=2) points.push(new Vector2(raw[i]!,raw[i+1]!))
    return points
  })
  const outer=loops[0]!
  if(outer.length<3) throw Error('House needs an exterior ring')
  const h=r.eaves,front=frontEdge(outer,r.front?.edge),frontIdx=front.index
  const ivory=0xfff4d8,glass=0x354e60,wood=0x57453b,iron=0x233339,granite=0xbcb4a5
  const trimTint=r.trim==='white'?0xf4f3ec:r.trim==='zinc'?0x9aa5a8:r.trim==='slate'?0x596c73:
    r.trim==='metal'?0x8a8f98:ivory
  const wf=wallFinish(r.finish)
  const ceramic=r.finish==='ceramic'

  // Record-directed front frame: the record's edge may run opposite to the
  // ring edge (flip). uRec is the record direction; mirrorRec maps physical
  // right (viewed from the street) onto the record-u axis.
  const fp=outer[frontIdx]!,fq=outer[(frontIdx+1)%outer.length]!
  const fl=fp.distanceTo(fq)
  const rdx=(fq.x-fp.x)/fl,rdz=(fq.y-fp.y)/fl
  const fsign=ShapeUtils.isClockWise(outer)?1:-1
  const fox=-fsign*rdz,foz=fsign*rdx // outward normal of the front edge
  const recStart=front.flip?fq:fp,recEnd=front.flip?fp:fq
  const ux=(recEnd.x-recStart.x)/fl,uz=(recEnd.y-recStart.y)/fl
  const mirrorRec=ux*foz-uz*fox>=0?1:-1 // dot(uRec, right=(oz,-ox))
  // record-u -> ring-s along the front edge
  const S=(u:number)=>front.flip?fl-u:u

  // ---- walls, openings and facade modules (conventions adapted from buildings.ts) ----
  for(const [index,loop] of loops.entries()){
    const sign=ShapeUtils.isClockWise(loop)===(index===0)?1:-1
    for(const [i,p] of loop.entries()){
      const q=loop[(i+1)%loop.length]!,len=p.distanceTo(q)
      if(len<.01) continue
      const dx=(q.x-p.x)/len,dz=(q.y-p.y)/len
      const at=(s:number,y:number,out:number):Point=>[p.x+dx*s-sign*dz*out,y,p.y+dz*s+sign*dx*out]
      const o:Point=[-sign*dz,0,sign*dx],uq:Point=[dx,0,dz],yq:Point=[0,1,0]
      const neg=(v:Point):Point=>[-v[0],-v[1],-v[2]]
      // Arbitrary quad with automatic outward winding against `want`.
      function quad(tint:number,finish:number,want:Point,a:Point,b:Point,c:Point,d?:Point){
        const e1x=b[0]-a[0],e1y=b[1]-a[1],e1z=b[2]-a[2]
        const e2x=c[0]-a[0],e2y=c[1]-a[1],e2z=c[2]-a[2]
        const nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x
        if(nx*want[0]+ny*want[1]+nz*want[2]<0){
          if(d) face(tint,a,d,c,b,finish)
          else face(tint,a,c,b,undefined,finish)
        }else if(d) face(tint,a,b,c,d,finish)
        else face(tint,a,b,c,undefined,finish)
      }
      // Wall-parallel panel in ring-s; returns the first vertex index so
      // glazed-tile cladding can reference the quad.
      function panel(l:number,rr:number,b:number,u:number,out:number,tint:number,finish=Finish.plain){
        const a=at(l,b,out),b2=at(rr,b,out),c=at(rr,u,out),d=at(l,u,out)
        return face(tint,a,b2,c,d,finish,sign<0)
      }
      // Axis-aligned box in the wall frame (s along edge, y up, out outward).
      function boxS(s:number,y:number,out:number,w:number,hh:number,dd:number,tint:number,finish=Finish.plain){
        const P=(su:number,sy:number,so:number)=>at(s+su,y+sy,out+so)
        const x0=-w/2,x1=w/2,y0=-hh/2,y1=hh/2,z0=-dd/2,z1=dd/2
        quad(tint,finish,o,P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1))
        quad(tint,finish,neg(o),P(x0,y0,z0),P(x1,y0,z0),P(x1,y1,z0),P(x0,y1,z0))
        quad(tint,finish,uq,P(x1,y0,z0),P(x1,y0,z1),P(x1,y1,z1),P(x1,y1,z0))
        quad(tint,finish,neg(uq),P(x0,y0,z0),P(x0,y0,z1),P(x0,y1,z1),P(x0,y1,z0))
        quad(tint,finish,yq,P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1))
        quad(tint,finish,neg(yq),P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1))
      }
      const isFront=index===0&&i===frontIdx
      const levels=storeys(h,r.floors),storeyH=h/levels
      const threshold=(s:number)=>{
        if(!grid) return foundation
        let highest=-Infinity
        for(let k=-7;k<=7;k++){
          const [x,,z]=at(s+k*.097,0,.08)
          highest=Math.max(highest,grade(grid,x,z))
        }
        return highest-base+.085
      }
      // Window in ring-s. Styles: sash (meeting rail + muntins), ribbon,
      // shutter (timber leaves + roller box), porthole (octagonal), glass-wall.
      // `out` lifts the whole unit off the wall plane (e.g. onto a pier face).
      function window(s:number,y:number,w:number,sill:number,top:number,style:string,out=0){
        if(style==='none'||w<.3) return
        if(style==='porthole'){
          const rad=Math.min(.28,w*.5),c=s
          const P=(a:number,rr:number):Point=>at(c+Math.cos(a)*rr,y+Math.sin(a)*rr,out+.06)
          for(let k=0;k<8;k++){
            const a0=k*Math.PI/4,a1=(k+1)*Math.PI/4
            quad(trimTint,Finish.plain,o,P(a0,rad),P(a1,rad),P(a1,rad*1.32),P(a0,rad*1.32))
          }
          const ctr=at(c,y,out+.07)
          for(let k=0;k<8;k++){
            const a0=k*Math.PI/4,a1=(k+1)*Math.PI/4
            quad(0x506973,Finish.glass,o,ctr,P(a0,rad*.8),P(a1,rad*.8))
          }
          return
        }
        if(style==='glass-wall'){
          panel(s-w/2-.06,s+w/2+.06,y+.12,y+storeyH-.2,out+.05,trimTint)
          panel(s-w/2,s+w/2,y+.18,y+storeyH-.26,out+.07,glass,Finish.glass)
          const m=Math.round(w/.8)
          for(let k=1;k<m;k++) panel(s-w/2+k*w/m-.025,s-w/2+k*w/m+.025,y+.18,y+storeyH-.26,out+.09,trimTint)
          return
        }
        const wide=style==='ribbon'?w*1.6:w
        panel(s-wide/2-.08,s+wide/2+.08,sill-.08,top+.1,out+.05,trimTint)
        panel(s-wide/2,s+wide/2,sill,top,out+.07,glass,Finish.glass)
        if(style==='sash'){
          // Meeting rail and muntins give the classic six-pane sash read.
          panel(s-wide/2,s+wide/2,(sill+top)/2-.03,(sill+top)/2+.03,out+.09,trimTint)
          for(const m of [-1/6,1/6]) panel(s+wide*m-.022,s+wide*m+.022,sill,top,out+.09,trimTint)
        }else panel(s-.025,s+.025,sill,top,out+.09,trimTint)
        panel(s-wide/2-.12,s+wide/2+.12,sill-.1,sill+.02,out+.12,granite)
        if(style==='shutter'){
          for(const sd of [-1,1])
            panel(s+sd*(wide/2+.06)-.16,s+sd*(wide/2+.06)+.16,sill,top,out+.06,wood,Finish.timber)
          panel(s-wide/2-.1,s+wide/2+.1,top+.02,top+.2,out+.08,wood,Finish.timber)
        }
      }
      // Open rail run in ring-s: bottom rail, top rail, posts (no solid infill).
      function railRun(s0:number,s1:number,y:number,out:number){
        const a=Math.min(s0,s1),b=Math.max(s0,s1),bw=b-a
        panel(a,b,y+.12,y+.2,out,iron,Finish.metal)
        panel(a,b,y+.94,y+1.02,out,iron,Finish.metal)
        const posts=Math.max(2,Math.round(bw/.3))
        for(let k=0;k<=posts;k++){
          const s=a+bw*k/posts
          panel(s-.02,s+.02,y+.12,y+.94,out,iron,Finish.metal)
        }
      }
      // Cantilevered glass balcony in ring-s: slab, frosted glass, posts.
      function glassRun(s0:number,s1:number,y:number,depth:number){
        const a=Math.min(s0,s1),b=Math.max(s0,s1),bw=b-a,c=(a+b)/2
        boxS(c,y-.13,depth/2,bw,.26,depth,0xc6c0b4,Finish.ashlar)
        panel(a+.04,b-.04,y+.07,y+.91,depth-.02,0xbec8ca,Finish.glass)
        panel(a,b,y+.91,y+.96,depth,0x8f9598,Finish.metal)
        panel(a,b,y+.07,y+.11,depth,0x8f9598,Finish.metal)
        const posts=Math.max(2,Math.round(bw/.9))
        for(let k=0;k<=posts;k++){
          const s=a+bw*k/posts
          panel(s-.021,s+.021,y+.07,y+.91,depth,0x8f9598,Finish.metal)
        }
      }
      // Solid parapet in the FACADE colour family (never garden.wallColour).
      function parapetRun(s0:number,s1:number,y:number,out:number){
        const a=Math.min(s0,s1),b=Math.max(s0,s1)
        panel(a,b,y+.12,y+.9,out,r.tint,wf)
        panel(a,b,y+.9,y+.98,out,trimTint,Finish.metal)
      }
      // Front-edge wrappers converting record-u to ring-s.
      const fpanel=(u0:number,u1:number,b:number,t:number,out:number,tint:number,finish=Finish.plain)=>{
        const a=S(u0),b2=S(u1)
        return panel(Math.min(a,b2),Math.max(a,b2),b,t,out,tint,finish)
      }
      const fwindow=(u:number,y:number,w:number,sill:number,top:number,style:string,out=0)=>
        window(S(u),y,w,sill,top,style,out)
      const fbox=(u:number,y:number,out:number,w:number,hh:number,dd:number,tint:number,finish=Finish.plain)=>
        boxS(S(u),y,out,w,hh,dd,tint,finish)

      if(!isFront){
        // Side/rear elevation: plain wall plus deterministic archetype-appropriate
        // windows (adapted from the original backs()/endFace() elevations).
        const start=panel(0,len,foundation,h,0,r.tint,wf)
        if(ceramic&&index===0) cladding.push({start,pattern:3})
        panel(0,len,foundation,foundation+.45,.015,0x978c7a,Finish.ashlar)
        panel(0,len,h-.16,h,.03,trimTint)
        if(index===0&&r.windowStyle!=='none'&&len>=2.5&&h>3){
          const count=Math.max(1,Math.round(len/3.4))
          for(let f=0;f<levels;f++){
            if(f===0&&len<4.5) continue
            const y=f*storeyH,w=Math.min(1.0,len/count*.42)
            for(let k=0;k<count;k++)
              window((k+.5)*len/count,y,w,y+.95,y+2.15,r.windowStyle==='glass-wall'?'ribbon':r.windowStyle)
          }
        }
        // Corner-villa wrap-around first-floor rail onto the edges adjacent
        // to the front (adapted from the original yellowVilla veranda rail).
        if(index===0&&r.archetype==='corner-villa'&&r.balcony!=='none'&&levels>=2&&
          (i===(frontIdx+1)%loop.length||i===(frontIdx+loop.length-1)%loop.length)){
          const y=storeyH,run=Math.min(2.4,len)
          const s0=i===(frontIdx+1)%loop.length?0:len-run,s1=i===(frontIdx+1)%loop.length?run:len
          panel(s0,s1,y,y+.12,.42,granite)
          if(r.balcony==='glass') glassRun(s0,s1,y,.42)
          else if(r.balcony==='solid-parapet') parapetRun(s0,s1,y,.42)
          else if(r.balcony!=='recessed') railRun(s0,s1,y,.4)
        }
        continue
      }

      // ---- front edge: layout in record-u, wall split around garage recesses ----
      const lot=fl/r.homes
      interface Garage{u0:number;u1:number;b:number;t:number}
      interface Plan{cu:number;doorU:number|null;doorB:number;garage:Garage|null}
      const plans:Plan[]=[]
      const brickTower=r.archetype==='brick-tower'
      const towerSide=r.entrances?.[0]??1
      const towerDir=mirrorRec*(towerSide>0?1:-1)
      // Fraction f along the lot measured from the side end (original X(f)).
      const uOf=(home:number,f:number)=>towerDir>0?home*lot+f*lot:home*lot+(1-f)*lot
      for(let home=0;home<r.homes;home++){
        const cu=(home+.5)*lot
        let doorU:number|null=null,doorB=0,garage:Garage|null=null
        const gw=Math.min(2.6,lot*.5)
        if(r.archetype==='brick-pier'){
          const pw=Math.min(2.178,lot*.287)
          doorU=home*lot+pw*.5
          doorB=threshold(S(doorU))+.3
        }else if(brickTower){
          doorU=uOf(home,.152)
          doorB=storeyH // first-floor landing, reached by the external stair
          if(r.garage&&lot>4.4){
            const gu=uOf(home,.665),w=Math.min(.44*lot,3.98),b=threshold(S(gu))+.02
            garage={u0:gu-w/2,u1:gu+w/2,b,t:b+2.16}
          }
        }else{
          const g=r.entrances?.[home]
          if(g!==undefined){
            // Original semantics: entrances[home] is the garage/driveway side
            // (physical right when positive); the door sits opposite.
            const gu=cu+g*mirrorRec*lot*.24,du=cu-g*mirrorRec*lot*.22
            if(r.garage&&lot>4.4){
              const w=r.archetype==='terrace-bold'?Math.min(lot*.414,3.376):gw
              const b=threshold(S(gu))+.02
              garage={u0:gu-w/2,u1:gu+w/2,b,t:b+2.25}
            }
            if(r.door!=='none'&&lot>2.2){doorU=du;doorB=threshold(S(du))}
          }else{
            const d=r.door==='left'?-1:r.door==='right'?1:r.door==='centre'?0:(home%2?1:-1)
            const du=cu+d*mirrorRec*lot*.25
            if(r.door!=='none'&&lot>2.2){doorU=du;doorB=threshold(S(du))}
            if(r.garage&&lot>4.4){
              const gu=cu-d*mirrorRec*lot*.25,b=threshold(S(gu))+.02
              garage={u0:gu-gw/2,u1:gu+gw/2,b,t:b+2.25}
            }
          }
        }
        plans.push({cu,doorU,doorB,garage})
      }
      // Wall segments around the garage openings (recessed doors read as
      // genuine openings; collision still derives from the rings alone).
      const openings=plans.filter(p=>p.garage).map(p=>{
        const g=p.garage!
        const a=S(g.u0),b=S(g.u1)
        return {s0:Math.min(a,b),s1:Math.max(a,b),b:g.b,t:g.t}
      }).sort((a,b)=>a.s0-b.s0)
      let cursor=0
      const wallSeg=(l:number,rr:number,b:number,t:number)=>{
        if(rr-l<.01||t-b<.01) return
        const start=panel(l,rr,b,t,0,r.tint,wf)
        if(ceramic) cladding.push({start,pattern:3})
      }
      for(const op of openings){
        wallSeg(cursor,op.s0,foundation,h)
        wallSeg(op.s0,op.s1,foundation,op.b)
        wallSeg(op.s0,op.s1,op.t,h)
        cursor=op.s1
      }
      wallSeg(cursor,len,foundation,h)
      // Stone base course, segmented so it never crosses a garage opening.
      let bc=0
      for(const op of openings){
        if(op.s0-bc>.01) panel(bc,op.s0,foundation,foundation+.45,.015,0x978c7a,Finish.ashlar)
        bc=op.s1
      }
      if(len-bc>.01) panel(bc,len,foundation,foundation+.45,.015,0x978c7a,Finish.ashlar)
      panel(0,len,h-.16,h,.03,trimTint)
      // Recessed garage doors with reveals.
      for(const op of openings){
        panel(op.s0,op.s1,op.b+.02,op.t-.02,-.22,0x6b5b4b,Finish.board)
        for(let k=1;k<4;k++) panel(op.s0,op.s1,op.b+.02+k*.55,op.b+.07+k*.55,-.2,0x4c4238)
        // Reveals: left/right jambs and the head, facing into the opening.
        quad(trimTint,Finish.plain,uq,at(op.s0,op.b,0),at(op.s0,op.b,-.22),at(op.s0,op.t,-.22),at(op.s0,op.t,0))
        quad(trimTint,Finish.plain,neg(uq),at(op.s1,op.b,0),at(op.s1,op.b,-.22),at(op.s1,op.t,-.22),at(op.s1,op.t,0))
        quad(trimTint,Finish.plain,neg(yq),at(op.s0,op.t,0),at(op.s1,op.t,0),at(op.s1,op.t,-.22),at(op.s0,op.t,-.22))
        panel(op.s0-.1,op.s1+.1,op.t,op.t+.14,.06,trimTint)
      }
      // Party-wall piers and downpipes at internal lot boundaries: visible
      // separation between homes (adapted from the original row() party walls).
      for(let home=1;home<r.homes;home++){
        const s=S(home*lot)
        panel(s-.075,s+.075,foundation,h,.045,r.tint,wf)
        panel(s-.095,s-.075,foundation,h,.05,trimTint)
        panel(s+.075,s+.095,foundation,h,.05,trimTint)
        panel(s+.14,s+.22,foundation,h,.06,iron,Finish.metal)
      }

      // ---- archetype front modules (record-u space) ----
      for(let home=0;home<r.homes;home++){
        const {cu,doorU,doorB,garage}=plans[home]!
        // Entry door (surface-mounted; brick-tower's is on the first floor).
        if(doorU!==null&&r.door!=='none'){
          const top=doorB+2.15
          fpanel(doorU-.58,doorU+.58,doorB,top+.1,.05,trimTint)
          fpanel(doorU-.46,doorU+.46,doorB,top,.07,wood,Finish.timber)
          fpanel(doorU+.3,doorU+.38,doorB+.95,doorB+1.07,.1,0xe4b665)
          if(r.archetype==='brick-pier'){
            // Raised entry with two granite steps (adapted from doorstep()).
            fbox(doorU,doorB-.09,.2,1.3,.18,.4,granite,Finish.ashlar)
            fbox(doorU,doorB-.24,.42,1.5,.14,.44,granite,Finish.ashlar)
          }
        }
        if(r.archetype==='terrace-bold'){
          // Projecting textured porch fin on the door side, in the facade
          // tint and finish (never garden.wallColour), with its own window.
          const g=r.entrances?.[home]??(home%2?1:-1)
          const doorSide=-g // physical door side
          const porch=clamp(lot*.16,.623,1.218)
          const finU=cu+doorSide*mirrorRec*lot*.371,fw=lot*.182
          fbox(finU,(foundation+h)/2,porch/2,fw,h-foundation,porch,r.tint,wf)
          if(ceramic){
            const start=fpanel(finU-fw/2,finU+fw/2,foundation,h,porch+.005,r.tint,Finish.plain)
            cladding.push({start,pattern:2})
          }
          fwindow(finU,h*.5,.674,h*.5-.337,h*.5+.337,r.windowStyle==='none'?'sash':r.windowStyle,porch+.01)
          // Long first-floor window band on the garage side.
          const offset=cu+g*mirrorRec*lot*.123,whole=lot*.681
          for(let f=1;f<levels;f++){
            const y=f*storeyH
            fwindow(offset,y,whole*.617,y+.36,y+2.52,'sash')
            // Projecting slab + parapet/rail at every upper floor.
            const slabD=porch*.8,slabTint=f===levels-1?r.tint:trimTint
            fbox(offset,y+.06,slabD/2,whole+.214,.24,slabD,slabTint,wf)
            const a=offset-whole/2,b=offset+whole/2
            if(r.balcony==='solid-parapet') parapetRun(S(a),S(b),y+.18,slabD)
            else if(r.balcony==='glass') glassRun(S(a),S(b),y+.18,slabD)
            else if(r.balcony!=='none'&&r.balcony!=='recessed') railRun(S(a),S(b),y+.18,slabD-.061)
          }
          // Deep projecting eave band over the porch (original terrace eave).
          fbox(fl/2,h-.1,porch*.55,fl+.1,.2,porch*1.1,trimTint)
        }else if(r.archetype==='brick-pier'){
          // Full-height brick pier at the lot start with an octagonal
          // porthole, two recessed balconies with open rails, deep ivory eave.
          const pw=Math.min(2.178,lot*.287)
          const p0=home*lot,p1=home*lot+pw,pc=(p0+p1)/2
          const doorTop=(doorU!==null?doorB:threshold(S(pc)))+2.15
          // Upper pier mass above the entry + full-height edge strips.
          fbox(pc,(doorTop+.25+h)/2,.19,pw,Math.max(.4,h-doorTop-.25),.38,r.tint,Finish.ashlar)
          fbox(p0+.06,(foundation+h)/2,.15,.12,h-foundation,.3,r.tint,Finish.ashlar)
          fbox(p1-.06,(foundation+h)/2,.15,.12,h-foundation,.3,r.tint,Finish.ashlar)
          fwindow(pc,h-1.11,.56,h-1.11-.28,h-1.11+.28,'porthole',.39)
          // Recessed balconies: brick spandrel band projecting, open rail on
          // top, window on the wall behind (deep reveal read).
          for(let f=1;f<levels;f++){
            const y=f*storeyH,R=Math.max(1.2,lot-pw-.3),mid=p1+.15+R/2
            fwindow(mid,y,Math.min(1.9,R*.49),y+.95,y+2.3,'sash')
            fbox(mid,y+.44,.17,R,.84,.34,r.tint,Finish.ashlar)
            railRun(S(mid-R/2),S(mid+R/2),y+.86,.34)
          }
          // Deep ivory front eave under the 1.457 m catalogue overhang.
          fbox(fl/2,h-.16,.68,fl+.05,.29,1.49,ivory)
        }else if(brickTower){
          // Semi-bespoke parameterized house 33: terracotta stair tower
          // through the eaves, stacked-stone porch with external stair,
          // cantilevered glass balconies, shuttered openings (PV on roof).
          const accent=r.roofColour,stacked=0xcfcac0,porchD=1.12
          const f1=storeyH,f2=2*storeyH
          // Stair tower (fraction .245...60 of the frontage from the side end).
          const tW=.355*lot,tC=uOf(home,.4225),tBot=1.98,tTop=h+.84
          fbox(tC,(tBot+tTop)/2,.24,tW,tTop-tBot,.48,accent,Finish.ashlar)
          fbox(tC,tTop+.03,.24,tW+.05,.06,.53,trimTint)
          // Stacked-stone porch wing wall + external stair up to the door.
          const doorU2=doorU??uOf(home,.152)
          fbox(uOf(home,.02),(foundation+f1+1)/2,porchD/2,.22,f1+1-foundation,porchD,stacked,Finish.ashlar)
          const stairW=Math.max(1.0,lot*.245-.3),n=6,rise=(f1-foundation)/n,run=.28
          for(let k=0;k<n;k++){
            const top=foundation+(k+1)*rise
            fbox(doorU2,(foundation+top)/2,(n-1-k)*run+run/2,stairW,top-foundation,run+.02,0xd8d3c7,Finish.ashlar)
          }
          fpanel(doorU2-stairW/2,doorU2-stairW/2+.05,foundation,f1+.9,n*run+.06,0x8f9598,Finish.metal)
          // Cantilevered glass balconies: right bay at f1, left bay at f2.
          glassRun(S(uOf(home,.60)+.05),S(uOf(home,.992)-.05),f1,.96)
          glassRun(S(uOf(home,.02)),S(uOf(home,.245)-.05),f2,porchD-.05)
          // Shuttered openings on both bays.
          fwindow(uOf(home,.748),f1,2.56,f1+.02,f1+2.26,'shutter')
          fwindow(uOf(home,.724),f2,1.64,f2+.93,f2+2.31,'shutter')
          fwindow(uOf(home,.168),f2,1.28,f2+.02,f2+2.1,'shutter')
        }else{
          // Generic module: modern-flat, classic-pitched, corner-villa, shed.
          if(r.windowStyle!=='none'&&lot>3&&doorU===null&&garage===null)
            fwindow(cu,0,Math.min(1.05,lot*.3),.95,2.25,r.windowStyle)
          for(let f=1;f<levels;f++){
            const y=f*storeyH
            fwindow(cu,y,Math.min(1.15,lot*(r.windowStyle==='ribbon'?.42:.32)),y+.85,y+2.2,r.windowStyle)
            if(f===1&&r.balcony!=='none'&&lot>2.6){
              // Corner villas run the rail nearly corner to corner so it meets
              // the wrap-around runs on the adjacent side edges.
              const bw=lot*(r.archetype==='corner-villa'?.96:.66),a=cu-bw/2,b=cu+bw/2
              if(r.balcony==='recessed'){
                fpanel(a,b,y+.02,y+1.05,.02,0x2e2a26)
              }else{
                fpanel(a,b,y,y+.12,.42,granite)
                if(r.balcony==='glass') glassRun(S(a),S(b),y,.42)
                else if(r.balcony==='solid-parapet') parapetRun(S(a),S(b),y,.4)
                else railRun(S(a),S(b),y,.4)
              }
            }
          }
        }
      }
    }
  }

  // ---- roof (own compact emitter; rise/overhangs from the catalogue) ----
  {
    // Record-directed front frame for the roof (chimney/PV follow the record).
    const f0=recStart,f1=recEnd
    let nx=-uz,nz=ux
    let cx=0,cz=0
    for(const v of outer){cx+=v.x;cz+=v.y}
    cx/=outer.length;cz/=outer.length
    if((cx-f0.x)*nx+(cz-f0.y)*nz<0){nx=-nx;nz=-nz}
    let D=0
    for(const v of outer) D=Math.max(D,(v.x-f0.x)*nx+(v.y-f0.y)*nz)
    const rise=r.rise??clamp(D*.12,.481,1.866)
    const type=r.roofType==='flat'?'flat':r.roofType==='mono-pitch'?'mono':
      r.roofType==='pitched-gable'?'gable':r.hipEnds?'hip':'gable'
    const hipRun=Math.min(D/2,rise*1.739)
    const height=(p:Vector2)=>{
      if(type==='flat') return h
      const t=clamp(((p.x-f0.x)*nx+(p.y-f0.y)*nz)/D,0,1)
      if(type==='mono') return h+rise*t
      if(type==='gable') return h+rise*(1-Math.abs(2*t-1))
      const su=(p.x-f0.x)*ux+(p.y-f0.y)*uz
      return h+rise*Math.max(0,Math.min(1,2*t,2*(1-t),su/hipRun,(fl-su)/hipRun))
    }
    const roof=offsetRing(outer,i=>i===frontIdx?r.overhangFront:r.overhangSide)
    const oriented=ShapeUtils.isClockWise(roof)?roof:[...roof].reverse()
    const holes=loops.slice(1).map(loop=>ShapeUtils.isClockWise(loop)?[...loop].reverse():loop)
    const triangles=ShapeUtils.triangulateShape(oriented,holes)
    const all=[...oriented,...holes.flat()]
    for(const [a,b,c] of triangles){
      const pa=all[a!]!,pb=all[b!]!,pc=all[c!]!
      face(r.roofColour,[pa.x,height(pa),pa.y],[pc.x,height(pc),pc.y],[pb.x,height(pb),pb.y],undefined,Finish.roof)
    }
    // Close the perimeter between wall top and roof surface, with an eave
    // soffit under the overhang. Vertex order matches the offset ring.
    for(let i=0;i<roof.length;i++){
      const r0=roof[i]!,r1=roof[(i+1)%roof.length]!
      const o0=outer[i]!,o1=outer[(i+1)%outer.length]!
      const y0=height(r0),y1=height(r1)
      if(y0>h+1e-6||y1>h+1e-6)
        face(r.tint,[r0.x,h,r0.y],[r1.x,h,r1.y],[r1.x,y1,r1.y],[r0.x,y0,r0.y],wf)
      if(r.overhangFront>1e-6||r.overhangSide>1e-6)
        face(0xe8e1cf,[o0.x,h,o0.y],[r0.x,h,r0.y],[r1.x,h,r1.y],[o1.x,h,o1.y])
    }
    if(r.parapet&&type==='flat'){
      const cap=offsetRing(roof,()=>-.14)
      for(let i=0;i<roof.length;i++){
        const r0=roof[i]!,r1=roof[(i+1)%roof.length]!,c0=cap[i]!,c1=cap[(i+1)%cap.length]!
        face(r.tint,[r0.x,h,r0.y],[r1.x,h,r1.y],[r1.x,h+.38,r1.y],[r0.x,h+.38,r0.y],wf)
        face(trimTint,[r0.x,h+.38,r0.y],[r1.x,h+.38,r1.y],[c1.x,h+.38,c1.y],[c0.x,h+.38,c0.y])
      }
    }
    if(r.chimney&&type!=='flat'){
      const t=.55,su=fl*.28
      const bx=f0.x+ux*su+nx*D*t,bz=f0.y+uz*su+nz*D*t
      const by=height(new Vector2(bx,bz)),s=.24,top=by+.75
      const cs:Point[]=[[bx-s,0,bz-s],[bx+s,0,bz-s],[bx+s,0,bz+s],[bx-s,0,bz+s]]
      for(let k=0;k<4;k++){
        const a=cs[k]!,b=cs[(k+1)%4]!
        face(0x9b5a44,[a[0],by-.2,a[2]],[b[0],by-.2,b[2]],[b[0],top,b[2]],[a[0],top,a[2]])
      }
      face(0x6e4234,[bx-s,top,bz-s],[bx+s,top,bz-s],[bx+s,top,bz+s],[bx-s,top,bz+s])
    }
    // Photovoltaic array parallel to the roof slope (catalogue roof.solar).
    if(r.solar!=='none'){
      const panelQuad=(su0:number,su1:number,t0:number,t1:number,tint:number)=>{
        const P=(su:number,t:number):Point=>{
          const x=f0.x+ux*su+nx*D*t,z=f0.y+uz*su+nz*D*t
          return [x,height(new Vector2(x,z))+.07,z]
        }
        const a=P(su0,t0),b=P(su1,t0),c=P(su1,t1),d=P(su0,t1)
        // Wind so the normal points up/outward.
        const e1x=b[0]-a[0],e1y=b[1]-a[1],e1z=b[2]-a[2]
        const e2x=c[0]-a[0],e2y=c[1]-a[1],e2z=c[2]-a[2]
        const ny=e1z*e2x-e1x*e2z
        if(ny<0) face(tint,a,d,c,b,Finish.glass)
        else face(tint,a,b,c,d,Finish.glass)
      }
      if(type==='flat'){
        // Roof plant + panels lying on the flat roof.
        const px=f0.x+ux*fl*.3+nx*D*.55,pz=f0.y+uz*fl*.3+nz*D*.55
        const s=.9
        for(let k=0;k<4;k++){
          const ax=[px-s,px+s,px+s,px-s][k]!,az=[pz-s,pz-s,pz+s,pz+s][k]!
          const bx2=[px-s,px+s,px+s,px-s][(k+1)%4]!,bz2=[pz-s,pz-s,pz+s,pz+s][(k+1)%4]!
          face(0x8a8f98,[ax,h+.02,az],[bx2,h+.02,bz2],[bx2,h+.5,bz2],[ax,h+.5,az],Finish.metal)
        }
        face(0x2e3f4f,[px-s,h+.52,pz-s],[px+s,h+.52,pz-s],[px+s,h+.52,pz+s],[px-s,h+.52,pz+s],Finish.glass)
      }else{
        panelQuad(fl*.25,fl*.75,.18,.42,0x2e3f4f)
        if(r.solar==='pv-thermal') panelQuad(fl*.3,fl*.55,.5,.68,0x33475c)
      }
    }
  }

  for(let i=1;i<positions.length;i+=3) positions[i]=positions[i]!+base
  const pos=new Float32Array(positions),idx=new Uint32Array(indices)
  return {source:houseSource(source,record),original:source,row,rings,
    positions:pos,colors:new Float32Array(colors),indices:idx,
    masonry:new Uint8Array(finishes),normals:computeNormals(pos,idx),
    ...cladding.length?{tiles:cladding}:{}}
}
