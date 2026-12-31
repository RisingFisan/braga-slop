import {bakeStore,units} from './malls.js'
import * as T from 'three'
import {bake,type Building,type Packet} from './buildings.js'
import {carriageway,facade,identity,type Overrides} from './authoring.js'
import {bakeHouse,houseEditFor,houseSource} from './houseKit.js'
import type {HeightGrid,Road} from './terrain.js'
import type {Tile} from './worker.js'
import {batch} from './backdrop.js'

import {kerbLayout,segmentKey,type Kerb} from './kerbs.js'
const stone=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})

const sameFacade=(a:Building,b:Building)=>
  a.house===b.house&&a.tint===b.tint&&a.finish===b.finish&&a.height===b.height&&a.floors===b.floors&&
  a.balconyStorey===b.balconyStorey&&a.trimTint===b.trimTint&&a.ironTint===b.ironTint&&
  JSON.stringify(a.frontage)===JSON.stringify(b.frontage)&&
  JSON.stringify(a.secondFront)===JSON.stringify(b.secondFront)&&
  a.roofFinish===b.roofFinish&&a.balconies===b.balconies&&
  a.venue?.door===b.venue?.door&&a.venue?.offset===b.venue?.offset&&a.venue?.steps===b.venue?.steps

// Keep the worker's immutable source packets for undo. A shared record has
// one preview, even if several resident tiles own the same source segment.
export function project(tiles:Tile[],edits:Overrides,previous:Map<number,Packet>,grid?:HeightGrid){
  const active=new Map<number,Packet>()
  for(const {packets} of tiles) for(const base of packets){
    if(active.has(base.row)) continue
    const orig=base.original??base.source
    // House records win over facade records on the same source, for reviewed
    // and draft edits alike; landmarks, venues and stores never take this path.
    const house=edits.size?houseEditFor(orig,key=>edits.get(key)):undefined
    if(house){
      const derived=houseSource(orig,house),last=previous.get(base.row)
      active.set(base.row,last&&sameFacade(last.source,derived)?last:bakeHouse(orig,house,grid))
      continue
    }
    const edit=edits.size&&edits.get(identity(orig))
    if(!edit){
      if(!base.original){active.set(base.row,base);continue}
      const last=previous.get(base.row)
      active.set(base.row,last&&sameFacade(last.source,orig)?last:bake(orig,grid))
      continue
    }
    if(edit.kind==='store'){
      const unit=units.get(orig.store!)!,last=previous.get(base.row)
      active.set(base.row,last&&JSON.stringify(last.tenant)===JSON.stringify(edit.tenant)?last:
        bakeStore(unit,orig.base,edit.tenant))
      continue
    }
    const source=facade(orig,edit),last=previous.get(base.row)
    active.set(base.row,sameFacade(base.source,source)?base:last&&sameFacade(last.source,source)?last:bake(source,grid))
  }
  const profiles=new Map<Tile,Road[]>()
  const streets=edits.size?tiles.map(tile=>{
    const roads=tile.roads.map(r=>carriageway(r,edits.get(identity(r))))
    if(roads.some(r=>r.pavement)) profiles.set(tile,roads)
    return {roads}
  }):tiles
  const kerbs=edits.size?kerbLayout(streets.flatMap(t=>t.roads),edits):new Map<string,Kerb>()
  const network=kerbs.size?streets.map(tile=>({
    roads:tile.roads.map(road=>kerbs.get(segmentKey(road))?.road??road)
  })):streets
  return {active,kerbs,network,profiles}
}

export function previewKerbs(scene:T.Scene,floor:(x:number,z:number)=>number){
  const drawn=new Map<string,T.Mesh>()
  return (kerbs:Map<string,Kerb>)=>{
    for(const [key,mesh] of drawn){
      if(kerbs.has(key)) continue
      scene.remove(mesh)
      mesh.geometry.dispose()
      mesh.dispose()
      drawn.delete(key)
    }
    for(const [key,{pieces}] of kerbs){
      // A neighbouring edit can move this mitre without changing its own edit.
      const shape=JSON.stringify(pieces.map(p=>p.rings))
      const previous=drawn.get(key)
      if(previous?.userData.shape===shape) continue
      if(previous){scene.remove(previous);previous.geometry.dispose();previous.dispose()}
      const mesh=batch(stone,face=>{
        type Point=[number,number]
        const at=([x,z]:Point,h:number):[number,number,number]=>[x,floor(x,z)+h,z]
        const side=(p:Point,q:Point)=>face(0x9e8d7a,at(p,0),at(q,0),at(q,.22),at(p,.22))
        const mix=(p:Point,q:Point,t:number):Point=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
        for(const {from,to} of pieces){
          let [a,b]=from
          const count=Math.ceil(Math.hypot(to[0][0]-a[0],to[0][1]-a[1]))
          side(a,b)
          for(let i=1;i<=count;i++){
            const c=mix(from[0],to[0],i/count),d=mix(from[1],to[1],i/count)
            face(i%2?0xeee2ca:0xd4c7b5,at(a,.22),at(b,.22),at(d,.22),at(c,.22))
            side(a,c)
            side(b,d)
            a=c
            b=d
          }
          side(a,b)
        }
      })
      mesh.userData.shape=shape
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
