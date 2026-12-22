import {world as config} from './dist/world.js'
const layout=config.temporaryLayout
import {streetParking} from '../src/scenery/streetparking.js'
import {addresses} from '../src/scenery/addresses.js'
import {rect,hash} from '../src/core/math.js'
import {CARS} from '../src/vehicles/models.js'
import {cell,cellSize} from './dist/cells.js'
import {bar,stripes} from './dist/markings.js'
import {across,along,span,end,half} from './dist/crossing.js'

const round=n=>Math.round(n*100)/100
const rings=p=>p.rings.map(r=>Array.from(r,round))

// March 2024. The temporary layout is evidenced only on the block between
// André Soares and João XXI. Do not change the original game's road records.
export const janeiro=r=>r.name===layout.name&&layout.approach.every((v,i)=>r.p[i]===v)

export function trafficData(road){
  const {flags,info,lanes,sides,limit}=road
  return janeiro(road)?{flags:flags&~1,info,lanes,sides,limit,busLane:true}:
    {flags,info,lanes,sides,limit}
}

// Run the original layout pass here. Only compact, static placements ship.
export function compileScenery(world,chunks){
  streetParking(world)
  addresses(world)
  const tileAt=(x,z)=>chunks.get(cell(x,z).join(','))
  const counts={}
  function put(prop){
    const s=Math.abs(along(prop.x,prop.z))
    if(s>=span-1&&s<=end+1&&Math.abs(across(prop.x,prop.z))<half+1) return
    const tile=tileAt(prop.x,prop.z)
    if(!tile) return
    tile.props.push(prop)
    counts[prop.kind]=(counts[prop.kind]||0)+1
  }
  const crossings=new Map(),access=new Map()
  for(const [key,tile] of chunks){
    const [i,j]=key.split(',').map(Number)
    const x=(i+.5)*cellSize,z=(j+.5)*cellSize
    const {parts,ramps}=world.paving.cell(i,j)
    tile.props=[]
    tile.paint=[]
    tile.yellow=[]
    tile.ground=world.areas.query(x,z,cellSize/2)
      .filter(p=>[0,2,3,4,5,6,7,8].includes(p.kind)).map(p=>[p.kind,rings(p)])
    // Packed paving is already cut to 96 m cells. First matching part wins.
    for(const part of [...parts].reverse()) tile.ground.push([10+part.type,rings(part)])
    for(const {x,z,dir,half,length,road,ramp,bike} of ramps){
      if(road.underground||tileAt(x,z)!==tile) continue
      if(!access.has(road.index)) access.set(road.index,[])
      access.get(road.index).push({x,z,dir,length:length??3.016})
      if(ramp||bike) continue
      if(!crossings.has(road.index)) crossings.set(road.index,[])
      crossings.get(road.index).push({x,z,dir,half,length:length??3.016})
    }
  }
  function mark(outline,layer='paint'){
    const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1])
    const [a,b]=cell(Math.min(...xs),Math.min(...zs)),[c,d]=cell(Math.max(...xs),Math.max(...zs))
    for(let i=a;i<=c;i++) for(let j=b;j<=d;j++)
      chunks.get(i+','+j)?.[layer].push(outline.map(p=>p.map(round)))
  }
  for(const r of world.roads){
    if(r.kind>4||r.underground||r.track||r.island) continue
    if(janeiro(r)){
      const [x,z,u,v]=r.p,a=Math.atan2(u-x,z-v),c=Math.cos(a),s=Math.sin(a)
      const at=(d,side)=>({x:x+s*d+c*side,z:z-c*d+s*side})
      const stripe=(side,start,end,width=.135)=>{
        const p=at((start+end)/2,side)
        mark(bar(p.x,p.z,a,width,end-start),'yellow')
      }
      for(const line of layout.stripes) stripe(...line)
      // The yellow taper at the entrance and the three-arrow diagram
      // are visible in the owner's March 2024 view. Dimensions inferred.
      const {offset,length,width,stroke}=layout.taper
      for(const side of [-1,1]){
        const p=at(length/2,offset+side*width/2)
        mark(bar(p.x,p.z,a-side*Math.atan2(width,length),stroke,Math.hypot(length,width)),'yellow')
      }
      for(let d=.4;d<=length-2;d+=.8){
        const p=at(d,offset)
        mark(bar(p.x,p.z,a+.55,.18,(length-d)*.27),'yellow')
      }
      put({kind:'laneBoard',...at(...layout.board),a,scale:1})
      for(const line of stripes({...r,info:r.info|2},crossings.get(r.index))) mark(line)
    }else for(const line of stripes(r,crossings.get(r.index))) mark(line)
  }
  const kinds=new Set(['tree','lamp','classicLamp','bench','bin','bollard'])
  for(const {kind,x,z,a,scale} of world.objects.query(0,0,1100)){
    if(!kinds.has(kind)||!tileAt(x,z)) continue
    const road=world.nearestRoad(x,z,{maxKind:4,limit:10})
    if(road&&!road.road.underground&&road.dist<road.road.width/2+.18) continue
    if(world.blocked(x,z,.18,0,false)) continue
    const angle=kind==='lamp'&&road?Math.atan2(x-road.x,road.z-z):a
    put({kind,x:round(x),z:round(z),a:round(angle),scale:round(scale)})
  }
  for(const {x,z,a,row:r,i} of world.streetParking.query(0,0,1100)){
    if(!tileAt(x,z)) continue
    if(r.street===layout.name&&z>=layout.fromZ&&z<=layout.toZ){
      // Restore the continuous pavement in place of the old parallel bays.
      if(i===0) for(const key of new Set(r.ring.map(([u,v])=>cell(u,v).join(','))))
        chunks.get(key)?.ground.push([13,[r.ring.flat().map(round)]])
      continue
    }
    if(r.painted&&!r.angle){
      const point=(u,v)=>[r.x+u*r.ux+v*r.vx,r.z+u*r.uz+v*r.vz]
      const line=(u,v,w,d)=>{
        const poly=[point(u,v),point(u+w,v),point(u+w,v+d),point(u,v+d)]
        mark(r.side<0?poly.reverse():poly)
      }
      const u=r.margin+r.step*i
      line(u,.11,r.step,.10)
      line(u,.11,.10,r.width-.26)
      if(i===r.count-1) line(u+r.step-.10,.11,.10,r.width-.26)
    }
    const seed=hash(x*100,z*100)>>>0
    if(seed%4===0) continue
    const model=[1,1,2,0][(seed>>>4)%4],{len,w}=CARS[model]
    if([-1,0,1].some(t=>{
      const offset=t*(len-w)/2
      return world.blocked(x+Math.sin(a)*offset,z-Math.cos(a)*offset,w/2+.04)
    })) continue
    put({kind:'parked',x,z,a,scale:1,model,paint:(seed>>>8)%8,rings:[rect(x,z,w,len,a)]})
  }
  console.log('District scenery',counts,'crossings',[...crossings.values()].flat().length)
  return access
}
