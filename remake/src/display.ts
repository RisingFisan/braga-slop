import {NeutralToneMapping,PCFShadowMap,type Scene,type Camera} from 'three'
import {PMREMGenerator,RenderPipeline,WebGPURenderer,type CubeRenderTarget,type Node} from 'three/webgpu'
import {mix,pass,vec4} from 'three/tsl'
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
  resize(width:number,height:number):void
  draw(camera:Camera):void
  bakeEnvironment(envScene:Scene):void
}
export interface DisplayOptions {
  forceWebGL?:boolean
  post?:boolean
}
export function parseBackend(search:string):DisplayOptions {
  const params=new URLSearchParams(search)
  const value=params.get('backend')?.toLowerCase()
  const post=params.get('post')?.toLowerCase()
  return {
    forceWebGL:value==='webgl'||value==='webgl2'||params.has('webgl'),
    post:post!=='0'&&post!=='off'&&post!=='false'
  }
}
export function createDisplay(scene:Scene,probe?:{init(renderer:unknown,scene:Scene):void},options?:DisplayOptions):Display {
  const renderer=new WebGPURenderer({
    antialias:true,alpha:false,reversedDepthBuffer:true,
    forceWebGL:options?.forceWebGL,trackTimestamp:!!probe
  })
  const pixelRatio=()=>Math.min(globalThis.devicePixelRatio||1,2)
  renderer.setPixelRatio(pixelRatio())
  renderer.toneMapping=NeutralToneMapping
  renderer.toneMappingExposure=1.02
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=PCFShadowMap
  let backend:Backend|undefined
  let pmrem:PMREMGenerator|undefined
  let envTarget:CubeRenderTarget|undefined
  let pipeline:RenderPipeline|undefined
  const usePost=options?.post!==false
  function ensurePipeline(camera:Camera){
    if(pipeline) return pipeline
    const scenePass=pass(scene,camera)
    const sceneColor=scenePass.getTextureNode('output')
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
    const bloomPass=bloom(sceneColor,.2,.45,1.35)
    pipeline=new RenderPipeline(renderer,vec4(sceneColor.rgb.mul(occlusion),sceneColor.a).add(bloomPass))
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
    resize:(w,h)=>{renderer.setPixelRatio(pixelRatio());renderer.setSize(w,h)},
    draw:camera=>{
      if(usePost) ensurePipeline(camera).render()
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
