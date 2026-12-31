import {cell} from '../cells.js'
import type {SkylineTile} from '../backdrop.js'

export interface Packages {map:string;span:number;sectors:Record<string,string>}

// Classic scripts work with file:// and require neither fetch nor a server.
export function readPackage<T>(file:string){
  return new Promise<T>((resolve,reject)=>{
    const script=document.createElement('script') as HTMLScriptElement&{receive:(data:T)=>void}
    let received=false
    script.receive=data=>{received=true;resolve(data)}
    script.onload=script.onerror=()=>{
      script.remove()
      if(!received) reject(new Error('Cannot read offline package '+file+'. Rebuild the world.'))
    }
    script.src='world/'+file
    document.head.append(script)
  })
}

export function skylineLoader(skyline:Record<string,SkylineTile>,packages?:Packages,
    read=readPackage<Record<string,SkylineTile>>){
  const pending=new Map<string,Promise<void>>()
  return async (x:number,z:number)=>{
    if(!packages) return
    const [u,v]=cell(x,z),{span,sectors}=packages
    // Include the largest quality preset's keep radius plus apron normals.
    const sector=(i:number)=>Math.floor(i/span)
    const tasks=[]
    for(let i=sector(u-18);i<=sector(u+18);i++) for(let j=sector(v-18);j<=sector(v+18);j++){
      const file=sectors[i+','+j]
      if(!file) continue
      let task=pending.get(file)
      if(!task){
        task=read(file).then(data=>{Object.assign(skyline,data)},error=>{
          pending.delete(file)
          throw error
        })
        pending.set(file,task)
      }
      tasks.push(task)
    }
    await Promise.all(tasks)
  }
}
