import {cell,Stream} from './cells.js'
import {BakerQueue} from './bakerQueue.js'
import type {Tile} from './worker.js'

export function cellLoader({grid,chunks,worker}:Window['fixture'],probe:Window['probe']){
  const stream=new Stream<Tile>()
  const url=URL.createObjectURL(new Blob([worker],{type:'text/javascript'}))
  const baker=new Worker(url)
  URL.revokeObjectURL(url)
  baker.postMessage({grid})
  const waiting=new BakerQueue<Tile>((id,key)=>{
    probe?.request(id,key)
    baker.postMessage({id,key,raw:chunks[key],profile:!!probe})
  })
  baker.onmessage=({data})=>{
    probe?.result(data.id,data.bakeMs,data.parseMs)
    waiting.complete(data.id,data)
  }
  baker.onerror=event=>waiting.fail(new Error(event.message))
  let target=''
  function loadAt(x:number,z:number,afterPublish:()=>void,publish:()=>void){
    const key=cell(x,z).join(',')
    if(key!==target){
      target=key
      window.ready=false
      stream.move(x,z,waiting.load).then(ok=>{
        if(!ok) return
        const start=probe?performance.now():0
        publish()
        probe?.publish(key,performance.now()-start)
        afterPublish()
        window.ready=true
      }).catch(error=>{
        document.querySelector('output')!.textContent=String(error)
        console.error(error)
      })
    }
    return key
  }
  return {stream,waiting,loadAt}
}
