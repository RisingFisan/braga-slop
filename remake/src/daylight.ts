import * as T from 'three'
import {MeshBasicNodeMaterial,MeshStandardNodeMaterial,type LightsNode,type Node} from 'three/webgpu'
import {cameraPosition,cameraProjectionMatrix,cameraViewMatrix,clamp,dot,exp,float,fog,lights as lightsNode,max,mix,normalize,positionLocal,positionWorld,pow,smoothstep,uniform,varying,vec3,vec4} from 'three/tsl'
import {CSMShadowNode} from 'three/addons/csm/CSMShadowNode.js'

export interface DaylightOptions {
  cascades?:0|2|3
  mapSize?:number
  maxFar?:number
  splits?:readonly number[]
  radius?:number
  heroShadows?:number
}

// Stylised daily cycle. 0 is daylight, 1 is golden hour and 2 is night.
export function lightingAt(seconds:number){
  const hour=seconds%86400/3600
  const twilight=Math.abs(hour-12.5)-4.5
  const level=T.MathUtils.smoothstep(twilight,0,1)+T.MathUtils.smoothstep(twilight,1,2)
  const name=level===0?'Day':level===2?'Night':hour<12?'Sunrise':'Sunset'
  return {level,name}
}

// The horizon, aerial fog and sky environment share one radiance model so
// distant streets, reflections and the dome stay consistent across times of day.
export function daylight(scene:T.Scene,options?:DaylightOptions){
  const cascades=options?.cascades??2
  const mapSize=options?.mapSize??1536
  const maxFar=options?.maxFar??225
  const radius=options?.radius??2
  const defaultSplits=cascades===2?[0.16,1]:[0.10,0.32,1]
  const splits=options?.splits??defaultSplits
  const sun=new T.DirectionalLight()
  sun.castShadow=true
  sun.shadow.mapSize.set(mapSize,mapSize)
  sun.shadow.radius=radius
  let span=cascades>0?190:Math.min(220,Math.max(120,maxFar))
  let texel=span/mapSize
  Object.assign(sun.shadow.camera,{left:-span/2,right:span/2,top:span/2,bottom:-span/2,near:1,far:cascades>0?600:410})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=cascades>0?.045:.055
  sun.shadow.bias=cascades>0?-.00022:-.00032
  let activeSplits=splits.length===cascades?[...splits]:Array.from({length:cascades},(_,i)=>(i+1)/cascades)
  let csm:CSMShadowNode|undefined
  if(cascades>0){
    csm=new CSMShadowNode(sun,{
      cascades,
      maxFar,
      mode:'custom',
      lightMargin:160,
      customSplitsCallback:(_n,_near,_far,target)=>{
        for(const b of activeSplits) target.push(b)
      }
    })
    csm.fade=true
    ;(sun.shadow as T.DirectionalLightShadow&{shadowNode?:CSMShadowNode}).shadowNode=csm
  }
  const skyLight=new T.HemisphereLight(0xfffaff,0xe5d5c1,1.55)
  const outdoorLights:LightsNode=lightsNode([sun,skyLight])
  const direction=new T.Vector3(),horizon=new T.Color(0xcce4f0),zenith=new T.Color(),ground=new T.Color(0xeddbc6)
  const scatter=uniform(.12),skyGain=uniform(1.08),sunGain=uniform(1)
  const horizonU=uniform(horizon),zenithU=uniform(zenith),sunU=uniform(direction),groundU=uniform(ground)
  function skyRadiance(dir:Node<'vec3'>,disc:boolean){
    const glow=max(0,dot(dir,sunU))
    const base=mix(horizonU,zenithU,smoothstep(0,.78,max(0,dir.y))).mul(skyGain)
    const halo=pow(glow,18).mul(.55).add(pow(glow,260).mul(.95))
    const solar=disc?halo.add(smoothstep(.99984,.99992,glow).mul(4.5)):halo
    return base.add(vec3(1,.72,.36).mul(solar).mul(sunGain))
  }
  const skyMaterial=new MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false,fog:false})
  skyMaterial.vertexNode=cameraProjectionMatrix.mul(vec4(cameraViewMatrix.mul(vec4(positionLocal,0)).xyz,1))
  skyMaterial.colorNode=skyRadiance(normalize(varying(positionLocal)),true)
  const sky=new T.Mesh(new T.SphereGeometry(1600,32,16),skyMaterial)
  sky.frustumCulled=false
  sky.renderOrder=100
  scene.add(sky,sun,sun.target,skyLight)
  let baseSky=1.45,baseEnv=.5,indoorBlend=0
  scene.environmentIntensity=baseEnv
  // Directional aerial perspective matching the sky's horizon and sun glow.
  const toFrag=positionWorld.sub(cameraPosition)
  const dist=toFrag.length()
  const fogDir=toFrag.div(dist.max(.001))
  const fogGlow=max(0,dot(fogDir,sunU))
  const aerial=mix(horizonU,zenithU,smoothstep(0,.45,max(0,fogDir.y)).mul(.35)).mul(skyGain)
    .add(vec3(1,.7,.34).mul(pow(fogGlow,6).mul(scatter)))
  const haze=float(1).sub(exp(dist.sub(75).max(0).mul(-.00155)))
  const horizonFade=dist.smoothstep(950,1450)
  scene.fogNode=fog(aerial,clamp(haze.max(horizonFade),0,1))
  // Miniature sky-and-ground dome baked into a PMREM cubemap for IBL reflections.
  const envScene=new T.Scene()
  const envDir=normalize(varying(positionLocal))
  const envMaterial=new MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false,fog:false})
  envMaterial.colorNode=mix(skyRadiance(envDir,false),groundU.mul(.5),smoothstep(0,-.35,envDir.y))
  envScene.add(new T.Mesh(new T.SphereGeometry(10,24,12),envMaterial))
  const glass=new MeshStandardNodeMaterial({color:0xffefd0,roughness:.25})
  glass.lightsNode=outdoorLights
  const lights=Array.from({length:6},()=>new T.PointLight(0xffbf73,0,13,2))
  let heroBudget=Math.max(0,Math.min(2,options?.heroShadows??2))
  const heroLights=Array.from({length:2},()=>{
    const spot=new T.SpotLight(0xffe6c8,0,10.5,Math.PI*.44,.72,2)
    spot.castShadow=true
    spot.shadow.mapSize.set(512,512)
    spot.shadow.radius=2.2
    spot.shadow.bias=-.0005
    spot.shadow.normalBias=.018
    spot.shadow.camera.near=.14
    spot.shadow.camera.far=10.5
    spot.shadow.camera.updateProjectionMatrix()
    spot.shadow.autoUpdate=false
    return spot
  })
  scene.add(...lights,...heroLights,...heroLights.map(s=>s.target))
  const actorLights:LightsNode=lightsNode([sun,skyLight,...lights])
  const lampGain=uniform(0)
  type Fixture={x:number;y:number;z:number;indoor?:boolean;mall?:boolean;tint?:number;hero?:boolean}
  let lamps:Fixture[]=[]
  function applyAmbient(){
    skyLight.intensity=baseSky*(1-.58*indoorBlend)
    scene.environmentIntensity=baseEnv*(1-.45*indoorBlend)
  }
  function zeroHeroLights(){
    for(const spot of heroLights){
      spot.intensity=0
      spot.shadow.autoUpdate=false
    }
  }
  function nearby(x:number,z:number,indoors=false,y?:number,dt=0){
    const target=indoors?1:0
    indoorBlend=dt>0?indoorBlend+(target-indoorBlend)*Math.min(1,dt*6):target
    if(Math.abs(indoorBlend-target)<.002) indoorBlend=target
    applyAmbient()
    const active=lampGain.value>0||indoorBlend>.01
    if(!active){
      for(const light of lights) light.intensity=0
      zeroHeroLights()
      return
    }
    // Outdoor streetlights are shaded globally by lampGrid; this pool drives indoor fixtures only.
    const candidates=lamps.filter(p=>p.indoor)
    const distOf=(p:Fixture)=>indoors&&y!==undefined?Math.hypot(p.x-x,(p.y-y)*3,p.z-z):Math.hypot(p.x-x,p.z-z)
    candidates.sort((a,b)=>distOf(a)-distOf(b))
    const heroPicks=heroBudget>0&&(indoors||lampGain.value>.05)
      ?candidates.filter(p=>p.hero&&(indoors||(!p.mall&&distOf(p)<14))).slice(0,heroBudget)
      :[]
    const owned=new Set(heroPicks)
    heroLights.forEach((spot,i)=>{
      const p=heroPicks[i]
      if(!p){spot.intensity=0;spot.shadow.autoUpdate=false;return}
      const d=distOf(p)
      spot.color.setHex(p.tint??(p.mall?0xfff0d4:0xffe6c8))
      if(p.mall){
        spot.position.set(p.x,p.y-.25,p.z)
        spot.target.position.set(p.x,p.y-5.25,p.z)
        spot.distance=18
        spot.angle=Math.PI*.42
        spot.penumbra=.68
        const fade=T.MathUtils.smoothstep(d,22,40)
        spot.intensity=(1-fade)*(32+14*lampGain.value)*Math.max(indoorBlend,lampGain.value)
        if(spot.shadow.camera.near!==.35||spot.shadow.camera.far!==18){
          spot.shadow.camera.near=.35
          spot.shadow.camera.far=18
          spot.shadow.camera.updateProjectionMatrix()
        }
      }else{
        spot.position.set(p.x,p.y-.14,p.z)
        spot.target.position.set(p.x,p.y-2.6,p.z)
        spot.distance=10.5
        spot.angle=Math.PI*.44
        spot.penumbra=.72
        if(indoors){
          const fade=T.MathUtils.smoothstep(d,12,22)
          spot.intensity=(1-fade)*(12+8*lampGain.value)*Math.max(indoorBlend,lampGain.value)
        }else{
          const fade=T.MathUtils.smoothstep(d,8,14)
          spot.intensity=(1-fade)*11*lampGain.value
        }
        if(spot.shadow.camera.near!==.14||spot.shadow.camera.far!==10.5){
          spot.shadow.camera.near=.14
          spot.shadow.camera.far=10.5
          spot.shadow.camera.updateProjectionMatrix()
        }
      }
      spot.target.updateMatrixWorld()
      spot.shadow.autoUpdate=spot.intensity>.05
    })
    lights.forEach((light,i)=>{
      const p=candidates[i]
      if(!p){light.intensity=0;return}
      const d=distOf(p)
      const fill=owned.has(p)?.35:1
      light.color.setHex(p.tint??(p.mall?0xfff0d4:0xffe6c8))
      light.position.set(p.x,p.y-(p.mall?.25:.14),p.z)
      if(!indoors){
        light.distance=7.5
        const fade=T.MathUtils.smoothstep(d,18,36)
        light.intensity=(1-fade)*9*lampGain.value*fill
      }else if(p.mall){
        light.distance=16
        const fade=T.MathUtils.smoothstep(d,26,48)
        light.intensity=(1-fade)*(28+12*lampGain.value)*Math.max(indoorBlend,lampGain.value)*fill
      }else{
        light.distance=9.5
        const fade=T.MathUtils.smoothstep(d,14,24)
        light.intensity=(1-fade)*(9+7*lampGain.value)*Math.max(indoorBlend,lampGain.value)*fill
      }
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
  const color=new T.Color()
  function set(level:number){
    const warm=Math.min(1,level),night=Math.max(0,level-1)
    const tint=(target:T.Color,day:number,dusk:number,dark:number)=>
      target.setHex(day).lerp(color.setHex(dusk),warm).lerp(color.setHex(dark),night)
    lampGain.value=T.MathUtils.smoothstep(level,.35,1)
    glass.emissive.setHex(0xffcf80)
    glass.emissiveIntensity=lampGain.value*3.2
    if(!(lampGain.value>0||indoorBlend>.01)){
      for(const light of lights) light.intensity=0
      zeroHeroLights()
    }
    direction.set(-.83,1.28-.96*warm,.71-1.25*warm).normalize()
    tint(zenith,0x4691cf,0x506e9e,0x101c38)
    tint(horizon,0xd5eaf5,0xffcda0,0x405176)
    sunGain.value=1-night
    scatter.value=(.12+.30*warm)*(1-night)
    tint(sun.color,0xfff1da,0xffb36b,0xabc8ff)
    sun.intensity=T.MathUtils.lerp(2.55+.8*warm,.38,night)
    tint(skyLight.color,0xdceaff,0xc0ccf0,0x91afe5)
    tint(ground,0xeddbc6,0xe4b59a,0x586684)
    skyLight.groundColor.copy(ground)
    baseSky=1.45-.30*warm-.55*night
    applyAmbient()
    const {x,y,z}=sun.target.position
    centre(x,y,z)
  }
  function updateCascades(){
    if(csm?.camera) csm.updateFrustums()
  }
  function setShadow(cfg:{maxFar:number;radius:number;splits?:readonly number[];heroShadows?:number}){
    sun.shadow.radius=cfg.radius
    if(cfg.heroShadows!==undefined){
      heroBudget=Math.max(0,Math.min(2,cfg.heroShadows))
      for(let i=heroBudget;i<heroLights.length;i++){
        heroLights[i]!.intensity=0
        heroLights[i]!.shadow.autoUpdate=false
      }
    }
    if(csm){
      csm.maxFar=cfg.maxFar
      if(cfg.splits&&cfg.splits.length===csm.cascades) activeSplits=[...cfg.splits]
      for(const l of csm.lights) if(l.shadow) l.shadow.radius=cfg.radius
      if(csm.camera) csm.updateFrustums()
    }else{
      span=Math.min(220,Math.max(120,cfg.maxFar))
      texel=span/sun.shadow.mapSize.width
      Object.assign(sun.shadow.camera,{left:-span/2,right:span/2,top:span/2,bottom:-span/2})
      sun.shadow.camera.updateProjectionMatrix()
    }
  }
  return {centre,set,glass,lampGain,outdoorLights,actorLights,nearby,envScene,publish(points:typeof lamps){lamps=points},updateCascades,setShadow,cascades,get heroShadows(){return heroBudget}}
}
