import * as T from 'three'
import {batch} from './backdrop.js'
import type {Kerb} from './kerbs.js'
import type {Road} from './terrain.js'
export {project} from './world/project.js'

const stone=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})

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
