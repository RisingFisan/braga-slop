import {world as city} from '../dist/world.js'
import {sanctuaryGrade} from '../sites/sanctuaryGrade.mjs'
import {inside,mix,smoothstep} from '../adapters/math.mjs'

export function mappedPond(world,{x,z}){
  const pond=world.areas.query(x,z,1).find(p=>p.kind===1&&inside(x,z,p.rings))
  if(!pond) throw Error('Missing mapped pond at Bom Jesus')
  return pond
}

// The original levels the lake and then stamps a small flat pad at the
// natural hillside height. Without its original prop this pushes the south
// path almost seven metres into the air. Let the original lake bank continue
// across the path. Copy only affected buckets, never edit the snapshot.
export function parkHeight(world){
  const [u,v]=city.ponteLake.retiredPad
  const pad=world.flatSpots.find(([x,z])=>x===u&&z===v)
  const cells=new Map(world.flatGrid.cells)
  if(pad) for(const [key,spots] of cells)
    if(spots.includes(pad)) cells.set(key,spots.filter(p=>p!==pad))
  const terrain=Object.create(world)
  terrain.flatGrid={cells}
  const sanctuary=sanctuaryGrade(world,city.bom.ponds.map(p=>({area:mappedPond(world,p),level:p.level})))
  const porch=city.guadalupe,height=terrain.height(porch.x,porch.z)
  return (x,z)=>{
    const y=sanctuary(x,z)??terrain.height(x,z)
    if(Math.abs(x-porch.x)>13||Math.abs(z-porch.z)>13) return y
    // Keep the new chapel landing level all the way across both risers.
    return mix(height,y,smoothstep(6,13,Math.hypot(x-porch.x,z-porch.z)))
  }
}

// The built fountain now supplies the basin and its raised water plane.
// Retire its old painted footprint in the scene, distance mesh and map.
export function replacedPool(area){
  if(area.kind!==1) return false
  const [x,z]=city.escadaria.replacedPool
  return area.minX<=x&&area.maxX>=x&&area.minZ<=z&&area.maxZ>=z&&inside(x,z,area.rings)
}
