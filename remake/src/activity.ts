import {Network,along,type Lane,type Point} from './lanes.js'
import type {Walls} from './walk.js'
import {turn} from './chase.js'

export const levels={
  off:{cars:0,people:0},quiet:{cars:6,people:10},
  standard:{cars:12,people:22},busy:{cars:22,people:38},
  stress:{cars:40,people:48}
}
export type Level=keyof typeof levels
export interface Body extends Point {a:number;foot:boolean}
export interface Agent extends Body {
  slot:number
  lane:Lane
  speed:number
  pace:number
  path:Point[]
  waited:number
  stopped:boolean
}
export interface Focus extends Body {flying:boolean}
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
const trim=(lane:Lane)=>Math.min(lane.length*.35,lane.foot?.55:2.6)

// Separating axes for the car hulls. A walking person's clearance is circular.
function extent(body:Body,axis:number){
  if(body.foot) return .32
  const delta=body.a-axis
  return Math.abs(Math.cos(delta))*2.2+Math.abs(Math.sin(delta))*.95
}
export function overlaps(a:Body,b:Body){
  const x=b.x-a.x,z=b.z-a.z
  if(x*x+z*z>24) return false
  if(a.foot&&b.foot) return x*x+z*z<.64**2
  for(const body of [a,b]){
    if(body.foot) continue
    for(const axis of [body.a,body.a+Math.PI/2]){
      if(Math.abs(x*Math.sin(axis)-z*Math.cos(axis))>=extent(a,axis)+extent(b,axis)) return false
    }
  }
  return true
}

function clear(body:Body,walls:Walls){
  if(!walls.clear(body)) return false
  if(body.foot) return true
  const dx=1.38*Math.sin(body.a),dz=-1.38*Math.cos(body.a)
  return walls.clear({x:body.x+dx,z:body.z+dz})&&walls.clear({x:body.x-dx,z:body.z-dz})
}

// An offset lane ends just before the node. Use a short quadratic curve to
// join the next offset lane without jumping laterally at the intersection.
function extend(agent:Agent,network:Network,random:()=>number){
  const lane=agent.lane,next=network.next(lane,random)
  if(!next) return false
  const p=along(lane,1-trim(lane)/lane.length),q=along(next,trim(next)/next.length)
  const midX=(lane.end.x+next.start.x)/2,midZ=(lane.end.z+next.start.z)/2
  for(let i=1;i<=4;i++){
    const t=i/4,s=1-t
    agent.path.push({x:p.x*s*s+2*s*t*midX+q.x*t*t,z:p.z*s*s+2*s*t*midZ+q.z*t*t})
  }
  agent.path.push(along(next,1-trim(next)/next.length))
  agent.lane=next
  return true
}

export class Activity {
  agents:Agent[]=[]
  // Keep the same clearance around the Ria when the driver steps out.
  parked?:Body
  private seed=17
  private random=()=>((this.seed=Math.imul(this.seed,1664525)+1013904223>>>0)/4294967296)
  private network=new Network([])
  private elapsed=0
  private fresh=true
  constructor(public level:Level='standard'){}

  reset(level=this.level){
    this.level=level
    this.agents=[]
    this.seed=17
    this.elapsed=0
    this.fresh=true
  }

  publish(network:Network){
    this.network=network
    this.elapsed=0
  }

  allows(body:Body){
    return !this.agents.some(other=>overlaps(body,other))
  }

  private fill(focus:Focus,foot:boolean,walls:Walls){
    const limit=foot?levels[this.level].people:levels[this.level].cars
    const used=new Set(this.agents.filter(a=>a.foot===foot).map(a=>a.slot))
    if(used.size>=limit) return
    const candidates:{lane:Lane;t:number;point:Point;score:number}[]=[]
    for(const lane of this.network.lanes){
      if(lane.foot!==foot||lane.length<(foot?3:7)) continue
      const count=Math.ceil(lane.length/(foot?11:27))
      for(let i=0;i<count;i++){
        const t=(i+(this.fresh?.36+this.random()*.28:.12+this.random()*.76))/count
        if(t>1-trim(lane)/lane.length) continue
        const point=along(lane,t)
        const d=distance(point,focus)
        if(d>91||d<(this.fresh?(foot?5:14):68)) continue
        if(!foot&&!this.fresh&&
          (point.x-focus.x)*Math.sin(lane.heading)-(point.z-focus.z)*Math.cos(lane.heading)>0) continue
        candidates.push({lane,t,point,score:d*(.72+this.random()*.6)})
      }
    }
    candidates.sort((a,b)=>a.score-b.score)
    const gap=foot?(this.level==='busy'?2.8:4.7):(this.level==='busy'?10:16)
    for(const {lane,t,point} of candidates){
      if(used.size===limit) break
      // Keep space in the pool for the other direction of a blocked road.
      if(!foot&&this.agents.filter(other=>!other.foot&&other.waited>1&&
        other.lane.road===lane.road&&Math.cos(other.a-lane.heading)>.8).length>=2) continue
      if(this.agents.some(other=>distance(point,other)<(other.foot===foot?gap:3.6))) continue
      const body={...point,foot,a:lane.heading}
      if(!clear(body,walls)||(this.parked&&overlaps(body,this.parked))) continue
      if(!foot&&!this.network.next(lane,()=>.5)&&lane.length*(1-t)<20) continue
      let slot=0
      while(used.has(slot)) slot++
      used.add(slot)
      const pace=.8+this.random()*.2
      this.agents.push({...body,slot,lane,speed:lane.speed*pace,pace,waited:0,stopped:false,
        path:[along(lane,1-trim(lane)/lane.length)]})
    }
  }

  private advance(agent:Agent,dt:number,focus:Focus,walls:Walls){
    const {x,z,a,foot}=agent
    let speed=agent.lane.speed*agent.pace
    const target=agent.path[0]
    if(!target) return false
    const desired=Math.atan2(target.x-x,z-target.z)
    const sn=Math.sin(desired),cs=Math.cos(desired)
    const yieldTo=(other:Body)=>{
      const dx=other.x-x,dz=other.z-z
      const ahead=sn*dx-cs*dz
      if(ahead<=0||ahead>(foot?4:24)) return
      const side=Math.abs(cs*dx+sn*dz)
      if(side>extent(other,desired+Math.PI/2)+(foot?.34:1.04)) return
      // At converging approaches let the vehicle already leaving clear
      // the junction. The hull check still prevents physical overlap.
      if(!foot&&!other.foot&&other!==focus&&Math.cos(desired-other.a)<.65){
        const away=dx*Math.sin(other.a)-dz*Math.cos(other.a)
        if(away>0||ahead < -away) return
      }
      const gap=ahead-extent(other,desired)-(foot?.45:3.1)
      speed=Math.min(speed,Math.max(0,gap)*(foot?2:.95))
    }
    if(!focus.flying) yieldTo(focus)
    if(this.parked) yieldTo(this.parked)
    for(const other of this.agents) if(other!==agent) yieldTo(other)
    const accel=foot?3:3.2
    speed=Math.min(speed,agent.speed+accel*dt)
    if(!foot&&Math.cos(a-desired)<.87) speed=Math.min(speed,4)
    const step=Math.min(speed*dt,distance(agent,target))
    const next={x:x+step*Math.sin(desired),z:z-step*Math.cos(desired),a:turn(a,desired,dt),foot}
    if(!clear(next,walls)||(!focus.flying&&overlaps(next,focus))||(this.parked&&overlaps(next,this.parked))||
        this.agents.some(other=>other!==agent&&overlaps(next,other))) return false
    Object.assign(agent,next)
    if(distance(agent,target)<.001){
      agent.path.shift()
      if(!agent.path.length) extend(agent,this.network,this.random)
    }
    agent.speed=speed
    return speed>.03
  }

  update(dt:number,focus:Focus,walking:Walls,driving:Walls){
    if(this.level==='off') return
    this.elapsed-=dt
    if(this.fresh||this.elapsed<=0){
      this.agents=this.agents.filter(agent=>distance(agent,focus)<94&&
        (agent.waited<5||distance(agent,focus)<55))
      this.fill(focus,false,driving)
      this.fill(focus,true,walking)
      this.elapsed=.5
      this.fresh=false
    }
    for(const agent of this.agents){
      const moving=this.advance(agent,dt,focus,agent.foot?walking:driving)
      agent.stopped=!moving
      agent.waited=moving?0:agent.waited+dt
      if(!moving) agent.speed=0
      if(agent.foot&&agent.waited>1.5+agent.pace){
        // A blocked walker can turn back along a legal walking link.
        const back=this.network.reverse(agent.lane)
        if(back){
          agent.lane=back
          agent.path=[along(back,1-trim(back)/back.length)]
          agent.waited=0
        }
      }
    }
  }
}
