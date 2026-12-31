import {DataTexture} from 'three'
import {aggregateMap} from './aggregate.js'
import {asphalt} from './asphalt.js'
import {glazeMap} from './azulejos.js'
import {foliageMap} from './foliage.js'
import {graniteMap} from './granite.js'
import {limewashMap} from './limewash.js'
import {meadowMap} from './meadow.js'
import {paving} from './paving.js'
import {timberMap} from './timber.js'

// Generate the same pixels as the synchronous site previews. Each batch
// owns its buffers. Bump and roughness share one image on the renderer.
export function streetMaps(){
  const stone=paving(),calcada=paving(true),tar=asphalt(),track=asphalt(true)
  return {stone:stone.map,stoneBump:stone.bumpMap,calcada:calcada.map,calcadaBump:calcada.bumpMap,
    tar:tar.map,tarBump:tar.bumpMap,track:track.map,trackBump:track.bumpMap,loose:aggregateMap()}
}
export function finishMaps(){
  return {glaze:glazeMap(),granite:graniteMap(),wash:limewashMap(),timber:timberMap(),meadow:meadowMap(),foliage:foliageMap()}
}

type Groups={street:ReturnType<typeof streetMaps>;finish:ReturnType<typeof finishMaps>}
export type Batch=keyof Groups
type Descriptor=Pick<DataTexture,'image'|'format'|'colorSpace'|'wrapS'|'wrapT'|'magFilter'|'minFilter'|'anisotropy'|'generateMipmaps'>
type Packet=Record<string,Descriptor>
export function packMaps(maps:Record<string,DataTexture>){
  const packet:Packet={}
  const transfer:ArrayBuffer[]=[]
  for(const [name,map] of Object.entries(maps)){
    const {image,format,colorSpace,wrapS,wrapT,magFilter,minFilter,anisotropy,generateMipmaps}=map
    packet[name]={image,format,colorSpace,wrapS,wrapT,magFilter,minFilter,anisotropy,generateMipmaps}
    if(!image.data) throw Error('Missing pixels for '+name)
    transfer.push(image.data.buffer as ArrayBuffer)
  }
  return {packet,transfer}
}
export function unpackMaps(packet:Packet){
  const maps:Record<string,DataTexture>={}
  for(const [name,descriptor] of Object.entries(packet)){
    const map=Object.assign(new DataTexture(),descriptor)
    map.needsUpdate=true
    maps[name]=map
  }
  return maps
}

// Independent of terrain and cell baking. A failed worker can fall back to
// the same local generators without publishing a partial set of materials.
export async function surfaceMaps(source:string){
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
  async function build<K extends Batch>(batch:K):Promise<Groups[K]>{
    const worker=new Worker(url)
    try{
      const data=await new Promise<Packet>((resolve,reject)=>{
        worker.onmessage=e=>resolve(e.data)
        worker.onerror=worker.onmessageerror=reject
        worker.postMessage(batch)
      })
      return unpackMaps(data) as Groups[K]
    }finally{worker.terminate()}
  }
  try{
    const [street,finish]=await Promise.all([build('street'),build('finish')])
    return {street,finish}
  }catch(error){
    console.warn('Generating surface maps locally',error)
    return {street:streetMaps(),finish:finishMaps()}
  }finally{URL.revokeObjectURL(url)}
}
