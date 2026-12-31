import earcut from 'earcut'
import {drape,grade,type HeightGrid,type Point} from './terrain.js'
import {bounds} from './district.js'
import {boundsOverlap,openings} from './crossing.js'

type Ramp={x:number;z:number;dx:number;dz:number;half:number;width:number}
export type Sidewalk={
  flags:number[][][];kerbs:number[][][];cycleTracks:number[][][];ramps:Ramp[]
  // Side (left, right, top, bottom) and the two world-space limits.
  exposed?:[number,number,number][]
}

// Inferred 12 cm rise above the asphalt, easing down at mapped accesses.
export function level(x:number,z:number,ramps:Ramp[]){
  let t=1
  for(const r of ramps){
    const u=x-r.x,v=z-r.z
    const across=Math.abs(u*r.dx+v*r.dz)-r.half-.45
    const along=Math.abs(v*r.dx-u*r.dz)-r.width-.2
    t=Math.min(t,Math.max(0,across,along)/1.35)
  }
  return .042+.114*t*t*(3-2*t)
}

// Use one piecewise planar height field for every surface. The half-metre
// lattice divides the terrain grid exactly, with the same NW–SE diagonal.
// A long edge and several shorter edges on the other side then interpolate
// identical heights, regardless of polygon triangulation or cell ownership.
const spacing=.5
function rampField(ramps:Ramp[],area:ReturnType<typeof bounds>){
  const heights=new Map<number,number>()
  const stride=(area.right-area.left)/spacing+1
  const node=(i:number,j:number)=>{
    const key=j*stride+i
    let h=heights.get(key)
    if(h===undefined){
      h=level(area.left+i*spacing,area.top+j*spacing,ramps)
      heights.set(key,h)
    }
    return h
  }
  const height=(x:number,z:number)=>{
    const u=(x-area.left)/spacing,v=(z-area.top)/spacing
    const i=Math.min(stride-2,Math.max(0,Math.floor(u)))
    const j=Math.min(stride-2,Math.max(0,Math.floor(v)))
    const a=u-i,b=v-j
    return node(i,j)*(1-Math.max(a,b))+node(i+1,j+1)*Math.min(a,b)
      +(a>b?node(i+1,j)*(a-b):node(i,j+1)*(b-a))
  }
  // Skip fine clipping outside the ramp footprint plus one lattice square.
  const boxes=ramps.map(r=>{
    const a=r.half+.45+1.35,b=r.width+.2+1.35
    const w=Math.abs(r.dx)*a+Math.abs(r.dz)*b+spacing
    const h=Math.abs(r.dz)*a+Math.abs(r.dx)*b+spacing
    return {left:r.x-w,right:r.x+w,top:r.z-h,bottom:r.z+h}
  })
  return (grid:HeightGrid,raw:number[])=>{
    const result:number[]=[],fine:Point[][]=[]
    for(let i=0;i<raw.length;i+=9){
      const x=raw[i]!,z=raw[i+2]!,u=raw[i+3]!,v=raw[i+5]!,s=raw[i+6]!,t=raw[i+8]!
      if(boxes.some(b=>Math.min(x,u,s)<=b.right&&Math.max(x,u,s)>=b.left&&
          Math.min(z,v,t)<=b.bottom&&Math.max(z,v,t)>=b.top)){
        fine.push([[x,z],[s,t],[u,v]])
      }else{
        for(let k=i;k<i+9;k+=3) result.push(raw[k]!,raw[k+1]!+.156,raw[k+2]!)
      }
    }
    const cut=drape(grid,fine,area,spacing)
    for(let i=0;i<cut.length;i+=3){
      const x=cut[i]!,z=cut[i+2]!
      result.push(x,cut[i+1]!+height(x,z),z)
    }
    return result
  }
}

export function sidewalkMesh(grid:HeightGrid,key:string,plan?:Sidewalk){
  const area=bounds(key),walls:number[]=[]
  const exposed=plan?.exposed?.slice()
  const rampsMesh=rampField(plan?.ramps??[],area)
  const low=(v:number[])=>[v[0]!,grade(grid,v[0]!,v[2]!),v[2]!]
  const border=(x:number,z:number,u:number,v:number)=>
    x===u&&x===area.left?0:x===u&&x===area.right?1:
    z===v&&z===area.top?2:z===v&&z===area.bottom?3:-1
  function wall(a:number[],b:number[]){
    const foot=low(a)
    walls.push(...b,...a,...foot,...b,...foot,...low(b))
  }
  function surface(polys:number[][][]){
    if(!plan) return []
    const triangles:Point[][]=[]
    for(const rings of polys){
      const xy=rings.flat(),holes:number[]=[]
      let offset=0
      for(const ring of rings){
        if(offset) holes.push(offset)
        offset+=ring.length/2
      }
      const indices=earcut(xy,holes)
      for(let i=0;i<indices.length;i+=3)
        triangles.push(indices.slice(i,i+3).map(k=>[xy[2*k]!,xy[2*k+1]!]))
    }
    const raw=drape(grid,triangles,area)
    const p=rampsMesh(grid,boundsOverlap(area)?openings(grid,raw):raw)
    // Intersecting a diagonal with the origin can leave residuals of
    // 1e-16 even in Float32. Keep the walking triangles on the seam.
    if(!area.left||!area.right||!area.top||!area.bottom) for(let i=0;i<p.length;i+=3){
      if(Math.abs(p[i]!)<1e-9) p[i]=0
      if(Math.abs(p[i+2]!)<1e-9) p[i+2]=0
    }
    // Close the exposed edges after clipping. Internal triangle edges cancel.
    const numEdges=new Map<number,number[]>()
    const strEdges=new Map<string,[number,number]>()
    const encodePoint=(x:number,z:number)=>{
      const rx=Math.round((x-area.left)*1e4)+16384
      const rz=Math.round((z-area.top)*1e4)+16384
      if(rx>=0&&rx<1048576&&rz>=0&&rz<1048576) return rx*1048576+rz
      return -1
    }
    for(let i=0;i<p.length;i+=3){
      const j=i%9===6?i-6:i+3
      const x=p[i]!,z=p[i+2]!,u=p[j]!,v=p[j+2]!
      const side=border(x,z,u,v)
      if(side>=0){
        // Clip each actual draped edge, preserving its winding, slope and
        // dropped kerb even when a neighbour ends partway along a triangle.
        if(exposed) for(let n=exposed.length-1;n>=0;n--){
          const [which,from,to]=exposed[n]!
          if(side!==which) continue
          const a=side<2?z:x,b=side<2?v:u
          const lo=Math.max(Math.min(a,b),from),hi=Math.min(Math.max(a,b),to)
          if(hi-lo<=1e-8) continue
          const at=(d:number)=>{
            const h=p[i+1]!+(p[j+1]!-p[i+1]!)*(d-a)/(b-a)
            return side<2?[x,h,d]:[d,h,z]
          }
          wall(at(a<b?lo:hi),at(a<b?hi:lo))
          // A packed kerb and a realigned track may overlap after clipping.
          // Claim each interval once, across all three materials.
          exposed.splice(n,1)
          if(from<lo) exposed.push([which,from,lo])
          if(hi<to) exposed.push([which,hi,to])
        }
        continue
      }
      const a=encodePoint(x,z),b=encodePoint(u,v)
      if(a>=0&&b>=0){
        const rev=numEdges.get(b)
        let cancelled=false
        if(rev){
          for(let k=0;k<rev.length;k+=3){
            if(rev[k]===a){
              const last=rev.length-3
              if(k!==last){rev[k]=rev[last]!;rev[k+1]=rev[last+1]!;rev[k+2]=rev[last+2]!}
              rev.length=last
              if(!last) numEdges.delete(b)
              cancelled=true
              break
            }
          }
        }
        if(!cancelled){
          let fwd=numEdges.get(a)
          if(!fwd) numEdges.set(a,[b,i,j])
          else{
            let found=false
            for(let k=0;k<fwd.length;k+=3){
              if(fwd[k]===b){fwd[k+1]=i;fwd[k+2]=j;found=true;break}
            }
            if(!found) fwd.push(b,i,j)
          }
        }
      }else{
        const sa=Math.round(x*1e4)+','+Math.round(z*1e4),sb=Math.round(u*1e4)+','+Math.round(v*1e4)
        if(!strEdges.delete(sb+':'+sa)) strEdges.set(sa+':'+sb,[i,j])
      }
    }
    const emitEdge=(i:number,j:number)=>{
      // Discard a sliver that collapses onto a shared edge when uploaded.
      // Keep the original precision of the draped surface and its height.
      if(border(Math.fround(p[i]!),Math.fround(p[i+2]!),Math.fround(p[j]!),Math.fround(p[j+2]!))<0)
        wall(p.slice(i,i+3),p.slice(j,j+3))
    }
    for(const list of numEdges.values()) for(let k=0;k<list.length;k+=3) emitEdge(list[k+1]!,list[k+2]!)
    for(const [i,j] of strEdges.values()) emitEdge(i,j)
    return p
  }
  return [surface(plan?.flags??[]),surface(plan?.kerbs??[]),surface(plan?.cycleTracks??[]),walls]
}

// Each vertical quad is emitted as b,a,low(a), b,low(a),low(b). Project
// along the street and down from the top, even across a sloping driveway.
export function kerbUV(positions:Float32Array){
  const out=new Float32Array(positions.length/3*2)
  for(let i=0,k=0;i<positions.length;i+=18,k+=12){
    const x=positions[i]!,z=positions[i+2]!,dx=positions[i+3]!-x,dz=positions[i+5]!-z
    const length=Math.hypot(dx,dz)
    if(length===0) continue
    const u=(x*dx+z*dz)/length,v=u+length
    const a=positions[i+4]!-positions[i+7]!,b=positions[i+1]!-positions[i+16]!
    out.set([u,0,v,0,v,a,u,0,v,a,u,b],k)
  }
  return out
}

type SidewalkGrid={minX:number;maxX:number;minZ:number;maxZ:number;cols:number;rows:number;invX:number;invZ:number;offsets:Uint32Array;tris:Uint32Array}
const sidewalkGrids=new WeakMap<ArrayLike<number>,SidewalkGrid|null>()
function getSidewalkGrid(p:ArrayLike<number>):SidewalkGrid|null{
  let cached=sidewalkGrids.get(p)
  if(cached!==undefined) return cached
  if(p.length<270){sidewalkGrids.set(p,null);return null}
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  for(let i=0;i<p.length;i+=3){
    const x=p[i]!,z=p[i+2]!
    if(x<minX) minX=x
    if(x>maxX) maxX=x
    if(z<minZ) minZ=z
    if(z>maxZ) maxZ=z
  }
  const spanX=Math.max(1e-3,maxX-minX),spanZ=Math.max(1e-3,maxZ-minZ)
  const cols=Math.max(1,Math.min(32,Math.ceil(spanX/6)))
  const rows=Math.max(1,Math.min(32,Math.ceil(spanZ/6)))
  const invX=cols/spanX,invZ=rows/spanZ
  const cellCount=cols*rows
  const counts=new Uint32Array(cellCount)
  for(let i=0;i<p.length;i+=9){
    const ax=p[i]!,bx=p[i+3]!,cx=p[i+6]!,az=p[i+2]!,bz=p[i+5]!,cz=p[i+8]!
    const loX=ax<bx?(ax<cx?ax:cx):(bx<cx?bx:cx)
    const hiX=ax>bx?(ax>cx?ax:cx):(bx>cx?bx:cx)
    const loZ=az<bz?(az<cz?az:cz):(bz<cz?bz:cz)
    const hiZ=az>bz?(az>cz?az:cz):(bz>cz?bz:cz)
    const x0=Math.max(0,Math.min(cols-1,Math.floor((loX-minX)*invX)))
    const x1=Math.max(0,Math.min(cols-1,Math.floor((hiX-minX)*invX)))
    const z0=Math.max(0,Math.min(rows-1,Math.floor((loZ-minZ)*invZ)))
    const z1=Math.max(0,Math.min(rows-1,Math.floor((hiZ-minZ)*invZ)))
    for(let gz=z0;gz<=z1;gz++){
      const row=gz*cols
      for(let gx=x0;gx<=x1;gx++) counts[row+gx]=counts[row+gx]!+1
    }
  }
  const offsets=new Uint32Array(cellCount+1)
  for(let k=0;k<cellCount;k++) offsets[k+1]=offsets[k]!+counts[k]!
  const cursor=offsets.slice(0,cellCount)
  const tris=new Uint32Array(offsets[cellCount]!)
  for(let i=0;i<p.length;i+=9){
    const ax=p[i]!,bx=p[i+3]!,cx=p[i+6]!,az=p[i+2]!,bz=p[i+5]!,cz=p[i+8]!
    const loX=ax<bx?(ax<cx?ax:cx):(bx<cx?bx:cx)
    const hiX=ax>bx?(ax>cx?ax:cx):(bx>cx?bx:cx)
    const loZ=az<bz?(az<cz?az:cz):(bz<cz?bz:cz)
    const hiZ=az>bz?(az>cz?az:cz):(bz>cz?bz:cz)
    const x0=Math.max(0,Math.min(cols-1,Math.floor((loX-minX)*invX)))
    const x1=Math.max(0,Math.min(cols-1,Math.floor((hiX-minX)*invX)))
    const z0=Math.max(0,Math.min(rows-1,Math.floor((loZ-minZ)*invZ)))
    const z1=Math.max(0,Math.min(rows-1,Math.floor((hiZ-minZ)*invZ)))
    for(let gz=z0;gz<=z1;gz++){
      const row=gz*cols
      for(let gx=x0;gx<=x1;gx++){
        const slot=row+gx,pos=cursor[slot]!
        cursor[slot]=pos+1
        tris[pos]=i
      }
    }
  }
  cached={minX,maxX,minZ,maxZ,cols,rows,invX,invZ,offsets,tris}
  sidewalkGrids.set(p,cached)
  return cached
}

// Sample the actual triangles, including ramp interpolation and tunnel cuts.
export function sidewalkHeight(layers:ArrayLike<number>[],x:number,z:number,start=0){
  for(let index=start;index<start+3;index++){
    const p=layers[index]
    if(!p||!p.length) continue
    const grid=getSidewalkGrid(p)
    if(grid){
      if(x<grid.minX||x>grid.maxX||z<grid.minZ||z>grid.maxZ) continue
      const gx=Math.max(0,Math.min(grid.cols-1,Math.floor((x-grid.minX)*grid.invX)))
      const gz=Math.max(0,Math.min(grid.rows-1,Math.floor((z-grid.minZ)*grid.invZ)))
      const slot=gz*grid.cols+gx
      const from=grid.offsets[slot]!,to=grid.offsets[slot+1]!
      const tris=grid.tris
      for(let k=from;k<to;k++){
        const i=tris[k]!
        const ax=p[i]!,bx=p[i+3]!,cx=p[i+6]!
        if(x<Math.min(ax,bx,cx)||x>Math.max(ax,bx,cx)) continue
        const az=p[i+2]!,bz=p[i+5]!,cz=p[i+8]!
        if(z<Math.min(az,bz,cz)||z>Math.max(az,bz,cz)) continue
        const det=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
        if(!det) continue
        const b=((x-ax)*(cz-az)-(cx-ax)*(z-az))/det
        const c=((bx-ax)*(z-az)-(x-ax)*(bz-az))/det
        if(b>=-1e-6&&c>=-1e-6&&b+c<=1.000001)
          return p[i+1]!*(1-b-c)+p[i+4]!*b+p[i+7]!*c
      }
      continue
    }
    for(let i=0;i<p.length;i+=9){
      const ax=p[i]!,bx=p[i+3]!,cx=p[i+6]!
      if(x<Math.min(ax,bx,cx)||x>Math.max(ax,bx,cx)) continue
      const az=p[i+2]!,bz=p[i+5]!,cz=p[i+8]!
      if(z<Math.min(az,bz,cz)||z>Math.max(az,bz,cz)) continue
      const det=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
      if(!det) continue
      const b=((x-ax)*(cz-az)-(cx-ax)*(z-az))/det
      const c=((bx-ax)*(z-az)-(x-ax)*(bz-az))/det
      if(b>=-1e-6&&c>=-1e-6&&b+c<=1.000001)
        return p[i+1]!*(1-b-c)+p[i+4]!*b+p[i+7]!*c
    }
  }
}
