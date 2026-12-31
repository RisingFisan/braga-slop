import {cellStores} from './malls.js'
import {cutGallery,cutRings,cutKerbs} from './mallGround.js'
import {garageCuts} from './sites/garages.js'
import {largeBlocksFor,largeLandmarks,type OutdoorBlocks} from './outdoors.js'
import {sidewalkHeight,sidewalkMesh} from './sidewalk.js'
import {facade,identity} from './authoring.js'
import {bakeHouse,houseEditFor} from './houseKit.js'
import {stoneCoords} from './granite.js'
import {tileCoords} from './azulejos.js'
import type {BakeRequest,WorkerRequest,WorkerReply,Source} from './streaming/protocol.js'
export type {Tile} from './streaming/protocol.js'
import {bounds} from './district.js'
import {bridgeFloor,deckSurface} from './bridges.js'
import {computeNormals,drape,groundMesh,groundNormal,reconstructGrid,roadLayer,roadMesh,type HeightGrid} from './terrain.js'
import {grassRoots} from './grass.js'
import {sprigSites,treeSprigSites} from './sprigs.js'
import {groundCanvas,groundColours,resolution,furniture} from './scenery.js'
import type {Packet} from './buildings.js'
import {cellBaker} from './cellBaker.js'
import {boundsOverlap,openings} from './crossing.js'
export type {Packet} from './buildings.js'

let grid:HeightGrid|undefined
let large:OutdoorBlocks|undefined
const largeByKey=new Map<string,OutdoorBlocks|undefined>()
let bakeBuilding:ReturnType<typeof cellBaker>
const pending:BakeRequest[]=[]
function finishInit(next:HeightGrid,buildLandmarks:boolean){
  grid=next
  if(next instanceof Int32Array) self.postMessage({terrainBytes:next.byteLength})
  bakeBuilding=cellBaker(grid)
  if(buildLandmarks){
    const {meshes,blocks}=largeLandmarks(grid)
    large=blocks
    self.postMessage({landmarks:meshes},{transfer:meshes.flatMap(m=>
      [m.positions.buffer,m.colors.buffer,m.indices.buffer,m.normals.buffer,m.masonry.buffer])})
  }
  while(pending.length) handleTile(pending.shift()!)
}
function handleTile(data:BakeRequest){
  const g=grid!
  const start=data.profile?performance.now():0
  const {buildings,roads,ground:cover,props,paint,bridgePaint,yellow,railway,sidewalk,ponds}:Source=JSON.parse(data.raw)
  const parsed=data.profile?performance.now():0
  const reviewed=data.reviewed??{}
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
  const {fronts,ramps,wells,surface}=garageCuts(g,area)
  const frontage=fronts.length>0,ramp=ramps.length>0
  let tileLarge=large
  if(!tileLarge){
    if(largeByKey.has(data.key)) tileLarge=largeByKey.get(data.key)
    else{tileLarge=largeBlocksFor(g,data.key);largeByKey.set(data.key,tileLarge)}
  }
  const rawScenery=furniture(g,props,data.key,railway,(x,z)=>
    surface(x,z)??sidewalkHeight(raised,x,z),ponds,decks,tileLarge,true)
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
  const trim=(p:number[],indices?:number[])=>ramps.reduce((points,ring,i)=>
    cutGallery(g,points,i===0&&indices?indices:Array.from({length:points.length/3},(_,j)=>j),ring),p)
  const clipRoad=cut?(p:number[])=>openings(g,p):frontage?(p:number[])=>cutRings(ramp?trim(p):p,undefined,fronts):ramp?trim:undefined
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
  if(mall){
    const base=cut?Array.from(layers[0]!):ground.positions
    const indices=cut?Array.from({length:base.length/3},(_,i)=>i):ground.indices
    layers[0]=new Float32Array(cutGallery(g,base,indices,mall.ring))
  }
  if(ramp) layers[0]=mall?new Float32Array(trim(Array.from(layers[0]!))):
    new Float32Array(trim(ground.positions,ground.indices))
  wells.push(...fronts)
  if(wells.length){
    for(let i=0;i<layers.length;i++){
      if(frontage&&(i===2||i===4)&&wells.length===fronts.length) continue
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
  self.postMessage({id:data.id,reviewed:data.reviewed,roads,packets,layers,runs,layerNormals,indices,scenery,pixels,grass,parked,bakeMs,parseMs:parsed-start} satisfies WorkerReply,{transfer:[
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
self.onmessage=({data}:MessageEvent<WorkerRequest>)=>{
  if('gridCompressed' in data){
    groundCanvas().fillRect(0,0,1,1)
    new Response(new Response(data.gridCompressed).body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      .then(buf=>finishInit(reconstructGrid(buf,data.overflow,data.cols,data.rows,true),data.buildLandmarks!==false))
      .catch(error=>{throw error})
    return
  }
  if('grid' in data){
    finishInit(data.grid,data.buildLandmarks!==false)
    return
  }
  if(!grid){pending.push(data);return}
  handleTile(data)
}
