import {mallFloors} from '../malls.js'
import type {Car} from '../drive.js'
import {Network,type Point} from '../lanes.js'
import {Walls} from '../walk.js'
import {nearCrossing,entrances,rails} from '../crossing.js'
import {entrance} from '../shopfront.js'
import {barriers,garages} from '../sites/garages.js'
import {placements,type Placed} from '../placements.js'
import type {Venue} from '../cafe.js'
import type {Edit,Overrides} from '../authoring.js'
import type {HeightGrid} from '../terrain.js'
import type {Packet,Tile} from '../worker.js'
import {project} from './project.js'

interface Candidate {
  resident:ReadonlyMap<string,Tile>
  drafts:Overrides
  current:Map<number,Packet>
  placed:Map<string,Placed>
  grid:HeightGrid
  clearance:number
  tracks:number[]
  source:{venues:Record<string,Venue>;venueEdits:Record<string,Edit>}
}

// No scene or UI mutations until the candidate has passed clearance checks.
export function prepareWorld({resident,drafts,current,placed,grid,clearance,tracks,source}:Candidate){
  const tiles=[...resident.values()]
  const edits=new Map(tiles.flatMap(t=>Object.entries(t.reviewed)))
  for(const [id,edit] of drafts) edits.set(id,edit)
  const {active,kerbs,network,profiles}=project(tiles,edits,current,grid)
  const records=[...active.values()]
  const nextPlaced=placements(grid,resident,edits,placed)
  const furniture=[...nextPlaced.values()].map(item=>item.mesh)
  const props=[...furniture.flatMap(m=>m.blocks),...tiles.flatMap(t=>t.scenery.blocks),...rails,...[...kerbs.values()].flatMap(k=>k.pieces)]
  const nextShopping=mallFloors(records)
  const walkingShapes=[...nextShopping.ground,...props]
  const nextFeet=new Walls(walkingShapes)
  // Cars stop at the facade. Preserve projecting columns and the joined wing.
  const carShapes=records.flatMap(b=>{
    if(b.source.store) return []
    if(b.mall) return [{rings:[b.mall.ring]},...b.walk??[]]
    return b.source.venue?[b]:b.walk??[b]
  })
  const nextCars=new Walls([...carShapes,...props,...barriers],clearance)
  const venues=Object.values(source.venues).map(site=>{
    const edit=edits.get('building/'+site.building)??source.venueEdits[site.id]
    return edit?.kind==='facade'?entrance(site,edit):site
  })
  const near=nearCrossing(resident.keys())
  const traffic=(walls:Walls)=>near?entrances.reduce((w,e)=>w.withObstacle(e),walls):walls
  const trafficWalls=traffic(nextFeet),trafficCars=traffic(nextCars)
  const streets=new Network(network,trafficWalls,tracks)
  const namedRoads=network.flatMap(t=>t.roads.filter(r=>r.name))
  const bays=tiles.flatMap(t=>t.parked)
  for(const site of garages) if(resident.has(site.owner)) bays.push(...site.parking)
  return {tiles,active,kerbs,profiles,records,nextPlaced,furniture,nextShopping,nextFeet,nextCars,
    venues,trafficWalls,trafficCars,streets,namedRoads,bays}
}

type Occupants={
  player:Point;walking:boolean;lower:boolean;support?:number
  car?:Pick<Car,'fits'>
  saved?:{pos:Point;walking:boolean;lower:boolean;support?:number}
  parked:{car:Pick<Car,'fits'>;lower:boolean}
}

// Called before applying an edit to either the renderer or the active world.
// The lower roadway has separate, fixed collision.
export function validateEdit(candidate:ReturnType<typeof prepareWorld>,occupants:Occupants){
  const {nextFeet,nextShopping,nextCars}=candidate
  const {player,walking,lower,support,car,saved,parked}=occupants
  const clear=(p:Point,y?:number)=>(nextShopping.walls(p,y)??nextFeet).clear(p)
  if(!lower&&((walking&&!clear(player,support))||(car&&!car.fits(nextCars))))
    throw Error('Move clear before editing this space.')
  if(saved?.walking&&!saved.lower&&!clear(saved.pos,saved.support))
    throw Error('Your return position needs clearance.')
  if((!car||saved)&&!parked.lower&&!parked.car.fits(nextCars))
    throw Error('Move the parked Ria before editing this space.')
}
