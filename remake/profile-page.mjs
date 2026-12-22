// Injected by Playwright. Keep sample buffers and GPU queries out of normal play.
export function installProbe(){
  const time=()=>performance.now()
  let renderer,scene,gl,timer,query,serial=0,start,draw,previous
  let phase='',frames=[],jobs=[],commits=[],peak=0,skips=0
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
  window.probe={
    init(r,s){
      renderer=r
      scene=s
      gl=r.getContext()
      timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
      const ext=gl.getExtension('WEBGL_debug_renderer_info')
      this.device={gpu:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
        timer:!!timer,
        shadows:r.shadowMap.enabled,antialias:gl.getContextAttributes().antialias}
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
    publish(key,ms){commits.push({phase,key,ms,t:time()})},
    begin(){
      start=time()
      // Associate an interval with the work that preceded it. Use wall time
      // even when the game clamps its simulation step after a long frame.
      if(previous) previous.dt=start-previous.t
      previous=null
    },
    draw(){
      poll()
      if(phase&&timer&&++serial%8===0&&pending.length<5){
        query=gl.createQuery()
        if(query) gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
      }
      draw=time()
    },
    end(drawn,queue){
      if(query) gl.endQuery(timer.TIME_ELAPSED_EXT)
      const now=time()
      if(!drawn){skips++;return}
      const {x,z,clear,cells,walking}=window.stats
      const {calls,triangles}=renderer.info.render
      if(!this.boot&&window.ready&&walking&&clear&&cells===9&&calls>0){
        this.device.size=[gl.drawingBufferWidth,gl.drawingBufferHeight]
        this.boot={ms:now,initJobs:jobs.length,firstPublish:commits[0],x,z}
      }
      if(!phase) return
      const agents=window.activity.agents
      const people=agents.reduce((n,a)=>n+Number(a.foot),0)
      const row={phase,t:start,cpu:now-start,render:now-draw,calls,triangles,people,cars:agents.length-people,
        x,z,cells,queue,ready:window.ready,clear:walking?clear:window.drive?.clear??true}
      frames.push(row)
      previous=row
      if(query){pending.push({query,row});query=null}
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
      return {...renderer.info.memory,programs:renderer.info.programs.length,sceneBytes:Math.round(bytes),
        outstanding:outstanding.size,cells:window.stats.cells,x:window.stats.x,z:window.stats.z}
    },
    async lap(){
      frames=[];jobs=[];commits=[];skips=peak=0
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
        await wait(()=>until()||time()-t>limit,limit+5000)
        for(const code of keys) key(code,false)
        await wait(()=>window.ready)
        phase=''
        legs.push({name,ms:time()-t,distance:Math.hypot(window.stats.x-x,window.stats.z-z),
          reached:until(),skips:skips-before})
      }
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
      await frame()
      poll()
      const result={frames,jobs,commits,peak,legs,jumps,resources:this.snapshot()}
      frames=[];jobs=[];commits=[]
      return result
    }
  }
}
