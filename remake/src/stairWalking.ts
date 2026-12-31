import {stairFloor,stairPath} from '../sites/escadaria.mjs'
import {world} from './world.js'

const site=world.escadaria
const cos=Math.cos(site.angle),sin=Math.sin(site.angle)
const lookAhead=.81,reach=1.6

// Measure the same two routes that clear the remake's bowls and parapets.
// Distance along a route lets us look around a corner without snapping to it.
function lane(side:-1|1){
  const points=stairPath(site,side)
  let end=0
  return points.slice(1).map(([u,v],i)=>{
    const [x,z]=points[i]!,length=Math.hypot(u-x,v-z),start=end
    const low=stairFloor(site,x,z)!,high=stairFloor(site,u,v)!
    end+=length
    return {x,z,dx:(u-x)/length,dz:(v-z)/length,start,end,low,high}
  })
}
const left=lane(-1),right=lane(1)

// Adapt the original hills.js forward assist to the remake's stair geometry.
// Reproject on every step so changing direction or leaving a lane is immediate.
export function stairHeading(p:{x:number;z:number},yaw:number){
  const floor=stairFloor(site,p.x,p.z)
  if(floor===undefined) return yaw
  const uphill=Math.cos(yaw-site.angle)
  if(Math.abs(uphill)<.908) return yaw // About 25° either side of the axis.
  const across=(p.x-site.x)*cos+(p.z-site.z)*sin
  const path=across< -1e-8?left:right
  let best=reach**2,along:number|undefined
  for(const {x,z,dx,dz,start,end,low,high} of path){
    // At the edge of a tread a turn on another level may be nearer in plan.
    if(floor<low||floor>high) continue
    const u=p.x-x,v=p.z-z
    const t=Math.max(0,Math.min(end-start,u*dx+v*dz))
    const d2=(u-t*dx)**2+(v-t*dz)**2
    if(d2<best){best=d2;along=start+t}
  }
  if(along===undefined) return yaw
  const target=along+Math.sign(uphill)*lookAhead
  const leg=path.find(({start,end})=>target>=start&&target<=end)
  if(!leg) return yaw
  const t=target-leg.start
  return Math.atan2(leg.x+leg.dx*t-p.x,p.z-leg.z-leg.dz*t)
}
