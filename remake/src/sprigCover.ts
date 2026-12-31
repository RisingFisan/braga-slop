import {Box3,Vector3} from 'three'
import {Finish} from '../sites/finishes.mjs'

// Keep the base of each spray tucked into its parent, with a slight upward
// curl. Both the worker's overlap test and the draw use this exact frame.
export const offset=.24
export function sprigFrame(){
  const across=new Vector3(),axis=new Vector3(),out=new Vector3()
  function orient(x:number,y:number,z:number,nx:number,ny:number,nz:number){
    const a=x*71.43+y*358.12+z*13.79
    axis.set(nx+.57*Math.cos(2.31*a),ny+.61+.22*Math.sin(1.43*a),nz+.57*Math.sin(2.31*a)).normalize()
    across.set(Math.sin(a),.73*Math.cos(3*a),Math.cos(a))
    out.crossVectors(across,axis)
    if(out.lengthSq()<.001) out.crossVectors(across.set(1,0,0),axis)
    if(out.lengthSq()<.001) out.crossVectors(across.set(0,0,1),axis)
    out.normalize()
    across.crossVectors(axis,out)
  }
  return {orient,across,axis,out}
}

export const binKey=(x:number,z:number,width:number)=>Math.floor(x/width)*65536+Math.floor(z/width)

// Trees and clipped shrubs emit each lobe as a contiguous, indexed shell.
// Ignore unsupported topology and open sheets such as willow streamers.
// Paired, oppositely wound edges prevent an open fan becoming an occluder.
export function crownCover(p:Float32Array,f:Uint16Array|Uint32Array,tags:Uint8Array){
  type Lobe={first:number;end:number;box:Box3;planes?:Float64Array}
  const bins=new Map<number,Lobe[]>()
  const width=2,max=64,edges=new Uint32Array(max*max)
  const a=new Vector3(),b=new Vector3(),c=new Vector3()
  // Skip plane construction entirely for isolated shrubs. Dense groves
  // reuse each packed plane set across many overlapping branches.
  function facePlanes({first,end}:Lobe){
    const data=new Float64Array(4*(end-first)/3)
    for(let i=first,j=0;i<end;i+=3,j+=4){
      a.fromArray(p,3*f[i]!)
      b.fromArray(p,3*f[i+1]!).sub(a)
      c.fromArray(p,3*f[i+2]!).sub(a)
      b.cross(c).normalize().toArray(data,j)
      data[j+3]=-b.dot(a)
    }
    return data
  }
  for(let i=0;i<f.length;){
    if(tags[f[i]!]!==Finish.foliage){i+=3;continue}
    const first=i
    let lo=Math.min(f[i]!,f[i+1]!,f[i+2]!),hi=Math.max(f[i]!,f[i+1]!,f[i+2]!)
    i+=3
    while(i<f.length&&tags[f[i]!]===Finish.foliage){
      const u=Math.min(f[i]!,f[i+1]!,f[i+2]!),v=Math.max(f[i]!,f[i+1]!,f[i+2]!)
      if(u>hi||v<lo) break
      lo=Math.min(lo,u);hi=Math.max(hi,v)
      i+=3
    }
    if(hi-lo>=max||hi-lo<3||i-first!==6*(hi-lo-1)) continue
    let closed=true
    for(let j=first;j<i;j++){
      const u=f[j]!-lo,v=f[j%3===2?j-2:j+1]!-lo
      if(edges[u*max+v]===i){closed=false;break}
      edges[u*max+v]=i
    }
    for(let j=first;closed&&j<i;j++){
      const u=f[j]!-lo,v=f[j%3===2?j-2:j+1]!-lo
      closed=edges[v*max+u]===i
    }
    if(!closed) continue
    const box=new Box3()
    for(let j=lo;j<=hi;j++) box.expandByPoint(a.fromArray(p,3*j))
    const lobe={first,end:i,box}
    for(let x=Math.floor(box.min.x/width);x<=Math.floor(box.max.x/width);x++)
      for(let z=Math.floor(box.min.z/width);z<=Math.floor(box.max.z/width);z++){
        const key=binKey(x*width,z*width,width)
        const bin=bins.get(key)
        if(bin) bin.push(lobe)
        else bins.set(key,[lobe])
      }
  }
  const {orient,axis,across}=sprigFrame()
  const root=new Vector3(),centre=new Vector3(),n=new Vector3()
  return function buried(face:number,x:number,y:number,z:number,normal:Vector3,size:number){
    const bin=bins.get(binKey(x,z,width))
    if(!bin) return false
    root.set(x,y,z)
    let oriented=false
    next:for(const lobe of bin){
      if((face>=lobe.first&&face<lobe.end)||!lobe.box.containsPoint(root)) continue
      if(!oriented){
        orient(x,y,z,normal.x,normal.y,normal.z)
        centre.copy(root).addScaledVector(axis,offset*size)
        oriented=true
      }
      // Maximum distance over all four corners. Requiring every plane
      // leaves protruding tips intact, even on slightly concave lobes.
      const planes=lobe.planes??=facePlanes(lobe)
      for(let i=0;i<planes.length;i+=4){
        n.fromArray(planes,i)
        const extent=.5*size*(Math.abs(n.dot(axis))+Math.abs(n.dot(across)))
        if(!(n.dot(centre)+planes[i+3]!+extent<-.004)) continue next
      }
      return true
    }
    return false
  }
}
