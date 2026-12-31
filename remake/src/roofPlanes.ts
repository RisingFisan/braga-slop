import {Vector2} from 'three'

// All clipping happens in the horizontal X,Z plane. A plane stores the
// affine height x*X + z*Z + c above the eave, before applying a pitch.
export type Plane={x:number;z:number;c:number}
export type Panel={points:Vector2[];plane:Plane}
export const at=(f:Plane,p:Vector2)=>f.x*p.x+f.z*p.y+f.c
const epsilon=1e-8

// Split a convex polygon by a height comparison. Both sides use exactly
// the same intersection. Coincident panels belong to the first side only.
export function split(points:Vector2[],a:Plane,b:Plane):[Vector2[],Vector2[]]{
  const x=a.x-b.x,z=a.z-b.z,c=a.c-b.c
  let low=false,high=false
  for(const p of points){
    const h=x*p.x+z*p.y+c
    if(h < -epsilon) low=true
    if(h > epsilon) high=true
  }
  if(!high) return [points,[]]
  if(!low) return [[],points]
  const below:Vector2[]=[],above:Vector2[]=[]
  let p=points[points.length-1]!,s=x*p.x+z*p.y+c
  for(const q of points){
    const t=x*q.x+z*q.y+c
    if((s < -epsilon&&t > epsilon)||(s > epsilon&&t < -epsilon)){
      const m=p.clone().lerp(q,s/(s-t))
      below.push(m)
      above.push(m)
    }
    if(t<=epsilon) below.push(q)
    if(t>=-epsilon) above.push(q)
    p=q
    s=t
  }
  return [below,above]
}

// A finite eave contributes the maximum of four planes. In coordinates
// along and normal to the edge, these measure the distance beyond either
// endpoint and the distance to either side. An infinite line alone would
// cut a zero-height trench right through the opposite wing of a U.
function eave(a:Vector2,b:Vector2):Plane[]{
  const length=a.distanceTo(b),u=(b.x-a.x)/length,v=(b.y-a.y)/length
  const d=u*a.y-v*a.x
  return [
    {x:v,z:-u,c:d},{x:-v,z:u,c:-d},
    {x:-u,z:-v,c:u*a.x+v*a.y},{x:u,z:v,c:-u*b.x-v*b.y}
  ]
}

// Subdivide only the part where this eave is closer than the current
// panel. Discard provisional cuts if that intersection turns out empty.
function lower(panel:Panel,planes:Plane[],out:Panel[]){
  let points=panel.points
  for(const f of planes){
    const x=f.x-panel.plane.x,z=f.z-panel.plane.z,c=f.c-panel.plane.c
    let closer=false
    for(const p of points) if(x*p.x+z*p.y+c < -epsilon){closer=true;break}
    if(!closer){
      out.push(panel)
      return
    }
  }
  const start=out.length
  for(const f of planes){
    const [keep,cut]=split(points,panel.plane,f)
    if(!cut.length){
      out.length=start
      out.push(panel)
      return
    }
    if(keep.length) out.push({points:keep,plane:panel.plane})
    points=cut
  }
  for(const plane of planes){
    let part=points
    for(const f of planes){
      if(f===plane) continue
      part=split(part,f,plane)[0]
      if(!part.length) break
    }
    if(part.length) out.push({points:part,plane})
  }
}

// Merge adjacent clockwise triangles as long as both end turns of the
// removed diagonal stay convex. No new points or boundary changes.
function join(cells:Vector2[][]){
  const turn=(a:Vector2,b:Vector2,c:Vector2)=>(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)
  for(let i=cells.length-1;i>0;i--){
    const p=cells[i]!,n=p.length
    next: for(let j=i-1;j>=0;j--){
      const q=cells[j]!,m=q.length
      for(let k=0;k<n;k++){
        const a=p[k]!,b=p[(k+1)%n]!,l=q.indexOf(b)
        if(l<0||q[(l+1)%m]!==a) continue
        if(turn(p[(k+n-1)%n]!,a,q[(l+2)%m]!)>epsilon||
            turn(q[(l+m-1)%m]!,b,p[(k+2)%n]!)>epsilon) continue next
        cells[j]=[...q.slice(0,l+1),...Array.from({length:n-2},(_,s)=>p[(k+s+2)%n]!),...q.slice(l+1)]
        cells.splice(i,1)
        break next
      }
    }
  }
}

// Lower envelope of distances to ALL perimeter segments, courtyard walls
// included. The initial convex cells already exclude the voids. Each cut
// only partitions one of those cells, so no ridge can bridge a recess.
export function hips(loops:Vector2[][],cells:Vector2[][]){
  const ceiling={x:0,z:0,c:Infinity}
  const panels:Panel[]=[],edges:{planes:Plane[];distance:number}[]=[],supports:Plane[]=[]
  join(cells)
  for(const loop of loops){
    for(let i=0;i<loop.length;i++){
      const a=loop[i]!,b=loop[(i+1)%loop.length]!
      if(a.equals(b)) continue
      const planes=eave(a,b),normal=planes[0]!
      // On the convex hull the inward plane suffices. A perpendicular
      // leaving its segment must first cross another boundary.
      if(loop===loops[0]&&loop.every(p=>at(normal,p)>=-epsilon)){
        if(!supports.some(f=>Math.abs(f.x-normal.x)+Math.abs(f.z-normal.z)+Math.abs(f.c-normal.c)<epsilon))
          supports.push(normal)
      }else edges.push({planes,distance:0})
    }
  }
  let current:Panel[]=[],next:Panel[]=[]
  for(const points of cells){
    const centre=new Vector2()
    for(const p of points) centre.add(p)
    centre.divideScalar(points.length)
    for(const edge of edges){
      const f=edge.planes
      edge.distance=Math.max(at(f[0]!,centre),at(f[1]!,centre),at(f[2]!,centre),at(f[3]!,centre))
    }
    edges.sort((a,b)=>a.distance-b.distance)
    for(const plane of supports){
      let part=points
      for(const f of supports){
        if(f===plane) continue
        part=split(part,plane,f)[0]
        if(!part.length) break
      }
      if(part.length) current.push({points:part,plane})
    }
    if(!supports.length) current.push({points,plane:ceiling})
    for(const {planes} of edges){
      for(const panel of current) lower(panel,planes,next)
      const previous=current
      current=next
      next=previous
      next.length=0
    }
    panels.push(...current)
    current.length=0
  }
  let peak=0
  for(const {points,plane} of panels) for(const p of points) peak=Math.max(peak,at(plane,p))
  return {panels,peak}
}
