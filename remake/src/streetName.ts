import type {Road} from './terrain.js'
import {across,along,half,span} from './crossing.js'
import {world} from './world.js'

// Search only the published streets, including their pavements. A small bias
// keeps the previous street at junctions until the player commits to a turn.
export function streetAt(roads:Road[],x:number,z:number,previous='',lower=false){
  // Only movement knows which level the player occupies at the same x,z.
  if(lower) return 'Avenida João XXI'
  const deck=Math.abs(along(x,z))<=span&&Math.abs(across(x,z))<=half
  let best=Infinity,label='',bestEndpoint=false
  for(const road of roads){
    if(!road.name) continue
    const radius=road.width/2+(road.pavement??2)+1
    if(x<Math.min(road.x,road.u)-radius||x>Math.max(road.x,road.u)+radius||
       z<Math.min(road.z,road.v)-radius||z>Math.max(road.z,road.v)+radius) continue
    const dx=road.u-road.x,dz=road.v-road.z,length2=dx*dx+dz*dz
    if(!length2) continue
    const t=Math.max(0,Math.min(1,((x-road.x)*dx+(z-road.z)*dz)/length2))
    const distance=Math.hypot(x-road.x-t*dx,z-road.z-t*dz)
    if(distance>radius) continue
    // Surface slip roads reach the bridge corners. Prefer the actual deck
    // only within the published avenue's road and pavement footprint.
    if(deck&&road.name===world.temporaryLayout.name) return road.name
    const score=distance-(road.name===previous?1:0)
    const endpoint=t===0||t===1
    // At a T junction favour the through street over a dead-end segment.
    if(score<best||(score===best&&(endpoint===bestEndpoint?road.name<label:!endpoint))){
      best=score
      label=road.name
      bestEndpoint=endpoint
    }
  }
  return label
}
