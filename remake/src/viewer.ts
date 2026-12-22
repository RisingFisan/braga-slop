import {world} from './world.js'
import {bindInput} from './input.js'
import {Activity,levels,type Level} from './activity.js'
import {Network} from './lanes.js'
import {parking,streetActors} from './streetActors.js'
import {daylight} from './daylight.js'
import {cityMeshes} from './cityMeshes.js'
import {overview} from './overview.js'
import {movePlayer} from './movement.js'
import {Car,drives} from './drive.js'
import {canBoard,exitPoint,footprint} from './trip.js'
import {hatch} from './hatch.js'
import {character} from './actor.js'
import {chase,reach,turn} from './chase.js'
import * as T from 'three'
import {cellLoader} from './cellLoader.js'
import type {Packet} from './worker.js'
import {grade} from './terrain.js'
import {Walls,eyeHeight} from './walk.js'
import {entrance} from './shopfront.js'
import {canopy,inVenue as contains,access,walkingHeight,type Venue} from './cafe.js'
import {backdrop,type SkylineTile} from './backdrop.js'
import {createDisplay,parseBackend,type Backend} from './display.js'
import {inspector} from './inspector.js'
import {placements,type Placed} from './placements.js'
import {identity,type Edit,type Overrides} from './authoring.js'
import {previewKerbs,project} from './preview.js'
import {nearCrossing,below,lowered,retaining,entrances,rails} from './crossing.js'

declare global {
  interface Window {
    // Installed before page load by the offline performance harness only.
    probe?:{
      init(renderer:unknown,scene:T.Scene):void
      begin():void
      draw():void
      end(drawn:boolean,queue:number):void
      request(id:number,key:string):void
      result(id:number,bake:number,parse:number):void
      publish(key:string,ms:number):void
    }
    fixture:{world:typeof world;overview:number[][];grid:number[];version:number;files:Record<string,string>;worker:string;venueEdits:Record<string,Edit>;venues:Record<string,Venue>;cafe:Venue;skyline:Record<string,SkylineTile>}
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
    motion?:{phase:number;run:number;blend:number}
    view?:{third:boolean;visible:boolean;distance:number;clear:boolean}
    stats?:{buildings:number;cells:number;x:number;z:number;y:number;walking:boolean;clear:boolean}
  }
}
const {grid}=window.fixture
let venues=Object.values(window.fixture.venues)
const roomAt=(x:number,z:number,margin=0)=>venues.find(room=>contains(room,x,z,margin))
const probe=window.probe
const {showMap,showCar}=overview(window.fixture.overview)
const status=document.querySelector('output')!
const {stream,waiting,loadAt}=cellLoader(window.fixture,probe)

const params=new URLSearchParams(location.search)
const scene=new T.Scene()
const display=createDisplay(scene,probe,parseBackend(location.search))
document.body.append(display.canvas)
const camera=new T.PerspectiveCamera(57,1,.15,520)
const updateBackdrop=backdrop(scene,window.fixture.skyline,grid)
function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  display.resize(innerWidth,innerHeight)
}
window.onresize=resize
resize()
const light=daylight(scene)

const {buildings,surfaces,publishSurfaces,publishBuildings,placedMeshes,publishProps}=cityMeshes(scene,light.glass,grid)
let collision=new Walls([]), carWalls=new Walls([])
let trafficWalls=collision,trafficCars=carWalls
let surfaceFeet=collision,lowerFeet:Walls
let streets=new Network([])
let placed=new Map<string,Placed>()
let current=new Map<number,Packet>()
function publish(changes?:Overrides):void{
  const tiles=[...stream.resident.values()]
  const edits=new Map(tiles.flatMap(t=>Object.entries(t.reviewed)))
  for(const [id,edit] of changes??editor.history.edits) edits.set(id,edit)
  const {active,kerbs,network,profiles}=project(tiles,edits,current)
  const records=[...active.values()]
  const nextPlaced=placements(grid,stream.resident,edits,placed)
  const furniture=[...nextPlaced.values()].map(item=>item.mesh)
  const props=[...furniture.flatMap(m=>m.blocks),...tiles.flatMap(t=>t.scenery.blocks),...rails,...[...kerbs.values()].flatMap(k=>k.pieces)]
  const walkingShapes=[...records.flatMap(b=>b.walk??[b]),...props]
  const nextFeet=new Walls(walkingShapes)
  const nextCars=new Walls([...records,...props],vehicle.spec.w/2+.065)
  if(changes){
    if(!window.ready) throw Error('Wait for the area to load.')
    if(!lower&&((walking&&!nextFeet.clear(player))||(car&&!car.fits(nextCars))))
      throw Error('Move clear before editing this space.')
    if(saved?.walking&&!saved.lower&&!nextFeet.clear(saved.pos)) throw Error('Your return position needs clearance.')
    if((!car||saved)&&!parked.lower&&!parked.car.fits(nextCars)) throw Error('Move the parked Ria before editing this space.')
    activity.reset()
  }else{
    updateBackdrop(stream.resident)
    park(tiles.flatMap(t=>t.parked))
  }
  publishProps(nextPlaced,placed)
  placed=nextPlaced
  if(!changes&&editor.open) editor.refresh(new Set([...records.map(p=>identity(p.source)),...tiles.flatMap(t=>t.roads.map(identity))]))
  light.publish([...tiles.flatMap(t=>t.scenery.lamps),...furniture.flatMap(m=>m.lamps)])
  publishSurfaces(stream.resident,profiles)
  publishBuildings(active,current)
  current=active
  venues=Object.values(window.fixture.venues).map(site=>{
    const edit=edits.get('building/'+site.building)??window.fixture.venueEdits[site.id]
    return edit?.kind==='facade'?entrance(site,edit):site
  })
  showKerbs(kerbs)
  collision=nextFeet
  carWalls=nextCars
  // Ambient routes stay on the bridge until the underground graph is connected.
  const near=nearCrossing(stream.resident.keys())
  trafficWalls=near?entrances.reduce((walls,e)=>walls.withObstacle(e),collision):collision
  trafficCars=near?entrances.reduce((walls,e)=>walls.withObstacle(e),carWalls):carWalls
  streets=new Network(network,trafficWalls)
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
  window.venueRoutes={}
  for(const {source:{venue}} of current.values()) if(venue)
    window.venueRoutes[venue.id]=streets.approach(access(venue),routes)
  window.cafeRoute=window.venueRoutes[world.cafe.id]
}

const player=new T.Vector3()
const floor=(x:number,z:number)=>grade(grid,x,z)
const showKerbs=previewKerbs(scene,floor)
const editor=inspector(display.canvas,camera,scene,()=>({buildings,surfaces,placedMeshes,placed,tiles:stream.resident}),floor,publish)
let lower=false
const travelFloor=(x:number,z:number)=>floor(x,z)-(lower?lowered(x,z):0)
const walkFloor=(x:number,z:number)=>{
  const ground=travelFloor(x,z),room=roomAt(x,z,.7)
  return room&&!lower?walkingHeight(room,x,z,ground):ground
}
const overhead=(x:number,z:number)=>{
  const room=roomAt(x,z,canopy+.25)
  return lower?travelFloor(x,z)+4.38:room?room.y+2.26:Infinity
}
const park=parking(scene,floor)
const vehicle=hatch((x:number,z:number)=>floor(x,z)-((car?lower:parked.lower)?lowered(x,z):0))
let parked={car:new Car(vehicle.spec),lower:false}
const tunnelWalls=new Walls(retaining),tunnelCars=new Walls(retaining,vehicle.spec.w/2+.065)
lowerFeet=tunnelWalls
const feet=()=>lower?lowerFeet:surfaceFeet
const wheels=()=>lower?tunnelCars:carWalls
const separated=(x:number,z:number)=>lower&&lowered(x,z)>2
vehicle.root.visible=false
scene.add(vehicle.root)
let car:Car|undefined
let saved:{pos:T.Vector3;yaw:number;pitch:number;walking:boolean;altitude:number;heading:number;third:boolean;lower:boolean}|undefined
let look=0,route=0
const title=document.querySelector("header b")!
const actor=character(walkFloor)
scene.add(actor.root)
let third=true,heading=0,boom=reach
let late=params.has('sunset')
light.set(late)
const level=params.get('activity')??'standard'
const activity=window.activity=new Activity(Object.hasOwn(levels,level)?level as Level:'standard')
const drawStreet=streetActors(scene,floor)
const streetStatus=document.querySelector('#activity')!
const free=(x:number,z:number,a:number)=>separated(x,z)||activity.allows({x,z,a,foot:false})
let yaw=0,pitch=0,altitude=39,walking=true,noticeUntil=0
let tripNotice='',tripUntil=0
function notifyTrip(message:string){
  tripNotice=message
  tripUntil=performance.now()+2000
}
const footer=document.querySelector('footer')!
function controls(){
  title.textContent=car?(saved?drives[route]!.name:'Ria 1.4'):venues.find(v=>v.id===window.venueId)?.name??'Central Braga'
  if(car){
    footer.textContent='W/S drive　 A/D steer　 Space brake　 E park & exit　 X rear　 1–6 starts　 P inspector　 M map　 R reset'+(saved?'　 V return':'')
    return
  }
  const where=window.indoors?'Walk out under the awning':'I café　 B bookshop　 F fly'
  footer.textContent=walking?`WASD move　 Shift sprint　 Drag to look　 C ${third?'first':'third'} person　 ${where}　 E enter car　 P inspector　 V test drive　 M map　 R reset`:
    'WASD move　 Q / E altitude　 Shift boost　 Drag or arrows to look　 F land　 P inspector　 V drive　 M map　 R reset'
}
function startDrive(index=route){
  activity.reset()
  route=index
  if(!car) saved={pos:player.clone(),yaw,pitch,walking,altitude,heading,third,lower}
  const start=Object.assign(new Car(vehicle.spec),drives[route])
  drive(start,below(start.x,start.z,false))
}
function drive(next:Car,onLowerLevel:boolean){
  car=next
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
  noticeUntil=0
  controls()
}
function leaveDrive(){
  if(!saved) return interact()
  activity.reset()
  player.copy(saved.pos)
  ;({yaw,pitch,walking,altitude,heading,third,lower}=saved)
  car=undefined
  saved=undefined
  refreshParking()
  tripUntil=0
  boom=reach
  controls()
}
function besideCar(){
  return walking&&lower===parked.lower&&canBoard(parked.car,player,feet())
}
function interact(){
  if(editor.open||!window.ready||!stream.covers(player.x,player.z,8)) return
  if(!car){
    if(!besideCar()) return notifyTrip('Walk to a side door of the Ria · M shows the parked car')
    const next=parked.car
    if(!next.fits(wheels())||!free(next.x,next.z,next.a)) return notifyTrip('Car blocked · wait for clearance')
    drive(next,parked.lower)
    return
  }
  if(car.speed!==0) return notifyTrip('Hold Space to stop before getting out')
  const exit=exitPoint(car,feet(),p=>below(p.x,p.z,lower)===lower&&
    (separated(p.x,p.z)||activity.allows({...p,a:0,foot:true})))
  if(!exit) return notifyTrip('Both doors blocked · move to a clear spot')
  car.braking=false
  parked={car,lower}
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
function reset(){
  activity.reset()
  walking=!params.has('y')
  altitude=walking?eyeHeight:Number(params.get('y'))
  player.set(Number(params.get('x')??world.spawn.x),altitude,Number(params.get('z')??world.spawn.z))
  lower=walking&&below(player.x,player.z,params.has('lower'))
  yaw=T.MathUtils.degToRad(Number(params.get('heading')??world.spawn.heading))
  third=!params.has('first')
  heading=yaw
  boom=reach
  pitch=T.MathUtils.degToRad(Number(params.get('pitch')??world.spawn.pitch))
  noticeUntil=0
  controls()
}
function visitVenue(id:string){
  const venue=venues.find(v=>v.id===id)
  if(!venue) return
  lower=false
  activity.reset()
  walking=true
  altitude=eyeHeight
  const start=access(venue).approach
  player.set(start.x,walkFloor(start.x,start.z)+eyeHeight,start.z)
  yaw=heading=Math.atan2(venue.sin,venue.cos)
  pitch=-.11
  boom=reach
  noticeUntil=0
  controls()
}
reset()
if(params.has('drive')) startDrive(T.MathUtils.clamp(Math.trunc(Number(params.get('drive'))||1),1,drives.length)-1)
if(params.has('clean')) document.querySelectorAll('header,footer').forEach(el=>el.remove())
const input=bindInput(display.canvas,code=>{
  if(code==='KeyP'||(editor.open&&code==='Escape')) editor.toggle()
  if(code==='KeyL'){late=!late;light.set(late);display.bakeEnvironment(light.envScene)}
  if(code==='KeyT'){
    const options=Object.keys(levels) as Level[]
    activity.reset(options[(options.indexOf(activity.level)+1)%options.length]!)
  }
  if(code==='KeyM') showMap(player.x,player.z,yaw,true)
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
    if(lower||roomAt(player.x,player.z)||(!walking&&(!feet().clear(player)||!activity.allows({x:player.x,z:player.z,a:yaw,foot:true})))){
      noticeUntil=performance.now()+2200
      return
    }
    walking=!walking
    if(walking){
      altitude=eyeHeight
      pitch=T.MathUtils.clamp(pitch,-.55,.55)
    }
    noticeUntil=0
    controls()
  }
},(dx,dy)=>{
  if(car) look+=dx
  else yaw+=dx
  pitch=T.MathUtils.clamp(pitch-dy,-Math.PI/2,1.45)
})
let last=performance.now(),frames=0,fps=0,sample=last
function frame(now:number){
  probe?.begin()
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  const intent=input()
  const p=player
  yaw+=dt*1.9*intent.turn
  pitch=T.MathUtils.clamp(pitch+dt*1.4*intent.tilt,-Math.PI/2,1.45)
  const oldX=p.x,oldZ=p.z
  const covered=stream.covers(p.x,p.z,8)
  if(car){
    if(covered) car.update(dt,{throttle:intent.forward,steering:intent.right,brake:intent.brake,free},wheels(),travelFloor)
    lower=below(car.x,car.z,lower)
    const suspension=vehicle.pose(car,dt)
    p.x=car.x
    p.z=car.z
    look*=Math.exp(-dt*3)
    yaw=car.a+look+(intent.rear?Math.PI:0)
    pitch=T.MathUtils.clamp(pitch,-1.15,-.08)
    window.drive={...suspension,speed:car.speed,a:car.a,steer:car.steer,braking:car.braking,blocked:car.blocked,clear:car.fits(wheels())}
  }else{
    altitude=movePlayer(p,walking,altitude,yaw,dt,intent,covered,feet(),
      next=>separated(next.x,next.z)||activity.allows({...next,a:heading,foot:true}))
  }
  window.lower=lower=(walking||!!car)&&below(p.x,p.z,lower)
  const room=walking&&!lower?roomAt(p.x,p.z):undefined
  const indoors=!!room
  if(indoors!==window.indoors||room?.id!==window.venueId){
    window.venueId=room?.id
    window.indoors=indoors
    noticeUntil=0
    controls()
  }
  const elevation=walking?walkFloor(p.x,p.z):travelFloor(p.x,p.z)
  p.y=elevation+altitude
  const dx=p.x-oldX,dz=p.z-oldZ
  const velocity=walking&&dt>0?Math.hypot(dx,dz)/dt:0
  if(velocity>.02) heading=turn(heading,Math.atan2(dx,-dz),dt)
  window.motion=actor.update(dt,p.x,p.z,heading,velocity)
  if(!car) window.drive=undefined
  const keyView=!!car||(walking&&third)
  const view=keyView?chase(feet(),walking?walkFloor:travelFloor,p,yaw,pitch,boom,dt,car?7.1:reach,overhead):null
  boom=view?.distance??reach
  actor.root.visible=walking&&!!view?.visible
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
  camera.rotation.set(view?.pitch??pitch,-yaw,0,'YXZ')
  window.view={third:keyView,visible:actor.root.visible,distance:boom,clear:feet().clear(camera.position)}
  const key=loadAt(p.x,p.z,()=>{
    if(walking&&!feet().clear(p)){
      walking=false
      lower=false
      altitude=39
      p.y=elevation+altitude
      controls()
      noticeUntil=performance.now()+2200
    }
    light.centre(p.x,elevation,p.z)
  },publish)
  const drawn=surfaces.has(key)
  if(drawn){
    if(covered){
      activity.update(dt,{x:p.x,z:p.z,a:car?.a??heading,foot:!car,flying:(!car&&!walking)||separated(p.x,p.z)},trafficWalls,trafficCars)
      drawStreet(activity.agents,dt)
      window.renderedActivity=true
      const people=activity.agents.filter(agent=>agent.foot).length
      streetStatus.textContent=`T · ${activity.level}　 ${activity.agents.length-people} cars　 ${people} people　 L · ${late?'Sunset':'Day'}`
    }
    showMap(p.x,p.z,yaw)
    light.centre(p.x,elevation,p.z)
    if(late) light.nearby(p.x,p.z)
    probe?.draw()
    display.draw(camera)
    frames++
    if(frames===1&&!fps) sample=now
    if(now-sample>500){fps=Math.round(frames*1000/(now-sample));sample=now;frames=0}
    window.stats={buildings:buildings.size,cells:surfaces.size,x:p.x,z:p.z,y:p.y,walking,clear:feet().clear(p)}
    const action=!walking?'Flying':velocity>3.6?'Sprinting':velocity>.03?'Walking':'Standing'
    if(window.ready) status.textContent=now<tripUntil?tripNotice:car?
      `Ria 1.4 · ${car.speed<0?'R':'D'} · ${Math.round(Math.abs(car.speed)*3.6)} km/h · ${car.blocked?'Blocked':car.braking?'Braking':intent.rear?'Rear view':'Drive'}`:
      now<noticeUntil?(indoors?'Step outside to fly':lower?'Leave the underpass to fly':'Move clear of obstacles to land'):
      besideCar()?'E · Enter Ria 1.4':
      `${action} · ${buildings.size} buildings · ${stream.resident.size} cells · ${altitude.toFixed(1)} m AGL · ${fps||'…'} fps`
  }
  probe?.end(drawn,waiting.size)
  requestAnimationFrame(frame)
}
display.ready.then(()=>{
  window.backend=display.backend
  display.bakeEnvironment(light.envScene)
  requestAnimationFrame(frame)
})
