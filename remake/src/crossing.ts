import {centralDepth,centralWalls,centralRails,centralEntrances,cuts} from './centralTunnel.js'
import {world} from './world.js'
import {garages} from './sites/garages.js'
import {bounds} from './district.js'
import {clip,grade,type HeightGrid,type Point} from './terrain.js'
import {abutments,underStairs} from '../sites/sanctuaryApproach.mjs'

// Shared straightened section of João XXI (1740 / 5002). s increases east,
// t increases to the driver's right. The bridge on 5416 stays at surface grade.
export const {span,end,half,drop}=world.crossing
const {x:cx,z:cz}=world.crossing
export const bearing=Math.atan2(world.crossing.dx,world.crossing.north)
export function nearCrossing(keys:Iterable<string>,overlaps=boundsOverlap){
  for(const key of keys) if(overlaps(bounds(key))) return true
  return false
}
const dx=Math.sin(bearing),dz=-Math.cos(bearing)
const extentX=end*Math.abs(dx)+half*Math.abs(dz),extentZ=end*Math.abs(dz)+half*Math.abs(dx)
export const along=(x:number,z:number)=>(x-cx)*dx+(z-cz)*dz
export const across=(x:number,z:number)=>(z-cz)*dx-(x-cx)*dz
export const site=(s:number,t:number)=>({x:cx+s*dx-t*dz,z:cz+s*dz+t*dx})
export function below(x:number,z:number,wasBelow:boolean,walking=false){
  for(const g of garages) if(g.contains(x,z)) return g.level(x,z,wasBelow,walking)
  if(Math.abs(x-world.escadaria.x)<50&&Math.abs(z-world.escadaria.z)<36)
    return underStairs(world.escadaria,x,z,wasBelow)
  if(centralDepth(x,z,wasBelow)!==undefined) return true
  if(Math.abs(x-cx)>end||Math.abs(z-cz)>end) return false
  const s=Math.abs(along(x,z))
  return s<end&&Math.abs(across(x,z))<half&&(s>span||wasBelow)
}
export function depression(s:number){
  const u=Math.min(1,Math.max(0,(end-Math.abs(s))/(end-span)))
  return drop*u*u*(3-2*u)
}
export function lowered(x:number,z:number){
  for(const g of garages) if(g.contains(x,z)) return g.drop(x,z)
  return centralDepth(x,z,true)??(Math.abs(across(x,z))<half+.1?depression(along(x,z)):0)
}
type Area=ReturnType<typeof bounds>
export function boundsOverlap(area:Area){
  return cuts.some(c=>c.overlaps(area))||bridgeOverlap(area)
}
export function bridgeOverlap(area:Area){
  return area.left<cx+extentX&&area.right>cx-extentX&&area.top<cz+extentZ&&area.bottom>cz-extentZ
}

// Cut the two open ramps from every surface layer. Keep the original grid
// diagonal by splitting individual triangles against four vertical planes.
export function openings(grid:HeightGrid,positions:number[],indices?:number[]){
  const result:number[]=[]
  const planes=[1,-1].map(sign=>[
    (x:number,z:number)=>sign*along(x,z)-span,(x:number,z:number)=>end-sign*along(x,z),
    (x:number,z:number)=>half-across(x,z),(x:number,z:number)=>half+across(x,z)])
  function emit(poly:Point[]){
    for(let i=2;i<poly.length;i++) for(const [x,z] of [poly[0]!,poly[i-1]!,poly[i]!])
      result.push(x,grade(grid,x,z),z)
  }
  for(let i=0;i<(indices?.length??positions.length/3);i+=3){
    const tri:Point[]=[]
    for(let j=i;j<i+3;j++){
      const n=(indices?.[j]??j)*3
      tri.push([positions[n]!,positions[n+2]!])
    }
    // The three-metre faces cannot span two different portals.
    const [x,z]=tri[0]!
    const cut=cuts.find(c=>c.overlaps({left:x-4,top:z-4,right:x+4,bottom:z+4}))?.planes??
      planes[along(x,z)>0?0:1]!
    // Input faces are confined to one 3 m terrain triangle.
    if(cut.some(f=>tri.every(p=>f(...p)<=0))){emit(tri);continue}
    let rest=tri
    for(const f of cut){
      emit(clip(rest,(x,z)=>-f(x,z)))
      rest=clip(rest,f)
      if(!rest.length) break
    }
  }
  return result
}

export function barrier(a:number,b:number,l:number,r:number){
  const ring:number[]=[]
  for(const [s,t] of [[a,l],[a,r],[b,r],[b,l]] as const){
    const {x,z}=site(s,t)
    ring.push(x,z)
  }
  return {rings:[ring]}
}
export const entrances=[...centralEntrances,...[-1,1].map(k=>barrier(k*span,k*end,-half,half))]
export const retaining=[...[-1,1].map(k=>barrier(-end,end,k*half,k*(half+.36))),
  ...centralWalls,...abutments(world.escadaria),...garages.flatMap(g=>g.walls)]
export const rails=[...centralRails,...[-1,1].flatMap(k=>[
  barrier(k*span,k*(span+.45),-half-.36,half+.36),
  ...[-1,1].map(side=>barrier(k*span,k*end,side*half,side*(half+.36)))
])]

type Vertex=[number,number,number]
export function crossingMesh(grid:HeightGrid,face:(t:number,a:Vertex,b:Vertex,c:Vertex,d:Vertex)=>void){
  const at=(s:number,t:number,h:number,deck=false):Vertex=>{
    const {x,z}=site(s,t)
    return [x,grade(grid,x,z)+h-(deck?0:depression(s)),z]
  }
  const strip=(s:number,l:number,r:number,h:number,tint:number,deck=false)=>
    face(tint,at(s,l,h,deck),at(s,r,h,deck),at(s+1,r,h,deck),at(s+1,l,h,deck))
  for(let i=-end;i<end;i++){
    const covered=i>=-span&&i<span
    for(let j=0;j<12;j++){
      const t=half*(j/6-1),r=half*((j+1)/6-1)
      strip(i,t,r,.036,covered?0x555962:0x55575c)
      if(covered) strip(i,t,r,-.62,0x44484c,true)
    }
    strip(i,-1.7,-1.56,.055,0xfff3cf)
    if(i%6===0||Math.abs(i%6)===1) strip(i,1.76,1.89,.055,0xf6f1dc)
    for(const k of [-1,1]){
      const wall=k*half
      const side=(t:number,lo:number,hi:number,tint:number,deck=false)=>
        face(tint,at(i,t,lo),at(i+1,t,lo),at(i+1,t,hi,deck),at(i,t,hi,deck))
      side(wall,-.12,covered?-.55:.8,covered?0xbdb7a5:0xb5ab96,true)
      side(wall-k*.025,.1,.76,0x45535d)
      side(wall-k*.045,.77,.94,0x22898b)
      strip(i,wall-k*.48,wall,.18,0xc0bcae)
      side(wall-k*.48,0,.18,0x8c897e)
      strip(i,wall-k*.74,wall-k*.61,.06,0xeee4cc)
      if(covered){
        if(i%4===0) strip(i,k*3.1,k*3.46,-.68,0xfffbd8,true)
        if(i%6===0) side(wall-k*.04,.96,4.92,0x85909a)
      }else{
        side(wall+k*.36,-.2,.8,0x948f82,true)
        strip(i,wall,wall+k*.36,.8,0xe6dcc5,true)
      }
    }
  }
  for(const k of [-1,1]){
    const s=k*span
    for(let j=-6;j<6;j++){
      const a=j*(half+.36)/6,b=(j+1)*(half+.36)/6
      for(const u of [s,s+k*.45])
        face(0xaca89e,at(u,a,-.62,true),at(u,b,-.62,true),at(u,b,.85,true),at(u,a,.85,true))
      face(0xebe2cf,at(s,a,.85,true),at(s,b,.85,true),at(s+k*.45,b,.85,true),at(s+k*.45,a,.85,true))
      face(0xe4ae4c,at(s+k*.46,a,-.51,true),at(s+k*.46,b,-.51,true),at(s+k*.46,b,-.34,true),at(s+k*.46,a,-.34,true))
    }
  }
}
