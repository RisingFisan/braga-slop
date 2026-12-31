import {bake,type Building,type Packet} from './buildings.js'
import type {HeightGrid} from './terrain.js'
import {landmarkKey} from './world.js'

// Bounded by the authored landmark list. Never retain general city meshes.
export function cellBaker(grid:HeightGrid){
  const cache=new Map<number,Packet>()
  return (source:Building):Packet=>{
    const key=landmarkKey(source)
    if(key===undefined) return bake(source,grid)
    let mesh=cache.get(key)
    if(!mesh){mesh=bake(source,grid);cache.set(key,mesh)}
    // postMessage transfers the buffers and clones walk blocks, turns and tile records.
    return {source,row:source.row,rings:source.rings,walk:mesh.walk,mall:mesh.mall,fixtures:mesh.fixtures,emission:mesh.emission?.slice(),...(mesh.windowLights?{windowLights:mesh.windowLights.slice()}:{}),turns:mesh.turns,tiles:mesh.tiles,
      positions:mesh.positions.slice(),normals:mesh.normals!.slice(),
      masonry:mesh.masonry?.slice(),colors:mesh.colors.slice(),indices:mesh.indices!.slice()}
  }
}
