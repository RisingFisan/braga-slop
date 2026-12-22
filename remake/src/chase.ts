import type {Walls} from './walk.js'
import {eyeHeight} from './walk.js'

export const reach=3.65
export function turn(current:number,desired:number,dt:number){
  const delta=desired-current
  return current+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-18*dt))
}

// Keep the boom on the sight line. Pull in immediately and ease back out.
export function chase(walls:Walls,floor:(x:number,z:number)=>number,
  p:{x:number;z:number},yaw:number,pitch:number,previous:number,dt:number,range=reach,
  overhead?:(x:number,z:number)=>number){
  const tilt=Math.max(-1.25,Math.min(.48,pitch))
  const dx=-Math.sin(yaw)*Math.cos(tilt),dz=Math.cos(yaw)*Math.cos(tilt)
  const end=walls.move(p,dx*range,dz*range,false)
  const limit=Math.hypot(end.x-p.x,end.z-p.z)/Math.cos(tilt)
  const distance=Math.min(limit,range,previous+(range-previous)*(1-Math.exp(-8*dt)))
  const visible=distance>.85
  const x=p.x+dx*distance,z=p.z+dz*distance
  const ground=floor(p.x,p.z)
  const pivot=1.19+.51*Math.max(0,1-distance/2)
  let y=Math.max(floor(x,z)+.38,ground+pivot-Math.sin(tilt)*distance)
  // Either end of the boom can be under the lintel during a crossing.
  if(overhead) y=Math.min(y,overhead(p.x,p.z),overhead(x,z))
  return visible?{x,y,z,distance,visible,pitch:Math.atan2(ground+pivot-y,distance*Math.cos(tilt))}
    :{x:p.x,y:ground+eyeHeight,z:p.z,distance,visible,pitch:tilt}
}
