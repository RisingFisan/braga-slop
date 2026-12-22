import * as T from 'three'
import {bake,type Packet} from './buildings.js'
import {facade,identity,profile,type Overrides} from './authoring.js'
import type {Road} from './terrain.js'
import type {Tile} from './worker.js'
import {batch} from './backdrop.js'

type Kerb=NonNullable<ReturnType<typeof profile>>
const stone=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})

// Keep the worker's immutable source packets for undo. A shared record has
// one preview, even if several resident tiles own the same source segment.
export function project(tiles:Tile[],edits:Overrides,previous:Map<number,Packet>){
  const active=new Map<number,Packet>(),kerbs=new Map<string,Kerb>()
  for(const {packets} of tiles) for(const base of packets){
    if(active.has(base.row)) continue
    const edit=edits.size&&edits.get(identity(base.source))
    if(!edit){active.set(base.row,base);continue}
    const source=facade(base.source,edit),last=previous.get(base.row)
    const unchanged=last&&last.source.tint===source.tint&&last.source.cafe?.door===source.cafe?.door
    active.set(base.row,unchanged?last:bake(source))
  }
  const network=tiles.map(tile=>({roads:edits.size?tile.roads.map(road=>{
    const key=identity(road),edit=edits.get(key)
    if(!edit) return road
    const p=kerbs.get(key)??profile(road,edit)
    if(!p) return road
    kerbs.set(key,p)
    return p.road
  }):tile.roads}))
  return {active,kerbs,network}
}

export function previewKerbs(scene:T.Scene,floor:(x:number,z:number)=>number){
  const drawn=new Map<string,T.Mesh>()
  return (kerbs:Map<string,Kerb>,edits:Overrides)=>{
    for(const [key,mesh] of drawn){
      if(kerbs.has(key)&&mesh.userData.edit===edits.get(key)) continue
      scene.remove(mesh)
      mesh.geometry.dispose()
      drawn.delete(key)
    }
    for(const [key,{section,gap,len}] of kerbs){
      if(drawn.has(key)) continue
      const mesh=batch(stone,face=>{
        const at=([x,z]:[number,number],h:number):[number,number,number]=>[x,floor(x,z)+h,z]
        const count=Math.ceil(len-2*gap)
        for(let i=0;i<count;i++){
          const [a,b]=section(gap+i*(len-gap*2)/count),[c,d]=section(gap+(i+1)*(len-gap*2)/count)
          face(i%2?0xd4c7b5:0xeee2ca,at(a,.22),at(b,.22),at(d,.22),at(c,.22))
          for(const [p,q] of [[a,c],[b,d],[a,b],[c,d]] as const)
            face(0x9e8d7a,at(p,0),at(q,0),at(q,.22),at(p,.22))
        }
      })
      mesh.userData.edit=edits.get(key)
      mesh.receiveShadow=mesh.castShadow=true
      scene.add(mesh)
      drawn.set(key,mesh)
    }
  }
}

export function roadAt(roads:Road[],x:number,z:number,path:boolean){
  let nearest:Road|undefined,distance=Infinity
  for(const r of roads){
    if((r.kind>=6)!==path) continue
    const dx=r.u-r.x,dz=r.v-r.z,n=dx*dx+dz*dz
    if(!n) continue
    const t=Math.max(0,Math.min(1,((x-r.x)*dx+(z-r.z)*dz)/n))
    const d=Math.hypot(x-r.x-t*dx,z-r.z-t*dz)
    if(d<=r.width/2+.25&&d<distance){distance=d;nearest=r}
  }
  return nearest
}
