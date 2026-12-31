import {centralDepth} from './centralTunnel.js'
import {grade,type HeightGrid,type Road} from './terrain.js'
import {cellSize} from './cells.js'
import {outdoorFloor} from './outdoors.js'
import {world} from './world.js'
import {beachCover} from '../sites/landmarks.mjs'

const beach=world.cavado.find(s=>s.part==='shore')

// One candidate per jittered square, keyed to its world position. Never
// generate blades on a painted sports pitch, water, street, path or kerb.
export function grassRoots(grid:HeightGrid,pixels:Uint8Array,resolution:number,
  left:number,top:number,roads:Road[]){
  const result:number[]=[],scale=resolution/cellSize
  // Only test beach cover in cells near the Merelim boardwalk.
  const shore=beach&&Math.abs(beach.x-left-cellSize/2)<cellSize&&
    Math.abs(beach.z-top-cellSize/2)<cellSize?beach:undefined
  const floor=(x:number,z:number)=>grade(grid,x,z)
  const green=(i:number)=>{
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
    return (r===105&&g===144&&b===84)||(r===153&&g===181&&b===104)||
      (r===184&&g===190&&b===118)||(r===112&&g===150&&b===69)
  }
  function road(x:number,z:number){
    for(const r of roads){
      const cover=r.width*.5+.42
      if(x<Math.min(r.x,r.u)-cover||x>Math.max(r.x,r.u)+cover||
         z<Math.min(r.z,r.v)-cover||z>Math.max(r.z,r.v)+cover) continue
      const dx=r.u-r.x,dz=r.v-r.z
      const t=Math.max(0,Math.min(1,((x-r.x)*dx+(z-r.z)*dz)/(dx*dx+dz*dz||1)))
      if((x-r.x-t*dx)**2+(z-r.z-t*dz)**2<cover*cover) return true
    }
    return false
  }
  let seed=Math.imul(left,73856093)^Math.imul(top,19349663)^23973
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pitch=1.5
  for(let j=0;j<cellSize;j+=pitch) for(let i=0;i<cellSize;i+=pitch){
    const u=i+.19+random()*(pitch-.38),v=j+.19+random()*(pitch-.38)
    const k=4*(Math.floor(v*scale)*resolution+Math.floor(u*scale))
    if(!green(k)||!green(k-4)||!green(k+4)||!green(k-4*resolution)||!green(k+4*resolution)) continue
    const x=left+u,z=top+v
    // A meadow polygon can continue under a raised timber walkway or a
    // stone terrace. Reject the entire tuft there, including its longest tips.
    if(road(x,z)||centralDepth(x,z,false,.64)!==undefined||outdoorFloor(x,z,floor)!==undefined) continue
    const y=grade(grid,x,z),wild=pixels[k]!==153
    // Turf at a steep bank can be above/below the ends of wide clusters.
    if(Math.abs(grade(grid,x+.16,z)-y)>.067||Math.abs(grade(grid,x,z+.16)-y)>.067) continue
    const size=(wild?.84:.56)+random()*(wild?.66:.51)
    const angle=random()*2*Math.PI,tint=.76+random()*.49
    // Draw the same random numbers even for excluded tufts. The maximum
    // unscaled reach in tuft() is .21 m.
    if(shore&&beachCover(shore,x,z,.21*size)) continue
    result.push(x,y,z,angle,size,tint)
  }
  return new Float32Array(result)
}
