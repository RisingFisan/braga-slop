import {skylineLoader} from './streaming/packages.js'
import type {LargeMesh} from './outdoors.js'
import {cell,Stream,windowAt} from './cells.js'
import {BakerQueue} from './bakerQueue.js'
import type {HeightGrid} from './terrain.js'
import type {Tile,WorkerRequest,WorkerReply} from './streaming/protocol.js'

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

export interface CompressedGrid {data:Uint8Array<ArrayBuffer>;overflow:number[];cols:number;rows:number}

export function cellLoader({grid,files,worker,version,world,skyline,packages}:Omit<Window['fixture'],'grid'>&{grid:HeightGrid},probe:Window['probe'],publishLandmarks:(meshes:LargeMesh[])=>void,compressed?:CompressedGrid){
  if(version!==1) throw Error('Unsupported world package')
  const background=skylineLoader(skyline,packages)
  const stream=new Stream<Tile>()
  const poolSize=compressed||grid.length?Math.min(3,Math.max(2,(globalThis.navigator?.hardwareConcurrency||4)-1)):1
  const url=URL.createObjectURL(new Blob(['self.fixture='+JSON.stringify({world})+';',worker],{type:'text/javascript'}))
  const workers:Worker[]=[]
  const busy:number[]=new Array(poolSize).fill(0)
  const assigned=new Map<number,number>()
  let landmarksPublished=false
  for(let i=0;i<poolSize;i++){
    const baker=new Worker(url)
    const buildLandmarks=i===poolSize-1
    if(compressed){
      const copy=compressed.data.slice()
      baker.postMessage({gridCompressed:copy,overflow:compressed.overflow,cols:compressed.cols,rows:compressed.rows,buildLandmarks} satisfies WorkerRequest,[copy.buffer])
    }else{
      // Avoid cloning boxed height samples into the worker. Keep the
      // imported millimetre precision for both sides of each terrain seam.
      const heights=Float64Array.from(grid)
      baker.postMessage({grid:heights,buildLandmarks} satisfies WorkerRequest,[heights.buffer])
    }
    baker.onmessage=({data}:MessageEvent<WorkerReply>)=>{
      if('terrainBytes' in data){
        performance.mark('city-worker-'+i+'-terrain',{detail:{bytes:data.terrainBytes}})
        return
      }
      if('landmarks' in data){
        if(!landmarksPublished){landmarksPublished=true;publishLandmarks(data.landmarks)}
        return
      }
      const wIdx=assigned.get(data.id)
      if(wIdx!==undefined){assigned.delete(data.id);busy[wIdx]=Math.max(0,busy[wIdx]!-1)}
      probe?.result(data.id,data.bakeMs,data.parseMs)
      waiting.complete(data.id,data)
    }
    baker.onerror=event=>{
      busy.fill(0)
      assigned.clear()
      waiting.fail(new Error(event.message))
    }
    workers.push(baker)
  }
  URL.revokeObjectURL(url)
  const waiting=new BakerQueue<Tile>((id,key)=>{
    readCell(key,files[key],(_,raw,reviewed)=>{
      if(!waiting.has(id)){waiting.release(id);return}
      let pick=0
      for(let i=1;i<poolSize;i++) if(busy[i]!<busy[pick]!) pick=i
      busy[pick]=busy[pick]!+1
      assigned.set(id,pick)
      probe?.request(id,key)
      workers[pick]!.postMessage({id,key,raw,reviewed,profile:!!probe} satisfies WorkerRequest)
    },error=>{
      if(!waiting.has(id)){waiting.release(id);return}
      waiting.fail(error)
    })
  },poolSize>1?poolSize+1:2)
  const prefetched=new Map<string,Tile>()
  let prefetchAbort:AbortController|undefined
  let target='',retryAt=Infinity,failures=0
  // Start the first nine jobs while the renderer builds materials. Share
  // outstanding jobs with the first real request, including a restored save.
  let initial=new Map<string,Promise<Tile>>()
  function prime(x:number,z:number){
    initial=waiting.prime(windowAt(x,z))
    for(const task of initial.values()) void task.catch(()=>{})
    void background(x,z).catch(()=>{})
  }
  function loadTile(key:string,signal:AbortSignal){
    const task=initial.get(key)
    if(task){initial.delete(key);return task}
    const hit=prefetched.get(key)
    if(hit){
      prefetched.delete(key)
      return Promise.resolve(hit)
    }
    return waiting.load(key,signal)
  }
  let predicted=''
  function prefetch(x:number,z:number,stage:(tiles:Map<string,Tile>)=>void){
    if(waiting.size>0||!window.ready||prefetchAbort) return
    const centre=cell(x,z).join(',')
    if(centre===target||centre===predicted) return
    const keys=windowAt(x,z)
    if(keys.some(key=>!files[key])) return
    const controller=prefetchAbort=new AbortController()
    void background(x,z).catch(()=>{})
    // A diagonal can replace five cells. Keep all members of this prediction
    // until the handover and drop stale speculative jobs first.
    for(const key of prefetched.keys()) if(!keys.includes(key)) prefetched.delete(key)
    const jobs=keys.map(async key=>{
      const tile=stream.resident.get(key)??prefetched.get(key)??await waiting.load(key,controller.signal)
      if(!controller.signal.aborted&&!stream.resident.has(key)) prefetched.set(key,tile)
      return [key,tile] as const
    })
    Promise.all(jobs).then(entries=>{
      if(controller.signal.aborted) return
      predicted=centre
      stage(new Map(entries))
    }).catch(error=>{
      if(!controller.signal.aborted) console.warn('Cell prefetch failed',error)
    }).finally(()=>{
      if(prefetchAbort===controller) prefetchAbort=undefined
    })
  }
  function loadAt(x:number,z:number,afterPublish:()=>void,publish:()=>void,onFailure?:()=>void){
    const key=cell(x,z).join(',')
    if(key!==target||performance.now()>=retryAt){
      if(prefetchAbort){prefetchAbort.abort();prefetchAbort=undefined}
      if(key!==target) failures=0
      retryAt=Infinity
      predicted=''
      target=key
      window.ready=false
      stream.move(x,z,loadTile,()=>{
        const start=probe?performance.now():0
        publish()
        probe?.publish(key,performance.now()-start)
      },background(x,z)).then(ok=>{
        if(!ok||target!==key) return
        failures=0
        window.ready=true
        afterPublish()
      }).catch(error=>{
        if(target!==key) return
        if(onFailure){target='';onFailure();return}
        // Keep the last complete window on screen. A transient file read
        // failure must not latch the target or cause a retry on every frame.
        retryAt=performance.now()+Math.min(8000,500*2**failures++)
        document.querySelector('output')!.textContent=String(error)
        console.error(error)
      })
    }
    initial.clear()
    return key
  }
  return {stream,waiting,loadAt,prefetch,prime,invalidatePrediction(){predicted=''}}
}
