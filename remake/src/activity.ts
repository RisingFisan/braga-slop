import {Network,along,type Lane,type Point} from './lanes.js'
import type {Walls} from './walk.js'
import {turn} from './chase.js'

export const levels={
  off:{cars:0,people:0,riders:0},quiet:{cars:6,people:10,riders:2},
  standard:{cars:12,people:22,riders:5},busy:{cars:22,people:38,riders:8},
  stress:{cars:40,people:48,riders:12}
}
export type Level=keyof typeof levels
export interface Body extends Point {a:number;foot:boolean;rider?:'bicycle'|'scooter'}
export interface Agent extends Body {
  visit?:Point[]
  approach?:Point
  retreat?:Point
  sidestep?:Point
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
const trim=(lane:Lane)=>Math.min(lane.length*.35,lane.foot?.55:lane.cycle?1:2.6)

// Separating axes for the car hulls. A walking person's clearance is circular.
function extent(body:Body,axis:number){
  if(body.foot) return .32
  const delta=body.a-axis
  if(body.rider) return Math.abs(Math.cos(delta))*(body.rider==='bicycle'?.91:.64)+Math.abs(Math.sin(delta))*.34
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
  const reach=body.rider?.55:1.38
  const dx=reach*Math.sin(body.a),dz=-reach*Math.cos(body.a)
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
  private cafe?:Point[]
  private visitor?:Agent
  private visited=false

  // Divert one passing customer along the same checked link as the courier.
  // Rejoin the original lane at exactly the point where they left it.
  cafeAccess(path?:Point[]){
    if(this.visitor&&this.cafe&&(!path||path.some((p,i)=>distance(p,this.cafe![i]!)>.001))){
      this.agents=this.agents.filter(a=>a!==this.visitor)
      this.visitor=undefined
    }
    this.cafe=path
    if(!path) this.visited=false
  }

  private visitCafe(focus:Focus,walls:Walls){
    if(!this.cafe||this.visited||this.visitor) return
    const start=this.cafe[0]!
    if(distance(focus,start)<16) return
    for(const a of this.agents){
      if(!a.foot||a.sidestep||distance(a,start)>2.5) continue
      const end=walls.move(a,start.x-a.x,start.z-a.z,false)
      if(distance(start,end)>.001) continue
      a.visit=[...this.cafe,...this.cafe.slice(0,-1).reverse(),{x:a.x,z:a.z}]
      this.visitor=a
      this.visited=true
      break
    }
  }
  private seed=17
  private random=()=>((this.seed=Math.imul(this.seed,1664525)+1013904223>>>0)/4294967296)
  private network=new Network([])
  private elapsed=0
  private fresh=true
  private cycles:Network
  constructor(public level:Level='standard',tracks:number[]=[]){
    this.cycles=Network.cycles(tracks)
  }

  reset(level=this.level){
    this.visitor=undefined
    this.visited=false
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

  private fill(focus:Focus,foot:boolean,walls:Walls,cycling=false){
    const network=cycling?this.cycles:this.network
    const limits=levels[this.level]
    const limit=cycling?limits.riders:foot?limits.people:limits.cars
    const samePool=(a:Agent)=>a.foot===foot&&!!a.rider===cycling
    const used=new Set(this.agents.filter(samePool).map(a=>a.slot))
    if(used.size>=limit) return
    const candidates:{lane:Lane;t:number;point:Point;score:number}[]=[]
    for(const lane of network.lanes){
      if(lane.foot!==foot||lane.length<(cycling?4:foot?3:7)) continue
      const count=Math.ceil(lane.length/(cycling?18:foot?11:27))
      for(let i=0;i<count;i++){
        const t=(i+(this.fresh?.36+this.random()*.28:.12+this.random()*.76))/count
        if(t>1-trim(lane)/lane.length) continue
        const point=along(lane,t)
        const d=distance(point,focus)
        if(d>91||d<(this.fresh?(foot?5:14):cycling?42:68)) continue
        if(!foot&&!this.fresh&&
          (point.x-focus.x)*Math.sin(lane.heading)-(point.z-focus.z)*Math.cos(lane.heading)>0) continue
        candidates.push({lane,t,point,score:d*(.72+this.random()*.6)})
      }
    }
    candidates.sort((a,b)=>a.score-b.score)
    const gap=cycling?8:foot?(this.level==='busy'?2.8:4.7):(this.level==='busy'?10:16)
    for(const {lane,t,point} of candidates){
      if(used.size===limit) break
      // Keep space in the pool for the other direction of a blocked road.
      if(!foot&&!cycling&&this.agents.filter(other=>!other.foot&&!other.rider&&other.waited>1&&
        other.lane.road===lane.road&&Math.cos(other.a-lane.heading)>.8).length>=2) continue
      if(this.agents.some(other=>distance(point,other)<(samePool(other)?gap:cycling?1.8:3.6))) continue
      let slot=0
      while(used.has(slot)) slot++
      const body:Body={...point,foot,a:lane.heading}
      if(cycling) body.rider=slot%2?'scooter':'bicycle'
      if((cycling&&!this.allows(body))||!clear(body,walls)||(this.parked&&overlaps(body,this.parked))) continue
      if(!foot&&!network.next(lane,()=>.5)&&lane.length*(1-t)<20) continue
      used.add(slot)
      const pace=(body.rider==='scooter'?.94:.8)+this.random()*.2
      this.agents.push({...body,slot,lane,speed:lane.speed*pace,pace,waited:0,stopped:false,
        path:[along(lane,1-trim(lane)/lane.length)]})
    }
  }

  // Two walking lines can converge on the same narrow corner. Yielding
  // forever (or both reversing) leaves the carriageway obstructed. Try
  // passing on the right, but only with a clear walk back to the route.
  private passWalker(agent:Agent,walls:Walls,focus:Focus){
    const target=agent.path[0]
    if(!target||agent.sidestep) return
    const {x,z}=agent
    // A pedestrian caught at the nose of a turning car needs space
    // to turn along the pavement without repeatedly crossing the bonnet.
    if(agent.lane.pavement&&!focus.foot&&!focus.flying&&distance(agent,focus)<3.35){
      const dx=x-focus.x,dz=z-focus.z,d=Math.hypot(dx,dz)
      const q={x:x+dx/d,z:z+dz/d}
      const body={...q,foot:true,a:0}
      if(distance(walls.move(agent,q.x-x,q.z-z,false),q)<.001&&
        distance(walls.move(q,target.x-q.x,target.z-q.z,false),target)<.001&&
        (!this.parked||!overlaps(body,this.parked))&&this.allows(body)){
        agent.sidestep=q
        agent.waited=0
        return
      }
    }
    for(const other of this.agents){
      if(other===agent||!other.foot||!other.stopped) continue
      const d=distance(agent,other),dx=other.x-x,dz=other.z-z
      if(d<.63||d>1.05||dx*(target.x-x)+dz*(target.z-z)<=0) continue
      for(const side of [1,-1]){
        const q={x:x-side*dz/d*.88-dx*.12,z:z+side*dx/d*.88-dz*.12}
        if(distance(walls.move(agent,q.x-x,q.z-z,false),q)>.001||
           distance(walls.move(q,target.x-q.x,target.z-q.z,false),target)>.001) continue
        const body={...q,foot:true,a:0}
        if(!focus.flying&&overlaps(body,focus)||this.parked&&overlaps(body,this.parked)||!this.allows(body)) continue
        agent.sidestep=q
        agent.waited=0
        return
      }
    }
  }

  private advance(agent:Agent,dt:number,focus:Focus,walls:Walls){
    const {x,z,a,foot,rider}=agent
    let speed=agent.lane.speed*agent.pace
    const path=agent.visit??agent.path
    // Remember two recent points on a walk. A junction can lead onto a
    // single-sided pavement with no reverse link in the streamed network.
    if(foot&&!agent.visit&&(!agent.approach||distance(agent,agent.approach)>1.65)){
      agent.retreat=agent.approach
      agent.approach={x,z}
    }
    const target=agent.sidestep??path[0]
    if(!target) return false
    const desired=Math.atan2(target.x-x,z-target.z)
    const sn=Math.sin(desired),cs=Math.cos(desired)
    const yieldTo=(other:Body)=>{
      const dx=other.x-x,dz=other.z-z
      const ahead=sn*dx-cs*dz
      if(ahead<=0||ahead>(foot?4:24)) return
      const side=Math.abs(cs*dx+sn*dz)
      if(side>extent(other,desired+Math.PI/2)+(foot?.34:rider?.4:1.04)) return
      // At converging approaches let the vehicle already leaving clear
      // the junction. The hull check still prevents physical overlap.
      if(!foot&&!other.foot&&other!==focus&&Math.cos(desired-other.a)<.65){
        const away=dx*Math.sin(other.a)-dz*Math.cos(other.a)
        if(away>0||ahead < -away) return
      }
      const gap=ahead-extent(other,desired)-(foot?.45:rider?1.2:3.1)
      speed=Math.min(speed,Math.max(0,gap)*(foot?2:.95))
    }
    if(!focus.flying) yieldTo(focus)
    if(this.parked) yieldTo(this.parked)
    for(const other of this.agents) if(other!==agent) yieldTo(other)
    const accel=foot?3:3.2
    speed=Math.min(speed,agent.speed+accel*dt)
    if(!foot&&Math.cos(a-desired)<.87) speed=Math.min(speed,4)
    const step=Math.min(speed*dt,distance(agent,target))
    const next={x:x+step*Math.sin(desired),z:z-step*Math.cos(desired),a:turn(a,desired,dt),foot,rider}
    if(!clear(next,walls)||(!focus.flying&&overlaps(next,focus))||(this.parked&&overlaps(next,this.parked))||
        this.agents.some(other=>other!==agent&&overlaps(next,other))) return false
    Object.assign(agent,next)
    if(distance(agent,target)<.001){
      if(agent.sidestep) agent.sidestep=undefined
      else path.shift()
      if(!path.length){
        if(agent.visit){agent.visit=undefined;this.visitor=undefined}
        else extend(agent,rider?this.cycles:this.network,this.random)
      }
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
      if(this.visitor&&!this.agents.includes(this.visitor)) this.visitor=undefined
      this.fill(focus,false,driving)
      this.fill(focus,true,walking)
      this.fill(focus,false,walking,true)
      this.elapsed=.5
      this.fresh=false
    }
    this.visitCafe(focus,walking)
    for(const agent of this.agents){
      const moving=this.advance(agent,dt,focus,agent.foot||agent.rider?walking:driving)
      agent.stopped=!moving
      agent.waited=moving?0:agent.waited+dt
      if(!moving) agent.speed=0
      if(agent.foot&&!agent.visit&&agent.waited>.8) this.passWalker(agent,walking,focus)
      if((agent.foot||agent.rider)&&!agent.visit&&agent.waited>1.5+agent.pace){
        agent.sidestep=undefined
        // Turn back on the same kind of link if the way stays blocked.
        const back=(agent.rider?this.cycles:this.network).reverse(agent.lane)
        if(back){
          agent.lane=back
          agent.path=[along(back,1-trim(back)/back.length)]
          agent.waited=0
        }else if(agent.foot&&agent.retreat&&agent.path.length){
          // Make room for a vehicle by retracing a short, clear approach.
          // Keep the original target and use normal collision on every step.
          const q=agent.retreat
          const end=walking.move(agent,q.x-agent.x,q.z-agent.z,false)
          if(distance(q,end)<.001){
            agent.path.unshift(q)
            agent.approach=agent.retreat=undefined
            agent.waited=0
          }
        }
      }
    }
  }
}
