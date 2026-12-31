import {clip,grade,type HeightGrid,type Point} from './terrain.js'
import {containsPoint} from '../sites/mallGeometry.mjs'

type Bounds={left:number;top:number;right:number;bottom:number}
type Vertex=[number,number,number]
type CutEdge={x:number;z:number;u:number;v:number;left:number;right:number;top:number;bottom:number}
type CutRing={ring:number[];edges:CutEdge[];left:number;top:number;right:number;bottom:number}

// Cut only the visible surface. Keep the survey, road profiles and the
// street outside the wall intact even where the hillside rises several metres.
export function cutGallery(grid:HeightGrid,positions:number[],indices:number[],ring:number[]){
  const edges=[]
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const x=ring[j]!,z=ring[j+1]!,u=ring[i]!,v=ring[i+1]!
    edges.push({x,z,u,v,left:Math.min(x,u),right:Math.max(x,u),top:Math.min(z,v),bottom:Math.max(z,v)})
  }
  const result:number[]=[]
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]!*3,b=indices[i+1]!*3,c=indices[i+2]!*3
    const tri:Point[]=[a,b,c].map(k=>[positions[k]!,positions[k+2]!])
    const xs=tri.map(p=>p[0]),zs=tri.map(p=>p[1])
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs)
    let pieces=[tri]
    for(const edge of edges){
      if(edge.left>=right||edge.right<=left||edge.top>=bottom||edge.bottom<=top) continue
      const {x,z,u,v}=edge
      const side=(a:number,b:number)=>(a-x)*(v-z)-(b-z)*(u-x)
      pieces=pieces.flatMap(p=>[clip(p,side),clip(p,(a,b)=>-side(a,b))].filter(t=>t.length>=3))
    }
    for(const p of pieces){
      const x=p.reduce((s,q)=>s+q[0],0)/p.length,z=p.reduce((s,q)=>s+q[1],0)/p.length
      if(containsPoint(ring,x,z)) continue
      for(let j=2;j<p.length;j++) for(const [x,z] of [p[0]!,p[j-1]!,p[j]!]) result.push(x,grade(grid,x,z),z)
    }
  }
  return result
}

// A cell needs these cuts only when a ring overlaps its bounds. Checking the
// box also catches a ring that spans a cell without a vertex inside it.
export function ringOverlaps(ring:number[],area:Bounds){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(let i=0;i<ring.length;i+=2){
    const x=ring[i]!,z=ring[i+1]!
    if(x<left) left=x
    if(x>right) right=x
    if(z<top) top=z
    if(z>bottom) bottom=z
  }
  return left<area.right&&right>area.left&&top<area.bottom&&bottom>area.top
}

function prepareRing(ring:number[]):CutRing{
  const edges:CutEdge[]=[]
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const x=ring[j]!,z=ring[j+1]!,u=ring[i]!,v=ring[i+1]!
    edges.push({x,z,u,v,left:Math.min(x,u),right:Math.max(x,u),top:Math.min(z,v),bottom:Math.max(z,v)})
    if(x<left) left=x
    if(x>right) right=x
    if(z<top) top=z
    if(z>bottom) bottom=z
  }
  return {ring,edges,left,top,right,bottom}
}

// Kerb UVs consume pairs of triangles. Split the top and bottom edges
// at identical fractions so every surviving section is still a full quad.
export function cutKerbs(p:ArrayLike<number>,rings:number[][]){
  const out:number[]=[],edges=rings.flatMap(r=>prepareRing(r).edges)
  for(let i=0;i<p.length;i+=18){
    const x=p[i]!,z=p[i+2]!,dx=p[i+3]!-x,dz=p[i+5]!-z
    const stops=[0,1]
    for(const e of edges){
      const a=e.u-e.x,b=e.v-e.z,det=dx*b-dz*a
      if(Math.abs(det)<1e-10) continue
      const t=((e.x-x)*b-(e.z-z)*a)/det,s=((e.x-x)*dz-(e.z-z)*dx)/det
      if(t>0&&t<1&&s>=0&&s<=1) stops.push(t)
    }
    stops.sort((a,b)=>a-b)
    const point=(t:number,lo:number,hi:number)=>[x+t*dx,p[i+lo]!*(1-t)+p[i+hi]!*t,z+t*dz]
    for(let j=1;j<stops.length;j++){
      const a=stops[j-1]!,b=stops[j]!,m=(a+b)/2
      if(b-a<1e-8||rings.some(r=>containsPoint(r,x+m*dx,z+m*dz))) continue
      const left=point(a,1,4),right=point(b,16,7)
      out.push(...left,...point(b,1,4),...right,...left,...right,...point(a,16,7))
    }
  }
  return out
}

function clipVertex(poly:Vertex[],distance:(x:number,z:number)=>number){
  const result:Vertex[]=[]
  if(!poly.length) return result
  let prev=poly[poly.length-1]!,a=distance(prev[0],prev[1])
  for(const p of poly){
    const b=distance(p[0],p[1])
    if(a*b<0){
      const t=a/(a-b)
      result.push([
        prev[0]+t*(p[0]-prev[0]),
        prev[1]+t*(p[1]-prev[1]),
        prev[2]+t*(p[2]-prev[2])
      ])
    }
    if(b>=0) result.push(p)
    prev=p
    a=b
  }
  return result
}

// Cut one or more footprints from a triangle surface while preserving its
// height. Sidewalk flags, kerbs and closure walls are not all on the survey,
// so regrading their new vertices would lower them to the terrain.
export function cutRings(positions:ArrayLike<number>,indices:ArrayLike<number>|undefined,rings:number[][]){
  const prepared=rings.filter(ring=>ring.length>=6).map(prepareRing)
  if(!prepared.length) return Array.from(positions)
  const result:number[]=[]
  const count=indices?indices.length:positions.length/3
  for(let i=0;i<count;i+=3){
    const ai=(indices?indices[i]:i)!,bi=(indices?indices[i+1]:i+1)!,ci=(indices?indices[i+2]:i+2)!
    const a=ai*3,b=bi*3,c=ci*3
    const ax=positions[a]!,ay=positions[a+1]!,az=positions[a+2]!
    const bx=positions[b]!,by=positions[b+1]!,bz=positions[b+2]!
    const cx=positions[c]!,cy=positions[c+1]!,cz=positions[c+2]!
    const left=Math.min(ax,bx,cx),right=Math.max(ax,bx,cx)
    const top=Math.min(az,bz,cz),bottom=Math.max(az,bz,cz)
    let active:CutRing[]|undefined
    for(const ring of prepared){
      if(ring.left>=right||ring.right<=left||ring.top>=bottom||ring.bottom<=top) continue
      ;(active??=[]).push(ring)
    }
    if(!active){
      result.push(ax,ay,az,bx,by,bz,cx,cy,cz)
      continue
    }
    let pieces:Vertex[][]=[[[ax,az,ay],[bx,bz,by],[cx,cz,cy]]]
    for(const ring of active){
      for(const edge of ring.edges){
        if(edge.left>=right||edge.right<=left||edge.top>=bottom||edge.bottom<=top) continue
        const {x,z,u,v}=edge
        const side=(a:number,b:number)=>(a-x)*(v-z)-(b-z)*(u-x)
        pieces=pieces.flatMap(p=>[clipVertex(p,side),clipVertex(p,(a,b)=>-side(a,b))].filter(t=>t.length>=3))
      }
      pieces=pieces.filter(p=>{
        let x=0,z=0
        for(const q of p){x+=q[0];z+=q[1]}
        return !containsPoint(ring.ring,x/p.length,z/p.length)
      })
      if(!pieces.length) break
    }
    for(const p of pieces) for(let j=2;j<p.length;j++){
      for(const q of [p[0]!,p[j-1]!,p[j]!]) result.push(q[0],q[2],q[1])
    }
  }
  return result
}
