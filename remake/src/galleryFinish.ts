import {attribute,cameraPosition,float,mix,normalWorldGeometry,positionWorld,step,vec2,vec3,varying} from 'three/tsl'
import type {MeshStandardNodeMaterial,Node} from 'three/webgpu'
import {Finish} from '../sites/finishes.mjs'
import {world} from './world.js'
import {grade,type HeightGrid} from './terrain.js'

// The gallery and its shops already have separate batches. Project the light
// wells in the same plan frame as the walkable floors, without a render target
// per floor or lights for every tenant. Only gallery batches use this shader.
export function galleryFinish(material:MeshStandardNodeMaterial,night:Node<'float'>,terrain:HeightGrid){
  const id=attribute('ceramic','vec3').z.negate()
  const mask=(value:number)=>step(id.sub(value).abs(),float(.45))
  const limestone=mask(Finish.limestoneTile),nova=mask(Finish.graphiteTile),minho=mask(Finish.travertineTile)
  const tile=limestone.add(nova).add(minho)
  function frame(name:string){
    const plan=world.malls.find(m=>m.id===name)!
    const site=world.commercial.find(s=>s.id===name)!
    const c=Math.cos(site.angle),s=Math.sin(site.angle),[u,v]=plan.origin as [number,number]
    const axis=site.angle+plan.rotation,x=Math.cos(axis),z=Math.sin(axis)
    const top=grade(terrain,site.x,site.z)+plan.sill+plan.rise*(plan.levels-1)
    return {top,local(p:Node<'vec3'>){
      const delta=p.xz.sub(vec2(site.x+c*u-s*v,site.z+s*u+c*v))
      return vec2(delta.dot(vec2(x,z)),delta.dot(vec2(-z,x)))
    }}
  }
  const b=frame('bragaparque'),n=frame('nova'),m=frame('minho'),central=frame('bragashopping')
  // Both galleries use limestone. Select the nearer plan at the vertex,
  // including when projecting the camera from outside either entrance.
  const bs=limestone.mul(step(central.local(positionWorld).length(),b.local(positionWorld).length()))
  const bp=limestone.sub(bs)
  const plan=(p:Node<'vec3'>)=>varying(b.local(p).mul(bp).add(central.local(p).mul(bs)).add(n.local(p).mul(nova)).add(m.local(p).mul(minho)))
  const upper=varying(step(bp.mul(b.top).add(nova.mul(n.top)).add(minho.mul(m.top)).sub(.1),positionWorld.y))
  const uv=plan(positionWorld),eye=plan(cameraPosition)
  // Soft edges and filtered joints keep the grid from shimmering at a distance.
  const grid=uv.mul(vec2(1.05,1.05).add(vec2(.22,.62).mul(minho)).add(vec2(.08,.38).mul(nova)))
  const edge=grid.fract().sub(.5).abs()
  const pixel=grid.fwidth().max(.001)
  const distance=vec2(.5).sub(edge).div(pixel)
  const grout=float(1).sub(distance.x.min(distance.y).smoothstep(0,.84))
    .mul(float(.011).div(pixel.x.max(pixel.y)).min(.38))
  const grain=uv.x.mul(3.1).add(uv.y.mul(2.4).sin()).sin().mul(minho.mul(.022).add(.018))
  material.colorNode=material.colorNode!.mul(float(1).add(grain.sub(grout).mul(tile)))
  material.roughnessNode=mix(material.roughnessNode as Node<'float'>,float(.27).add(grout).add(nova.mul(.07)),tile)

  // Reflect a softened silhouette of each overhead aperture at the view ray's
  // ceiling intersection. This is an analytic approximation, not scene capture.
  const height=cameraPosition.y.sub(positionWorld.y).max(.45)
  const ray=uv.sub(eye).div(height)
  const reflected=uv.add(ray.mul(5.8))
  function openings(p:Node<'vec2'>){
    function pool(x:number,z:number,w:number,d:number){
      const r=p.sub(vec2(x,z)).div(vec2(w,d)).abs()
      return float(1).sub(r.x.max(r.y).smoothstep(.72,1.16))
    }
    const sail=pool(40.4,-22,11.7,41),court=pool(67,-154,12.5,21)
    const atrium=float(1).sub(p.sub(vec2(13.5,-62.6)).length().smoothstep(7,12))
    const dome=float(1).sub(p.sub(vec2(57.53,-9.434)).length().smoothstep(7,11))
    return sail.add(court.mul(.48)).mul(bp).mul(upper.mul(.8).add(.2)).add(dome.mul(minho))
      .add(pool(1.5,-35,2.1,10).mul(bs).mul(.42))
      .add(atrium.add(pool(-19,-56,14,5).add(pool(-68,-56,17,5)).mul(upper)).mul(nova))
  }
  const reflection=openings(reflected).mul(float(1).sub(height.div(cameraPosition.sub(positionWorld).length().max(.5)).clamp(0,1).mul(.7)))
  const tint=mix(vec3(.82,.93,1),vec3(1,.79,.53),minho)
  // Diffuse skylight and softer bands from the overhead glazing bars.
  const bars=uv.y.mul(1.57).add(uv.x.mul(.32)).cos().smoothstep(.72,1).mul(.047)
  const daylight=tint.mul(openings(uv).mul(float(.27).sub(bars)).add(reflection.mul(.33)))
    .mul(float(1).sub(night.clamp(0,1))).mul(float(1).sub(nova.mul(.43)))
  const glass=mask(Finish.glass)
  const fresnel=normalWorldGeometry.dot(cameraPosition.sub(positionWorld).normalize()).abs().oneMinus().pow(3)
  material.emissiveNode=(material.emissiveNode as Node<'vec3'>).add(daylight)
    .add(vec3(.12,.068,.017).mul(minho))
    .add(vec3(.12,.18,.21).mul(fresnel).mul(glass))
}
