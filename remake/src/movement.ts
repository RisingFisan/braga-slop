import {inside,west,east,north,south} from './district.js'
import {eyeHeight,type Walls} from './walk.js'
import type {InputFrame} from './input.js'
type Point={x:number;z:number}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))

export function movePlayer(p:Point,walking:boolean,altitude:number,yaw:number,dt:number,
  input:InputFrame,covered:boolean,walls:Walls,allows:(next:Point)=>boolean){
  const {forward,right,fast,rise}=input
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
