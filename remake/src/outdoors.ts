import {siteKey,world} from './world.js'
import {models} from './models.js'
import {athleticsFloor,cavadoFloor} from '../sites/landmarks.mjs'
import {cell,cellSize,windowAt} from './cells.js'
import {grade,computeNormals,type HeightGrid} from './terrain.js'
import {elevador,INCLINE,railCentres,stationFloor} from '../sites/elevador.mjs'
import {platformFloor} from '../sites/station.mjs'
import {escadaria,stairFloor} from '../sites/escadaria.mjs'
import {approach,approachFloor} from '../sites/sanctuaryApproach.mjs'
import {pelicano,pelicanoFloor} from '../sites/pelicano.mjs'
import {courtOwner} from './sanctuaryView.js'
import {liberdadePonte} from '../sites/liberdadePonte.mjs'
import {ponteGarden} from '../sites/ponteGarden.mjs'
import {picoto,picotoFloor} from '../sites/picoto.mjs'
import {sameiroKeys,sameiroSteps} from '../sites/sameiroSteps.mjs'
import {ponteLake,lakeFloor} from '../sites/ponteLake.mjs'
import {rodovia} from '../sites/rodovia.mjs'
import {garages,garageSurface} from './sites/garages.js'

// Each structure and its solids have a single owner. The entire walkable
// span fits inside the owner's one-cell neighbourhood, including the island.
type Build=(floor:(x:number,z:number)=>number)=>ReturnType<typeof picoto>
const sites=new Map<string,Build[]>()
const sitePoints=new Map<string,[number,number][]>()
const large=new Map<Build,string>()
function register({x,z}:{x:number;z:number},build:Build){
  const key=cell(x,z).join(',')
  if(!sites.has(key)) sites.set(key,[])
  sites.get(key)!.push(build)
  if(!sitePoints.has(key)) sitePoints.set(key,[])
  sitePoints.get(key)!.push([x,z])
}
const {escadaria:steps,ponteLake:lake,ponteGarden:garden,picoto:hill}=world
for(const [site,build] of models) if(siteKey(site)===undefined){
  const draw:Build=floor=>build(site,{rings:[]},floor)
  register(site,draw)
  if(site.id==='stadium'||site.id==='primeiro'||site.id==='prado') large.set(draw,site.id)
}
railCentres.forEach(([x,z],part)=>register({x,z},floor=>elevador(part,floor)))
register(steps,floor=>escadaria(steps,null,floor))
register({x:steps.x-30*Math.sin(steps.angle),z:steps.z+30*Math.cos(steps.angle)},()=>approach(steps))
register(courtOwner,()=>pelicano(world.bom))
register(world.liberdadePonte,floor=>liberdadePonte(world.liberdadePonte,null,floor))
register(garden,floor=>ponteGarden(garden,null,floor))
register(lake,floor=>ponteLake(lake,lake,floor))
for(const {centre:[x,z],build} of garages) register({x,z},build)
register(hill,floor=>picoto(hill,null,floor))
for(const key of sameiroKeys){
  if(!sites.has(key)) sites.set(key,[])
  sites.get(key)!.push(floor=>sameiroSteps(key,floor)!)
  const [si,sj]=key.split(',').map(Number)
  if(!sitePoints.has(key)) sitePoints.set(key,[])
  sitePoints.get(key)!.push([(si!+.5)*cellSize,(sj!+.5)*cellSize])
}
for(const site of world.rodovia) if(!site.building)
  register(site,floor=>rodovia(site,{rings:[]},floor))

// The bridge and both stadiums fill the view before their owner enters
// the 3 × 3 window. Bake each part once, keeping only collision in the
// worker. Each visual has its own bounds for camera and shadow culling.
export type OutdoorBlocks=Map<string,ReturnType<Build>['blocks']>
export const largeKeys:ReadonlySet<string>=new Set(
  [...sites].filter(([,draws])=>draws.some(d=>large.has(d))).map(([key])=>key)
)
export function largeBlocksFor(grid:HeightGrid,key:string):OutdoorBlocks|undefined{
  if(!largeKeys.has(key)) return undefined
  const floor=(x:number,z:number)=>grade(grid,x,z)
  const blocks:ReturnType<Build>['blocks']=[]
  for(const draw of sites.get(key)??[]) if(large.has(draw)) blocks.push(...draw(floor).blocks)
  return new Map([[key,blocks]])
}
export function largeLandmarks(grid:HeightGrid){
  const blocks:OutdoorBlocks=new Map()
  const floor=(x:number,z:number)=>grade(grid,x,z)
  const meshes=[]
  for(const [key,draws] of sites) for(const draw of draws){
    const id=large.get(draw)
    if(!id) continue
    const model=draw(floor)
    const positions=new Float32Array(model.positions),colors=new Float32Array(model.colors)
    const indices=positions.length/3<=65535?new Uint16Array(model.indices):new Uint32Array(model.indices)
    const normals=computeNormals(positions,indices)
    meshes.push({id,key,positions,colors,indices,normals,masonry:model.masonry.slice(),outdoors:true})
    blocks.set(key,[...blocks.get(key)??[],...model.blocks])
  }
  return {meshes,blocks}
}
export type LargeMesh=ReturnType<typeof largeLandmarks>['meshes'][number]

export function outdoorMeshes(grid:HeightGrid,key:string,localOnly=false){
  return sites.get(key)?.filter(build=>!localOnly||!large.has(build))
    .map(build=>build((x,z)=>grade(grid,x,z)))??[]
}

// A bridge end can lie a cell away from its owner. The old window may
// cover the terrain here while the deck, walls and handrails are pending.
export function outdoorCoverage(resident:ReadonlyMap<string,unknown>,x:number,z:number){
  if(garages.some(s=>!resident.has(s.owner)&&s.surface(x,z,0)!==undefined)) return false
  const keys=windowAt(x,z)
  const self=keys[0]!
  if(sites.has(self)&&!resident.has(self)) return false
  for(let i=1;i<keys.length;i++){
    const key=keys[i]!
    if(resident.has(key)||!sites.has(key)) continue
    const anchors=sitePoints.get(key)
    if(anchors?.some(([sx,sz])=>Math.hypot(x-sx,z-sz)<80)) return false
  }
  return true
}

const riverside=world.cavado.filter(s=>s.part==='bridge'||s.part==='shore')
const oldStation=world.station.exteriors.find(site=>site.building===267328255)!
export function outdoorFloor(x:number,z:number,floor:(x:number,z:number)=>number){
  const front=garageSurface(x,z,floor)
  if(front!==undefined) return front
  if(Math.abs(x-oldStation.x)<40&&Math.abs(z-oldStation.z)<40)
    return platformFloor(oldStation,x,z,floor)
  for(const site of riverside) if(Math.abs(x-site.x)<2*cellSize&&Math.abs(z-site.z)<2*cellSize){
    const height=cavadoFloor(site,x,z,floor)
    if(height!==undefined) return height
  }
  for(const site of world.athletics) if(Math.abs(x-site.x)<145&&Math.abs(z-site.z)<145){
    const height=athleticsFloor(site,x,z,floor)
    if(height!==undefined) return height
  }
  if(x>INCLINE.x-15&&x<INCLINE.x+INCLINE.length+10&&Math.abs(z-INCLINE.z)<40){
    const platform=stationFloor(x,z)
    if(platform!==undefined) return platform
  }
  if(Math.abs(x-steps.x)<cellSize&&Math.abs(z-steps.z)<cellSize){
    const y=stairFloor(steps,x,z)??approachFloor(steps,x,z)
    if(y!==undefined) return y
  }
  if(Math.abs(x-world.bom.x)<cellSize&&Math.abs(z-world.bom.z)<cellSize)
    return pelicanoFloor(world.bom,x,z)
  if(Math.abs(x-lake.x)<cellSize&&Math.abs(z-lake.z)<cellSize) return lakeFloor(lake,x,z)
  if(Math.abs(x-hill.x)<cellSize&&Math.abs(z-hill.z)<cellSize) return picotoFloor(hill,x,z,floor)
}
