import {roadAccess,DRIVE} from '../dist/world/access.js'

// Each overview row supplies its coordinates. Store just endpoint IDs and
// permissions. Only shared endpoints connect, never geometric intersections.
export function routeIndex(sources,ground){
  const nodes=new Map(),edges=new Uint32Array(2*sources.length)
  function node(x,z,height){
    const deck=height!=null&&Math.abs(height-ground(x,z))>.55?Math.round(height*2):'ground'
    const key=x+','+z+','+deck
    if(!nodes.has(key)) nodes.set(key,nodes.size)
    return nodes.get(key)
  }
  for(const [i,r] of sources.entries()){
    const access=r.bore?DRIVE:roadAccess(r)
    if(!access) continue
    const profile=r.deck?.profile
    edges[i*2]=node(r.x,r.z,profile?.[0][1])*8+access
    edges[i*2+1]=node(r.u,r.v,profile?.at(-1)[1])
  }
  return {nodes:nodes.size,edges:Buffer.from(edges.buffer).toString('base64')}
}
