import * as T from 'three'
import {INCLINE as I,boarding,carEnd,carStart,carriage,passengerEye,railCentres,railLocal,railOffset,railXY,railY,stationFloor} from '../sites/elevador.mjs'
import {computeNormals} from './terrain.js'
import {stoneCoords} from './granite.js'
import {cell} from './cells.js'

// The remake keeps the original's accelerated 16 second journey. One cable
// connects both cars. Its position persists independently of the resident
// meshes, so boarding twice and reloading the hill never duplicates a car.
export const rideSeconds=16
const span=carEnd-carStart,uphill=Math.PI/2+I.a
const grade=Math.atan2(I.rise,I.length)
const sections=railCentres.map(point=>cell(...point).join(','))
type Point={x:number;z:number}
export type Station=0|1
export function atStation({x,z}:Point):Station|undefined{
  if(stationFloor(x,z)===undefined) return
  const {u,v}=railLocal(x,z)
  // Stop at the public side of either gate. Do not board from the hillside,
  // the hotel or a passing road, even within sight of a carriage.
  if(u>=-7.4&&u<-.1&&Math.abs(v)<3.66) return 0
  if(u>I.length+.1&&u<I.length+4.92&&Math.abs(v)<3.98) return 1
}
export function platform(stop:Station){
  const [x,z]=boarding[stop]
  return {x,z,a:stop?uphill+Math.PI:uphill}
}
export class Cable {
  private phase=0
  rider?:{from:Station;side:1|-1;elapsed:number}
  get progress(){return this.rider?this.rider.elapsed/rideSeconds:0}
  car(side:1|-1){
    const u=carStart+span*(side===1?this.phase:1-this.phase)
    const [x,z]=railXY(u,side*railOffset)
    return {u,x,y:railY(u),z}
  }
  board(from:Station){
    if(this.rider) return
    this.rider={from,side:from===this.phase?1:-1,elapsed:0}
    return {yaw:platform(from).a,pitch:from?-grade:grade}
  }
  step(dt:number){
    const trip=this.rider
    if(!trip) return
    trip.elapsed=Math.min(rideSeconds,trip.elapsed+dt)
    const t=this.progress,f=t*t*(3-2*t)
    const along=trip.from===0?f:1-f
    this.phase=trip.side===1?along:1-along
    if(t===1){
      this.rider=undefined
      return (trip.from===0?1:0) as Station
    }
  }
  cancel(){
    if(!this.rider) return
    const {from,side}=this.rider
    this.phase=side===1?from:1-from
    this.rider=undefined
  }
  passenger(eye:T.Vector3){
    const trip=this.rider!
    const {u,y}=this.car(trip.side)
    const [dx,dy]=passengerEye(trip.from===0)
    const [x,z]=railXY(u+dx,trip.side*railOffset)
    eye.set(x,y+dy,z)
  }
  exterior(camera:T.PerspectiveCamera){
    // Track the open end at each station. Drift to the side near the middle
    // of the line to show the other car crossing without entering the trees.
    const {side}=this.rider!,{u,y}=this.car(side)
    const pan=T.MathUtils.smoothstep(u,carStart+23,carEnd-23)
    const across=Math.sin(Math.PI*pan),offset=17*(1-2*pan)-5.8*across
    const [x,z]=railXY(u+offset,side*(railOffset+6.6*across))
    const [tx,tz]=railXY(u,side*railOffset*(1-across))
    camera.position.set(x,railY(u+offset)+4.5+9.3*across,z)
    camera.lookAt(tx,y+2.35,tz)
  }
}

function coachGeometry(){
  const packet=carriage(),geometry=new T.BufferGeometry()
  const positions=new Float32Array(packet.positions),indices=new Uint16Array(packet.indices)
  const normals=computeNormals(positions,indices),uv=new Float32Array(positions.length)
  stoneCoords(uv,0,{positions,normals,indices,masonry:packet.masonry})
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(packet.colors,3))
  geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
  geometry.setAttribute('ceramic',new T.BufferAttribute(uv,3))
  geometry.setIndex(new T.BufferAttribute(indices,1))
  return geometry
}
export function coaches(scene:T.Scene,material:T.Material){
  let geometry:T.BufferGeometry|undefined
  const train=new Map<1|-1,T.Mesh>()
  function position(cable:Cable,keys:ReadonlyMap<string,unknown>){
    for(const [side,mesh] of train){
      const {x,y,z,u}=cable.car(side)
      mesh.position.set(x,y,z)
      // The opposite car is visible on the distant rails before its
      // section streams in. Both cars share one buffer and use normal
      // frustum culling. Only resident tracks need to receive shadows.
      mesh.castShadow=keys.has(sections[Math.floor(u*3/I.length)]!)
    }
  }
  function publish(cable:Cable,keys:ReadonlyMap<string,unknown>){
    if(!sections.some(k=>keys.has(k))){
      for(const car of train.values()){scene.remove(car);car.dispose()}
      geometry?.dispose()
      geometry=undefined
      train.clear()
      return
    }
    if(!geometry){
      geometry=coachGeometry()
      for(const side of [1,-1] as const){
        const car=new T.Mesh(geometry,material)
        car.name='Elevador do Bom Jesus '+(side===1?'I':'II')
        car.rotation.y=-I.a
        car.castShadow=car.receiveShadow=true
        train.set(side,car)
        scene.add(car)
      }
    }
    position(cable,keys)
  }
  return {position,publish}
}
