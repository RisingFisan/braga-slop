// Local metres, same origin and vertical datum as the source world.
import * as district from './district.js'
import {cellSize} from './cells.js'
import {atGrade,deckSurface,type Deck} from './bridges.js'
export const step=3, west=district.west-cellSize, north=district.north-cellSize
export const columns=(district.east+cellSize-west)/step+1,rows=(district.south+cellSize-north)/step+1
const full={left:west,top:north,right:west+(columns-1)*step,bottom:north+(rows-1)*step}
export interface Road {x:number; z:number; u:number; v:number; width:number; kind:number; id:number
  // Shared cross sections [centre x,z, unit normal x,z, half width].
  curve?:[number,number,number,number,number][]
  name?:string;way?:number;edge?:number;edge2?:number;pavement?:number;finish?:number;deck?:Deck;replaced?:boolean
  // edge and edge2 are the signed kerb insets on each side (side 0 edits set both).
  crossings?:{x:number;z:number;dir:number;length:number}[]
  activity?:{flags:number;info:number;lanes:number;sides:number;limit:number;busLane?:boolean}|null
}
export type Point=[number,number]
export type HeightGrid = ArrayLike<number>
export function sampleGrid(height:(x:number,z:number)=>number){
  return Array.from({length:columns*rows},(_,i)=>
    Math.round(1000*height(west+i%columns*step,north+Math.floor(i/columns)*step))/1000)
}

export interface PackedGrid {cols:number;rows:number;data:string;overflow:number[]}
export function decodeBase64(b64:string):Uint8Array<ArrayBuffer>{
  const fromBase64=(Uint8Array as typeof Uint8Array&{fromBase64?:(s:string)=>Uint8Array<ArrayBuffer>}).fromBase64
  if(typeof fromBase64==='function') return fromBase64(b64)
  const bin=atob(b64),bytes=new Uint8Array(bin.length)
  for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i)
  return bytes
}
export function reconstructGrid(buf:ArrayBuffer,overflow:readonly number[],cols=columns,rowCount=rows,compact=false){
  const d16=new Int16Array(buf),n=cols*rowCount
  if(d16.length!==n) throw new Error(`Unexpected terrain grid size: ${d16.length} !== ${n}`)
  const out=compact?new Int32Array(n):new Float64Array(n),prev=new Int32Array(cols)
  let oi=0
  if(rowCount>0&&cols>0){
    let left=0
    for(let i=0;i<cols;i++){
      const d=d16[i]!
      let cur:number
      if(d===-32768){cur=overflow[oi+1]!;oi+=2}
      else cur=left+d
      left=cur
      prev[i]=cur
      out[i]=compact?cur:cur/1000
    }
    for(let j=1;j<rowCount;j++){
      const row=j*cols
      let d=d16[row]!,upLeft=prev[0]!
      let cur:number
      if(d===-32768){cur=overflow[oi+1]!;oi+=2}
      else cur=upLeft+d
      let rowLeft=cur
      prev[0]=cur
      out[row]=compact?cur:cur/1000
      for(let i=1;i<cols;i++){
        const k=row+i,up=prev[i]!
        d=d16[k]!
        if(d===-32768){cur=overflow[oi+1]!;oi+=2}
        else cur=rowLeft+up-upLeft+d
        upLeft=up
        rowLeft=cur
        prev[i]=cur
        out[k]=compact?cur:cur/1000
      }
    }
  }
  return out
}
export async function unpackGrid(packed:PackedGrid,compressed=decodeBase64(packed.data)):Promise<{grid:HeightGrid;compressed:Uint8Array<ArrayBuffer>}>{
  if(typeof DecompressionStream!=='function') throw new Error('DecompressionStream unavailable')
  const buf=await new Response(new Response(compressed).body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return {grid:reconstructGrid(buf,packed.overflow,packed.cols,packed.rows,true),compressed}
}

// Viewer and workers keep millimetres. Convert each sample before interpolation so
// adjacent worker and viewer triangles are identical even at negative heights.
export function metres(grid:HeightGrid,k:number){
  return grid instanceof Int32Array?grid[k]!/1000:grid[k]!
}

// Match the NW–SE diagonal used by both the ground and the road meshes.
export function grade(grid:HeightGrid,x:number,z:number){
  const u=Math.max(0,Math.min(columns-1,(x-west)/step))
  const v=Math.max(0,Math.min(rows-1,(z-north)/step))
  const i=Math.min(columns-2,Math.floor(u)), j=Math.min(rows-2,Math.floor(v))
  const a=u-i,b=v-j,k=i+j*columns
  return metres(grid,k)*(1-Math.max(a,b))+metres(grid,k+columns+1)*Math.min(a,b)
    +(a>b?metres(grid,k+1)*(a-b):metres(grid,k+columns)*(b-a))
}

// Sum the six incident NW–SE triangle normals, even when some of them
// belong to a different streaming cell. Cutting a ramp creates additional
// samples between vertices, where grade supplies the same interpolation.
export function groundNormal(grid:HeightGrid,x:number,z:number):[number,number,number]{
  const i=(x-west)/step,j=(z-north)/step,k=i+j*columns
  let dx,dz,dy
  if(Number.isInteger(i)&&Number.isInteger(j)&&i>0&&i<columns-1&&j>0&&j<rows-1){
    const e=metres(grid,k+1),w=metres(grid,k-1),n=metres(grid,k-columns),s=metres(grid,k+columns)
    const diagonal=metres(grid,k+columns+1)-metres(grid,k-columns-1)
    dx=2*(e-w)+diagonal+n-s
    dz=2*(s-n)+diagonal+w-e
    dy=6*step
  }else{
    const l=Math.max(west,x-step),r=Math.min(full.right,x+step)
    const t=Math.max(north,z-step),b=Math.min(full.bottom,z+step)
    dx=(grade(grid,r,z)-grade(grid,l,z))/(r-l)
    dz=(grade(grid,x,b)-grade(grid,x,t))/(b-t)
    dy=1
  }
  const length=Math.hypot(dx,dy,dz)
  return [-dx/length,dy/length,-dz/length]
}

export function groundMesh(grid:HeightGrid,area=full){
  const positions:number[]=[],indices:number[]=[]
  const stride=(area.right-area.left)/step+1
  for(let z=area.top;z<=area.bottom;z+=step) for(let x=area.left;x<=area.right;x+=step){
    const k=positions.length/3
    positions.push(x,metres(grid,(z-north)/step*columns+(x-west)/step),z)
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

function clipAxis(poly:Point[],axis:0|1,limit:number,sign:number){
  const result:Point[]=[],len=poly.length
  if(!len) return result
  let prev=poly[len-1]!,a=(prev[axis]-limit)*sign
  for(let i=0;i<len;i++){
    const p=poly[i]!,b=(p[axis]-limit)*sign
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
function clipDiag(poly:Point[],left:number,top:number,sign:number){
  const result:Point[]=[],len=poly.length
  if(!len) return result
  let prev=poly[len-1]!,a=((prev[0]-left)-(prev[1]-top))*sign
  for(let i=0;i<len;i++){
    const p=poly[i]!,b=((p[0]-left)-(p[1]-top))*sign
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
export function drape(grid:HeightGrid,outlines:Point[][],area=full,spacing=step){
  const positions:number[]=[]
  function emit(poly:Point[]){
    for(let i=1;i+1<poly.length;i++){
      const a=poly[0]!,b=poly[i]!,c=poly[i+1]!
      if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))<1e-8) continue
      positions.push(a[0],grade(grid,a[0],a[1]),a[1],c[0],grade(grid,c[0],c[1]),c[1],b[0],grade(grid,b[0],b[1]),b[1])
    }
  }
  for(const outline of outlines){
    if(!outline.length) continue
    let minX=outline[0]![0],maxX=minX
    for(let i=1;i<outline.length;i++){
      const x=outline[i]![0]
      if(x<minX) minX=x
      if(x>maxX) maxX=x
    }
    const start=Math.max(area.left,Math.floor(minX/spacing)*spacing)
    const stop=Math.min(area.right,maxX)
    for(let left=start;left<stop;left+=spacing){
      const strip=clipAxis(clipAxis(outline,0,left,1),0,left+spacing,-1)
      if(!strip.length) continue
      let minZ=strip[0]![1],maxZ=minZ
      for(let i=1;i<strip.length;i++){
        const z=strip[i]![1]
        if(z<minZ) minZ=z
        if(z>maxZ) maxZ=z
      }
      const first=Math.max(area.top,Math.floor(minZ/spacing)*spacing)
      const last=Math.min(area.bottom,maxZ)
      for(let top=first;top<last;top+=spacing){
        const square=clipAxis(clipAxis(strip,1,top,1),1,top+spacing,-1)
        if(!square.length) continue
        emit(clipDiag(square,left,top,1))
        emit(clipDiag(square,left,top,-1))
      }
    }
  }
  return positions
}

type Strip=Pick<Road,"x"|"z"|"u"|"v"|"width"|"deck"|"replaced"|"curve"|"pavement">
export function roadOutlines(roads:Strip[],extra=0){
  const outlines:Point[][]=[]
  for(const {x,z,u,v,width,curve,pavement} of roads){
    if(curve){
      // Adjacent strips share their exact end sections, including across cells.
      // Split at the diagonal so even a tight inside turn stays convex.
      let prev:Point[]=[]
      for(const [cx,cz,nx,nz,w] of curve){
        const half=Math.max(.01,w+extra-(pavement??0))
        const a:Point=[cx-nx*half,cz-nz*half],b:Point=[cx+nx*half,cz+nz*half]
        if(prev.length){
          const triangle=(p:Point,q:Point,r:Point)=>{
            const cross=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
            if(Math.abs(cross)>1e-9) outlines.push(cross>0?[p,q,r]:[p,r,q])
          }
          triangle(prev[0]!,prev[1]!,a)
          triangle(prev[1]!,b,a)
        }
        prev=[a,b]
      }
      continue
    }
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
  return outlines
}
export function roadMesh(grid:HeightGrid,roads:Strip[],extra=0,area=full){
  const flat=roads.filter(r=>!r.replaced&&!r.deck)
  const result=drape(grid,roadOutlines(flat,extra),area)
  for(const r of roads) if(r.deck&&!r.replaced){
    for(const n of drape(grid,atGrade(r,roadOutlines([r],extra),clip),area)) result.push(n)
    if(!extra||!r.deck.verge) for(const n of deckSurface(r,area,extra)) result.push(n)
  }
  return result
}

// Remove a convex cap or crossing from a second convex strip. Each outside
// piece is already convex and may be draped directly. Discard all provisional
// cuts when a separating plane shows the original footprints never met.
function outside(poly:Point[],mask:Point[]){
  let rest=poly
  const kept:Point[][]=[]
  for(let i=0;i<mask.length;i++){
    const [x,z]=mask[i]!,[u,v]=mask[(i+1)%mask.length]!
    const side=(a:number,b:number)=>(u-x)*(b-z)-(v-z)*(a-x)
    if(!rest.some(p=>side(...p)>1e-8)) return [poly]
    if(!rest.some(p=>side(...p)<-1e-8)) continue
    kept.push(clip(rest,(a,b)=>-side(a,b)))
    rest=clip(rest,side)
  }
  return kept
}

// Different mapped finishes used to fight for the same depth at a joint.
// The main road owns the shared patch. Identical world-projected finishes
// share the old fast path. Keep the end of each run (even empty ones) so
// the renderer never has to retessellate a road to locate its vertices.
export function roadLayer(grid:HeightGrid,roads:Road[],area=full,cut?:(p:number[])=>number[]){
  const strips=roads.map(road=>{
    const {x,z,u,v,width}=road,r=width/2
    const shapes=road.replaced?[]:roadOutlines([road])
    const strip={road,shapes,l:Math.min(x,u)-r,r:Math.max(x,u)+r,t:Math.min(z,v)-r,b:Math.max(z,v)+r}
    if(road.curve) for(const poly of shapes) for(const [px,pz] of poly){
      strip.l=Math.min(strip.l,px)
      strip.r=Math.max(strip.r,px)
      strip.t=Math.min(strip.t,pz)
      strip.b=Math.max(strip.b,pz)
    }
    return strip
  })
  const positions:number[]=[],ends:number[]=[]
  for(const a of strips){
    let polys=a.shapes
    const r=a.road
    for(const b of strips){
      const other=b.road
      if(r.deck||other.deck||r.finish===other.finish||!b.shapes.length||a.l>=b.r||a.r<=b.l||a.t>=b.b||a.b<=b.t) continue
      const order=r.kind-other.kind||other.width-r.width||r.id-other.id||(r.finish??0)-(other.finish??0)
      if(order>0) for(const shape of b.shapes) polys=polys.flatMap(p=>outside(p,shape))
    }
    const vertices=drape(grid,atGrade(r,polys,clip),area)
    if(r.deck&&!r.replaced) for(const n of deckSurface(r,area)) vertices.push(n)
    for(const value of cut?cut(vertices):vertices) positions.push(value)
    ends.push(positions.length)
  }
  return {positions,ends}
}

export function computeNormals(positions:Float32Array,indices?:Uint16Array|Uint32Array){
  const normals=new Float32Array(positions.length)
  if(indices?.length){
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]!*3,b=indices[i+1]!*3,c=indices[i+2]!*3
      const ax=positions[a]!,ay=positions[a+1]!,az=positions[a+2]!
      const e1x=positions[b]!-ax,e1y=positions[b+1]!-ay,e1z=positions[b+2]!-az
      const e2x=positions[c]!-ax,e2y=positions[c+1]!-ay,e2z=positions[c+2]!-az
      const nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x
      normals[a]=normals[a]!+nx;normals[a+1]=normals[a+1]!+ny;normals[a+2]=normals[a+2]!+nz
      normals[b]=normals[b]!+nx;normals[b+1]=normals[b+1]!+ny;normals[b+2]=normals[b+2]!+nz
      normals[c]=normals[c]!+nx;normals[c+1]=normals[c+1]!+ny;normals[c+2]=normals[c+2]!+nz
    }
    for(let i=0;i<normals.length;i+=3){
      const nx=normals[i]!,ny=normals[i+1]!,nz=normals[i+2]!
      const len=Math.hypot(nx,ny,nz)
      if(len>0){normals[i]=nx/len;normals[i+1]=ny/len;normals[i+2]=nz/len}
    }
    return normals
  }
  for(let i=0;i<positions.length;i+=9){
    const ax=positions[i]!,ay=positions[i+1]!,az=positions[i+2]!
    const e1x=positions[i+3]!-ax,e1y=positions[i+4]!-ay,e1z=positions[i+5]!-az
    const e2x=positions[i+6]!-ax,e2y=positions[i+7]!-ay,e2z=positions[i+8]!-az
    let nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x
    const len=Math.hypot(nx,ny,nz)
    if(len>0){nx/=len;ny/=len;nz/=len}
    normals[i]=normals[i+3]=normals[i+6]=nx
    normals[i+1]=normals[i+4]=normals[i+7]=ny
    normals[i+2]=normals[i+5]=normals[i+8]=nz
  }
  return normals
}
