// Local metres, same origin and vertical datum as the source world.
import * as district from './district.js'
import {cellSize} from './cells.js'
export const step=3, west=district.west-cellSize, north=district.north-cellSize
export const columns=(district.east+cellSize-west)/step+1,rows=(district.south+cellSize-north)/step+1
const full={left:west,top:north,right:west+(columns-1)*step,bottom:north+(rows-1)*step}
export interface Road {x:number; z:number; u:number; v:number; width:number; kind:number; id:number
  name?:string;way?:number;edge?:number;pavement?:number
  crossings?:{x:number;z:number;dir:number;length:number}[]
  activity?:{flags:number;info:number;lanes:number;sides:number;limit:number;busLane?:boolean}|null
}
export type Point=[number,number]
export function sampleGrid(height:(x:number,z:number)=>number){
  return Array.from({length:columns*rows},(_,i)=>
    Math.round(1000*height(west+i%columns*step,north+Math.floor(i/columns)*step))/1000)
}

// Match the NW–SE diagonal used by both the ground and the road meshes.
export function grade(grid:number[],x:number,z:number){
  const u=Math.max(0,Math.min(columns-1,(x-west)/step))
  const v=Math.max(0,Math.min(rows-1,(z-north)/step))
  const i=Math.min(columns-2,Math.floor(u)), j=Math.min(rows-2,Math.floor(v))
  const a=u-i,b=v-j,k=i+j*columns
  return grid[k]!*(1-Math.max(a,b))+grid[k+columns+1]!*Math.min(a,b)
    +(a>b?grid[k+1]!*(a-b):grid[k+columns]!*(b-a))
}

export function groundMesh(grid:number[],area=full){
  const positions:number[]=[],indices:number[]=[]
  const stride=(area.right-area.left)/step+1
  for(let z=area.top;z<=area.bottom;z+=step) for(let x=area.left;x<=area.right;x+=step){
    const k=positions.length/3
    positions.push(x,grid[(z-north)/step*columns+(x-west)/step]!,z)
    if(x<area.right&&z<area.bottom) indices.push(k,k+stride,k+stride+1,k,k+stride+1,k+1)
  }
  return {positions,indices}
}

// Intersect a convex footprint with one half-plane.
export function clip(poly:Point[],distance:(x:number,z:number)=>number){
  const result:Point[]=[]
  if(!poly.length) return result
  let prev=poly[poly.length-1]!,a=distance(...prev)
  for(const p of poly){
    const b=distance(...p)
    if(a*b<0){
      const t=a/(a-b)
      result.push([prev[0]+t*(p[0]-prev[0]),prev[1]+t*(p[1]-prev[1])])
    }
    if(b>=0) result.push(p)
    prev=p
    a=b
  }
  return result
}

// Clip convex counter-clockwise outlines to the same grid triangles as the ground.
export function drape(grid:number[],outlines:Point[][],area=full){
  const positions:number[]=[]
  function emit(poly:Point[]){
    for(let i=1;i+1<poly.length;i++){
      const a=poly[0]!,b=poly[i]!,c=poly[i+1]!
      if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))<1e-8) continue
      for(const [x,z] of [a,c,b]) positions.push(x,grade(grid,x,z),z)
    }
  }
  for(const outline of outlines){
    const xs=outline.map(p=>p[0])
    const start=Math.max(area.left,Math.floor(Math.min(...xs)/step)*step)
    const stop=Math.min(area.right,Math.max(...xs))
    for(let left=start;left<stop;left+=step){
      const strip=clip(clip(outline,X=>X-left),X=>left+step-X)
      if(!strip.length) continue
      const zs=strip.map(p=>p[1])
      const first=Math.max(area.top,Math.floor(Math.min(...zs)/step)*step)
      const last=Math.min(area.bottom,Math.max(...zs))
      for(let top=first;top<last;top+=step){
        const square=clip(clip(strip,(_,Z)=>Z-top),(_,Z)=>top+step-Z)
        emit(clip(square,(X,Z)=>X-left-(Z-top)))
        emit(clip(square,(X,Z)=>Z-top-(X-left)))
      }
    }
  }
  return positions
}

export function roadMesh(grid:number[],roads:Road[],extra=0,area=full){
  const outlines:Point[][]=[]
  for(const {x,z,u,v,width} of roads){
    if((x===u&&z===v)||width<=0) continue
    const radius=width/2+extra, heading=Math.atan2(v-z,u-x)
    // Round end caps overlap at shared nodes, including acute bends and T junctions.
    const outline:Point[]=[]
    for(let end=0;end<2;end++) for(let i=0;i<=8;i++){
      const angle=heading+Math.PI*(end+.5+i/8)
      outline.push([(end?u:x)+radius*Math.cos(angle),(end?v:z)+radius*Math.sin(angle)])
    }
    outlines.push(outline)
  }
  return drape(grid,outlines,area)
}
