import * as T from 'three'
import {MeshBasicNodeMaterial,type Node} from 'three/webgpu'
import {attribute,cameraProjectionMatrix,cameraViewMatrix,dot,exp,float,mix,positionLocal,smoothstep,step,uniform,uv,varying,vec2,vec3,vec4} from 'three/tsl'
import type {LampPoint} from './lampGrid.js'

export interface LampHalos {
  readonly count:number
  update(lamps:readonly LampPoint[]):void
  sync(lampGainValue:number):void
  setMaxDistance(dist:number):void
  dispose():void
}

// Single instanced draw call rendering soft additive billboard halos around
// streetlamp globes on dusk/night frames (0 draw calls during daylight).
// fog:false prevents aerial haze from turning additive quads into blue squares.
export function createLampHalos(scene:T.Scene,lampGain:Node<'float'>):LampHalos {
  const baseQuad=new T.PlaneGeometry(1,1)
  const basePos=baseQuad.getAttribute('position')
  const baseUv=baseQuad.getAttribute('uv')
  const baseIdx=baseQuad.getIndex()!

  const maxDistU=uniform(190)
  const material=new MeshBasicNodeMaterial({
    transparent:true,
    blending:T.AdditiveBlending,
    depthWrite:false,
    depthTest:true,
    fog:false,
    side:T.FrontSide
  })

  const spec=attribute('haloSpec','vec4')
  const viewCenter=cameraViewMatrix.mul(vec4(spec.xyz,1.0))
  const dist=viewCenter.z.negate().max(.01)
  const isClassic=step(float(0.0),spec.w)
  const baseRadius=spec.w.abs()
  const radius=baseRadius.mul(float(1.0).add(dist.div(110.0).clamp(0.0,.75)))
  const bias=mix(float(.55),float(.42),isClassic)
  // Branchless camera-forward depth nudge: clears the lamp's own iron/hood geometry
  // without ever pulling lamps behind the camera (viewCenter.z > 0) onto the near plane.
  const clampedBias=bias.min(viewCenter.z.negate().sub(.22).max(0.0))
  const zView=viewCenter.z.add(clampedBias)
  const viewPos=vec4(viewCenter.xy.add(positionLocal.xy.mul(radius.mul(2.0))),zView,1.0)
  material.vertexNode=cameraProjectionMatrix.mul(viewPos)

  const vHalo=varying(vec2(dist,isClassic))
  const p=uv().sub(.5).mul(2.0)
  const r2=dot(p,p)
  const edge=float(1.0).sub(smoothstep(0.0,1.0,r2))
  const corona=exp(r2.mul(-4.2)).mul(.24).add(exp(r2.mul(-16.0)).mul(.36)).mul(edge)
  const nearFade=smoothstep(1.1,3.0,vHalo.x)
  const farFade=float(1.0).sub(smoothstep(maxDistU.mul(.78),maxDistU,vHalo.x))
  const mistFade=exp(vHalo.x.mul(-.005)).mul(.72).add(.28)
  const tint=mix(vec3(1.0,.78,.44),vec3(1.0,.66,.30),vHalo.y)
  const intensity=corona.mul(nearFade).mul(farFade).mul(mistFade).mul(lampGain).mul(.85)
  material.colorNode=tint.mul(intensity)
  material.opacityNode=float(1.0)

  let mesh:T.Mesh<T.InstancedBufferGeometry,MeshBasicNodeMaterial>|undefined
  let attr:T.InstancedBufferAttribute|undefined
  let capacity=0
  let count=0
  let lastLampGain=0

  function makeMesh(cap:number){
    const geo=new T.InstancedBufferGeometry()
    geo.setAttribute('position',basePos.clone())
    geo.setAttribute('uv',baseUv.clone())
    geo.setIndex(baseIdx.clone())
    const haloAttr=new T.InstancedBufferAttribute(new Float32Array(cap*4),4)
    geo.setAttribute('haloSpec',haloAttr)
    geo.instanceCount=0
    const next=new T.Mesh(geo,material)
    next.frustumCulled=false
    next.castShadow=false
    next.receiveShadow=false
    next.renderOrder=50
    next.visible=false
    return {next,haloAttr}
  }

  function retireMesh(){
    if(!mesh) return
    mesh.removeFromParent()
    mesh.geometry.dispose()
    mesh.dispose()
    mesh=undefined
    attr=undefined
    capacity=0
  }

  function update(lamps:readonly LampPoint[]){
    const n=lamps.length
    count=n
    if(n===0){
      retireMesh()
      return
    }
    if(!mesh||!attr||n>capacity){
      const nextCap=T.MathUtils.ceilPowerOfTwo(Math.max(64,n))
      retireMesh()
      const created=makeMesh(nextCap)
      mesh=created.next
      attr=created.haloAttr
      capacity=nextCap
      scene.add(mesh)
    }
    const arr=attr.array as Float32Array
    for(let i=0;i<n;i++){
      const l=lamps[i]!
      const o=i*4
      arr[o]=l.x
      arr[o+1]=l.y
      arr[o+2]=l.z
      arr[o+3]=l.classic?1.25:-1.65
    }
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,n*4)
    attr.needsUpdate=true
    mesh.geometry.instanceCount=n
    mesh.visible=lastLampGain>.001
  }

  function sync(lampGainValue:number){
    lastLampGain=lampGainValue
    if(mesh) mesh.visible=count>0&&lampGainValue>.001
  }

  function setMaxDistance(distValue:number){
    maxDistU.value=distValue
  }

  function dispose(){
    retireMesh()
    material.dispose()
    baseQuad.dispose()
  }

  return {
    get count(){return count},
    update,
    sync,
    setMaxDistance,
    dispose
  }
}
