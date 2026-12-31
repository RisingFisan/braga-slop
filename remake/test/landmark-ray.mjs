import {Ray,Vector3} from 'three'
import {stoneCoords} from '../dist/granite.js'

// Probe the outward faces as packed for the worker. Origins, directions and
// hit coordinates use the site's local frame (+Z faces the street), in metres
// above the supplied world-space base. A miss returns undefined, distinct
// from Finish.plain. The short form returns just the visible finish ID.
export function landmarkRay({positions,indices,masonry},site,base){
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const p=Float32Array.from(positions)
  const a=new Vector3(),b=new Vector3(),d=new Vector3(),point=new Vector3()
  function hit(u,h,v=4,du=0,dh=0,dv=-1){
    const origin=new Vector3(site.x+u*c-v*s,base+h,site.z+u*s+v*c)
    const direction=new Vector3(du*c-dv*s,dh,du*s+dv*c).normalize()
    const ray=new Ray(origin,direction)
    let nearest=Infinity,result
    for(let i=0;i<indices.length;i+=3){
      const j=indices[i],k=indices[i+1],l=indices[i+2]
      a.fromArray(p,3*j)
      b.fromArray(p,3*k)
      d.fromArray(p,3*l)
      if(!ray.intersectTriangle(a,b,d,true,point)) continue
      const distance=point.distanceTo(origin)
      if(distance>=nearest) continue
      nearest=distance
      const x=point.x-site.x,z=point.z-site.z
      result={x:x*c+z*s,y:point.y-base,z:z*c-x*s,distance,finish:masonry[j],face:{a:j,b:k,c:l}}
    }
    return result
  }
  const finish=(...args)=>hit(...args)?.finish
  finish.hit=hit
  return finish
}

// Inspect the projected coordinates actually uploaded for a packed landmark.
// Measure individual triangle edges to catch jumps between projection planes
// even on a small curved detail far from the map origin.
export function landmarkUVScale(packet,include){
  const {positions:p,indices,masonry}=packet,uv=new Float32Array(p.length)
  stoneCoords(uv,0,packet)
  let edges=0,maxRepeatsPerMetre=0
  for(let i=0;i<indices.length;i+=3){
    const first=indices[i]
    if(!include(masonry[first],p[3*first+1])) continue
    for(let j=0;j<3;j++){
      const a=3*indices[i+j],b=3*indices[i+(j+1)%3]
      const length=Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2])
      const repeats=Math.hypot(uv[a]-uv[b],uv[a+1]-uv[b+1])
      maxRepeatsPerMetre=Math.max(maxRepeatsPerMetre,repeats/length)
      edges++
    }
  }
  return {edges,maxRepeatsPerMetre}
}
