import {cell} from '../cells.js'
import {ringOverlaps} from '../mallGround.js'
import {grade,type HeightGrid} from '../terrain.js'
import {inLot,garageLevel,garageDrop,garageWalls,minhoLot,lotCentre,deckOrigin,frontageHeight,garageCars,walkRings,rampRing,frontageRing} from '../../sites/minhoLot.mjs'

// Single registration for the outdoor mesh, ownership, parking, terrain
// openings, surface queries and barriers on both driving levels.
export const garages=[{
  centre:lotCentre,owner:cell(...lotCentre).join(','),build:minhoLot,parking:garageCars,
  contains:inLot,level:garageLevel,drop:garageDrop,walls:garageWalls,
  datum:deckOrigin,surface:frontageHeight,front:frontageRing,ramp:rampRing,wells:walkRings
}]
export const barriers=garages.flatMap(site=>site.wells.map(ring=>({rings:[ring]})))
export function garageSurface(x:number,z:number,floor:(x:number,z:number)=>number,lower=false){
  for(const site of garages){
    if(site.surface(x,z,0)===undefined) continue
    const base=floor(...site.datum)
    return lower?base:site.surface(x,z,base)
  }
}
export function garageCuts(grid:HeightGrid,area:Parameters<typeof ringOverlaps>[1]){
  const fronts=garages.filter(s=>ringOverlaps(s.front,area))
  const ramps=garages.filter(s=>ringOverlaps(s.ramp,area)).map(s=>s.ramp)
  const wells=garages.flatMap(s=>s.wells.filter(r=>ringOverlaps(r,area)))
  const surfaces=fronts.map(s=>({height:s.surface,y:grade(grid,...s.datum)}))
  function surface(x:number,z:number){
    for(const s of surfaces){
      const y=s.height(x,z,s.y)
      if(y!==undefined) return y
    }
  }
  return {fronts:fronts.map(s=>s.front),ramps,wells,surface}
}
