import type {Vector3,Vector4} from 'three'
import {lightingAt,type daylight} from '../daylight.js'
import type {Display} from '../display.js'
import type {LampPoint} from '../lampGrid.js'
import type {createLampHalos} from '../lampHalos.js'

export function lightingController(light:ReturnType<typeof daylight>,display:Display,
  lampHalos:ReturnType<typeof createLampHalos>,nearestLampU:{value:Vector4},seconds:()=>number){
  let lighting=lightingAt(seconds())
  light.set(lighting.level)
  function updateLighting(){
    const next=lightingAt(seconds())
    if(next.level!==lighting.level){
      light.set(next.level)
      // Keep the expensive reflection bake off the per-second lighting path.
      if(Math.round(next.level*4)!==Math.round(lighting.level*4)) display.bakeEnvironment(light.envScene)
    }
    lighting=next
  }
  function update(p:Vector3,elevation:number,indoors:boolean,dt:number,outdoorLampList:LampPoint[]){
    updateLighting()
    lampHalos.sync(light.lampGain.value)
    light.centre(p.x,elevation,p.z)
    light.nearby(p.x,p.z,indoors,p.y,dt)
    if(light.lampGain.value>.001&&!indoors&&outdoorLampList.length){
      let best:{x:number;y:number;z:number}|undefined,bestD2=18*18
      for(const l of outdoorLampList){
        const dx=l.x-p.x,dz=l.z-p.z,d2=dx*dx+dz*dz
        if(d2<bestD2){bestD2=d2;best=l}
      }
      if(best) nearestLampU.value.set(best.x,best.y-.32,best.z,light.lampGain.value)
      else nearestLampU.value.w=0
    }else nearestLampU.value.w=0
  }
  return {update,get name(){return lighting.name}}
}
