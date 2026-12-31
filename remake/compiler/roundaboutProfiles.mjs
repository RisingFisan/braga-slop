import {world} from '../dist/world.js'

// Join directed ways before cell clipping. Keep one render profile per
// source segment so routing, edits and finish runs retain their identities.
export function roundaboutProfiles(roads){
  const starts=new Map(),profiles=new Map()
  for(const road of roads) if(road.flags&8) starts.set(String(road.p.slice(0,2)),road)
  for(const first of starts.values()){
    const points=[]
    let road=first
    while(road&&starts.delete(String(road.p.slice(0,2)))){
      const {p,index,width}=road
      profiles.set(index,new Map())
      for(let i=2;i<p.length;i+=2) points.push({x:p[i-2],z:p[i-1],w:width/2,index,i})
      const end=String(p.slice(-2))
      road=end===String(first.p.slice(0,2))?first:starts.get(end)
      if(road===first) break
    }
    if(road!==first||points.length<3) continue
    const at=i=>points[(i+points.length)%points.length]
    const middle=vs=>(Math.min(...vs)+Math.max(...vs))/2
    let x=middle(points.map(p=>p.x)),z=middle(points.map(p=>p.z))
    const distances=points.map(p=>Math.hypot(p.x-x,p.z-z))
    let radius=distances.reduce((a,b)=>a+b)/points.length
    const site=world.minhoRoundabout
    const minho=points.some(p=>p.x===site.ringStarts[0][0]&&p.z===site.ringStarts[0][1])
    if(minho) ({x,z,radius}=site)
    const circular=minho||distances.every(d=>Math.abs(d-radius)<Math.max(.45,radius*.035))
    const n=points.length
    const angle=p=>Math.atan2(p.z-z,p.x-x)
    const rows=[]
    let length=0
    for(let i=0;i<n;i++){
      const b=at(i),c=at(i+1),dx=c.x-b.x,dz=c.z-b.z
      const delta=angle(c)-angle(b),turn=Math.atan2(Math.sin(delta),Math.cos(delta))
      const span=Math.hypot(dx,dz)
      const count=Math.max(2,Math.ceil(span/.65),circular?Math.ceil(Math.abs(turn)/.055):0)
      const row=[]
      for(let j=0;j<count;j++){
        const t=j/count,theta=angle(b)+t*turn
        row.push({x:b.x+t*dx,z:b.z+t*dz,w:b.w,theta,d:length+t*span})
      }
      length+=span
      rows.push(row)
    }
    // Smooth by metres along the loop, independent of how each mapper
    // split the roadway. Integrate over short panels using their midpoints.
    const samples=rows.flat()
    const panels=samples.map((p,i)=>{
      const q=samples[(i+1)%samples.length],ds=(q.d||length)-p.d
      return {x:(p.x+q.x)/2,z:(p.z+q.z)/2,w:p.w,d:p.d+ds/2,ds}
    })
    const sigma=Math.max(...points.map(p=>p.w))
    function section(p){
      let sum=0,cx=0,cz=0,half=0,dx=0,dz=0
      for(const q of panels){
        const delta=q.d-p.d,t=delta-length*Math.round(delta/length)
        if(Math.abs(t)>4*sigma) continue
        const weight=q.ds*Math.exp(-.5*(t/sigma)**2)
        sum+=weight
        half+=weight*q.w
        cx+=weight*q.x
        cz+=weight*q.z
        dx+=weight*t*(q.x-p.x)
        dz+=weight*t*(q.z-p.z)
      }
      if(circular){
        const u=Math.cos(p.theta),v=Math.sin(p.theta)
        return [x+radius*u,z+radius*v,u,v,minho?radius-site.kerbRadius:half/sum]
      }
      const len=Math.hypot(dx,dz)
      return [cx/sum,cz/sum,-dz/len,dx/len,half/sum]
    }
    const sections=rows.map(row=>row.map(section))
    sections.forEach((row,i)=>{
      row.push(sections[(i+1)%n][0])
      profiles.get(at(i).index).set(at(i).i,row)
    })
  }
  return profiles
}
