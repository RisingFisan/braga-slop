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
        if(!foot||kind>=6) offset-=dir*edge/2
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
        // Only infer a pavement alongside the road when explicitly tagged.
        if(kind>=2){
          if(((sides>>2)&3)===1) add(true,false,road.width/2+.63,1.38)
          if((sides&3)===1) add(true,true,road.width/2+.63,1.38)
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
