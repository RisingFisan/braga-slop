import type {Edit} from './authoring.js'
import {bounds} from './district.js'
import {drape,groundMesh,roadMesh,type Road,type Point as PlanPoint} from './terrain.js'
import {groundColours,furniture,type Prop,type Ground} from './scenery.js'
import {bake,type Building,type Packet} from './buildings.js'
import {boundsOverlap,openings} from './crossing.js'
export type {Packet} from './buildings.js'

interface Source {buildings:Building[];roads:Road[];props:Prop[];ground:Ground;paint:PlanPoint[][];yellow:PlanPoint[][]}
export interface Tile {
  reviewed:Record<string,Edit>
  roads:Road[];packets:Packet[];layers:Float32Array[];indices:Uint16Array
  scenery:ReturnType<typeof furniture>;pixels:Uint8Array;parked:Prop[]
}
let grid:number[]
self.onmessage=({data})=>{
  if(data.grid){grid=data.grid;return}
  const start=data.profile?performance.now():0
  const {buildings,roads,ground:cover,props,paint,yellow}:Source=JSON.parse(data.raw)
  const parsed=data.profile?performance.now():0
  const packets=buildings.map(bake)
  const area=bounds(data.key)
  const ground=groundMesh(grid,area)
  const pixels=groundColours(cover,area.left,area.top)
  const scenery=furniture(grid,props)
  const parked=props.filter(p=>p.kind==='parked')
  const paths=roads.filter(r=>r.kind>=6), streets=roads.filter(r=>r.kind<6)
  const cut=boundsOverlap(area)
  const layers=[ground.positions,roadMesh(grid,paths,.15,area),roadMesh(grid,paths,0,area),
    roadMesh(grid,streets,.24,area),roadMesh(grid,streets,0,area),
    drape(grid,paint,area),drape(grid,yellow,area)].map((p,i)=>
      new Float32Array(cut?openings(grid,p,i===0?ground.indices:undefined):p))
  const indices=cut?new Uint16Array():new Uint16Array(ground.indices)
  const bakeMs=data.profile?performance.now()-parsed:0
  self.postMessage({id:data.id,reviewed:data.reviewed,roads,packets,layers,indices,scenery,pixels,parked,bakeMs,parseMs:parsed-start},{transfer:[
    pixels.buffer,scenery.positions.buffer,scenery.colors.buffer,scenery.glass.buffer,
    ...packets.flatMap(p=>[p.positions.buffer,p.colors.buffer]),...layers.map(l=>l.buffer),indices.buffer]})
}
