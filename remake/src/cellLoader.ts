import {cell,Stream} from './cells.js'
import {BakerQueue} from './bakerQueue.js'
import type {Tile} from './worker.js'

type Receive=(key:string,raw:string,reviewed:Tile['reviewed'])=>void
export function readCell(key:string,file:string|undefined,done:Receive,fail:(error:Error)=>void){
  const script=document.createElement('script') as HTMLScriptElement & {receive:Receive}
  let received=false
  script.receive=(actual,raw,reviewed)=>{
    if(received||actual!==key) return
    received=true
    done(key,raw,reviewed)
  }
  script.onload=script.onerror=()=>{
    script.remove()
    if(!received) fail(new Error('Cannot load city cell '+key+'. Rebuild the offline world.'))
  }
  if(!file){fail(new Error('Missing cell '+key));return}
  script.src=file.startsWith('data:text/javascript;base64,')?file:'world/'+file
  document.head.append(script)
}

export function cellLoader({grid,files,worker,version,world}:Window['fixture'],probe:Window['probe']){
  if(version!==1) throw Error('Unsupported world package')
  const stream=new Stream<Tile>()
  const url=URL.createObjectURL(new Blob(['self.fixture='+JSON.stringify({world})+';',worker],{type:'text/javascript'}))
  const baker=new Worker(url)
  URL.revokeObjectURL(url)
  baker.postMessage({grid})
  const waiting=new BakerQueue<Tile>((id,key)=>{
    probe?.request(id,key)
    readCell(key,files[key],(_,raw,reviewed)=>{
      baker.postMessage({id,key,raw,reviewed,profile:!!probe})
    },error=>waiting.fail(error))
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
