import {Activity,levels,type Level} from './activity.js'
import {Network} from './lanes.js'
import {parking,streetActors} from './streetActors.js'
import {daylight} from './daylight.js'
import {resolution} from './scenery.js'
import {overview} from './overview.js'
import {inside,west,east,north,south,bounds} from './district.js'
import {Car,drives} from './drive.js'
import {hatch} from './hatch.js'
import {character} from './actor.js'
import {chase,reach,turn} from './chase.js'
import * as T from 'three'
import {cell,cellSize,Stream} from './cells.js'
import {BakerQueue} from './bakerQueue.js'
import type {Packet,Tile} from './worker.js'
import {grade} from './terrain.js'
import {Walls,eyeHeight} from './walk.js'
import {canopy,inCafe,point,walkingHeight,type Cafe} from './cafe.js'
import {backdrop,type SkylineTile} from './backdrop.js'
import {createDisplay} from './display.js'
import {inspector} from './inspector.js'
import {identity,type Overrides} from './authoring.js'
import {previewKerbs,project} from './preview.js'
import {below,lowered,retaining,entrances,rails} from './crossing.js'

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
    fixture:{overview:number[][];grid:number[];chunks:Record<string,string>;worker:string;cafe:Cafe;skyline:Record<string,SkylineTile>}
    lower?:boolean
    indoors?:boolean
    ready?:boolean
    renderedActivity?:boolean
    activity:Activity
    drive?:{pitch:number;travel:number;speed:number;a:number;steer:number;braking:boolean;blocked:boolean;clear:boolean}
    motion?:{phase:number;run:number;blend:number}
    view?:{third:boolean;visible:boolean;distance:number;clear:boolean}
    stats?:{buildings:number;cells:number;x:number;z:number;y:number;walking:boolean;clear:boolean}
  }
}
const {grid,chunks,worker,cafe}=window.fixture
const probe=window.probe
const showMap=overview(window.fixture.overview)
const status=document.querySelector('output')!
const stream=new Stream<Tile>()
const url=URL.createObjectURL(new Blob([worker],{type:'text/javascript'}))
const baker=new Worker(url)
URL.revokeObjectURL(url)
baker.postMessage({grid})
const waiting=new BakerQueue<Tile>((id,key)=>{
  probe?.request(id,key)
  baker.postMessage({id,key,raw:chunks[key],profile:!!probe})
})
baker.onmessage=({data})=>{
  probe?.result(data.id,data.bakeMs,data.parseMs)
  waiting.complete(data.id,data)
}
baker.onerror=event=>waiting.fail(new Error(event.message))

const scene=new T.Scene()
const display=createDisplay(scene,probe)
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

// World-space UVs keep paving seams aligned across segment boundaries.
function paving(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=512
  const ctx=tile.getContext('2d')!
  ctx.fillStyle='#857e70'
  ctx.fillRect(0,0,512,512)
  for(let i=0;i<16;i++) for(let j=-1;j<8;j++){
    const c=185+Math.floor(30*(.5+.5*Math.sin(i*31+j*101)))
    ctx.fillStyle='rgb('+c+','+(c-6)+','+(c-18)+')'
    ctx.fillRect(j*64+(i%2)*32,i*32,62,30)
  }
  const texture=new T.CanvasTexture(tile)
  texture.colorSpace=T.SRGBColorSpace
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.anisotropy=4
  return texture
}
function asphalt(){
  const data=new Uint8Array(512*512*4)
  let seed=87
  for(let i=0;i<data.length;i+=4){
    seed=Math.imul(seed,1664525)+1013904223>>>0
    const n=89+(seed>>>27)
    data.set([n,n+4,n+8,255],i)
  }
  const texture=new T.DataTexture(data,512,512)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.colorSpace=T.SRGBColorSpace
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}
const materials=[0xffffff,0x897e70,0xffffff,0xaaa59a,0xffffff,0xf4f1dc,0xf1bc37].map((color,i)=>
  new T.MeshStandardMaterial({color,map:i===2?paving():i===4?asphalt():null}))
const propMaterial=new T.MeshStandardMaterial({vertexColors:true})
const surfaces=new Map<string,T.Mesh[]>()
function publishSurfaces(){
  for(const [key,meshes] of surfaces) if(!stream.resident.has(key)){
    const ground=meshes[0]!.material as T.MeshStandardMaterial
    ground.map!.dispose()
    ground.dispose()
    for(const mesh of meshes){scene.remove(mesh);mesh.geometry.dispose()}
    surfaces.delete(key)
  }
  for(const [key,{layers,indices,pixels,scenery}] of stream.resident){
    if(surfaces.has(key)) continue
    const meshes:T.Mesh[]=[]
    layers.forEach((positions,i)=>{
      if(!positions.length) return
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.BufferAttribute(positions,3))
      if(i===0&&indices.length) geometry.setIndex(new T.BufferAttribute(indices,1))
      let material=materials[i]!
      if(i===0){
        const map=new T.DataTexture(pixels,resolution,resolution)
        map.colorSpace=T.SRGBColorSpace
        map.magFilter=map.minFilter=T.LinearFilter
        map.needsUpdate=true
        material=new T.MeshStandardMaterial({map})
        const {left,top}=bounds(key),uv:number[]=[]
        for(let j=0;j<positions.length;j+=3) uv.push((positions[j]!-left)/cellSize,(positions[j+2]!-top)/cellSize)
        geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      }else if(i===2||i===4){
        const uv:number[]=[]
        for(let j=0;j<positions.length;j+=3) uv.push(positions[j]!/4,positions[j+2]!/4)
        geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      }
      geometry.computeVertexNormals()
      const mesh=new T.Mesh(geometry,material)
      if(i<=4) mesh.userData={layer:i,key}
      mesh.position.y=i*.009
      mesh.receiveShadow=true
      scene.add(mesh)
      meshes.push(mesh)
    })
    if(scenery.positions.length){
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.BufferAttribute(scenery.positions,3))
      geometry.setAttribute('color',new T.BufferAttribute(scenery.colors,3))
      geometry.computeVertexNormals()
      const mesh=new T.Mesh(geometry,propMaterial)
      mesh.castShadow=mesh.receiveShadow=true
      scene.add(mesh)
      meshes.push(mesh)
    }
    if(scenery.glass.length){
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.BufferAttribute(scenery.glass,3))
      geometry.computeVertexNormals()
      const mesh=new T.Mesh(geometry,light.glass)
      scene.add(mesh)
      meshes.push(mesh)
    }
    surfaces.set(key,meshes)
  }
}

const walls=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
walls.shadowSide=T.BackSide
const buildings=new Map<number,T.Mesh>()
let collision=new Walls([]), carWalls=new Walls([])
let trafficWalls=collision,trafficCars=carWalls
let current=new Map<number,Packet>()
function publish(changes?:Overrides):void{
  const tiles=[...stream.resident.values()]
  const edits=changes??editor.history.edits
  const {active,kerbs,network}=project(tiles,edits,current)
  const records=[...active.values()]
  const props=[...tiles.flatMap(t=>t.scenery.blocks),...rails,...Array.from(kerbs.values(),k=>k.block)]
  const walkingShapes=[...records.flatMap(b=>b.walk??[b]),...props]
  const nextFeet=new Walls(walkingShapes)
  const nextCars=new Walls([...records,...props],vehicle.spec.w/2+.065)
  if(changes){
    if(!window.ready) throw Error('Wait for the area to load.')
    if(!lower&&((walking&&!nextFeet.clear(player))||(car&&!car.fits(nextCars))))
      throw Error('Move clear before editing this space.')
    if(saved?.walking&&!saved.lower&&!nextFeet.clear(saved.pos)) throw Error('Your return position needs clearance.')
    activity.reset()
  }else{
    publishSurfaces()
    updateBackdrop(stream.resident)
    light.publish(tiles.flatMap(t=>t.scenery.lamps))
    park(tiles.flatMap(t=>t.parked))
    if(editor.open) editor.refresh(new Set([...records.map(p=>identity(p.source)),...tiles.flatMap(t=>t.roads.map(identity))]))
  }
  for(const [row,mesh] of buildings) if(!active.has(row)||active.get(row)?.source.tint!==current.get(row)?.source.tint||
      active.get(row)?.source.cafe?.door!==current.get(row)?.source.cafe?.door){
    scene.remove(mesh)
    mesh.geometry.dispose()
    buildings.delete(row)
  }
  for(const record of records){
    const {row,positions,colors}=record
    if(buildings.has(row)) continue
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.BufferAttribute(colors,3))
    geometry.computeVertexNormals()
    const mesh=new T.Mesh(geometry,walls)
    mesh.userData.source=record.source
    mesh.castShadow=mesh.receiveShadow=true
    buildings.set(row,mesh)
    scene.add(mesh)
  }
  current=active
  showKerbs(kerbs,edits)
  collision=nextFeet
  carWalls=nextCars
  // Ambient routes stay on the bridge until the underground graph is connected.
  const near=stream.resident.has('8,1')||stream.resident.has('7,1')||stream.resident.has('8,0')
  trafficWalls=near?new Walls([...walkingShapes,...entrances]):collision
  trafficCars=near?new Walls([...records,...props,...entrances],vehicle.spec.w/2+.065):carWalls
  activity.publish(new Network(network,trafficWalls))
}

const player=new T.Vector3()
const floor=(x:number,z:number)=>grade(grid,x,z)
const showKerbs=previewKerbs(scene,floor)
const editor=inspector(display.canvas,camera,scene,()=>({buildings,surfaces,tiles:stream.resident}),floor,publish)
let lower=false
const travelFloor=(x:number,z:number)=>floor(x,z)-(lower?lowered(x,z):0)
const walkFloor=(x:number,z:number)=>walkingHeight(cafe,x,z,travelFloor(x,z))
const overhead=(x:number,z:number)=>lower?travelFloor(x,z)+4.38:inCafe(cafe,x,z,canopy+.25)?cafe.y+2.26:Infinity
const park=parking(scene,floor)
const vehicle=hatch(travelFloor)
const tunnelWalls=new Walls(retaining),tunnelCars=new Walls(retaining,vehicle.spec.w/2+.065)
const feet=()=>lower?tunnelWalls:collision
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
const params=new URLSearchParams(location.search)
let late=params.has('sunset')
light.set(late)
const level=params.get('activity')??'standard'
const activity=window.activity=new Activity(Object.hasOwn(levels,level)?level as Level:'standard')
const drawStreet=streetActors(scene,floor)
const streetStatus=document.querySelector('#activity')!
const free=(x:number,z:number,a:number)=>separated(x,z)||activity.allows({x,z,a,foot:false})
const keys=new Set<string>()
let yaw=0,pitch=0,altitude=39,walking=true,noticeUntil=0
const footer=document.querySelector('footer')!
function controls(){
  title.textContent=car?drives[route]!.name:window.indoors?'Café':'Central Braga'
  if(car){
    footer.textContent='W/S drive　 A/D steer　 Space brake　 X rear　 1–6 starts　 P inspector　 M map　 R reset　 V return'
    return
  }
  const where=window.indoors?'Walk out under the awning':'I café　 F fly'
  footer.textContent=walking?`WASD move　 Shift sprint　 Drag or arrows to look　 C ${third?'first':'third'} person　 ${where}　 P inspector　 V drive　 M map　 R reset`:
    'WASD move　 Q / E altitude　 Shift boost　 Drag or arrows to look　 F land　 P inspector　 V drive　 M map　 R reset'
}
function startDrive(index=route){
  activity.reset()
  route=index
  if(!car) saved={pos:player.clone(),yaw,pitch,walking,altitude,heading,third,lower}
  car=new Car(vehicle.spec)
  Object.assign(car,drives[route])
  walking=false
  altitude=1.2
  lower=below(car.x,car.z,false)
  player.set(car.x,travelFloor(car.x,car.z)+altitude,car.z)
  vehicle.pose(car,1)
  yaw=car.a
  look=0
  pitch=-.29
  boom=7.1
  noticeUntil=0
  controls()
}
function leaveDrive(){
  if(!saved) return
  activity.reset()
  player.copy(saved.pos)
  ;({yaw,pitch,walking,altitude,heading,third,lower}=saved)
  car=undefined
  saved=undefined
  boom=reach
  controls()
}
function reset(){
  activity.reset()
  walking=!params.has('y')
  altitude=walking?eyeHeight:Number(params.get('y'))
  player.set(Number(params.get('x')??-359.8),altitude,Number(params.get('z')??-27.1))
  lower=walking&&below(player.x,player.z,params.has('lower'))
  yaw=T.MathUtils.degToRad(Number(params.get('heading')??82))
  third=!params.has('first')
  heading=yaw
  boom=reach
  pitch=T.MathUtils.degToRad(Number(params.get('pitch')??-12))
  noticeUntil=0
  controls()
}
function visitCafe(){
  lower=false
  activity.reset()
  walking=true
  altitude=eyeHeight
  const start=point(cafe,0,-2.4)
  player.set(start.x,cafe.y+eyeHeight,start.z)
  yaw=heading=Math.atan2(cafe.sin,cafe.cos)
  pitch=-.11
  boom=reach
  noticeUntil=0
  controls()
}
reset()
if(params.has('drive')) startDrive(T.MathUtils.clamp(Math.trunc(Number(params.get('drive'))||1),1,drives.length)-1)
if(params.has('clean')) document.querySelectorAll('header,footer').forEach(el=>el.remove())
window.onkeydown=e=>{
  if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement) return
  if(e.target instanceof HTMLButtonElement&&e.code==='Space') return
  keys.add(e.code)
  if(e.repeat) return
  if(e.code==='KeyP'||(editor.open&&e.code==='Escape')) editor.toggle()
  if(e.code==='KeyL'){late=!late;light.set(late)}
  if(e.code==='KeyT'){
    const options=Object.keys(levels) as Level[]
    activity.reset(options[(options.indexOf(activity.level)+1)%options.length]!)
  }
  if(e.code==='KeyM') showMap(player.x,player.z,yaw,true)
  if(/^Digit[1-6]$/.test(e.code)){startDrive(Number(e.code.slice(-1))-1);return}
  if(e.code==='KeyV'){
    if(car) leaveDrive()
    else startDrive()
    return
  }
  if(e.code==='KeyR') car?startDrive():reset()
  if(car) return
  if(e.code==='KeyI') visitCafe()
  if(e.code==='KeyC'&&walking){third=!third;controls()}
  if(e.code==='KeyF'&&window.ready){
    if(lower||inCafe(cafe,player.x,player.z)||(!walking&&(!collision.clear(player)||!activity.allows({x:player.x,z:player.z,a:yaw,foot:true})))){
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
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>keys.clear()
display.canvas.onpointerdown=e=>display.canvas.setPointerCapture(e.pointerId)
display.canvas.onpointermove=e=>{
  if(!e.buttons) return
  if(car) look+=e.movementX*.004
  else yaw+=e.movementX*.004
  pitch=T.MathUtils.clamp(pitch-e.movementY*.004,-Math.PI/2,1.45)
}
const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
let target='',last=performance.now(),frames=0,fps=0,sample=last
function frame(now:number){
  probe?.begin()
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')
  const speed=walking?(fast?5.4:1.75):(fast?42:13)
  const p=player, forward=axis('KeyW','KeyS'),right=axis('KeyD','KeyA')
  yaw+=dt*1.9*axis('ArrowRight','ArrowLeft')
  pitch=T.MathUtils.clamp(pitch+dt*1.4*axis('ArrowUp','ArrowDown'),-Math.PI/2,1.45)
  const step=dt*speed/Math.max(1,Math.hypot(forward,right))
  const x=T.MathUtils.clamp(p.x+step*(Math.sin(yaw)*forward+Math.cos(yaw)*right),west,east-.01)
  const z=T.MathUtils.clamp(p.z+step*(-Math.cos(yaw)*forward+Math.sin(yaw)*right),north,south-.01)
  const oldX=p.x,oldZ=p.z
  const covered=stream.covers(p.x,p.z,8)
  if(car){
    if(covered) car.update(dt,{throttle:forward,steering:right,brake:keys.has('Space'),free},wheels(),travelFloor)
    lower=below(car.x,car.z,lower)
    const suspension=vehicle.pose(car,dt)
    p.x=car.x
    p.z=car.z
    look*=Math.exp(-dt*3)
    yaw=car.a+look+(keys.has('KeyX')?Math.PI:0)
    pitch=T.MathUtils.clamp(pitch,-1.15,-.08)
    window.drive={...suspension,speed:car.speed,a:car.a,steer:car.steer,braking:car.braking,blocked:car.blocked,clear:car.fits(wheels())}
  }else if(walking){
    if(covered&&(x!==p.x||z!==p.z)){
      const next=feet().move(p,x-p.x,z-p.z)
      if(inside(next.x,next.z)&&(separated(next.x,next.z)||activity.allows({...next,a:heading,foot:true}))){
        p.x=next.x
        p.z=next.z
      }
    }
  }else{
    p.x=x
    p.z=z
    altitude=T.MathUtils.clamp(altitude+dt*speed*axis('KeyE','KeyQ'),eyeHeight,80)
  }
  window.lower=lower=(walking||!!car)&&below(p.x,p.z,lower)
  const indoors=walking&&inCafe(cafe,p.x,p.z)
  if(indoors!==window.indoors){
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
  vehicle.root.visible=!!car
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
  const key=cell(p.x,p.z).join(',')
  if(key!==target){
    target=key
    window.ready=false
    stream.move(p.x,p.z,waiting.load).then(ok=>{
      if(!ok) return
      const start=probe?performance.now():0
      publish()
      probe?.publish(key,performance.now()-start)
      if(walking&&!feet().clear(p)){
        walking=false
        lower=false
        altitude=39
        p.y=elevation+altitude
        controls()
        noticeUntil=performance.now()+2200
      }
      light.centre(p.x,elevation,p.z)
      window.ready=true
    }).catch(error=>{status.textContent=String(error);console.error(error)})
  }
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
    if(late) light.nearby(p.x,p.z)
    probe?.draw()
    display.draw(camera)
    frames++
    if(frames===1&&!fps) sample=now
    if(now-sample>500){fps=Math.round(frames*1000/(now-sample));sample=now;frames=0}
    window.stats={buildings:buildings.size,cells:surfaces.size,x:p.x,z:p.z,y:p.y,walking,clear:feet().clear(p)}
    const action=!walking?'Flying':velocity>3.6?'Sprinting':velocity>.03?'Walking':'Standing'
    if(window.ready) status.textContent=car?
      `Ria 1.4 · ${car.speed<0?'R':'D'} · ${Math.round(Math.abs(car.speed)*3.6)} km/h · ${car.blocked?'Blocked':car.braking?'Braking':keys.has('KeyX')?'Rear view':'Drive'}`:
      now<noticeUntil?(indoors?'Step outside to fly':lower?'Leave the underpass to fly':'Move clear of obstacles to land'):
      `${action} · ${buildings.size} buildings · ${stream.resident.size} cells · ${altitude.toFixed(1)} m AGL · ${fps||'…'} fps`
  }
  probe?.end(drawn,waiting.size)
  requestAnimationFrame(frame)
}
display.ready.then(()=>requestAnimationFrame(frame))
