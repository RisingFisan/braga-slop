import {distance,walk} from './world/itineraries.js'
import type {Point} from './lanes.js'
import type {Walls} from './walk.js'
import {world} from './world.js'
import {stairPath} from '../sites/escadaria.mjs'
import {gardenPath} from '../sites/pelicano.mjs'

// Intersect the north ray with the minimap border. Positive yaw faces east.
export function northMarker(angle:number,width:number,height:number){
  const x=-Math.sin(angle),y=-Math.cos(angle)
  const radius=Math.min((width/2)/Math.abs(x),(height/2)/Math.abs(y))
  return {x:width/2+radius*x,y:height/2+radius*y}
}

// The pickup paths trace some of the same streets with different endpoints.
// Split those legs at shared turns so neither trace bypasses a junction.
const nodes:Point[]=[],edges=new Map<Point,Set<Point>>()
function connect(a:Point,b:Point){
  if(a===b) return
  edges.get(a)!.add(b)
  edges.get(b)!.add(a)
}
function add(p:Point){
  const found=nodes.find(q=>distance(p,q)<.05)
  if(found) return found
  nodes.push(p)
  edges.set(p,new Set())
  return p
}
function project(p:Point,a:Point,b:Point){
  const x=b.x-a.x,z=b.z-a.z
  const u=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z)))
  return {u,point:{x:a.x+x*u,z:a.z+z*u}}
}
// The final point of each short approach is also its outdoor map destination.
const sightAnchors:Record<string,Point>={
  'santa-barbara':world.santaBarbara,camara:world.municipal,paco:world.paco,arcada:world.arcada,
  theatro:world.theatro,menagem:world.keep,
    'santa-cruz':world.santaCruz,'sao-marcos':world.saoMarcos,raio:world.raio,congregados:world.congregados,
    populo:world.populo,gnration:world.gnration,market:world.market
}
export const sights=world.centre.sights.map(({walk:approach,...site})=>{
  const [x,z]=approach.at(-1)!
  const [u,v]=approach.at(-2)!
  const anchor=site.lookAt?{x:site.lookAt[0]!,z:site.lookAt[1]!}:sightAnchors[site.id]
  const facing=anchor?Math.atan2(anchor.x-x!,z!-anchor.z):Math.atan2(x!-u!,v!-z!)
  return {...site,point:{x:x!,z:z!},facing}
})
const paths=[walk,...[world.centre.fromCafe,world.centre.fromAvenue,world.station.walk,...world.centre.links,...world.centre.sights.filter(s=>!s.explicitTurns).map(s=>s.walk)]
  .map(path=>path.map(([x,z])=>({x:x!,z:z!})))].map(line=>line.map(add))
for(const path of paths) for(let i=1;i<path.length;i++){
  const a=path[i-1]!,b=path[i]!
  if(a===b) continue
  const turns=nodes.map(p=>({p,...project(p,a,b)}))
    .filter(({p,u,point})=>u>0&&u<1&&distance(p,point)<1.5)
    .sort((l,r)=>l.u-r.u)
  let last=a
  for(const {p} of turns){connect(last,p);last=p}
  connect(last,b)
}
// Explicit routes join only at shared vertices. This keeps long walks from
// cutting across parallel paths or snapping between flights of stairs.
for(const path of [...world.centre.sights.filter(s=>s.explicitTurns).map(s=>s.walk),
  world.picoto.boardwalk,stairPath(world.escadaria,1),stairPath(world.escadaria,-1),
  gardenPath(world.bom,1)]){
  let last:Point|undefined
  for(const [x,z] of path){
    const p=add({x:x!,z:z!})
    if(last) connect(last,p)
    last=p
  }
}
function snap(p:Point){
  let best=Infinity,point=p,ends:Point[]=[]
  for(const [a,links] of edges) for(const b of links){
    const q=project(p,a,b).point,d=distance(p,q)
    if(d<best){point=q;ends=[a,b];best=d}
  }
  return {point,ends,best}
}
export function directions(start:Point,end:Point,walls?:Walls){
  const from=snap(start),to=snap(end)
  if(from.best>30||to.best>30) return
  const path=[to.point,end]
  if(!from.ends.every(p=>to.ends.includes(p))){
    // Keep only the frontier sorted. On the long hill walks this avoids
    // repeatedly scanning every point on the other side of the district.
    const pending:Point[]=[],cost=new Map<Point,number>(),prev=new Map<Point,Point>()
    const score=(p:Point)=>cost.get(p)??Infinity
    function offer(p:Point,d:number,parent?:Point){
      if(d>=score(p)) return
      const old=pending.indexOf(p)
      if(old!==-1) pending.splice(old,1)
      cost.set(p,d)
      if(parent) prev.set(p,parent)
      let i=pending.length
      while(i>0&&score(pending[i-1]!)<d) i--
      pending.splice(i,0,p)
    }
    for(const p of from.ends) offer(p,distance(from.point,p))
    const remaining=new Set(to.ends)
    while(pending.length){
      const p=pending.pop()!
      remaining.delete(p)
      if(!remaining.size) break
      for(const q of edges.get(p)!) offer(q,score(p)+distance(p,q),p)
    }
    const total=(p:Point)=>score(p)+distance(p,to.point)
    let p:Point|undefined=to.ends.reduce((a,b)=>total(a)<total(b)?a:b)
    if(!Number.isFinite(total(p))) return
    while(p){path.unshift(p);p=prev.get(p)}
  }
  path.unshift(from.point)
  // Keep the exact destination when a projection coincides with a graph node.
  for(let i=path.length-2;i>=0;i--)
    if(distance(path[i]!,path[i+1]!)<.05) path.splice(i,1)
  const clear=(a:Point,b:Point)=>!walls||distance(walls.move(a,b.x-a.x,b.z-a.z,false),b)<1e-6
  while(path.length>1&&distance(path.at(-2)!,end)<2&&clear(path.at(-3)??start,end)) path.splice(-2,1)
  while(path.length>1&&distance(start,path[0]!)<2&&clear(start,path[1]!)) path.shift()
  // Off-network links have no authored clearance. Fall back to a bearing
  // when a wall blocks the player or the final approach.
  if(!clear(start,path[0]!)||!clear(path.at(-2)??start,end)) return
  return path
}

