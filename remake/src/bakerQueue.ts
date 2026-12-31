// A single worker can only bake one cell at a time. Send one extra to cover
// message latency, leaving the rest cancellable on this side of postMessage.
export class BakerQueue<T> {
  private serial=0
  private active=new Set<number>()
  private jobs=new Map<number,{
    key:string
    resolve:(tile:T)=>void
    reject:(error:Error)=>void
  }>()
  constructor(private send:(id:number,key:string)=>void,private maxActive=2){}
  get size(){return this.jobs.size}
  has(id:number){return this.jobs.has(id)}
  release(id:number){
    this.active.delete(id)
    this.pump()
  }

  load=(key:string,signal:AbortSignal)=>new Promise<T>((resolve,reject)=>{
    signal.throwIfAborted()
    const id=++this.serial
    this.jobs.set(id,{key,resolve,reject})
    signal.addEventListener('abort',()=>{
      if(this.jobs.delete(id)) reject(new Error('Cancelled'))
    },{once:true})
    this.pump()
  })

  // The initial window is mandatory. Hand all of it to the workers before
  // synchronous scene setup occupies the main thread.
  prime(keys:string[]){
    const signal=new AbortController().signal
    const limit=this.maxActive
    this.maxActive=keys.length
    try{return new Map(keys.map(key=>[key,this.load(key,signal)]))}
    finally{this.maxActive=limit}
  }

  private pump(){
    for(const [id,{key}] of this.jobs){
      if(this.active.size>=this.maxActive) break
      if(this.active.has(id)) continue
      this.active.add(id)
      this.send(id,key)
    }
  }

  complete(id:number,tile:T){
    this.active.delete(id)
    this.jobs.get(id)?.resolve(tile)
    this.jobs.delete(id)
    this.pump()
  }

  fail(error:Error){
    for(const job of this.jobs.values()) job.reject(error)
    this.jobs.clear()
    this.active.clear()
  }
}
