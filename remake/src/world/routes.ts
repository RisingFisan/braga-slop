import {decodeBase64} from '../terrain.js'
import type {Point} from '../lanes.js'
import type {Walls} from '../walk.js'
import {distance} from './itineraries.js'
import {WALK,DRIVE,REVERSE} from './access.js'

export interface RouteIndex {nodes:number;edges:string;bores?:number[]}
type Snap={edge:number;t:number;point:Point;distance:number}
type Entry={id:number;cost:number}

function push(heap:Entry[],item:Entry){
  let i=heap.length
  while(i){
    const p=(i-1)>>1
    if(heap[p]!.cost<=item.cost) break
    heap[i]=heap[p]!
    i=p
  }
  heap[i]=item
}
function pop(heap:Entry[]){
  const first=heap[0]!,last=heap.pop()!
  if(heap.length){
    let i=0
    while(i*2+1<heap.length){
      let j=i*2+1
      if(j+1<heap.length&&heap[j+1]!.cost<heap[j]!.cost) j++
      if(heap[j]!.cost>=last.cost) break
      heap[i]=heap[j]!
      i=j
    }
    heap[i]=last
  }
  return first
}

// Build the reverse adjacency once and reuse one shortest-path tree as the
// player moves. A new endpoint or travel mode invalidates the tree.
export function cityRoutes(roads:number[][],index:RouteIndex){
  const packed=decodeBase64(index.edges)
  const edges=new Uint32Array(packed.buffer,packed.byteOffset,packed.length/4)
  if(edges.length!==roads.length*2) throw Error('Mismatched routing index')
  const nodes:Point[]=new Array(index.nodes)
  const head=new Int32Array(index.nodes).fill(-1),next=new Int32Array(edges.length)
  const buckets=new Map<number,number[]>()
  const key=(x:number,z:number)=>x*65536+z
  const permissions=(i:number)=>edges[2*i]!&7
  const a=(i:number)=>edges[2*i]!>>>3,b=(i:number)=>edges[2*i+1]!
  function link(id:number,x:number,z:number,k:number){
    if(id>=index.nodes) throw Error('Invalid street endpoint')
    nodes[id]??={x,z}
    next[k]=head[id]!
    head[id]=k
  }
  for(let i=0;i<roads.length;i++){
    if(!permissions(i)) continue
    const r=roads[i]!,x=r[0]!,z=r[1]!,u=r[2]!,v=r[3]!
    link(a(i),x,z,2*i)
    link(b(i),u,v,2*i+1)
    for(let j=Math.floor(Math.min(x,u)/64);j<=Math.floor(Math.max(x,u)/64);j++)
      for(let k=Math.floor(Math.min(z,v)/64);k<=Math.floor(Math.max(z,v)/64);k++){
        const id=key(j,k)
        if(!buckets.has(id)) buckets.set(id,[])
        buckets.get(id)!.push(i)
      }
  }
  const bores=new Set(index.bores)
  const underground=new Set<Point>()
  for(const i of bores){
    underground.add(nodes[a(i)]!)
    underground.add(nodes[b(i)]!)
  }
  const clear=(walls:Walls|undefined,p:Point,q:Point)=>!walls||
    walls.clear(p)&&walls.clear(q)&&distance(walls.move(p,q.x-p.x,q.z-p.z,false),q)<1e-5
  function snap(p:Point,car:boolean,walls?:Walls,below=false){
    let best:Snap|undefined
    const x=Math.floor(p.x/64),z=Math.floor(p.z/64)
    for(let j=x-1;j<=x+1;j++) for(let k=z-1;k<=z+1;k++){
      for(const edge of buckets.get(key(j,k))??[]){
        if(bores.has(edge)&&!below) continue
        if(!(permissions(edge)&(car?DRIVE:WALK))) continue
        const l=nodes[a(edge)]!,r=nodes[b(edge)]!,dx=r.x-l.x,dz=r.z-l.z
        const d=dx*dx+dz*dz
        if(!d) continue
        const t=Math.max(0,Math.min(1,((p.x-l.x)*dx+(p.z-l.z)*dz)/d))
        const point={x:l.x+dx*t,z:l.z+dz*t},gap=distance(point,p)
        if(gap<(best?.distance??30)&&clear(walls,p,point)) best={edge,t,point,distance:gap}
      }
    }
    return best
  }
  const cost=new Float64Array(index.nodes),via=new Int32Array(index.nodes)
  let target:Snap|undefined,driving=false
  function search(to:Snap,car:boolean){
    if(target?.edge===to.edge&&target.t===to.t&&driving===car) return
    target=to
    driving=car
    cost.fill(Infinity)
    via.fill(-1)
    const heap:Entry[]=[]
    function offer(id:number,d:number,parent=-1){
      if(d>=cost[id]!) return
      cost[id]=d
      via[id]=parent
      push(heap,{id,cost:d})
    }
    const l=a(to.edge),r=b(to.edge)
    offer(l,distance(nodes[l]!,to.point))
    if(!car||permissions(to.edge)&REVERSE||to.t===1) offer(r,distance(nodes[r]!,to.point))
    while(heap.length){
      const {id,cost:d}=pop(heap)
      if(d!==cost[id]) continue
      for(let k=head[id]!;k>=0;k=next[k]!){
        const i=k>>1
        if(!(permissions(i)&(car?(k&1?DRIVE:REVERSE):WALK))) continue
        const other=k&1?a(i):b(i)
        offer(other,d+distance(nodes[id]!,nodes[other]!),id)
      }
    }
  }
  return (start:Point,end:Point,car=false,walls?:Walls,below=false)=>{
    const from=snap(start,car,walls,below),to=snap(end,car,below?undefined:walls)
    if(!from||!to) return
    const path:Point[]=[from.point]
    const reverse=!car||!!(permissions(from.edge)&REVERSE)
    if(from.edge!==to.edge||(!reverse&&from.t>to.t)){
      search(to,car)
      const l=a(from.edge),r=b(from.edge)
      const score=(n:number)=>cost[n]!+distance(from.point,nodes[n]!)
      let id=(reverse||from.t===0)&&score(l)<score(r)?l:r
      if(!Number.isFinite(cost[id])) return
      while(id!==-1){path.push(nodes[id]!);id=via[id]!}
    }
    path.push(to.point)
    // Only resident obstacles are known. Check the visible legs as well as
    // both connectors. Never draw a shortcut through a blocked entrance.
    if(!car) path.push(end)
    for(let i=path.length-2;i>=0;i--){
      if(distance(path[i]!,path[i+1]!)<.05) path.splice(i,1)
      // Surface walls cross the tunnel mouth. The fixed lower roadway
      // between its surveyed nodes has its own continuous retaining walls.
      else if(car&&(underground.has(path[i]!)||underground.has(path[i+1]!))){
        // Test the surface portion of either ramp, stopping short of
        // its protective rail across the roof of the portal.
        const p=path[i]!,q=path[i+1]!
        if(underground.has(p)&&underground.has(q)) continue
        const base=underground.has(p)?q:p,portal=base===p?q:p
        const t=1-2/distance(base,portal)
        if(t>0&&!clear(walls,base,{x:base.x+(portal.x-base.x)*t,z:base.z+(portal.z-base.z)*t})) return
      }
      else if(!clear(walls,path[i]!,path[i+1]!)) return
    }
    while(path.length>1&&distance(start,path[0]!)<1&&clear(walls,start,path[1]!)) path.shift()
    return path
  }
}
