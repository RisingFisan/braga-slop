import {surfaceMaps} from './surfaceMaps.js'
import {lightingController} from './render/lighting.js'
import {clockHud} from './ui/clockHud.js'
import {mallFloors,galleryAt,galleryHeight,malls} from './malls.js'
import {landmarkKey,world} from './world.js'
import {bindInput,lockPointer} from './input.js'
import {Activity,levels,type Level} from './activity.js'
import {Network} from './lanes.js'
import {parking,streetActors} from './streetActors.js'
import {daylight} from './daylight.js'
import {cityMeshes} from './cityMeshes.js'
import {menu,ui,settings} from './menu.js'
import {streetAt} from './streetName.js'
import {overview} from './overview.js'
import type {Landcover} from './mapFootprints.js'
import {movePlayer,moveRide,trackAt,rideFits} from './movement.js'
import {Car,drives} from './drive.js'
import {canBoard,exitPoint,footprint,nearestDoor} from './trip.js'
import {atStation,Cable,platform} from './funicular.js'
import {INCLINE} from '../sites/elevador.mjs'
import {journey} from './journey.js'
import {hatch} from './hatch.js'
import {character} from './actor.js'
import {chase,reach,turn} from './chase.js'
import * as T from 'three'
import {cell} from './cells.js'
import {outdoorCoverage,outdoorFloor} from './outdoors.js'
import {bridgeFloor} from './bridges.js'
import {sameiroFloor} from '../sites/sameiroSteps.mjs'
import {readPackage,type Packages} from './streaming/packages.js'
import {cellLoader,type CompressedGrid} from './cellLoader.js'
import type {Tile,Packet} from './worker.js'
import {decodeBase64,unpackGrid,type HeightGrid,type PackedGrid} from './terrain.js'
import {Walls,eyeHeight} from './walk.js'
import {canopy,inVenue as contains,access,walkingHeight,type Venue} from './cafe.js'
import {backdrop,type SkylineTile} from './backdrop.js'
import {createDisplay,parseBackend,type Backend} from './display.js'
import {createDynamicScaler,parseQuality,qualityPresets,type QualityLevel} from './quality.js'
import {createSkyAO,type SkyAOSpec} from './skyOcclusion.js'
import {createLampGrid,lampLightNode,nearestLampNode,type LampPoint} from './lampGrid.js'
import {createLampHalos} from './lampHalos.js'
import {uniform} from 'three/tsl'
import {inspector} from './inspector.js'
import {type Placed} from './placements.js'
import {identity,type Edit,type Overrides} from './authoring.js'
import {previewKerbs} from './preview.js'
import {below,lowered,retaining} from './crossing.js'
import {barriers} from './sites/garages.js'
import {prepareWorld,validateEdit} from './world/resident.js'
import {groundQueries} from './world/ground.js'

declare global {
  interface Window {
    // Installed before page load by the offline performance harness only.
    probe?:{
      init(renderer:unknown,scene:T.Scene):void
      begin():void
      draw():void
      prepared(ms:number):void
      staged(key:string,ms:number):void
      rendered():void
      disposed():void
      end(drawn:boolean,queue:number):void
      request(id:number,key:string):void
      result(id:number,bake:number,parse:number):void
      publish(key:string,ms:number):void
    }
    fixture:{packages?:Packages;routing?:import('./world/routes.js').RouteIndex;world:typeof world;overview:number[][];footprints:number[];landcover:Landcover;streetNames?:string[];grid?:HeightGrid;gridData?:PackedGrid;version:number;files:Record<string,string>;worker:string;surfaceWorker:string;venueEdits:Record<string,Edit>;venues:Record<string,Venue>;cafe:Venue;skyline:Record<string,SkylineTile>;skyAO?:SkyAOSpec}
    lower?:boolean
    cafeRoute?:{x:number;z:number}[]|undefined
    venueRoutes?:Record<string,{x:number;z:number}[]|undefined>
    venueId?:string
    indoors?:boolean
    ready?:boolean
    backend?:Backend
    renderedActivity?:boolean
    activity:Activity
    drive?:{pitch:number;travel:number;speed:number;a:number;steer:number;braking:boolean;blocked:boolean;clear:boolean}
    funicular?:{up:boolean;side:number;progress:number;exterior:boolean}
    motion?:{phase:number;run:number;blend:number}
    view?:{third:boolean;visible:boolean;distance:number;clear:boolean}
    graphics?:{quality:QualityLevel;cascades:number;scale:number;post:boolean;ao:boolean;bloom:boolean;dynamicRes:boolean}
    stats?:{buildings:number;cells:number;x:number;z:number;y:number;walking:boolean;clear:boolean}
  }
}
let venues=Object.values(window.fixture.venues)
const roomAt=(x:number,z:number,margin=0)=>venues.find(room=>contains(room,x,z,margin))
const probe=window.probe
let travelReasonFn=()=>'Loading streets…'
let approaches:Record<string,{x:number;z:number}[]|undefined>={}
let driving=false
let collisionRef=()=>new Walls([])
const status=document.querySelector('output')!

const params=new URLSearchParams(location.search)
let urlQuality=parseQuality(location.search)
const backendOpts=parseBackend(location.search)
let urlPost:boolean|undefined=params.has('post')?backendOpts.post:undefined
let urlAO:boolean|undefined=params.has('ao')?backendOpts.ao:undefined
let urlBloom:boolean|undefined=params.has('bloom')?backendOpts.bloom:undefined
const activeQuality=():QualityLevel=>urlQuality??settings.quality
const activeAO=():boolean=>urlAO??urlPost??(urlQuality?qualityPresets[urlQuality].aoDefault:settings.ao)
const activeBloom=():boolean=>urlBloom??urlPost??(urlQuality?qualityPresets[urlQuality].bloomDefault:settings.bloom)
const bootPreset=qualityPresets[activeQuality()]
async function startViewer(){
const textures=surfaceMaps(window.fixture.surfaceWorker)
const {grid:initialGrid,gridData}=window.fixture
const compressed:CompressedGrid|undefined=gridData?
  {data:decodeBase64(gridData.data),overflow:gridData.overflow,cols:gridData.cols,rows:gridData.rows}:undefined
const gridReady=initialGrid?Promise.resolve(initialGrid):unpackGrid(gridData!,compressed!.data).then(result=>result.grid)
const customStart=params.has('x')||params.has('drive')||params.has('car')||params.has('y')
const job=journey(customStart,notifyTrip)
let addLandmarks:ReturnType<typeof cityMeshes>['publishLandmarks']|undefined
let earlyLandmarks:Parameters<NonNullable<typeof addLandmarks>>[0]|undefined
const {stream,waiting,loadAt,prefetch,prime,invalidatePrediction}=cellLoader({...window.fixture,grid:initialGrid??[]},probe,meshes=>{
  if(addLandmarks) addLandmarks(meshes)
  else earlyLandmarks=meshes
},compressed)
if(!params.has('drive')&&!params.has('car')){
  const start=job.restored?(job.restored.driving?job.restored.ria:job.restored.player):world.spawn
  prime(Number(params.get('x')??start.x),Number(params.get('z')??start.z))
}
const mapReady=window.fixture.packages
  ?readPackage<Pick<Window['fixture'],'overview'|'footprints'|'landcover'|'streetNames'|'routing'>>(window.fixture.packages.map)
    .then(map=>{Object.assign(window.fixture,map)})
  :Promise.resolve()
const scene=new T.Scene()
const display=createDisplay(scene,probe,{...backendOpts,ao:activeAO(),bloom:activeBloom(),scale:settings.renderScale/100})
document.body.append(display.canvas)
const camera=new T.PerspectiveCamera(57,1,.15,1800)
const skyAO=createSkyAO(window.fixture.skyAO)
const light=daylight(scene,{
  cascades:bootPreset.shadowCascades,
  mapSize:bootPreset.shadowMapSize,
  maxFar:bootPreset.shadowMaxFar,
  splits:bootPreset.shadowSplits,
  radius:bootPreset.shadowRadius,
  heroShadows:bootPreset.heroShadows,
})
const lamps=createLampGrid()
const lampHalos=createLampHalos(scene,light.lampGain)
lampHalos.setMaxDistance(Math.max(190,190*bootPreset.propScale))
const lampLight=lampLightNode(lamps,light.lampGain)
const nearestLampU=uniform(new T.Vector4(0,0,0,0))
const playerLamp=nearestLampNode(nearestLampU)
let outdoorLampList:LampPoint[]=[]
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  light.updateCascades()
  display.resize(innerWidth,innerHeight)
}
window.onresize=resize
resize()

const [grid]=await Promise.all([gridReady,mapReady])
performance.mark('city-grid-ready')
window.fixture.grid=grid
delete window.fixture.gridData
const {showMap,showCar,openMap,setPin,drawMap,destination,arrived,nearbyPlace}=overview(window.fixture.overview,()=>venues,window.fixture.footprints,()=>travelReasonFn(),window.fixture.streetNames,()=>collisionRef(),window.fixture.landcover,window.fixture.routing,()=>approaches,()=>driving)
const updateBackdrop=backdrop(scene,window.fixture.skyline,grid,{
  lampGain:light.lampGain,skyAO,enhanced:true,outdoorLights:light.outdoorLights,
  lod:{lod1Build:bootPreset.lod1Build,lod1Keep:bootPreset.lod1Keep,lod2Build:bootPreset.lod2Build,lod2Keep:bootPreset.lod2Keep,impostorRadius:bootPreset.impostorRadius}
})

const cable=new Cable()
let exterior=false
const {train,buildings,surfaces,publishLandmarks,publishSurfaces,publishBuildings,placedMeshes,publishProps,updateVegetation,setQuality:setCityQuality,flushRetired,stageMeshes,resetStage,warm}=cityMeshes(scene,light.glass,grid,light.lampGain,skyAO,lampLight,light.outdoorLights,lamps,true,await textures)
setCityQuality(bootPreset)
addLandmarks=publishLandmarks
if(earlyLandmarks){addLandmarks(earlyLandmarks);earlyLandmarks=undefined}
let collision=new Walls([]), carWalls=new Walls([])
collisionRef=()=>driving?wheels():collision
let trafficWalls=collision,trafficCars=carWalls
let surfaceFeet=collision,lowerFeet:Walls
const streetName=ui('#streetName'),placeName=ui('#placeName')
let namedRoads:Parameters<typeof streetAt>[0]=[]
let labelX=Infinity,labelZ=Infinity,labelLower=false
let streets=new Network([])
let placed=new Map<string,Placed>()
let current=new Map<number,Packet>()
let shopping=mallFloors([])
const mallAt=(x:number,z:number)=>galleryAt(shopping.galleries,x,z)
function prepare(resident:ReadonlyMap<string,Tile>,drafts:Overrides=editor.history.edits){
  return prepareWorld({resident,drafts,current,placed,grid,clearance:vehicle.spec.w/2+.065,tracks,source:window.fixture})
}
let staged:{resident:Map<string,Tile>;next:ReturnType<typeof prepareWorld>}|undefined
function stageWindow(resident:Map<string,Tile>){
  const start=probe?performance.now():0
  const next=prepare(resident)
  probe?.staged(resident.keys().next().value!,performance.now()-start)
  staged={resident,next}
  stageMeshes(resident,next.profiles,next.active)
}
function publish(changes?:Overrides):void{
  const start=probe?performance.now():0
  const next=!changes&&staged&&[...stream.resident].every(([key,tile])=>staged!.resident.get(key)===tile)
    ?staged.next:prepare(stream.resident,changes)
  probe?.prepared(performance.now()-start)
  staged=undefined
  resetStage(!!changes)
  if(changes) invalidatePrediction()
  const {tiles,active,kerbs,profiles,records,nextPlaced,furniture,nextShopping,nextFeet,nextCars}=next
  if(changes){
    if(!window.ready) throw Error('Wait for the area to load.')
    validateEdit(next,{player,walking,lower,support,car,saved,parked})
    activity.reset()
  }else{
    updateBackdrop(stream.resident,new Set(records.map(b=>landmarkKey(b.source)).filter(id=>id!==undefined)))
    park(next.bays,camera.position)
  }
  publishProps(nextPlaced,placed)
  placed=nextPlaced
  if(!changes&&editor.open) editor.refresh(new Set([...records.map(p=>identity(p.source)),...tiles.flatMap(t=>t.roads.map(identity))]))
  outdoorLampList=[...tiles.flatMap(t=>t.scenery.lamps),...furniture.flatMap(m=>m.lamps)]
  const indoorFixtures=records.flatMap(record=>record.fixtures??[])
  const windowLights=records.flatMap(record=>record.windowLights?[record.windowLights]:[])
  light.publish(indoorFixtures)
  lamps.update(outdoorLampList,windowLights)
  lampHalos.update(outdoorLampList)
  publishSurfaces(stream.resident,profiles)
  train.publish(cable,stream.resident)
  publishBuildings(active,current,!!changes)
  current=active
  venues=next.venues
  showKerbs(kerbs)
  shopping=nextShopping
  collision=nextFeet
  carWalls=nextCars
  trafficWalls=next.trafficWalls
  trafficCars=next.trafficCars
  namedRoads=next.namedRoads
  labelX=Infinity
  streets=next.streets
  activity.publish(streets)
  refreshParking()
}

function refreshParking(){
  const surface=!car&&!parked.lower?footprint(parked.car):undefined
  showCar(car?undefined:parked.car)
  surfaceFeet=surface?collision.withObstacle(surface):collision
  lowerFeet=!car&&parked.lower?tunnelWalls.withObstacle(footprint(parked.car)):tunnelWalls
  const {x,z,a}=parked.car
  activity.parked=!car&&(!parked.lower||lowered(x,z)<=2)?{x,z,a,foot:false}:undefined
  if(!car) vehicle.pose(parked.car,1)
  const routes=trafficWalls===collision?surfaceFeet:surface?trafficWalls.withObstacle(surface):trafficWalls
  driving=!!car
  approaches={}
  for(const {source:{venue}} of current.values()) if(venue)
    approaches[venue.id]=streets.approach(access(venue),routes)
  window.venueRoutes=structuredClone(approaches)
  window.cafeRoute=window.venueRoutes[world.cafe.id]
  activity.cafeAccess(approaches[world.cafe.id])
}

const player=new T.Vector3()
const {floor,lowerFloor,streetSurface,upper}=groundQueries(grid,()=>stream.resident)
const showKerbs=previewKerbs(scene,floor)
const editor=inspector(display.canvas,camera,scene,()=>({buildings,surfaces,placedMeshes,placed,tiles:stream.resident}),floor,publish)
let lower=false,support:number|undefined
function safeStep(x:number,z:number,driving=false){
  if(lower||support===undefined) return true
  const y=upper(x,z,support,driving),current=upper(player.x,player.z,support,driving)
  if(y===undefined&&current===undefined) return true
  return Math.abs((y??floor(x,z))-support)<=.55
}
const travelFloor=(x:number,z:number)=>lower?lowerFloor(x,z):
  upper(x,z,support,true)??streetSurface(x,z)
const pavementFloor=(x:number,z:number)=>{
  return upper(x,z,support)??outdoorFloor(x,z,floor)??streetSurface(x,z)
}
const walkFloor=(x:number,z:number)=>{
  const mall=!lower&&mallAt(x,z)
  if(mall) return galleryHeight(mall,x,z,support)
  const ground=lower?travelFloor(x,z):pavementFloor(x,z)
  const room=roomAt(x,z,.7)
  return room&&!lower?walkingHeight(room,x,z,ground):ground
}
const overhead=(x:number,z:number)=>{
  if(mallAt(x,z)) return walkFloor(x,z)+2.83
  const room=roomAt(x,z,canopy+.25)
  return lower?travelFloor(x,z)+4.38:room?room.y+2.26:Infinity
}
const park=parking(scene,streetSurface,light.outdoorLights)
park.setScale?.(bootPreset.actorScale)
const vehicle=hatch((x:number,z:number)=>car?travelFloor(x,z):parked.lower?lowerFloor(x,z):
  upper(x,z,parked.surface,true)??streetSurface(x,z),playerLamp,light.outdoorLights)
let parked:{car:Car;lower:boolean;surface?:number}={car:new Car(vehicle.spec),lower:false}
const tunnelWalls=new Walls(retaining),tunnelCars=new Walls([...retaining,...barriers],vehicle.spec.w/2+.065)
lowerFeet=tunnelWalls
const feet=()=>lower?lowerFeet:shopping.walls(player,support)??surfaceFeet
const wheels=()=>lower?tunnelCars:carWalls
const separated=(x:number,z:number)=>lower&&lowered(x,z)>2
vehicle.root.visible=false
scene.add(vehicle.root)
let car:Car|undefined
let saved:{pos:T.Vector3;yaw:number;pitch:number;walking:boolean;altitude:number;heading:number;third:boolean;lower:boolean;support?:number}|undefined
let look=0,route=0,driveName='Ria 1.4'
const title=document.querySelector("header b")!
const actor=character(walkFloor,playerLamp,light.actorLights)
scene.add(actor.root)
let ride:ReturnType<typeof actor.mount>|undefined
const tracks=window.fixture.landcover.cycleTracks??[]
function dismount(){
  ride?.dismount()
  ride=undefined
}
let third=true,heading=0,boom=reach
let previewHour=params.has('night')?22:params.has('sunset')?18:0
const lighting=lightingController(light,display,lampHalos,nearestLampU,()=>previewHour?previewHour*3600:job.clock.seconds)
const level=params.get('activity')??'standard'
const activity=window.activity=new Activity(Object.hasOwn(levels,level)?level as Level:'standard',tracks)
// Ambient walkers share the raised paths, but their bridge level comes
// from their own lane, independently of the player’s current support.
const footpath=(x:number,z:number)=>sameiroFloor(x,z)??outdoorFloor(x,z,floor)??streetSurface(x,z)
const drawStreet=streetActors(scene,floor,walkFloor,footpath,(x,z,id)=>{
  const tile=stream.resident.get(cell(x,z).join(','))
  return tile&&bridgeFloor(tile.roads,x,z,undefined,id)
},light.outdoorLights)
drawStreet.setScale?.(bootPreset.actorScale)
const scaler=createDynamicScaler()
scaler.reset(settings.renderScale/100)
function syncGraphicsWindow(){
  window.graphics={quality:activeQuality(),cascades:light.cascades,scale:display.scale,post:display.post,ao:display.ao,bloom:display.bloom,dynamicRes:settings.dynamicRes}
}
syncGraphicsWindow()
const streetStatus=document.querySelector('#activity')!
const free=(x:number,z:number,a:number)=>safeStep(x,z,true)&&(separated(x,z)||activity.allows({x,z,a,foot:false}))
let yaw=0,pitch=0,altitude=39,walking=true,noticeLeft=0
let tripNotice='',tripUntil=0
function notifyTrip(message:string){
  tripNotice=message
  tripUntil=performance.now()+2000
}
const footer=document.querySelector('footer')!
function controls(){
  if(cable.rider){
    title.textContent='Elevador do Bom Jesus'
    footer.textContent=exterior?'C cabin view　 M map':'Drag or arrows to look　 C exterior view　 M map'
    return
  }
  title.textContent=car?(saved?driveName:'Ria 1.4'):venues.find(v=>v.id===window.venueId)?.name??[...malls.values()].find(m=>m.site.id===window.venueId)?.name??'Central Braga'
  if(ride){
    footer.textContent='W/S ride　 A/D steer　 Space brake　 E dismount　 M map'
    return
  }
  if(job.active){
    footer.textContent=car?'W/S drive　 A/D steer　 Space brake　 E park & exit　 X rear　 M route':
      'WASD move　 Shift sprint　 Drag to look　 C camera　 E interact　 M route　 P inspector'
    return
  }
  if(car){
    footer.textContent='W/S drive　 A/D steer　 Space brake　 E park & exit　 X rear　 1–6 starts　 P inspector　 M map　 R reset'+(saved?'　 V return':'')
    return
  }
  if(window.indoors&&mallAt(player.x,player.z)){
    footer.textContent='WASD move　 Shift sprint　 Drag to look　 C camera　 P store directory　 M map　 R reset'
    return
  }
  const where=window.indoors?'Walk out under the awning':'Y bicycle　 U scooter　 I café　 B bookshop　 F fly'
  footer.textContent=walking?`WASD move　 Shift sprint　 Drag to look　 C ${third?'first':'third'} person　 ${where}　 E interact　 G centre walk　 J café delivery　 P inspector　 V test drive　 M map　 R reset`:
    'WASD move　 Q / E altitude　 Shift boost　 Drag or arrows to look　 F land　 P inspector　 V drive　 M map　 R reset'
}
function startDrive(index=route){
  activity.reset()
  route=index
  driveName=drives[route]!.name
  if(!car) saved={pos:player.clone(),yaw,pitch,walking,altitude,heading,third,lower,support}
  const start=Object.assign(new Car(vehicle.spec),drives[route])
  drive(start,below(start.x,start.z,false))
}
// Debug hook: ?car=x,z,heading spawns the player in the Ria at an arbitrary
// position (heading in degrees, same convention as ?heading) instead of one
// of the predefined ?drive=N routes, for behaviour-track drive verification.
function startCar(x:number,z:number,heading:number){
  activity.reset()
  driveName='Ria 1.4'
  if(!car) saved={pos:player.clone(),yaw,pitch,walking,altitude,heading,third,lower,support}
  const start=Object.assign(new Car(vehicle.spec),{x,z,a:T.MathUtils.degToRad(heading)})
  drive(start,below(start.x,start.z,false))
}
function drive(next:Car,onLowerLevel:boolean){
  car=next
  support=car===parked.car?parked.surface:undefined
  lower=onLowerLevel
  refreshParking()
  walking=false
  altitude=1.2
  player.set(car.x,travelFloor(car.x,car.z)+altitude,car.z)
  vehicle.pose(car,1)
  yaw=car.a
  look=0
  pitch=-.29
  boom=7.1
  tripUntil=0
  noticeLeft=0
  controls()
}
function leaveDrive(){
  if(!saved) return interact()
  activity.reset()
  player.copy(saved.pos)
  ;({yaw,pitch,walking,altitude,heading,third,lower,support}=saved)
  car=undefined
  saved=undefined
  refreshParking()
  tripUntil=0
  boom=reach
  controls()
}
function besideCar(){
  return walking&&lower===parked.lower&&
    (parked.surface===undefined||support===undefined||Math.abs(parked.surface-support)<.8)&&canBoard(parked.car,player,feet())
}
function stationHere(){
  if(walking&&!car&&!ride&&!cable.rider&&!lower&&!job.active&&!editor.open&&!window.indoors)
    return atStation(player)
}
function interact(){
  if(editor.open||!window.ready||!stream.covers(player.x,player.z,8)) return
  const station=stationHere()
  if(station!==undefined){
    const cabin=cable.board(station)!
    yaw=heading=cabin.yaw
    pitch=cabin.pitch
    tripUntil=noticeLeft=0
    exterior=false
    controls()
    return
  }
  if(job.active&&job.change('use',trip(),pose)){controls();return}
  if(!car){
    if(!besideCar()) return notifyTrip('Walk to a side door of the Ria · M shows the parked car')
    const next=parked.car
    if(!next.fits(wheels())||!free(next.x,next.z,next.a)) return notifyTrip('Car blocked · wait for clearance')
    drive(next,parked.lower)
    return
  }
  if(car.speed!==0) return notifyTrip('Hold Space to stop before getting out')
  const exit=exitPoint(car,feet(),p=>safeStep(p.x,p.z)&&below(p.x,p.z,lower)===lower&&
    (separated(p.x,p.z)||activity.allows({...p,a:0,foot:true})))
  if(!exit) return notifyTrip('Both doors blocked · move to a clear spot')
  car.braking=false
  parked={car,lower,surface:support}
  yaw=heading=car.a
  car=undefined
  saved=undefined
  refreshParking()
  walking=true
  altitude=eyeHeight
  player.set(exit.x,walkFloor(exit.x,exit.z)+altitude,exit.z)
  pitch=-.2
  boom=reach
  tripUntil=0
  controls()
}
function reset(start=params){
  cable.cancel()
  train.position(cable,stream.resident)
  dismount()
  activity.reset()
  walking=!start.has('y')
  altitude=walking?eyeHeight:Number(start.get('y'))
  player.set(Number(start.get('x')??world.spawn.x),altitude,Number(start.get('z')??world.spawn.z))
  lower=walking&&below(player.x,player.z,start.has('lower'),true)
  support=start.has('lower')?floor(player.x,player.z):undefined
  yaw=T.MathUtils.degToRad(Number(start.get('heading')??world.spawn.heading))
  third=!start.has('first')
  heading=yaw
  boom=reach
  pitch=T.MathUtils.degToRad(Number(start.get('pitch')??world.spawn.pitch))
  noticeLeft=0
  controls()
}
function visitVenue(id:string){
  const venue=venues.find(v=>v.id===id)
  if(!venue) return
  lower=false
  support=undefined
  activity.reset()
  walking=true
  altitude=eyeHeight
  const start=access(venue).approach
  player.set(start.x,walkFloor(start.x,start.z)+eyeHeight,start.z)
  yaw=heading=Math.atan2(venue.sin,venue.cos)
  pitch=-.11
  boom=reach
  noticeLeft=0
  controls()
}
function trip(){
  const ria=car??parked.car
  const cafe=venues.find(v=>v.id===world.centre.destination)!
  return {p:player,ria,driving:!!car,door:nearestDoor(ria,player),
    indoors:walking&&!lower&&roomAt(player.x,player.z)?.id===cafe.id,
    route:approaches[cafe.id],resident:stream.covers(cafe.x,cafe.z,8)}
}
function pose(){
  const ria=car??parked.car
  // A checkpoint taken over the bridge must resume on the platform.
  const safe=cable.rider?{...platform(cable.rider.from),lower:false}:{x:player.x,z:player.z,a:yaw,lower,surface:support}
  return {player:safe,driving:!!car,
    ria:{x:ria.x,z:ria.z,a:ria.a,lower:car?lower:parked.lower,surface:car?support:parked.surface}}
}
reset()
if(job.restored){
  const state=job.restored
  const {x,z,a}=state.ria
  parked={car:Object.assign(new Car(vehicle.spec),{x,z,a}),lower:state.ria.lower,surface:state.ria.surface}
  if(state.driving) drive(parked.car,parked.lower)
  else{
    lower=state.player.lower
    support=state.player.surface
    player.set(state.player.x,eyeHeight,state.player.z)
    yaw=heading=state.player.a
  }
}
const autosave=()=>job.active||(!customStart&&(walking||car)&&!saved)
window.addEventListener('pagehide',()=>{if(!pause.atTitle&&autosave()) job.save(pose)})
if(params.has('drive')) startDrive(T.MathUtils.clamp(Math.trunc(Number(params.get('drive'))||1),1,drives.length)-1)
if(params.has('car')){
  const [x,z,heading]=(params.get('car')??'').split(',').map(Number)
  if(![x,z,heading].every(Number.isFinite)) throw Error('Expected ?car=x,z,heading in metres and degrees.')
  startCar(x!,z!,heading!)
}
if(params.has('clean')) document.body.classList.add('clean')
function travelReason(){
  return cable.rider?'Wait for the next station':ride?'Dismount to fast travel':job.active?'End the activity to fast travel':!walking||car?'Travel on foot only':!window.ready?'Loading streets…':''
}
travelReasonFn=travelReason
const {showClock,showCafeHours,showHours,hideHours}=clockHud(job)
function waitForTime(until:'hour'|'change'){
  job.wait(until)
  activity.reset()
  if(walking||car) job.save(pose)
  showHours()
}
ui('#waitHour').onclick=()=>waitForTime('hour')
ui('#waitChange').onclick=()=>waitForTime('change')
// The title can paint during worker and GPU startup, but the session cannot
// start before its first draw is complete.
const launchButtons=[ui('#newGame'),ui('#continue')] as HTMLButtonElement[]
for(const button of launchButtons) button.disabled=true
const pause=menu(display.canvas,openMap,{
  showHours,
  showTitle:!['play','activity','x','y','drive','car','clean','profile'].some(key=>params.has(key)),
  hasSave:!!job.restored,summary:job.summary,
  checkpoint(){if(walking||car) job.save(pose)},
  restart(){
    job.restart()
    previewHour=0
    car=saved=undefined
    parked={car:new Car(vehicle.spec),lower:false}
    route=look=tripUntil=0
    arrived()
    reset(new URLSearchParams())
    refreshParking()
    job.save(pose)
  }
},()=>{if(!editor.open) lockPointer(display.canvas)},changedKey=>{
  if(changedKey==='quality'){urlQuality=undefined;urlPost=undefined;urlAO=undefined;urlBloom=undefined}
  if(changedKey==='ao'){urlAO=undefined;urlPost=undefined}
  if(changedKey==='bloom'){urlBloom=undefined;urlPost=undefined}
  const p=qualityPresets[activeQuality()]
  light.setShadow({maxFar:p.shadowMaxFar,radius:p.shadowRadius,splits:p.shadowSplits,heroShadows:p.heroShadows})
  lampHalos.setMaxDistance(Math.max(190,190*p.propScale))
  updateBackdrop.setLod?.({lod1Build:p.lod1Build,lod1Keep:p.lod1Keep,lod2Build:p.lod2Build,lod2Keep:p.lod2Keep,impostorRadius:p.impostorRadius})
  setCityQuality(p)
  park.setScale?.(p.actorScale)
  drawStreet.setScale?.(p.actorScale)
  display.setEffects({ao:activeAO(),bloom:activeBloom()})
  scaler.reset(settings.renderScale/100)
  display.setScale(settings.renderScale/100)
  syncGraphicsWindow()
})
let travelling=false
ui('#travel').onclick=()=>{
  if(travelling||travelReason()) return
  const place=destination()
  travelling=true
  ui('#menu').inert=true
  ui('#menu').setAttribute('aria-busy','true')
  ui('#mapActions span').textContent='Loading '+place.name+'…'
  function finish(message:string){
    travelling=false
    ui('#menu').inert=false
    ui('#menu').removeAttribute('aria-busy')
    if(message) ui('#mapActions span').textContent=message
    else pause.resume()
  }
  function restore(){
    const report=()=>finish('No clear arrival here. Choose another point.')
    loadAt(player.x,player.z,report,publish,()=>finish('Unable to reload the city.'))
    if(window.ready) report()
  }
  function land(){
    const route=place.venue?approaches[place.venue]:undefined
    const point=place.venue?route?.[1]:place.point
    if(!point||!stream.covers(point.x,point.z,1)||!surfaceFeet.clear(point)) return restore()
    activity.reset()
    lower=false
    support=undefined
    const {x,z}=point
    altitude=eyeHeight
    player.set(x,walkFloor(x,z)+eyeHeight,z)
    pitch=place.arrivalPitch===undefined?-.11:T.MathUtils.degToRad(place.arrivalPitch)
    boom=reach
    if(route) yaw=heading=Math.atan2(route[2]!.x-x,z-route[2]!.z)
    else if(place.facing!==undefined) yaw=heading=place.facing
    arrived()
    job.save(pose)
    finish('')
    if(place.facing===undefined) notifyTrip('Arrived · '+place.name)
    else tripUntil=0
    if(place.venue===world.cafe.id) showCafeHours()
    else hideHours()
  }
  loadAt(place.point.x,place.point.z,land,publish,restore)
  if(window.ready) land()
}
const prompt=ui('#prompt') as HTMLButtonElement,arrival=ui('#arrival')
const touch=matchMedia('(any-pointer:coarse)')
ui('#setPin').onclick=()=>{setPin();pause.resume()}
window.addEventListener('resize',()=>{if(!ui('aside').hidden) drawMap()})
const input=bindInput(display.canvas,code=>{
  if(code==='Escape') return editor.open?editor.toggle():pause.key(code)
  if(cable.rider){
    if(code==='KeyC'){exterior=!exterior;controls()}
    if(code==='KeyM') pause.key(code)
    return
  }
  if(ride&&['KeyE','bicycle','scooter'].includes(code)){
    dismount()
    controls()
    return
  }
  if(ride&&(/^(Digit[1-6]|Key[PVRIBF]|tour|delivery)$/.test(code))) return notifyTrip('E · Dismount first')
  if(code==='bicycle'||code==='scooter'){
    if(!window.ready||editor.open||!walking||car||window.indoors||lower||job.active)
      return notifyTrip('Start outside on foot in free roam')
    const next=actor.mount(code,player.x,player.z,yaw)
    if(!rideFits(player,yaw,next,feet(),p=>!roomAt(p.x,p.z))) return notifyTrip('Move into an open space')
    ride=next
    scene.add(ride.root)
    heading=yaw
    third=true
    controls()
    return
  }
  if(code==='KeyP') editor.toggle()
  if(code==='KeyL'){
    previewHour=previewHour?0:18
    notifyTrip(previewHour?'Sunset preview · L to follow clock':'Lighting follows clock')
  }
  if(code==='KeyT'){
    const options=Object.keys(levels) as Level[]
    activity.reset(options[(options.indexOf(activity.level)+1)%options.length]!)
  }
  if(!editor.open&&code==='KeyM') pause.key(code)
  if(code==='delivery'||code==='tour'){
    if(!window.ready||editor.open) return
    if(code==='delivery'&&!job.delivering&&!job.clock.current.open) return showCafeHours()
    if(!job.active&&!walking) return notifyTrip('Start on foot')
    job.change(code==='tour'?'tour':'job',trip(),pose)
    controls()
    return
  }
  if(job.active&&(/^Digit[1-6]$/.test(code)||['KeyV','KeyR','KeyI','KeyB','KeyF'].includes(code))){
    notifyTrip('Cancel the route to use travel shortcuts')
    return
  }
  if(code==='KeyE'&&(car||walking)){interact();return}
  if(/^Digit[1-6]$/.test(code)){startDrive(Number(code.slice(-1))-1);return}
  if(code==='KeyV'){
    if(car) leaveDrive()
    else startDrive()
    return
  }
  if(code==='KeyR') car?startDrive():reset()
  if(car) return
  if(code==='KeyI') visitVenue(world.cafe.id)
  if(code==='KeyB') visitVenue('bookshop')
  if(code==='KeyC'&&walking){third=!third;controls()}
  if(code==='KeyF'&&window.ready){
    if(lower||roomAt(player.x,player.z)||mallAt(player.x,player.z)||(!walking&&(!feet().clear(player)||!activity.allows({x:player.x,z:player.z,a:yaw,foot:true})))){
      noticeLeft=2.2
      return
    }
    walking=!walking
    support=undefined
    if(walking){
      altitude=eyeHeight
      pitch=T.MathUtils.clamp(pitch,-.55,.55)
    }
    noticeLeft=0
    controls()
  }
},(dx,dy)=>{
  dx*=settings.sensitivity/100
  dy*=settings.sensitivity/100*(settings.invert?-1:1)
  if(cable.rider&&exterior) return
  if(car) look+=dx
  else yaw+=dx
  pitch=T.MathUtils.clamp(pitch-dy,-Math.PI/2,1.45)
},pause,()=>!editor.open)
let last=performance.now(),frames=0,fps=0,sample=last,hadDraw=false
document.addEventListener('visibilitychange',()=>{last=performance.now()})
function frame(now:number){
  if(travelling||(pause.paused&&hadDraw&&window.ready&&window.stats)){last=now;requestAnimationFrame(frame);return}
  probe?.begin()
  const elapsed=Math.max(0,now-last)
  last=now
  const intent=input()
  const p=player
  const oldX=p.x,oldZ=p.z
  const aboard=!!cable.rider
  const coverage=()=>stream.covers(p.x,p.z,cable.rider?18:8)&&
    (!hadDraw||window.ready||!walking&&!car||outdoorCoverage(stream.resident,p.x,p.z))
  const covered=coverage()
  const playing=hadDraw&&!pause.paused&&!document.hidden
  const dt=job.simulation.advance(elapsed,playing,dt=>{
    const covered=coverage()
    yaw+=dt*1.9*intent.turn
    pitch=T.MathUtils.clamp(pitch+dt*1.4*intent.tilt,-Math.PI/2,1.45)
    if(!covered&&(walking||car||cable.rider)) return
    if(cable.rider){
      const stop=cable.step(covered?dt:0)
      train.position(cable,stream.resident)
      if(stop!==undefined){
        const exit=platform(stop)
        p.set(exit.x,0,exit.z)
        altitude=eyeHeight
        yaw=heading=stop?INCLINE.a+Math.PI:exit.a+Math.PI
        pitch=-.08
        boom=reach
        controls()
        notifyTrip(stop?'Largo do Pelicano · Bom Jesus do Monte':'Tenões · Elevador do Bom Jesus')
        if(autosave()) job.save(pose)
      }else cable.passenger(p)
    }else if(car){
      if(covered) car.update(dt,{throttle:intent.forward,steering:intent.right,brake:intent.brake,free},wheels(),travelFloor)
      lower=below(car.x,car.z,lower)
      p.x=car.x
      p.z=car.z
      look*=Math.exp(-dt*3)
      yaw=car.a+look+(intent.rear?Math.PI:0)
      pitch=T.MathUtils.clamp(pitch,-1.15,-.08)
    }else if(ride){
      const state=moveRide(ride,p,heading,dt,intent,covered,feet(),
        q=>safeStep(q.x,q.z)&&!roomAt(q.x,q.z)&&!mallAt(q.x,q.z)&&!below(q.x,q.z,false)&&activity.allows({...q,a:heading,foot:true}))
      yaw+=state.a-heading
      heading=state.a
      ride.pose(p.x,p.z,state,dt)
    }else{
      altitude=movePlayer(p,walking,altitude,yaw,dt,intent,covered,feet(),
        next=>safeStep(next.x,next.z)&&(separated(next.x,next.z)||activity.allows({...next,a:heading,foot:true})))
    }
    lower=!cable.rider&&(walking||!!car)&&below(p.x,p.z,lower,walking)
    if(covered){
      support=cable.rider?undefined:walking?walkFloor(p.x,p.z):car?travelFloor(p.x,p.z):undefined
      activity.update(dt,{x:p.x,z:p.z,a:car?.a??heading,foot:!car&&!ride&&!cable.rider,rider:ride?.kind,flying:!!cable.rider||(!car&&!walking)||separated(p.x,p.z)},trafficWalls,trafficCars)
      if(!editor.open){
        job.clock.tick(dt*1000)
        if(job.active&&job.change('frame',trip(),pose)) controls()
      }
    }
  })
  if(car){
    const suspension=vehicle.pose(car,dt)
    window.drive={...suspension,speed:car.speed,a:car.a,steer:car.steer,braking:car.braking,blocked:car.blocked,clear:car.fits(wheels())}
  }
  window.funicular=cable.rider?{up:cable.rider.from===0,side:cable.rider.side,progress:cable.progress,exterior}:undefined
  window.lower=lower=!cable.rider&&(walking||!!car)&&below(p.x,p.z,lower,walking)
  const room=walking&&!lower?roomAt(p.x,p.z):undefined
  const mall=walking&&!lower?mallAt(p.x,p.z):undefined
  const indoors=!!room||!!mall
  const venueId=room?.id??mall?.id
  if(indoors!==window.indoors||venueId!==window.venueId){
    window.venueId=venueId
    window.indoors=indoors
    noticeLeft=0
    controls()
  }
  const elevation=cable.rider?p.y-eyeHeight:walking?walkFloor(p.x,p.z):car?travelFloor(p.x,p.z):floor(p.x,p.z)
  if(covered) support=(!walking&&!car)||cable.rider?undefined:elevation
  if(!cable.rider) p.y=elevation+altitude
  const dx=p.x-oldX,dz=p.z-oldZ
  const velocity=walking&&!aboard&&dt>0?Math.hypot(dx,dz)/dt:0
  if(!ride&&velocity>.02) heading=turn(heading,Math.atan2(dx,-dz),dt)
  if(!ride&&!cable.rider) window.motion=actor.update(dt,p.x,p.z,heading,velocity)
  if(!car) window.drive=undefined
  const keyView=!!car||(walking&&third&&!cable.rider)
  const view=keyView?chase(feet(),walking?walkFloor:travelFloor,p,yaw,pitch,boom,dt,car?7.1:reach,overhead):null
  boom=view?.distance??reach
  actor.root.visible=walking&&!!view?.visible
  if(ride) ride.root.visible=actor.root.visible
  vehicle.root.visible=!!car||stream.covers(parked.car.x,parked.car.z,0)
  if(car&&view&&view.distance<3.4){
    // Look down from over the roof if there is no space behind the bumper.
    view.x=p.x
    view.z=p.z
    view.y=elevation+(lower?4.3:6)
    view.pitch=-Math.PI/2
  }
  if(view) camera.position.set(view.x,view.y,view.z)
  else camera.position.copy(p)
  if(cable.rider&&exterior) cable.exterior(camera)
  else camera.rotation.set(view?.pitch??pitch,-yaw,0,'YXZ')
  window.view={third:keyView,visible:actor.root.visible,distance:boom,clear:feet().clear(camera.position)}
  const key=loadAt(p.x,p.z,()=>{
    if(!hadDraw) window.ready=false
    if(walking&&!cable.rider&&!feet().clear(p)){
      dismount()
      walking=false
      lower=false
      altitude=39
      p.y=elevation+altitude
      controls()
      noticeLeft=2.2
    }
    light.centre(p.x,elevation,p.z)
  },publish)
  const drawn=surfaces.has(key)
  if(drawn){
    if(covered){
      if(!hadDraw) activity.update(0,{x:p.x,z:p.z,a:car?.a??heading,foot:!car&&!ride&&!cable.rider,rider:ride?.kind,flying:!!cable.rider||(!car&&!walking)||separated(p.x,p.z)},trafficWalls,trafficCars)
      drawStreet(activity.agents,dt,camera.position)
      park.update(camera.position)
      window.renderedActivity=true
      const people=activity.agents.filter(agent=>agent.foot).length
      const riders=activity.agents.filter(agent=>agent.rider).length
      streetStatus.textContent=`T · ${activity.level}　 ${activity.agents.length-people-riders} cars　 ${people} people　 ${riders} riders　 L · ${lighting.name}`
    }
    if(window.ready&&!pause.paused&&!editor.open&&!document.hidden){
      if(autosave()&&job.due) job.save(pose)
    }
    showClock(player,walking&&!lower,approaches[world.cafe.id]?.[2])
    lighting.update(p,elevation,indoors,hadDraw&&elapsed<250?dt:0,outdoorLampList)
    if(lower&&lowered(p.x,p.z)>2){
      let nearest=100
      for(const fixture of updateBackdrop.tunnelLights){
        const d=(fixture.x-p.x)**2+(fixture.z-p.z)**2
        if(d>=nearest) continue
        nearest=d
        nearestLampU.value.set(fixture.x,fixture.y,fixture.z,1-T.MathUtils.smoothstep(d,36,100))
      }
    }
    updateBackdrop.tick?.(dt)
    if(window.ready&&!editor.open){
      prefetch(p.x+Math.sin(yaw)*48,p.z-Math.cos(yaw)*48,stageWindow)
      warm(meshes=>display.warm(meshes,camera))
    }
    updateVegetation(camera)
    probe?.draw()
    if(!hadDraw){
      window.ready=false
      status.textContent='Preparing first frame…'
      performance.mark('city-prepare')
      display.prepare(camera).then(()=>{
        performance.mark('city-prepared')
        display.draw(camera)
        flushRetired()
        performance.mark('city-submitted')
        return display.firstPresentation()
      }).then(()=>{
        performance.mark('city-presented')
        hadDraw=true
        for(const button of launchButtons) button.disabled=false
        if(pause.atTitle) launchButtons.find(b=>!b.hidden)?.focus()
        last=performance.now()
        window.ready=true
        requestAnimationFrame(frame)
      }).catch(error=>{status.textContent=String(error);console.error(error)})
      probe?.end(false,waiting.size)
      return
    }
    display.draw(camera)
    probe?.rendered()
    flushRetired()
    probe?.disposed()
    if(window.ready&&!pause.paused){
      const targetScale=scaler.sample(elapsed,dt,settings.renderScale/100,settings.dynamicRes)
      if(Math.abs(targetScale-display.scale)>=.005) display.setScale(targetScale)
    }
    syncGraphicsWindow()
    const {guide,use}=job.display(trip(),settings.objective)
    const place=settings.mini&&now>=tripUntil?
      (mall?shopping.label(mall,p,support):room?.name)??((walking||car)&&!lower?nearbyPlace(p):undefined)??'':''
    if(placeName.textContent!==place) placeName.textContent=place
    showMap(p.x,p.z,yaw,guide,mall?shopping.map(mall,support):undefined)
    if(settings.mini&&!cable.rider&&(walking||car)&&!indoors){
      if(labelLower!==lower||Math.hypot(p.x-labelX,p.z-labelZ)>.5){
        labelLower=lower
        labelX=p.x
        labelZ=p.z
        const name=streetAt(namedRoads,p.x,p.z,streetName.textContent??'',lower)
        if(streetName.textContent!==name) streetName.textContent=name
      }
      streetName.hidden=!streetName.textContent||streetName.textContent===place
    }else streetName.hidden=true
    arrival.hidden=now>=tripUntil
    if(arrival.textContent!==tripNotice) arrival.textContent=tripNotice
    const station=stationHere()
    const command=touch.matches?(cable.rider?'KeyC':station!==undefined?'KeyE':undefined):undefined
    if(prompt.dataset.command!==command){
      prompt.disabled=!command
      if(command) prompt.dataset.command=command
      else delete prompt.dataset.command
    }
    const railHint=cable.rider?(command?'':'Elevador do Bom Jesus · ')+(cable.rider.from?'Tenões':'Largo do Pelicano')+' · '+Math.floor(100*cable.progress)+'%'+
      (command?(exterior?' · Tap for cabin':' · Tap for exterior'):''):
      station!==undefined?(command?'Tap · ':'E · ')+(station?'Descend to Tenões':'Ascend to Bom Jesus')+' · Elevador do Bom Jesus':''
    const message=railHint?railHint:mall&&!settings.mini&&!job.active?shopping.label(mall,p,support):ride?`${ride.kind==='bicycle'?'Bicycle':'Scooter'} · ${Math.round(velocity*3.6)} km/h · E dismount`:
      walking&&!job.active&&trackAt(tracks,p)?'Cycle track · Y bicycle · U scooter':use?'E · '+use:besideCar()?'E · Enter Ria 1.4':
      car&&guide?.name==='Park the Ria'?guide.hint:''
    prompt.hidden=!message
    if(prompt.textContent!==message) prompt.textContent=message
    frames++
    if(frames===1&&!fps) sample=now
    if(now-sample>500){fps=Math.round(frames*1000/(now-sample));sample=now;frames=0}
    window.stats={buildings:current.size,cells:surfaces.size,x:p.x,z:p.z,y:p.y,walking,clear:feet().clear(p)}
    const action=!walking?'Flying':velocity>3.6?'Sprinting':velocity>.03?'Walking':'Standing'
    if(window.ready) status.textContent=now<tripUntil?tripNotice:railHint?railHint:car?
      `Ria 1.4 · ${car.speed<0?'R':'D'} · ${Math.round(Math.abs(car.speed)*3.6)} km/h · ${car.blocked?'Blocked':car.braking?'Braking':intent.rear?'Rear view':'Drive'}`:
      ride?`${ride.kind==='bicycle'?'Bicycle':'Scooter'} · ${Math.round(velocity*3.6)} km/h · ${trackAt(tracks,p)?'Cycle track':'Off track'} · E dismount`:
      noticeLeft>0?(indoors?'Step outside to fly':lower?'Leave the underpass to fly':'Move clear of obstacles to land'):
      use?'E · '+use:
      besideCar()?'E · Enter Ria 1.4':
      `${action} · ${current.size} buildings · ${stream.resident.size} cells · ${altitude.toFixed(1)} m AGL · ${fps||'…'} fps`
    if(noticeLeft>0) noticeLeft=Math.max(0,noticeLeft-dt)
  }
  probe?.end(drawn,waiting.size)
  requestAnimationFrame(frame)
}
await Promise.all([display.ready,skyAO?.ready])
performance.mark('city-display-ready')
window.backend=display.backend
display.bakeEnvironment(light.envScene)
requestAnimationFrame(frame)
}
startViewer().catch(error=>{status.textContent=String(error);console.error(error)})
