import {cell,cellSize} from '../dist/cells.js'
import {landmarkKey,world as manifest} from '../dist/world.js'
import {bake} from '../dist/buildings.js'
import {portaNova} from '../sites/portaNova.mjs'
import {mappedPond,replacedPool} from './parkTerrain.mjs'
import {groundAreas,mappedGreen} from './sidewalk-plan.mjs'
import {outdoorMeshes} from '../dist/outdoors.js'

// One signed coordinate count per ring, then x/z pairs in snapshot decimetres.
// Negative counts mark courtyards. Normalise winding so a single nonzero fill
// can combine neighbouring buildings without punching out overlaps.
export function mapFootprints(chunks){
  const seen=new Set(),packed=[]
  for(const {buildings} of chunks.values()) for(const b of buildings){
    const {row,rings}=b
    if(seen.has(row)||landmarkKey(b)!==undefined) continue
    seen.add(row)
    packRings(packed,rings)
  }
  return packed
}

function packRings(packed,rings){
  rings.forEach((ring,index)=>{
    let area=0
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)
      area+=ring[j]*ring[i+1]-ring[i]*ring[j+1]
    const reverse=(area<0)!==(index>0)
    packed.push(index?-ring.length:ring.length)
    for(let i=0;i<ring.length;i+=2){
      const j=reverse?ring.length-2-i:i
      packed.push(Math.round(ring[j]*10),Math.round(ring[j+1]*10))
    }
  })
}

// Roof outlines close the Arcada's open gallery. Use the same ground-level
// solids as walking, and retain only their packed plans between imports.
const plans=new Map()
function plan(id,source,blocks){
  const cached=plans.get(id)
  if(cached?.source===source) return cached.packed
  const packed=[]
  for(const {rings} of blocks()) packRings(packed,rings)
  plans.set(id,{source,packed})
  return packed
}

// Surface kinds follow the original ground layer. Green indicates vegetation
// only. The snapshot doesn't distinguish public gardens from private ones.
export function mapLandcover(world,chunks,grid){
  const green=[],water=[],trees=[],cycleTracks=[],landmarks=[],seen=new Set(),rows=new Set()
  const gate=manifest.portaNova
  const gateKey=cell(gate.x,gate.z).join(',')
  // The mapped paths cross the lake twice. Use the same clipped polygons
  // as the water mesh and collision, even across adjacent map cells.
  for(const pond of manifest.bom.ponds){
    const tile=chunks.get(cell(pond.x,pond.z).join(','))
    const model=tile?.ponds?.find(p=>p.x===pond.x&&p.z===pond.z)
    if(!model) continue
    seen.add(mappedPond(world,pond))
    for(const rings of model.parts) packRings(water,rings)
  }
  for(const [key,{props,buildings=[],cycles=[]}] of chunks){
    for(const road of cycles){
      if(seen.has(road)) continue
      seen.add(road)
      cycleTracks.push(road.x,road.z,road.u,road.v,road.width)
    }
    if(key===gateKey) landmarks.push(...plan('gate',JSON.stringify(gate),()=>portaNova(gate,0).blocks))
    if(grid) for(const mesh of outdoorMeshes(grid,key))
      for(const block of mesh.blocks) if(!block.water) packRings(landmarks,block.rings)
    for(const b of buildings){
      const id=landmarkKey(b)
      if(id===undefined||rows.has(b.row)) continue
      rows.add(b.row)
      landmarks.push(...plan(id,JSON.stringify(b.rings),()=>bake(b,grid).walk))
    }
    const [i,j]=key.split(',').map(Number)
    for(const area of groundAreas(world,i*cellSize,j*cellSize)){
      if(seen.has(area)) continue
      seen.add(area)
      if([2,3,4,8].includes(area.kind)) for(const rings of mappedGreen(area)) packRings(green,rings)
      if((area.kind===1||area.kind===9)&&!replacedPool(area)) packRings(water,area.rings)
    }
    // Include the same mapped and inferred trees as the scene, once per owner cell.
    for(const p of props) if(p.kind==='tree') trees.push(Math.round(p.x*10),Math.round(p.z*10))
  }
  return {green,water,trees,landmarks,cycleTracks}
}
