import * as T from 'three'
import {MeshBasicNodeMaterial,type Node} from 'three/webgpu'
import {cameraPosition,cameraProjectionMatrix,cameraViewMatrix,clamp,dot,fog,max,mix,normalize,positionLocal,positionWorld,pow,smoothstep,uniform,varying,vec3,vec4} from 'three/tsl'

// The horizon, aerial fog and sky environment share one radiance model so
// distant streets, reflections and the dome stay consistent across times of day.
export function daylight(scene:T.Scene){
  const sun=new T.DirectionalLight()
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.radius=2
  const span=190,texel=span/2048
  Object.assign(sun.shadow.camera,{left:-span/2,right:span/2,top:span/2,bottom:-span/2,near:1,far:410})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.055
  sun.shadow.bias=-.00032
  const skyLight=new T.HemisphereLight(0xfffaff,0xe5d5c1,1.55)
  const direction=new T.Vector3(),horizon=new T.Color(0xcce4f0),zenith=new T.Color(),ground=new T.Color(0xeddbc6)
  const scatter=uniform(.12),skyGain=uniform(1.08)
  const horizonU=uniform(horizon),zenithU=uniform(zenith),sunU=uniform(direction),groundU=uniform(ground)
  function skyRadiance(dir:Node<'vec3'>,disc:boolean){
    const glow=max(0,dot(dir,sunU))
    const base=mix(horizonU,zenithU,smoothstep(0,.78,max(0,dir.y))).mul(skyGain)
    const halo=pow(glow,18).mul(.55).add(pow(glow,260).mul(.95))
    const solar=disc?halo.add(smoothstep(.99984,.99992,glow).mul(4.5)):halo
    return base.add(vec3(1,.72,.36).mul(solar))
  }
  const skyMaterial=new MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false,fog:false})
  skyMaterial.vertexNode=cameraProjectionMatrix.mul(vec4(cameraViewMatrix.mul(vec4(positionLocal,0)).xyz,1))
  skyMaterial.colorNode=skyRadiance(normalize(varying(positionLocal)),true)
  const sky=new T.Mesh(new T.SphereGeometry(465,32,16),skyMaterial)
  sky.frustumCulled=false
  sky.renderOrder=100
  scene.add(sky,sun,sun.target,skyLight)
  scene.environmentIntensity=.5
  // Directional aerial perspective matching the sky's horizon and sun glow.
  const toFrag=positionWorld.sub(cameraPosition)
  const dist=toFrag.length()
  const fogDir=toFrag.div(dist.max(.001))
  const fogGlow=max(0,dot(fogDir,sunU))
  const aerial=mix(horizonU,zenithU,smoothstep(0,.45,max(0,fogDir.y)).mul(.35)).mul(skyGain)
    .add(vec3(1,.7,.34).mul(pow(fogGlow,6).mul(scatter)))
  scene.fogNode=fog(aerial,clamp(dist.sub(66).div(358),0,1))
  // Miniature sky-and-ground dome baked into a PMREM cubemap for IBL reflections.
  const envScene=new T.Scene()
  const envDir=normalize(varying(positionLocal))
  const envMaterial=new MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false,fog:false})
  envMaterial.colorNode=mix(skyRadiance(envDir,false),groundU.mul(.5),smoothstep(0,-.35,envDir.y))
  envScene.add(new T.Mesh(new T.SphereGeometry(10,24,12),envMaterial))
  const glass=new T.MeshStandardMaterial({color:0xffefd0,roughness:.25})
  const lights=Array.from({length:4},()=>new T.PointLight(0xffbf73,0,13))
  scene.add(...lights)
  let lamps:{x:number;y:number;z:number}[]=[]
  function nearby(x:number,z:number){
    if(!glass.emissiveIntensity) return
    const distance=(p:typeof lamps[number])=>Math.hypot(p.x-x,p.z-z)
    lamps.sort((a,b)=>distance(a)-distance(b))
    lights.forEach((light,i)=>{
      const p=lamps[i]
      if(p) light.position.set(p.x,p.y-.32,p.z)
      light.intensity=p?Math.min(1,Math.max(0,(22-distance(p))/12))*42:0
    })
  }
  const worldUp=new T.Vector3(0,1,0),right=new T.Vector3(),up=new T.Vector3(),origin=new T.Vector3()
  function centre(x:number,y:number,z:number){
    // Snap the shadow frustum to the light-space texel grid to prevent edge shimmer.
    right.crossVectors(worldUp,direction).normalize()
    up.crossVectors(direction,right)
    origin.set(x,y,z)
    const u=Math.round(origin.dot(right)/texel)*texel
    const v=Math.round(origin.dot(up)/texel)*texel
    const w=origin.dot(direction)
    sun.target.position.set(0,0,0)
      .addScaledVector(right,u)
      .addScaledVector(up,v)
      .addScaledVector(direction,w)
    sun.position.copy(sun.target.position).addScaledVector(direction,195)
  }
  function set(late:boolean){
    glass.emissive.setHex(0xffcf80)
    glass.emissiveIntensity=late?3.2:0
    for(const light of lights) light.visible=late
    direction.set(-.83,late?.32:1.28,late?-.54:.71).normalize()
    zenith.setHex(late?0x506e9e:0x4691cf)
    horizon.setHex(late?0xffcda0:0xd5eaf5)
    skyGain.value=late?1.08:1.08
    scatter.value=late?.42:.12
    sun.color.setHex(late?0xffb36b:0xfff1da)
    sun.intensity=late?3.35:2.55
    skyLight.color.setHex(late?0xc0ccf0:0xdceaff)
    ground.setHex(late?0xe4b59a:0xeddbc6)
    skyLight.groundColor.copy(ground)
    skyLight.intensity=late?1.15:1.45
    const {x,y,z}=sun.target.position
    centre(x,y,z)
  }
  return {centre,set,glass,nearby,envScene,publish(points:typeof lamps){lamps=points}}
}
