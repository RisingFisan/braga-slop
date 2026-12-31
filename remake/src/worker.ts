import {cellStores} from './malls.js'
import {cutGallery,cutRings,cutKerbs,ringOverlaps} from './mallGround.js'
import {rampRing,walkRings,frontageRing,frontageHeight,deckOrigin} from '../minhoLot.mjs'
import {largeBlocksFor,largeLandmarks,type OutdoorBlocks} from './outdoors.js'
import {sidewalkHeight,sidewalkMesh,type Sidewalk} from './sidewalk.js'
import {facade,identity,type Edit} from './authoring.js'
import {bakeHouse,houseEditFor} from './houseKit.js'
import {stoneCoords} from './granite.js'
import {tileCoords} from './azulejos.js'
import type {Pond} from '../pond.mjs'
import {bounds} from './district.js'
import {bridgeFloor,deckSurface} from './bridges.js'
import {computeNormals,drape,grade,groundMesh,groundNormal,reconstructGrid,roadLayer,roadMesh,type HeightGrid,type Road,type Point as PlanPoint} from './terrain.js'
import {grassRoots} from './grass.js'
import {sprigSites,treeSprigSites} from './sprigs.js'
import {groundColours,resolution,furniture,type Prop,type Ground} from './scenery.js'
import type {Building,Packet} from './buildings.js'
import {cellBaker} from './cellBaker.js'
import {boundsOverlap,openings} from './crossing.js'
export type {Packet} from './buildings.js'

interface Source {sidewalk?:Sidewalk;buildings:Building[];roads:Road[];props:Prop[];ground:Ground;paint:PlanPoint[][];bridgePaint?:Record<number,number>;yellow:PlanPoint[][];railway?:number[][];ponds?:Pond[]}
export interface Tile {
  reviewed:Record<string,Edit>
  runs?:{paths:number[];streets:number[]}
  roads:Road[];packets:Packet[];layers:Float32Array[];layerNormals?:Float32Array[];indices:Uint16Array
  scenery:ReturnType<typeof furniture> & {normals?:Float32Array;glassNormals?:Float32Array;ceramic?:Float32Array;sprigs?:Float32Array;treeInstances?:Float32Array;propInstances?:Float32Array};pixels:Uint8Array;grass?:Float32Array;parked:Prop[]
}
let grid:HeightGrid|undefined
let large:OutdoorBlocks|undefined
const largeByKey=new Map<string,OutdoorBlocks|undefined>()
let bakeBuilding:ReturnType<typeof cellBaker>
const pending:any[]=[]
function finishInit(next:HeightGrid,buildLandmarks:boolean){
  grid=next
  bakeBuilding=cellBaker(grid)
  if(buildLandmarks){
    const {meshes,blocks}=largeLandmarks(grid)
    large=blocks
    self.postMessage({landmarks:meshes},{transfer:meshes.flatMap(m=>
      [m.positions.buffer,m.colors.buffer,m.indices.buffer,m.normals.buffer,m.masonry.buffer])})
  }
  while(pending.length) handleTile(pending.shift())
}
function handleTile(data:any){
  const g=grid!
  const start=data.profile?performance.now():0
  const {buildings,roads,ground:cover,props,paint,bridgePaint,yellow,railway,sidewalk,ponds}:Source=JSON.parse(data.raw)
  const parsed=data.profile?performance.now():0
  const reviewed=(data.reviewed??{}) as Record<string,Edit>
  function attachCeramic(pkt:Packet){
    if(!pkt.tiles?.length&&!pkt.masonry) return pkt
    const ceramic=new Float32Array(pkt.positions.length)
    const wl=!pkt.mall&&!pkt.source.store?[]:undefined
    const outdoors=pkt.masonry?stoneCoords(ceramic,0,pkt,wl):false
    if(pkt.tiles) tileCoords(ceramic,0,pkt)
    pkt.ceramic=ceramic
    pkt.outdoors=outdoors
    if(wl?.length) pkt.windowLights=new Float32Array(wl)
    return pkt
  }
  const packets=buildings.map(b=>{
    const house=houseEditFor(b,key=>reviewed[key])
    if(house) return attachCeramic(bakeHouse(b,house,g))
    const edit=reviewed[identity(b)]
    if(edit?.kind==='facade'){
      const pkt=bakeBuilding(facade(b,edit))
      pkt.original=b
      return attachCeramic(pkt)
    }
    return attachCeramic(bakeBuilding(b))
  }).concat(cellStores(data.key,g).map(attachCeramic))
  const area=bounds(data.key)
  const ground=groundMesh(g,area)
  const pixels=groundColours(cover,area.left,area.top)
  const grass=grassRoots(g,pixels,resolution,area.left,area.top,roads)
  const paving=sidewalkMesh(g,data.key,sidewalk)
  const decks=roads.filter(r=>r.deck)
  for(const r of decks) if(r.deck!.walk)
    for(const v of deckSurface(r,area,0,true)) paving[0]!.push(v)
  for(const r of decks) if(r.kind===7){
    const top=deckSurface(r,area)
    for(let k=0;k<top.length;k++) paving[2]!.push(top[k]!+(k%3===1?.042:0))
  }
  const raised=paving.map(p=>new Float32Array(p))
  const frontage=ringOverlaps(frontageRing,area)
  const deckLevel=frontage?grade(g,...deckOrigin):0
  let tileLarge=large
  if(!tileLarge){
    if(largeByKey.has(data.key)) tileLarge=largeByKey.get(data.key)
    else{tileLarge=largeBlocksFor(g,data.key);largeByKey.set(data.key,tileLarge)}
  }
  const rawScenery=furniture(g,props,data.key,railway,(x,z)=>
    (frontage?frontageHeight(x,z,deckLevel):undefined)??sidewalkHeight(raised,x,z),ponds,decks,tileLarge,true)
  const sceneryNormals=computeNormals(rawScenery.positions,rawScenery.indices)
  let sceneryCeramic:Float32Array|undefined
  if(rawScenery.masonry){
    sceneryCeramic=new Float32Array(rawScenery.positions.length)
    stoneCoords(sceneryCeramic,0,{...rawScenery,normals:sceneryNormals})
  }
  const baseSprigs=sprigSites(rawScenery,g)
  const treeSprigs=treeSprigSites(rawScenery.treeInstances)
  let sprigs:Float32Array|undefined
  if(baseSprigs&&treeSprigs){
    sprigs=new Float32Array(baseSprigs.length+treeSprigs.length)
    sprigs.set(baseSprigs,0)
    sprigs.set(treeSprigs,baseSprigs.length)
  }else sprigs=baseSprigs??treeSprigs
  const scenery={...rawScenery,
    ceramic:sceneryCeramic,
    sprigs,
    normals:sceneryNormals,
    glassNormals:computeNormals(rawScenery.glass,rawScenery.glassIndices)}
  const parked=props.filter(p=>p.kind==='parked')
  const paths=roads.filter(r=>r.kind>=6&&r.kind!==7), streets=roads.filter(r=>r.kind<6)
  // Slot 1 is retired. The continuous track lives in the raised layers.
  const cut=boundsOverlap(area)
  const ramp=rampRing.some((x,i)=>i%2===0&&x>=area.left&&x<=area.right&&
    rampRing[i+1]!>=area.top&&rampRing[i+1]!<=area.bottom)
  const trim=(p:number[])=>cutGallery(g,p,Array.from({length:p.length/3},(_,i)=>i),rampRing)
  const clipRoad=cut?(p:number[])=>openings(g,p):frontage?(p:number[])=>cutRings(ramp?trim(p):p,undefined,[frontageRing]):ramp?trim:undefined
  const foot=roadLayer(g,paths,area,clipRoad),drive=roadLayer(g,streets,area,clipRoad)
  const runs={paths:foot.ends,streets:drive.ends}
  const markings:number[]=[]
  for(const [index,line] of paint.entries()){
    const raw=drape(g,[line],area),id=bridgePaint?.[index]
    if(id!==undefined) for(let k=0;k<raw.length;k+=3)
      raw[k+1]=bridgeFloor(decks,raw[k]!,raw[k+2]!,undefined,id)??raw[k+1]!
    for(const n of raw) markings.push(n)
  }
  const layers=[ground.positions,[],foot.positions,
    roadMesh(g,streets,.24,area),drive.positions,
    markings,drape(g,yellow,area)].map((p,i)=>
      new Float32Array(cut&&i!==2&&i!==4?openings(g,p,i===0?ground.indices:undefined):
        ramp&&i>=3&&i!==4?trim(p):p))
  layers.push(new Float32Array(),...raised)
  const mall=packets.find(p=>p.mall)?.mall
  if(mall) layers[0]=new Float32Array(cutGallery(g,ground.positions,ground.indices,mall.ring))
  if(ramp) layers[0]=mall?new Float32Array(trim(Array.from(layers[0]!))):
    new Float32Array(cutGallery(g,ground.positions,ground.indices,rampRing))
  const wells=walkRings.filter(ring=>ringOverlaps(ring,area))
  if(frontage) wells.push(frontageRing)
  if(wells.length){
    for(let i=0;i<layers.length;i++){
      if(frontage&&(i===2||i===4)&&wells.length===1) continue
      const p=layers[i]!
      if(!p.length) continue
      const source=i===0&&!cut&&!mall&&!ramp?ground.indices:undefined
      layers[i]=new Float32Array(i===11?cutKerbs(p,wells):cutRings(p,source,wells))
    }
  }
  const indices=cut||mall||ramp||wells.length?new Uint16Array():new Uint16Array(ground.indices)
  const layerNormals=layers.map((p,i)=>{
    if(i) return computeNormals(p)
    const normals=new Float32Array(p.length)
    for(let k=0;k<p.length;k+=3) normals.set(groundNormal(g,p[k]!,p[k+2]!),k)
    return normals
  })
  const bakeMs=data.profile?performance.now()-parsed:0
  self.postMessage({id:data.id,reviewed:data.reviewed,roads,packets,layers,runs,layerNormals,indices,scenery,pixels,grass,parked,bakeMs,parseMs:parsed-start},{transfer:[
    pixels.buffer,grass.buffer,scenery.positions.buffer,scenery.normals.buffer,scenery.colors.buffer,scenery.indices.buffer,
    ...(scenery.masonry?[scenery.masonry.buffer]:[]),
    ...(scenery.ceramic?[scenery.ceramic.buffer]:[]),
    ...(scenery.sprigs?[scenery.sprigs.buffer]:[]),
    ...(scenery.treeInstances?[scenery.treeInstances.buffer]:[]),
    ...(scenery.propInstances?[scenery.propInstances.buffer]:[]),
    scenery.glass.buffer,scenery.glassNormals.buffer,scenery.glassIndices.buffer,
    ...packets.flatMap(p=>[p.positions.buffer,p.normals!.buffer,p.colors.buffer,p.indices!.buffer]),
    ...packets.flatMap(p=>p.masonry?[p.masonry.buffer]:[]),
    ...packets.flatMap(p=>p.ceramic?[p.ceramic.buffer]:[]),
    ...packets.flatMap(p=>p.emission?[p.emission.buffer]:[]),
    ...packets.flatMap(p=>p.windowLights?[p.windowLights.buffer]:[]),
    ...layers.map(l=>l.buffer),...layerNormals.map(n=>n.buffer),indices.buffer]})
}
self.onmessage=({data})=>{
  if(data.gridCompressed){
    new Response(new Response(data.gridCompressed).body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      .then(buf=>finishInit(reconstructGrid(buf,data.overflow,data.cols,data.rows),data.buildLandmarks!==false))
      .catch(error=>{throw error})
    return
  }
  if(data.grid){
    finishInit(data.grid,data.buildLandmarks!==false)
    return
  }
  if(!grid){pending.push(data);return}
  handleTile(data)
}
