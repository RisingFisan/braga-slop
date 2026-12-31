import {world} from './world.js'
import {grade,type HeightGrid} from './terrain.js'

// The original Via da Liberdade approach (OSM 132951671) joins the
// southbound bore under the gardens. Keep all distances in survey metres.
const {entry,exit,bore,entryHalf,exitHalf,depth}=world.centralTunnel
const points=[entry,...bore,exit].map(([x,z])=>({x:x!,z:z!}))
type Point={x:number;z:number}
type Area={left:number;right:number;top:number;bottom:number}
const segments=points.slice(1).map((b,i)=>{
  const a=points[i]!,length=Math.hypot(b.x-a.x,b.z-a.z)
  const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length
  const along=(x:number,z:number)=>(x-a.x)*dx+(z-a.z)*dz
  const across=(x:number,z:number)=>(z-a.z)*dx-(x-a.x)*dz
  const start=i===0,end=i===points.length-2,open=start||end
  const half=(s:number)=>end?exitHalf:i===points.length-3?
    entryHalf+(exitHalf-entryHalf)*Math.min(1,Math.max(0,s/24)):entryHalf
  const drop=(s:number)=>open?depth*Math.max(0,Math.min(1,(start?s:length-s)/length)):depth
  const pad=half(length)+.6
  const overlaps=(area:Area)=>area.left<Math.max(a.x,b.x)+pad&&area.right>Math.min(a.x,b.x)-pad&&
    area.top<Math.max(a.z,b.z)+pad&&area.bottom>Math.min(a.z,b.z)-pad
  return {a,b,dx,dz,length,along,across,half,drop,start,end,open,overlaps}
})
export const cuts=segments.filter(s=>s.open).map(s=>({
  overlaps:s.overlaps,
  planes:[s.along,(x:number,z:number)=>s.length-s.along(x,z),
    (x:number,z:number)=>s.half(0)+s.across(x,z),(x:number,z:number)=>s.half(0)-s.across(x,z)]
}))
export const nearCentralTunnel=(area:Area)=>segments.some(s=>s.overlaps(area))

// A player already below ground can pass a covered joint in either
// direction. Only the two exposed ramps can change the player's level.
export function centralDepth(x:number,z:number,lower:boolean,pad=0){
  if(x<150||x>315||z< -196||z>188) return
  for(const s of segments){
    if(!lower&&!s.open) continue
    const u=s.along(x,z),v=s.across(x,z)
    if(u>=0&&u<=s.length&&Math.abs(v)<s.half(u)+pad) return s.drop(u)
    if(lower&&!s.open&&Math.hypot(x-s.a.x,z-s.a.z)<s.half(0)) return depth
  }
}

// Miter the two walls against the bisector at each bend. The end of the
// first ramp and start of the last stay square to the rectangular openings.
const normals=points.map((_,i)=>{
  const a=segments[Math.max(0,i-1)]!,b=segments[Math.min(i,segments.length-1)]!
  if(a.open||b.open){
    const s=a.open?a:b
    return {x:-s.dz,z:s.dx}
  }
  const k=1+a.dx*b.dx+a.dz*b.dz
  return {x:-(a.dz+b.dz)/k,z:(a.dx+b.dx)/k}
})
// Phase is measured in roughly metre-long sections so the LED panels,
// their pools on the lining and the moving vehicle all use one layout.
const counts=segments.map(s=>Math.ceil(s.length))
const offsets=counts.map((_,i)=>counts.slice(0,i).reduce((a,b)=>a+b,0))
type Section={phase:number;at:(side:number)=>Point;half:number;drop:number}
function section(i:number,t:number):Section{
  const s=segments[i]!,l=normals[i]!,r=normals[i+1]!
  return {phase:offsets[i]!+t*counts[i]!,half:s.half(t*s.length),drop:s.drop(t*s.length),at(side){
    return {x:s.a.x+t*s.length*s.dx+side*(l.x+t*(r.x-l.x)),
      z:s.a.z+t*s.length*s.dz+side*(l.z+t*(r.z-l.z))}
  }}
}
type Block={rings:number[][]}
const block=(...corners:Point[]):Block=>({rings:[corners.flatMap(p=>[p.x,p.z])]})
export const centralRails:Block[]=[],centralWalls:Block[]=[],centralEntrances:Block[]=[]
for(const [i,s] of segments.entries()){
  const a=section(i,0),b=section(i,1)
  if(s.open){
    const portal=s.start?b:a,back=section(i,s.start?1.006:-.006),h=portal.half+.32
    centralRails.push(block(portal.at(-h),portal.at(h),back.at(h),back.at(-h)))
    centralEntrances.push(block(a.at(-a.half),a.at(a.half),b.at(b.half),b.at(-b.half)))
  }
  const endWide=s.half(0)!==s.half(s.length)
  const corners=endWide?[a,section(i,24/s.length),b]:[a,b]
  for(const [j,l] of corners.slice(0,-1).entries()){
    const r=corners[j+1]!
    for(const k of [-1,1]){
      const wall=block(l.at(k*l.half),l.at(k*(l.half+.32)),r.at(k*(r.half+.32)),r.at(k*r.half))
      centralWalls.push(wall)
      if(s.open) centralRails.push(wall)
    }
  }
}

export type Point3=Point&{y:number}
type Vertex=[number,number,number]
type LightData=readonly [number,number,number,number]
type Face=(tint:number,a:Vertex,b:Vertex,c:Vertex,d:Vertex,aa:LightData,ab:LightData,ac:LightData,ad:LightData)=>void
export function centralTunnelMesh(grid:HeightGrid,emit:Face){
  const lights:Point3[]=[]
  // phase, transverse coordinate, height above roadway and daylight
  // exposure. Values 2–4 in the last channel identify luminous faces.
  let luminous=0,open=false
  type Corner=Vertex&{light:LightData}
  const face=(tint:number,a:Corner,b:Corner,c:Corner,d:Corner)=>
    emit(tint,a,b,c,d,a.light,b.light,c.light,d.light)
  const at=(s:Section,offset:number,h:number,top=false):Corner=>{
    const {x,z}=s.at(offset)
    const height=h+(top?s.drop:0)
    const p=[x,grade(grid,x,z)+height-s.drop,z] as Corner
    // Shade the last few metres under the lip. Keep the exposed cap in daylight.
    const daylight=open?Math.min(1,(depth-s.drop)/3+Math.max(0,height-4.4)):0
    p.light=[s.phase,offset,height,luminous||daylight]
    return p
  }
  for(const [i,s] of segments.entries()){
    open=s.open
    const count=counts[i]!
    let a=section(i,0)
    for(let n=1;n<=count;n++){
      const b=section(i,n/count)
      const strip=(left:number,right:number,h:number,tint:number,top=false)=>
        face(tint,at(a,left*a.half,h,top),at(a,right*a.half,h,top),
          at(b,right*b.half,h,top),at(b,left*b.half,h,top))
      for(let j=0;j<6;j++){
        strip(j/3-1,(j+1)/3-1,.034,s.open?0x54565a:0x64666a)
        if(!s.open) strip(j/3-1,(j+1)/3-1,-.62,0x444749,true)
      }
      if(a.half>3.7&&n%6<3) strip(-.019,.019,.058,0xf6f2de)
      for(const k of [-1,1]){
        const edge=(u:Section,t:number,y:number,top=false)=>at(u,k*(u.half+t),y,top)
        const side=(t:number,y:number,h:number,tint:number,top=false,both=false)=>
          face(tint,edge(a,t,y,both),edge(b,t,y,both),edge(b,t,h,top),edge(a,t,h,top))
        const ledge=(l:number,r:number,y:number,tint:number,top=false)=>
          face(tint,edge(a,l,y,top),edge(a,r,y,top),edge(b,r,y,top),edge(b,l,y,top))
        const stone=n%5===0?0x898989:0x939394
        const phase=Math.round(a.phase)
        const panel=phase%6===0&&(!s.open||Math.min(a.drop,b.drop)>3.8)
        if(panel&&(s.open||k>0||a.half>3)){
          // Luminaires sit below the cable tray, facing the roadway.
          const h=s.open?3.96:4.7
          ledge(-.9,-.35,h+.055,0x353639)
          side(-.9,h,h+.14,0x373a3d)
          luminous=2
          ledge(-.84,-.41,h,0xfff6df)
          luminous=0
          const p=edge(section(i,(n-.5)/count),-.62,h)
          lights.push({x:p[0],y:p[1],z:p[2]})
        }
        if(!s.open&&phase%6===0){
          const l=section(i,(n-.58)/count),r=section(i,(n-.42)/count)
          luminous=4
          face(0xff9825,edge(l,-.53,.078),edge(l,-.45,.078),edge(r,-.45,.078),edge(r,-.53,.078))
          if(a.half>3.5){
            luminous=3
            face(0x56ffae,edge(l,-.03,1.26),edge(r,-.03,1.26),edge(r,-.03,1.36),edge(l,-.03,1.36))
          }
          luminous=0
        }
        const bend=i>0&&i<segments.length-2
        side(0,-.08,s.open?1.02:-.61,s.open?stone:bend?0x747678:0xcfc9bb,true)
        ledge(-.29,0,.19,0xb6b2a7)
        side(-.29,0,.19,0x82817c)
        ledge(-.55,-.43,.063,0xf4f0db)
        if(s.open){
          side(.32,-.18,1.02,stone,true,true)
          ledge(-.03,.35,1.02,0xd1cdc3,true)
          side(-.03,.93,1.02,0xdbd6c9,true,true)
        }else{
          side(-.014,.18,.64,0x343638)
          side(-.018,4.52,5.04,0x37393a)
          ledge(-.38,0,4.62,0x494a49)
          side(-.38,4.62,4.71,0x646665)
          if(n%3===0) ledge(-.88,-.36,4.87,0x62625f)
        }
      }
      a=b
    }
    if(!s.open) continue
    // Close the exposed ends of the parapets, including the raised kerb.
    const tip=s.start?section(i,0):a
    for(const k of [-1,1]){
      const wall=k*tip.half
      face(0x85847e,at(tip,wall,-.12),at(tip,wall+.32*k,-.12),
        at(tip,wall+.32*k,1.02),at(tip,wall,1.02))
      face(0xb6b2a7,at(tip,wall,0),at(tip,wall-.29*k,0),
        at(tip,wall-.29*k,.19),at(tip,wall,.19))
    }
    const p=s.start?a:section(i,0),q=section(i,s.start?1.006:-.006),h=p.half+.32
    for(const u of [p,q]) face(0x9b9790,at(u,-h,-.62,true),at(u,h,-.62,true),at(u,h,1.02,true),at(u,-h,1.02,true))
    face(0xd1cdc3,at(p,-h,1.02,true),at(p,h,1.02,true),at(q,h,1.02,true),at(q,-h,1.02,true))
  }
  return lights
}
