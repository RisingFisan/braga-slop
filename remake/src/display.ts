import {NeutralToneMapping,PCFShadowMap,Group,type Mesh,type Scene,type Camera} from 'three'
import {PMREMGenerator,RenderPipeline,WebGPURenderer,type CubeRenderTarget,type Node} from 'three/webgpu'
import {Fn,luminance,mix,pass,vec4} from 'three/tsl'
import {ao} from 'three/addons/tsl/display/GTAONode.js'
import {denoise} from 'three/addons/tsl/display/DenoiseNode.js'
import {bloom} from 'three/addons/tsl/display/BloomNode.js'

export type Backend='webgpu'|'webgl2'

// Keep backend setup and GPU-specific diagnostics outside the city and
// simulation. An asynchronous renderer finishes init before the first frame.
export interface Display {
  canvas:HTMLCanvasElement
  ready:Promise<void>
  readonly backend:Backend|undefined
  readonly scale:number
  readonly post:boolean
  readonly ao:boolean
  readonly bloom:boolean
  resize(width:number,height:number):void
  setScale(scale:number):void
  setPost(enabled:boolean):void
  setEffects(effects:{ao?:boolean;bloom?:boolean}):void
  draw(camera:Camera):void
  prepare(camera:Camera):Promise<void>
  warm(meshes:Mesh[],camera:Camera):Promise<void>
  firstPresentation():Promise<void>
  bakeEnvironment(envScene:Scene):void
}
export interface DisplayOptions {
  forceWebGL?:boolean
  post?:boolean
  ao?:boolean
  bloom?:boolean
  scale?:number
}
function parseToggle(value:string|null):boolean|undefined {
  const v=value?.toLowerCase()
  if(v==='1'||v==='on'||v==='true') return true
  if(v==='0'||v==='off'||v==='false') return false
  return undefined
}
export function parseBackend(search:string):DisplayOptions {
  const params=new URLSearchParams(search)
  const value=params.get('backend')?.toLowerCase()
  const post=parseToggle(params.get('post'))
  const aoFlag=parseToggle(params.get('ao'))
  const bloomFlag=parseToggle(params.get('bloom'))
  return {
    forceWebGL:value==='webgl'||value==='webgl2'||params.has('webgl'),
    post:post===true,
    ao:aoFlag??post,
    bloom:bloomFlag??post
  }
}
export function createDisplay(scene:Scene,probe?:{init(renderer:unknown,scene:Scene):void},options?:DisplayOptions):Display {
  const renderer=new WebGPURenderer({
    antialias:true,alpha:false,reversedDepthBuffer:true,
    forceWebGL:options?.forceWebGL,trackTimestamp:!!probe
  })
  let pixelScale=Math.max(.5,Math.min(1,options?.scale??1))
  let width=1,height=1
  renderer.setPixelRatio(pixelScale)
  renderer.toneMapping=NeutralToneMapping
  renderer.toneMappingExposure=1.02
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=PCFShadowMap
  let backend:Backend|undefined
  let pmrem:PMREMGenerator|undefined
  let envTarget:CubeRenderTarget|undefined
  let pipeline:RenderPipeline|undefined
  let pipelineMode:''|'ao'|'bloom'|'both'=''
  let disposables:{dispose?:()=>void}[]=[]
  let useAO=options?.ao??(options?.post===true)
  let useBloom=options?.bloom??(options?.post===true)
  function disposePipeline(){
    for(const item of disposables) item.dispose?.()
    disposables=[]
    pipeline=undefined
    pipelineMode=''
  }
  function ensurePipeline(camera:Camera){
    const mode:'ao'|'bloom'|'both'=useAO&&useBloom?'both':useAO?'ao':'bloom'
    if(pipeline&&pipelineMode===mode) return pipeline
    disposePipeline()
    const scenePass=pass(scene,camera)
    const sceneColor=scenePass.getTextureNode('output')
    let baseRgb=sceneColor.rgb
    if(useAO){
      const sceneDepth=scenePass.getTextureNode('depth')
      const aoPass=ao(sceneDepth,null as never,camera)
      aoPass.resolutionScale=.5
      aoPass.radius.value=.75
      aoPass.thickness.value=1.1
      aoPass.samples.value=12
      const denoisePass=denoise(aoPass.getTextureNode(),sceneDepth,null as never,camera)
      denoisePass.radius.value=4
      denoisePass.lumaPhi.value=6
      denoisePass.depthPhi.value=4
      denoisePass.normalPhi.value=4
      const occlusion=mix(1,(denoisePass as unknown as Node<'vec4'>).r,.48)
      baseRgb=baseRgb.mul(occlusion)
      disposables.push(aoPass,denoisePass)
    }
    let output:Node<'vec4'>=vec4(baseRgb,sceneColor.a)
    if(useBloom){
      const bloomPass=bloom(sceneColor,.085,.28,1.55)
      bloomPass.smoothWidth.value=.45
      bloomPass.highPassFn=Fn(({input,threshold,smoothWidth}:{
        input:Node<'vec4'>;threshold:Node<'float'>;smoothWidth:Node<'float'>
      })=>{
        const rgb=input.rgb.max(0).min(6.0)
        const luma=luminance(rgb)
        const knee=smoothWidth.max(.05)
        const soft=luma.sub(threshold).add(knee).clamp(0,knee.mul(2))
        const curve=soft.mul(soft).div(knee.mul(4).add(1e-5))
        const excess=curve.max(luma.sub(threshold)).max(0)
        const scale=excess.div(luma.max(1e-5))
        return vec4(rgb.mul(scale),0)
      })
      output=output.add(bloomPass)
      disposables.push(bloomPass)
    }
    disposables.push(scenePass)
    pipeline=new RenderPipeline(renderer,output)
    disposables.push(pipeline as unknown as {dispose?:()=>void})
    pipelineMode=mode
    return pipeline
  }
  const ready=renderer.init().then(()=>{
    backend='isWebGPUBackend' in renderer.backend&&renderer.backend.isWebGPUBackend?'webgpu':'webgl2'
    pmrem=new PMREMGenerator(renderer)
    probe?.init(renderer,scene)
  })
  return {
    canvas:renderer.domElement,ready,
    get backend(){return backend},
    get scale(){return pixelScale},
    get post(){return useAO||useBloom},
    get ao(){return useAO},
    get bloom(){return useBloom},
    resize:(w,h)=>{width=w;height=h;renderer.setPixelRatio(pixelScale);renderer.setSize(w,h)},
    setScale:next=>{
      const s=Math.max(.5,Math.min(1,next))
      if(Math.abs(s-pixelScale)<.005) return
      pixelScale=s
      renderer.setPixelRatio(pixelScale)
      renderer.setSize(width,height)
    },
    setPost:enabled=>{
      useAO=enabled
      useBloom=enabled
      if(!useAO&&!useBloom) disposePipeline()
    },
    setEffects:effects=>{
      if(effects.ao!==undefined) useAO=effects.ao
      if(effects.bloom!==undefined) useBloom=effects.bloom
      if(!useAO&&!useBloom) disposePipeline()
    },
    async prepare(camera){
      // Submit independent pipelines together. WebGL 2 can also compile
      // in parallel when KHR_parallel_shader_compile is available.
      await renderer.compileAsync(scene,camera)
    },
    async warm(meshes,camera){
      // Project detached batches against the real scene lights. No prefetch
      // geometry participates in the visible frame or the shadow pass.
      const group=new Group()
      for(const mesh of meshes){mesh.frustumCulled=false;group.add(mesh)}
      try{
        return renderer.compileAsync(group,camera,scene)
      }finally{
        group.clear()
        for(const mesh of meshes) mesh.frustumCulled=true
      }
    },
    async firstPresentation(){
      // A WebGPU submission can return while the driver still has seconds
      // of initial work queued. Synchronise only the first playable frame.
      if(backend==='webgpu'){
        const gpu=renderer.backend as unknown as {device:GPUDevice}
        await gpu.device.queue.onSubmittedWorkDone()
      }
    },
    draw:camera=>{
      if(useAO||useBloom) ensurePipeline(camera).render()
      else renderer.render(scene,camera)
    },
    bakeEnvironment(envScene:Scene){
      if(!pmrem) return
      const next=pmrem.fromScene(envScene,0,.1,100)
      envTarget?.dispose()
      envTarget=next
      scene.environment=next.texture
    }
  }
}
