// Injected by Playwright. Keep sample buffers and GPU queries out of normal play.
export function installProbe(){
  const time=()=>performance.now()
  let renderer,scene,gl,timer,query,serial=0,start,draw,previous
  let webgpu=false,hasTimestamp=false,sampled=false,resolving=null
  let phase='',frames=[],jobs=[],commits=[],peak=0,skips=0
  let stages=[],queued=0
  let prepared,renderEnd,disposeEnd,buffers=0,bytes=0
  // Count allocation calls on the actual device only in benchmark pages.
  function watch(target,name,count){
    const original=target?.[name]
    if(!original) return
    target[name]=function(...args){
      const result=original.apply(this,args)
      count(...args)
      return result
    }
  }
  const outstanding=new Map(),pending=[]
  function poll(){
    if(!timer) return
    const reset=gl.getParameter(timer.GPU_DISJOINT_EXT)
    while(pending.length&&(reset||gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE))){
      const {query,row}=pending.shift()
      if(!reset) row.gpu=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6
      gl.deleteQuery(query)
    }
  }
  function drawingBufferSize(){
    if(gl?.drawingBufferWidth) return [gl.drawingBufferWidth,gl.drawingBufferHeight]
    if(renderer.getDrawingBufferSize){
      const size={x:0,y:0,set(x,y){this.x=x;this.y=y;return this},floor(){this.x=Math.floor(this.x);this.y=Math.floor(this.y);return this}}
      renderer.getDrawingBufferSize(size)
      return [size.x,size.y]
    }
    return [renderer.domElement.width,renderer.domElement.height]
  }
  window.probe={
    init(r,s){
      renderer=r
      scene=s
      webgpu=!!r.isWebGPURenderer
      const backend=r.backend
      if(webgpu&&backend?.isWebGPUBackend){
        watch(backend.device,"createBuffer",desc=>{buffers++;bytes+=desc.size})
        gl=null
        timer=null
        hasTimestamp=!!backend.trackTimestamp
        if(hasTimestamp) backend.trackTimestamp=false
        const info=backend.device?.adapterInfo
        const gpu=info?.description||[info?.vendor,info?.architecture,info?.device].filter(Boolean).join(' ')||'WebGPU'
        this.device={backend:'webgpu',gpu,timer:hasTimestamp,
          shadows:r.shadowMap.enabled,antialias:r.samples>0||!!backend.parameters?.antialias}
        return
      }
      gl=backend?.gl??r.getContext?.()
      watch(gl,'createBuffer',()=>buffers++)
      watch(gl,'bufferData',(_,data,usage,offset,length)=>{
        bytes+=typeof data==='number'?data:length?length*(data.BYTES_PER_ELEMENT??1):data?.byteLength??0
      })
      const ext=gl?.getExtension?.('WEBGL_debug_renderer_info')
      const gpu=gl?.getParameter?.(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'WebGL 2'
      if(webgpu&&backend){
        timer=null
        hasTimestamp=!!(backend.trackTimestamp&&backend.disjoint)
        if(hasTimestamp) backend.trackTimestamp=false
        this.device={backend:'webgl2',gpu,timer:hasTimestamp,
          shadows:r.shadowMap.enabled,antialias:r.samples>0||!!gl?.getContextAttributes?.()?.antialias}
        return
      }
      timer=gl?.getExtension?.('EXT_disjoint_timer_query_webgl2')??null
      this.device={backend:'webgl2',gpu,timer:!!timer,
        shadows:r.shadowMap.enabled,antialias:!!gl?.getContextAttributes?.()?.antialias}
    },
    request(id,key){
      outstanding.set(id,{key,t:time()})
      peak=Math.max(peak,outstanding.size)
    },
    result(id,bake,parse){
      const {key,t}=outstanding.get(id)
      outstanding.delete(id)
      jobs.push({phase,key,bake,parse,total:time()-t})
    },
    staged(key,ms){stages.push({phase,key,ms,t:time()})},
    prepared(ms){prepared=ms},
    publish(key,ms){
      commits.push({phase,key,ms,prepare:prepared,commit:ms-prepared,t:time()})
      prepared=undefined
    },
    rendered(){renderEnd=time()},
    disposed(){disposeEnd=time()},
    begin(){
      start=time()
      renderEnd=disposeEnd=undefined
      // Associate an interval with the work that preceded it. Use wall time
      // even when the game clamps its simulation step after a long frame.
      if(previous) previous.dt=start-previous.t
      previous=null
    },
    draw(){
      if(webgpu){
        if(phase&&hasTimestamp&&!resolving&&++serial%8===0){
          renderer.backend.trackTimestamp=true
          sampled=true
        }
      }else{
        poll()
        if(phase&&timer&&++serial%8===0&&pending.length<5){
          query=gl.createQuery()
          if(query) gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
        }
      }
      draw=time()
    },
    end(drawn,queue){
      queued=queue
      if(query) gl.endQuery(timer.TIME_ELAPSED_EXT)
      const now=time()
      const allocated={buffers,bytes}
      buffers=bytes=0
      if(!drawn){
        if(sampled){sampled=false;renderer.backend.trackTimestamp=false}
        skips++
        return
      }
      const {x,z,clear,cells,walking}=window.stats
      const renderInfo=renderer.info.render
      const calls=webgpu?renderInfo.drawCalls:renderInfo.calls
      const triangles=renderInfo.triangles
      if(!this.boot&&window.ready&&walking&&clear&&cells===9&&calls>0){
        this.device.size=drawingBufferSize()
        const marks=Object.fromEntries(performance.getEntriesByType('mark')
          .filter(m=>m.name.startsWith('city-')).map(m=>[m.name,m.startTime]))
        const terrainBytes=performance.getEntriesByType('mark')
          .filter(m=>m.name.endsWith('-terrain')).map(m=>m.detail.bytes)
        this.boot={ms:now,marks,terrainBytes,initJobs:jobs.length,firstPublish:commits[0],x,z}
      }
      if(!phase){
        if(sampled){sampled=false;renderer.backend.trackTimestamp=false}
        return
      }
      const agents=window.activity.agents
      const people=agents.reduce((n,a)=>n+Number(a.foot),0)
      const row={phase,t:start,scale:window.graphics?.scale,cpu:now-start,render:(renderEnd??now)-draw,dispose:disposeEnd-renderEnd,...allocated,calls,triangles,people,cars:agents.length-people,
        x,z,cells,queue,ready:window.ready,clear:walking?clear:window.drive?.clear??true}
      frames.push(row)
      previous=row
      if(sampled){
        sampled=false
        const pendingResolve=renderer.resolveTimestampsAsync('render')
        renderer.backend.trackTimestamp=false
        resolving=pendingResolve.then(ms=>{
          if(Number.isFinite(ms)&&ms>0) row.gpu=ms
        },()=>{}).finally(()=>{resolving=null})
      }else if(query){
        pending.push({query,row})
        query=null
      }
    },
    // Count unique scene buffers, including hidden pooled actors. The estimate
    // excludes render targets, the framebuffer and driver-side overhead.
    snapshot(){
      const buffers=new Set(),textures=new Set()
      scene.traverse(obj=>{
        const geo=obj.geometry
        if(!geo) return
        for(const a of [...Object.values(geo.attributes),geo.index]) if(a) buffers.add(a.array)
        const map=obj.material?.map
        if(map?.image) textures.add(map)
      })
      let bytes=0
      for(const b of buffers) bytes+=b.byteLength
      for(const t of textures) bytes+=t.image.width*t.image.height*4*(t.generateMipmaps?4/3:1)
      const programs=renderer.info.programs?renderer.info.programs.length:renderer.info.memory.programs
      return {...renderer.info.memory,programs,sceneBytes:Math.round(bytes),
        outstanding:Math.max(queued,outstanding.size),cells:window.stats.cells,x:window.stats.x,z:window.stats.z}
    },
    async lap(mall){
      frames=[];jobs=[];commits=[];stages=[];skips=peak=0
      const jumps=[],legs=[]
      const key=(code,down)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
      const tap=code=>{key(code,true);key(code,false)}
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const wait=async(test,timeout=5000)=>{
        const t=time()
        do{
          await frame()
          if(test()) return
        }while(time()-t<timeout)
        throw Error('Route timeout in '+phase+' at '+JSON.stringify(window.stats))
      }
      async function jump(codes,check){
        phase=''
        const t=time(),before=skips
        for(const code of codes){tap(code);await frame()}
        await wait(()=>window.ready&&check()&&!outstanding.size)
        jumps.push({codes,ms:time()-t,skips:skips-before})
      }
      async function leg(name,keys,until,limit){
        const {x,z}=window.stats,t=time(),before=skips
        phase=name
        for(const code of keys) key(code,true)
        let firstMove
        await wait(()=>{
          if(firstMove===undefined&&Math.hypot(window.stats.x-x,window.stats.z-z)>.01) firstMove=time()
          return until()||time()-t>limit
        },limit+5000)
        for(const code of keys) key(code,false)
        await wait(()=>window.ready)
        phase=''
        legs.push({name,firstMove,ms:time()-t,distance:Math.hypot(window.stats.x-x,window.stats.z-z),
          reached:until(),skips:skips-before})
      }
      if(mall){
        const {id,x,z,angle}=mall
        const depth=()=>(window.stats.x-x)*Math.sin(angle)-(window.stats.z-z)*Math.cos(angle)
        await leg('sprint',['ShiftLeft','KeyW'],()=>window.venueId===id&&depth()>=12,6000)
        await jump(['Digit2'],()=>window.drive?.clear&&!window.indoors)
        await jump(['KeyV'],()=>window.stats.walking&&window.venueId===id)
        await leg('exit',['ShiftLeft','KeyS'],()=>!window.indoors&&depth()<=-3,6000)
        await jump(['KeyR'],()=>window.stats.walking&&depth()<=-6.99)
      }else{
        await leg('sprint',['ShiftLeft','KeyW'],()=>window.stats.x>=-345,4000)
        tap('KeyF')
        await leg('flight',['ShiftLeft','KeyW','KeyQ'],()=>window.stats.x>=-180,6500)
        // Turn around with the same delta as a camera drag, then fly back.
        document.querySelector('body > canvas').dispatchEvent(new PointerEvent('pointermove',
          {buttons:1,movementX:Math.round(Math.PI/.004)}))
        await leg('return',['ShiftLeft','KeyW'],()=>window.stats.x<=-350,6500)
        await jump(['Digit2'],()=>window.drive?.clear&&window.stats.z>330)
        await leg('drive',['KeyW'],()=>window.stats.z<=274,9000)
        await jump(['Digit5','Digit1','Digit4','Digit3'],()=>window.drive?.clear&&window.stats.x>650)
        await jump(['Digit6'],()=>window.drive?.clear&&window.lower&&window.stats.x<750)
        await leg('underpass',['KeyW'],()=>!window.lower&&window.stats.x>=856,10500)
        const {x,z,cos,sin}=window.fixture.cafe
        const depth=()=>(window.stats.x-x)*sin-(window.stats.z-z)*cos
        await jump(['KeyV','KeyI'],()=>window.stats.walking&&Math.abs(depth()+2.4)<.01)
        await leg('enter',['ShiftLeft','KeyW'],()=>window.indoors&&depth()>4,3500)
        await leg('exit',['ShiftLeft','KeyS'],()=>!window.indoors&&depth()<-1,3500)
        await jump(['KeyR'],()=>window.stats.walking&&window.stats.x===-359.8)
      }
      // A file read can be queued before its worker request is posted.
      // Let the final prefetch finish before taking the residency sample.
      await wait(()=>window.ready&&!queued&&!outstanding.size)
      poll()
      if(resolving) await resolving
      const result={frames,jobs,commits,stages,peak,legs,jumps,resources:this.snapshot()}
      frames=[];jobs=[];commits=[]
      return result
    }
  }
}
