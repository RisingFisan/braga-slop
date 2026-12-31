import * as T from 'three'
import type {Node} from 'three/webgpu'
import {Fn,If,diffuseColor,float,normalWorldGeometry,positionWorld,step,texture,vec2,vec3} from 'three/tsl'

export interface SkyAOSpec {
  width:number
  height:number
  west:number
  east:number
  north:number
  south:number
  minY:number
  maxY:number
  channels?:number
  data:string
}
export interface SkyAO {
  texture:T.DataTexture
  west:number
  east:number
  north:number
  south:number
  minY:number
  maxY:number
  ready:Promise<void>
}

export function unpackSkyAO(planar:Uint8Array,out:Uint8Array){
  const n=out.length>>>2
  if(planar.length>=n*4){
    for(let i=0;i<n;i++){
      out[i*4]=planar[i]!
      out[i*4+1]=planar[n+i]!
      out[i*4+2]=planar[2*n+i]!
      out[i*4+3]=planar[3*n+i]!
    }
    return
  }
  for(let i=0;i<n;i++){
    out[i*4]=planar[i]!
    out[i*4+1]=planar[n+i]!
    out[i*4+2]=0
    out[i*4+3]=0
  }
}

export function createSkyAO(spec?:SkyAOSpec):SkyAO|undefined {
  if(!spec) return undefined
  const pixels=new Uint8Array(spec.width*spec.height*4)
  const tex=new T.DataTexture(pixels,spec.width,spec.height,T.RGBAFormat)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
  tex.generateMipmaps=false
  tex.flipY=false
  tex.needsUpdate=true
  const ready=(async()=>{
    if(typeof DecompressionStream!=='function') return
    const binary=atob(spec.data)
    const compressed=new Uint8Array(binary.length)
    for(let i=0;i<binary.length;i++) compressed[i]=binary.charCodeAt(i)
    const buf=await new Response(new Response(compressed).body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    unpackSkyAO(new Uint8Array(buf),pixels)
    tex.needsUpdate=true
  })()
  return {texture:tex,west:spec.west,east:spec.east,north:spec.north,south:spec.south,minY:spec.minY,maxY:spec.maxY,ready}
}

// Modulate indirect/ambient diffuse and specular via Three.js aoNode without
// darkening direct sunlight or night point-light pools.
export function skyOcclusionNode(skyAO:SkyAO,options?:{offset?:number;strength?:number}):Node<'float'> {
  const offset=options?.offset??1.8
  const strength=options?.strength??.48
  const sampleXZ=offset?positionWorld.xz.add(normalWorldGeometry.xz.mul(offset)):positionWorld.xz
  const u=sampleXZ.x.sub(skyAO.west).div(skyAO.east-skyAO.west)
  const v=sampleXZ.y.sub(skyAO.north).div(skyAO.south-skyAO.north)
  const inBounds=step(.001,u).mul(step(u,.999)).mul(step(.001,v)).mul(step(v,.999))
  const horizon=texture(skyAO.texture,vec2(u,v).clamp(.001,.999))
  const groundY=horizon.g.mul(skyAO.maxY-skyAO.minY).add(skyAO.minY)
  const heightFade=float(1).sub(positionWorld.y.sub(groundY).smoothstep(2.0,18.0))
  const shade=horizon.r.mul(heightFade).mul(inBounds)
  return float(1).sub(shade.mul(strength))
}

const evalPlazaBounce=Fn(([aoTexel,worldY,normalY,minY,rangeY,plazaStrength,uplightStrength]:[
  Node<'vec4'>,Node<'float'>,Node<'float'>,Node<'float'>,Node<'float'>,Node<'float'>,Node<'float'>
])=>{
  const groundY=aoTexel.g.mul(rangeY).add(minY)
  const relY=worldY.sub(groundY).max(0)
  const plazaFade=float(1).sub(relY.smoothstep(2.5,16.0))
  const plazaNormal=normalY.mul(.22).add(.78).clamp(.45,1.0)
  const plaza=vec3(1.0,.72,.42).mul(aoTexel.b).mul(plazaFade).mul(plazaNormal).mul(plazaStrength)
  const uplightFade=float(1).sub(relY.smoothstep(6.0,32.0))
  const uplightNormal=float(1).sub(normalY.abs().mul(.45))
  const uplight=vec3(1.0,.80,.48).mul(aoTexel.a).mul(uplightFade).mul(uplightNormal).mul(uplightStrength)
  return plaza.add(uplight)
}).setLayout({
  name:'evalPlazaBounce',
  type:'vec3',
  inputs:[
    {name:'aoTexel',type:'vec4'},
    {name:'worldY',type:'float'},
    {name:'normalY',type:'float'},
    {name:'minY',type:'float'},
    {name:'rangeY',type:'float'},
    {name:'plazaStrength',type:'float'},
    {name:'uplightStrength',type:'float'}
  ]
})

export function samplePlazaBounce(
  skyAO:SkyAO,
  options?:{offset?:number;plazaStrength?:number;uplightStrength?:number}
):Node<'vec3'> {
  const offset=options?.offset??1.8
  const plazaStrength=options?.plazaStrength??.24
  const uplightStrength=options?.uplightStrength??.34
  const minY=float(skyAO.minY)
  const rangeY=float(skyAO.maxY-skyAO.minY)
  const sampleXZ=offset?positionWorld.xz.add(normalWorldGeometry.xz.mul(offset)):positionWorld.xz
  const u=sampleXZ.x.sub(skyAO.west).div(skyAO.east-skyAO.west)
  const v=sampleXZ.y.sub(skyAO.north).div(skyAO.south-skyAO.north)
  const inBounds=step(.001,u).mul(step(u,.999)).mul(step(.001,v)).mul(step(v,.999))
  const aoTexel=texture(skyAO.texture,vec2(u,v).clamp(.001,.999))
  return evalPlazaBounce(aoTexel,positionWorld.y,normalWorldGeometry.y,minY,rangeY,float(plazaStrength),float(uplightStrength)).mul(inBounds)
}

// Reuses the already-bound skyAO RGBA texture (0 extra texture bindings) and
// skips work completely during daylight via If(lampGain > 0.001).
export function plazaBounceNode(
  skyAO:SkyAO,
  lampGain:Node<'float'>,
  options?:{offset?:number;plazaStrength?:number;uplightStrength?:number}
):Node<'vec3'> {
  const node=Fn(()=>{
    const acc=vec3(0).toVar()
    If(lampGain.greaterThan(.001),()=>{
      acc.assign(samplePlazaBounce(skyAO,options))
    })
    return diffuseColor.rgb.mul(acc).mul(lampGain)
  })
  return node() as Node<'vec3'>
}
