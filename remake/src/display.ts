import {PCFShadowMap,WebGLRenderer,type Scene,type Camera} from 'three'

// Keep backend setup and GPU-specific diagnostics outside the city and
// simulation. An asynchronous renderer can finish init before the first frame.
export interface Display {
  canvas:HTMLCanvasElement
  ready:Promise<void>
  resize(width:number,height:number):void
  draw(camera:Camera):void
}
export function createDisplay(scene:Scene,probe?:{init(renderer:unknown,scene:Scene):void}):Display {
  const renderer=new WebGLRenderer({antialias:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=PCFShadowMap
  probe?.init(renderer,scene)
  return {
    canvas:renderer.domElement,ready:Promise.resolve(),
    resize:(w,h)=>renderer.setSize(w,h),
    draw:camera=>renderer.render(scene,camera)
  }
}
