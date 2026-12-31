import {inside} from './district.js'
import type {Car} from './drive.js'
import type {Point} from './lanes.js'
import {radius,type Walls} from './walk.js'

function local(car:Car,side:number,forward:number){
  const c=Math.cos(car.a),s=Math.sin(car.a)
  return {x:car.x+side*c+forward*s,z:car.z+side*s-forward*c}
}

export function nearestDoor(car:Car,p:Point){
  const side=(p.x-car.x)*Math.cos(car.a)+(p.z-car.z)*Math.sin(car.a)
  return local(car,(side>0?1:-1)*(car.spec.w/2+radius+.32),.35)
}

export function footprint(car:Car){
  const w=car.spec.w/2,l=car.spec.len/2
  const corners=[[-w,l],[w,l],[w,-l],[-w,-l]] as const
  return {rings:[corners.flatMap(([side,forward])=>{
    const {x,z}=local(car,side,forward)
    return [x,z]
  })]}
}

function reachable(walls:Walls,from:Point,to:Point){
  const end=walls.move(from,to.x-from.x,to.z-from.z,false)
  return Math.hypot(end.x-to.x,end.z-to.z)<.00001
}

// Approach either front door on foot. Sweep to the sill so a thin fence
// between the player and the car cannot become a shortcut.
export function canBoard(car:Car,p:Point,walls:Walls){
  if(car.speed!==0||Math.hypot(p.x-car.x,p.z-car.z)>3) return false
  for(const side of [-1,1]){
    // Stop just outside the hull so rounding at oblique angles doesn't
    // trigger the wall sweep's contact margin.
    const door=local(car,side*(car.spec.w/2+radius+.01),.35)
    if(Math.hypot(p.x-door.x,p.z-door.z)<=1.25&&reachable(walls,p,door)) return true
  }
  return false
}

export function exitPoint(car:Car,walls:Walls,available:(p:Point)=>boolean){
  if(car.speed!==0) return
  for(const side of [-1,1]){
    const p=local(car,side*(car.spec.w/2+radius+.32),.35)
    if(inside(p.x,p.z,radius)&&walls.clear(p)&&reachable(walls,car,p)&&available(p)) return p
  }
}
