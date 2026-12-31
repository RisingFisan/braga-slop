import {centralDepth} from './centralTunnel.js'
import {radius,type Walls} from './walk.js'
import {DRIVE,REVERSE,streetAccess} from './world/access.js'
import type {Road} from './terrain.js'

export interface Point {x:number; z:number}
export interface Lane {
  road:number
  foot:boolean
  pavement?:boolean
  cycle?:boolean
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

function clear(walls:Walls,a:Point,b:Point){
  if(!walls.clear(a)) return false
  const end=walls.move(a,b.x-a.x,b.z-a.z,false)
  return Math.hypot(end.x-b.x,end.z-b.z)<1e-5
}

// Match the four straight steps of the quadratic turn in Activity.extend.
// The curve can cut a corner even when the two offset endpoints have a clear link.
const footTrim=(lane:Lane)=>Math.min(lane.length*.35,.55)/lane.length
const footEnd=(lane:Lane)=>along(lane,1-footTrim(lane))
function clearTurn(walls:Walls,lane:Lane,next:Lane){
  const p=footEnd(lane),q=along(next,footTrim(next))
  const midX=(lane.end.x+next.start.x)/2,midZ=(lane.end.z+next.start.z)/2
  let a=p
  for(let i=1;i<=4;i++){
    const t=i/4,s=1-t
    const b={x:p.x*s*s+2*s*t*midX+q.x*t*t,z:p.z*s*s+2*s*t*midZ+q.z*t*t}
    if(!clear(walls,a,b)) return false
    a=b
  }
  return true
}

const trackBin=32
const trackGrids=new WeakMap<number[],Map<number,number[]>>()
const trackKey=(cx:number,cz:number)=>(cx+32768)*65536+(cz+32768)
export function tracksAt(tracks:number[],x:number,z:number):number[]|undefined{
  let grid=trackGrids.get(tracks)
  if(!grid){
    grid=new Map()
    for(let i=0;i<tracks.length;i+=5){
      const x0=tracks[i]!,z0=tracks[i+1]!,x1=tracks[i+2]!,z1=tracks[i+3]!,pad=tracks[i+4]!/2
      const a=Math.floor((Math.min(x0,x1)-pad)/trackBin),b=Math.floor((Math.max(x0,x1)+pad)/trackBin)
      const c=Math.floor((Math.min(z0,z1)-pad)/trackBin),d=Math.floor((Math.max(z0,z1)+pad)/trackBin)
      for(let cx=a;cx<=b;cx++) for(let cz=c;cz<=d;cz++){
        const key=trackKey(cx,cz)
        let list=grid.get(key)
        if(!list) grid.set(key,list=[])
        list.push(i)
      }
    }
    trackGrids.set(tracks,grid)
  }
  return grid.get(trackKey(Math.floor(x/trackBin),Math.floor(z/trackBin)))
}

// Lanes keep the centre-line node identity even when their edges are offset.
// Walking and driving have separate sets of legal exits at the same node.
export class Network {
  lanes:Lane[]=[]
  private exits=new Map<string,Lane[]>()
  private readonly walls?:Walls

  constructor(tiles:Iterable<{roads:Road[]}>,walls?:Walls,tracks:number[]=[]){
    this.walls=walls
    const seen=new Set<string>()
    for(const {roads} of tiles) for(const road of roads){
      const {x,z,u,v,kind,id,activity,edge=0,edge2=0}=road
      const width=road.width-Math.abs(edge)-Math.abs(edge2)
      if(!activity||activity.flags&(4|32)||activity.info&128) continue
      const {info,lanes,sides,limit}=activity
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
        const shift=(p:Point,by:number)=>({x:p.x-dz*by,z:p.z+dx*by})
        if(!foot||kind>=6) offset-=dir*(edge+edge2)/2
        let start=shift(a,offset),end=shift(b,offset)
        if(foot&&walls&&!clear(walls,start,end)){
          // Paths can narrow to their usable centre. On a pavement keep the
          // walker on this side and a full radius clear of the carriageway.
          const inner=kind>=6?-dir*(edge+edge2)/2:road.width/2+radius
          const outer=kind>=6?inner+width/2-radius:offset+(offset-inner)
          const room=offset-inner
          const options=[inner+room*.75,inner+room*.5,inner+room*.25,inner]
          if(outer>offset) options.push((offset+outer)/2,outer)
          const safe=options.find(by=>clear(walls,shift(a,by),shift(b,by)))
          if(safe===undefined) return
          start=shift(a,safe)
          end=shift(b,safe)
        }
        // Preserve transverse crossings, but do not send walkers along a
        // cycle lane when an imported path runs down its middle.
        if(foot&&tracks.length){
          const mx=(start.x+end.x)/2,mz=(start.z+end.z)/2
          const check=(i:number)=>{
            const u=tracks[i]!,v=tracks[i+1]!,a=tracks[i+2]!-u,b=tracks[i+3]!-v
            const d=Math.hypot(a,b)
            if(!d||Math.abs(dx*a+dz*b)<.85*d) return false
            const t=((mx-u)*a+(mz-v)*b)/(d*d)
            return t>=0&&t<=1&&Math.abs((mx-u)*b-(mz-v)*a)<d*tracks[i+4]!/2
          }
          if(tracks.length>=100){
            const bucket=tracksAt(tracks,mx,mz)
            if(bucket) for(let k=0;k<bucket.length;k++) if(check(bucket[k]!)) return
          }else{
            for(let i=0;i<tracks.length;i+=5) if(check(i)) return
          }
        }
        const lane={road:id,foot,pavement:foot&&kind<=4,from:node(a),to:node(b),start,end,length,heading:Math.atan2(dx,-dz),speed}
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
        const access=streetAccess(road)
        // Ambient traffic only drives on the upper deck. Do not feed
        // a queue into a ramp whose far end is on the other level.
        if(!(access&DRIVE)||centralDepth((x+u)/2,(z+v)/2,false)!==undefined) continue
        const oneWay=!(access&REVERSE)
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

  // The adjusted map links are already deduplicated across cells. Keep
  // both directions in a separate graph so cars never turn onto a track.
  static cycles(lines:number[]){
    const network=new Network([])
    for(let i=0;i<lines.length;i+=5){
      const x=lines[i]!,z=lines[i+1]!,u=lines[i+2]!,v=lines[i+3]!,width=lines[i+4]!
      const length=Math.hypot(u-x,v-z)
      if(length<.05) continue
      const offset=Math.min(.48,width*.23)
      for(const dir of [1,-1]){
        const dx=(u-x)*dir/length,dz=(v-z)*dir/length
        const a=dir===1?{x,z}:{x:u,z:v},b=dir===1?{x:u,z:v}:{x,z}
        const shift=(p:Point)=>({x:p.x-dz*offset,z:p.z+dx*offset})
        const lane={road:i/5,cycle:true,foot:false,from:'b'+a.x+','+a.z,to:'b'+b.x+','+b.z,
          start:shift(a),end:shift(b),length,heading:Math.atan2(dx,-dz),speed:5.5}
        network.lanes.push(lane)
        const exits=network.exits.get(lane.from)??[]
        exits.push(lane)
        network.exits.set(lane.from,exits)
      }
    }
    return network
  }

  // Destination links are separate from random through traffic. A blocked
  // approach must never advertise a route through a wall or raised kerb.
  approach({approach,threshold,inside,service}:{approach:Point;threshold:Point;inside:Point;service:Point},walls:Walls){
    if(!clear(walls,approach,threshold)||!clear(walls,threshold,inside)||!clear(walls,inside,service)) return
    let nearest:Point|undefined,distance=8
    for(const lane of this.lanes){
      if(!lane.foot) continue
      const {start,end,length}=lane
      const t=((approach.x-start.x)*(end.x-start.x)+(approach.z-start.z)*(end.z-start.z))/(length*length)
      const p=along(lane,Math.max(0,Math.min(1,t)))
      const d=Math.hypot(p.x-approach.x,p.z-approach.z)
      if(d<distance&&clear(walls,p,approach)){nearest=p;distance=d}
    }
    if(nearest) return [nearest,approach,threshold,inside,service]
  }

  reverse(lane:Lane){
    // On a road the opposite link follows the opposite pavement. A
    // blocked pedestrian must turn on the same side of the carriageway.
    if(lane.pavement) return {...lane,from:lane.to,to:lane.from,start:lane.end,end:lane.start,
      heading:Math.atan2(lane.start.x-lane.end.x,lane.end.z-lane.start.z)}
    // A waiting walker targets the return lane's far end directly.
    return this.exits.get(lane.to)?.find(other=>other.to===lane.from&&
      (!lane.foot||!this.walls||clear(this.walls,footEnd(lane),footEnd(other))))
  }

  // Some cul-de-sacs consist of several tiny edges. Check for enough
  // continuous road to clear the junction before committing to the turn.
  private canClear(lane:Lane,remaining:number,seen=new Set<string>()):boolean{
    if(seen.has(lane.to)) return false
    if(lane.length>=remaining) return true
    seen.add(lane.to)
    const open=this.exits.get(lane.to)?.some(out=>out.to!==lane.from&&
      Math.cos(out.heading-lane.heading)>=-.42&&this.canClear(out,remaining-lane.length,seen))
    seen.delete(lane.to)
    return !!open
  }

  next(lane:Lane,random:()=>number){
    let best:Lane|undefined,score=-Infinity,back:Lane|undefined
    for(const option of this.exits.get(lane.to)??[]){
      if(lane.foot&&this.walls&&!clearTurn(this.walls,lane,option)) continue
      if(option.to===lane.from){back=option;continue}
      const cosine=Math.cos(option.heading-lane.heading)
      if(!lane.foot&&!lane.cycle){
        if(cosine<-.42) continue
        // Do not turn into short service stubs that have no legal exit.
        if(option.length<15&&!this.canClear(option,15)) continue
      }
      const rank=cosine+(option.road===lane.road?.4:0)+random()*1.8
      if(rank>score){best=option;score=rank}
    }
    return best??(lane.pavement?this.reverse(lane):lane.foot||lane.cycle?back:undefined)
  }
}
