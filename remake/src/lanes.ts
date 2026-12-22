import type {Walls} from './walk.js'
import type {Road} from './terrain.js'

export interface Point {x:number; z:number}
export interface Lane {
  road:number
  foot:boolean
  from:string
  to:string
  start:Point
  end:Point
  length:number
  heading:number
  speed:number
}
export function along(lane:Lane,t:number):Point {
  return {x:lane.start.x+(lane.end.x-lane.start.x)*t,z:lane.start.z+(lane.end.z-lane.start.z)*t}
}

// Lanes keep the centre-line node identity even when their edges are offset.
// Walking and driving have separate sets of legal exits at the same node.
export class Network {
  lanes:Lane[]=[]
  private exits=new Map<string,Lane[]>()

  constructor(tiles:Iterable<{roads:Road[]}>,walls?:Walls){
    const seen=new Set<string>()
    for(const {roads} of tiles) for(const road of roads){
      const {x,z,u,v,kind,id,activity,edge=0}=road
      const width=road.width-Math.abs(edge)
      if(!activity||activity.flags&(4|32)||activity.info&128) continue
      const {flags,info,lanes,sides,limit}=activity
      const length=Math.hypot(u-x,v-z)
      if(length<.05) continue
      const key=id+':'+[x,z,u,v].join(',')
      if(seen.has(key)) continue
      seen.add(key)
      const add=(foot:boolean,reverse:boolean,offset:number,speed:number)=>{
        const dir=reverse?-1:1
        const dx=(u-x)*dir/length,dz=(v-z)*dir/length
        const a=reverse?{x:u,z:v}:{x,z},b=reverse?{x,z}:{x:u,z:v}
        const node=(p:Point)=>(foot?'p':'c')+p.x+','+p.z
        const shift=(p:Point,by=offset)=>({x:p.x-dz*by,z:p.z+dx*by})
        if(!foot||kind>=6) offset-=dir*edge/2
        // Narrow paths where a mapped façade intrudes into the outer line.
        if(foot&&kind>=6&&walls){
          for(const scale of [1,.75,.5,.25,0]){
            const start=shift(a,offset*scale)
            if(!walls.clear(start)) continue
            const last=walls.move(start,b.x-a.x,b.z-a.z,false)
            const end=shift(b,offset*scale)
            if(Math.hypot(last.x-end.x,last.z-end.z)<.00001){
              offset*=scale
              break
            }
          }
        }
        const lane={road:id,foot,from:node(a),to:node(b),start:shift(a),end:shift(b),
          length,heading:Math.atan2(dx,-dz),speed}
        this.lanes.push(lane)
        let list=this.exits.get(lane.from)
        if(!list) this.exits.set(lane.from,list=[])
        list.push(lane)
      }
      if(kind===6||kind===8||kind===9){
        if(info&32) continue
        const speed=kind===9?.85:1.45
        const offset=Math.min(width*.22,1.25)
        add(true,false,offset,speed)
        add(true,true,offset,speed)
      }else if(kind<=4){
        // An authored pavement supplies both walking lines inside the road footprint.
        if(kind>=2&&(!road.pavement||!(info&32))){
          const walk=road.width/2+(road.pavement?road.pavement/2:.63)
          if(road.pavement||((sides>>2)&3)===1) add(true,false,walk,1.38)
          if(road.pavement||(sides&3)===1) add(true,true,walk,1.38)
        }
        if(width<2.95||info&16) continue
        const oneWay=!!(flags&9)
        // Keep through traffic centred in the outer lane on wide avenues.
        const offset=lanes>=2?width*(.5-.5/lanes):oneWay?0:Math.min(1.76,width*.25)
        const speed=Math.min([16,12,10,7.8,4.5][kind]!,limit>0?limit/3.6:Infinity)
        // On the three-lane temporary layout the outside northbound lane
        // is reserved for buses. Southbound cars keep their own outer lane.
        add(false,false,activity.busLane?0:offset,speed)
        if(!oneWay) add(false,true,offset,speed)
      }
    }
  }

  // Destination links are separate from random through traffic. A blocked
  // approach must never advertise a route through a wall or raised kerb.
  approach({approach,threshold,inside,service}:{approach:Point;threshold:Point;inside:Point;service:Point},walls:Walls){
    const clear=(a:Point,b:Point)=>{
      if(!walls.clear(a)) return false
      const end=walls.move(a,b.x-a.x,b.z-a.z,false)
      return Math.hypot(end.x-b.x,end.z-b.z)<1e-5
    }
    if(!clear(approach,threshold)||!clear(threshold,inside)||!clear(inside,service)) return
    let nearest:Point|undefined,distance=8
    for(const lane of this.lanes){
      if(!lane.foot) continue
      const {start,end,length}=lane
      const t=((approach.x-start.x)*(end.x-start.x)+(approach.z-start.z)*(end.z-start.z))/(length*length)
      const p=along(lane,Math.max(0,Math.min(1,t)))
      const d=Math.hypot(p.x-approach.x,p.z-approach.z)
      if(d<distance&&clear(p,approach)){nearest=p;distance=d}
    }
    if(nearest) return [nearest,approach,threshold,inside,service]
  }

  reverse(lane:Lane){
    return this.exits.get(lane.to)?.find(other=>other.to===lane.from)
  }

  next(lane:Lane,random:()=>number){
    let best:Lane|undefined,score=-Infinity,back:Lane|undefined
    for(const option of this.exits.get(lane.to)??[]){
      if(option.to===lane.from){back=option;continue}
      const cosine=Math.cos(option.heading-lane.heading)
      if(!lane.foot){
        if(cosine<-.42) continue
        // Do not turn into short service stubs that have no legal exit.
        if(option.length<15&&!this.exits.get(option.to)?.some(out=>out.to!==option.from)) continue
      }
      const rank=cosine+(option.road===lane.road?.4:0)+random()*1.8
      if(rank>score){best=option;score=rank}
    }
    return best??(lane.foot?back:undefined)
  }
}
