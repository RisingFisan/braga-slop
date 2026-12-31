import type {Ride} from './actor.js'
import {inside,west,east,north,south} from './district.js'
import {tracksAt} from './lanes.js'
import {stairHeading} from './stairWalking.js'
import {eyeHeight,type Walls} from './walk.js'
import type {InputFrame} from './input.js'
type Point={x:number;z:number}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))

export function movePlayer(p:Point,walking:boolean,altitude:number,yaw:number,dt:number,
  input:InputFrame,covered:boolean,walls:Walls,allows:(next:Point)=>boolean){
  const {forward,right,fast,rise}=input
  if(walking&&covered&&forward>0&&right===0&&!input.turn) yaw=stairHeading(p,yaw)
  const speed=walking?(fast?5.4:1.75):(fast?42:13)
  const step=dt*speed/Math.max(1,Math.hypot(forward,right))
  const x=clamp(p.x+step*(Math.sin(yaw)*forward+Math.cos(yaw)*right),west,east-.01)
  const z=clamp(p.z+step*(-Math.cos(yaw)*forward+Math.sin(yaw)*right),north,south-.01)
  if(!walking){
    p.x=x
    p.z=z
    return clamp(altitude+dt*speed*rise,eyeHeight,80)
  }
  if(covered&&(x!==p.x||z!==p.z)){
    const next=walls.move(p,x-p.x,z-p.z)
    if(inside(next.x,next.z)&&allows(next)){p.x=next.x;p.z=next.z}
  }
  return altitude
}

export function trackAt(lines:number[],p:Point){
  if(lines.length>=100){
    const bucket=tracksAt(lines,p.x,p.z)
    if(!bucket) return false
    for(let k=0;k<bucket.length;k++){
      const i=bucket[k]!
      const x=lines[i]!,z=lines[i+1]!,dx=lines[i+2]!-x,dz=lines[i+3]!-z
      const t=clamp(((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz),0,1)
      if(Math.hypot(p.x-x-t*dx,p.z-z-t*dz)<=lines[i+4]!/2) return true
    }
    return false
  }
  for(let i=0;i<lines.length;i+=5){
    const x=lines[i]!,z=lines[i+1]!,dx=lines[i+2]!-x,dz=lines[i+3]!-z
    const t=clamp(((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz),0,1)
    if(Math.hypot(p.x-x-t*dx,p.z-z-t*dz)<=lines[i+4]!/2) return true
  }
  return false
}
export function rideFits(p:Point,a:number,ride:Ride,walls:Walls,allows:(q:Point)=>boolean){
  return [-ride.rear,0,ride.front].every(d=>{
    const q={x:p.x+d*Math.sin(a),z:p.z-d*Math.cos(a)}
    return inside(q.x,q.z)&&walls.clear(q)&&allows(q)
  })
}
export function moveRide(ride:Ride,p:Point,heading:number,dt:number,input:InputFrame,
  covered:boolean,walls:Walls,allows:(q:Point)=>boolean){
  const state=ride.dynamics(input,dt)
  const limit=ride.kind==='bicycle'?9:6.94
  state.speed=Math.min(state.speed,limit)
  const distance=dt*state.speed
  const steps=Math.max(1,Math.ceil(Math.abs(distance)/.15))
  for(let i=0;i<steps;i++){
    const a=state.a+state.slide
    const q={x:p.x+Math.sin(a)*distance/steps,z:p.z-Math.cos(a)*distance/steps}
    if(!covered||!rideFits(q,state.a,ride,walls,allows)){
      state.a=heading
      state.speed=0
      state.braking=true
      break
    }
    p.x=q.x
    p.z=q.z
  }
  return state
}
