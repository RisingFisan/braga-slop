import {BoxGeometry,BufferAttribute,BufferGeometry,Color,DoubleSide,Euler,InstancedBufferAttribute,InstancedMesh,MathUtils,Matrix4,Quaternion,Vector3} from 'three'
import {MeshStandardNodeMaterial} from 'three/webgpu'
import {MODELS} from '../../src/vehicles/models.js'
import {rideCycle} from '../../src/vehicles/cycles.js'
import {Walker} from '../../src/game/actors.js'
import {contactShadow} from './contactShadow.js'
import {Vehicle} from '../../src/vehicles/vehicles.js'

const paints=[0x305889,0xf5ebd7,0x99392a,0x438577,0xcacdd0,0x32353e,0x9b813c,0x882c43]
const walkerColors=[0x3f607d,0xa84c41,0x4d735b,0xc2a159,0x5f5578,0x886b54,0x3a4048,0xd4cbc0]

function appendBox(pos,norm,col,x,y,z,w,h,d,hex,mul=1){
  const g=new BoxGeometry(w,h,d)
  g.translate(x,y,z)
  const p=g.attributes.position,n=g.attributes.normal,idx=g.index
  const c=new Color(hex).multiplyScalar(mul)
  for(let i=0;i<idx.count;i++){
    const k=idx.getX(i)
    pos.push(p.getX(k),p.getY(k),p.getZ(k))
    norm.push(n.getX(k),n.getY(k),n.getZ(k))
    col.push(c.r,c.g,c.b)
  }
  g.dispose()
}

// ~44-72 triangle low-poly car hull. White body panels multiply cleanly with
// per-instance paint hex; windows and wheels keep dark tinted vertex colours.
function carHullGeometry(){
  const pos=[],norm=[],col=[]
  appendBox(pos,norm,col,0,.58,0,1.78,.56,3.92,0xffffff,1)
  appendBox(pos,norm,col,0,1.10,-.16,1.54,.50,1.98,0xffffff,.95)
  appendBox(pos,norm,col,0,1.08,-.16,1.58,.32,1.62,0x2e3b48,1)
  for(const sx of [-.78,.78]) for(const sz of [-1.22,1.22])
    appendBox(pos,norm,col,sx,.29,sz,.24,.52,.58,0x22262c,1)
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3))
  g.setAttribute('normal',new BufferAttribute(new Float32Array(norm),3))
  g.setAttribute('color',new BufferAttribute(new Float32Array(col),3))
  return g
}

// Compact human silhouette for distant walkers (>= 46 m).
function walkerSilhouetteGeometry(){
  const pos=[],norm=[],col=[]
  appendBox(pos,norm,col,-.09,.44,0,.14,.84,.16,0x454e58,1)
  appendBox(pos,norm,col,.09,.44,0,.14,.84,.16,0x454e58,1)
  appendBox(pos,norm,col,0,1.14,0,.38,.60,.22,0xffffff,1)
  appendBox(pos,norm,col,0,1.58,0,.21,.25,.21,0xd8b194,1)
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3))
  g.setAttribute('normal',new BufferAttribute(new Float32Array(norm),3))
  g.setAttribute('color',new BufferAttribute(new Float32Array(col),3))
  return g
}

function createInstancePool(scene,geo,material){
  let mesh=null
  const m=new Matrix4(),q=new Quaternion(),e=new Euler(),p=new Vector3(),s=new Vector3(1,1,1),c=new Color()
  return {
    write(items){
      const n=items.length
      if(!n){
        if(mesh){mesh.removeFromParent();mesh.dispose();mesh=null}
        return
      }
      if(!mesh||n>mesh.instanceMatrix.count){
        if(mesh){mesh.removeFromParent();mesh.dispose()}
        mesh=new InstancedMesh(geo,material,MathUtils.ceilPowerOfTwo(Math.max(16,n)))
        mesh.instanceColor=new InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3)
        mesh.frustumCulled=false
        mesh.castShadow=false
        mesh.receiveShadow=true
      }
      if(!mesh.parent) scene.add(mesh)
      for(let i=0;i<n;i++){
        const {x,y,z,a,color,sy=1}=items[i]
        e.set(0,-a,0)
        m.compose(p.set(x,y,z),q.setFromEuler(e),s.set(1,sy,1))
        mesh.setMatrixAt(i,m)
        mesh.setColorAt(i,c.setHex(color))
      }
      mesh.count=n
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,n*16)
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor.clearUpdateRanges()
      mesh.instanceColor.addUpdateRange(0,n*3)
      mesh.instanceColor.needsUpdate=true
    },
    get count(){return mesh?.count??0}
  }
}

function actorMat(roughness,metalness,outdoorLights){
  const m=new MeshStandardNodeMaterial({vertexColors:true,side:DoubleSide,roughness,metalness})
  if(outdoorLights) m.lightsNode=outdoorLights
  return m
}

// Reuse stationary models on handover. Parking occupancy is independent of T.
// Distant parked cars (>= 65 m, hysteresis enter 55 m) share one instanced hull draw call.
export function parking(scene,floor,outdoorLights){
  const material=actorMat(.3,.08,outdoorLights)
  const hullMat=actorMat(.35,.08,outdoorLights)
  const hullPool=createInstancePool(scene,carHullGeometry(),hullMat)
  const pools=new Map()
  const fullState=new Set()
  let activeBays=[],cx=Infinity,cy=Infinity,cz=Infinity,dirty=false,lodScale=1
  function draw(cameraPos){
    for(const pool of pools.values()) for(const car of pool) car.root.visible=false
    const hulls=[]
    const nextState=new Set()
    const ex=cameraPos?.x,ey=cameraPos?.y??0,ez=cameraPos?.z
    for(const {model,paint,x,z,a,drop} of activeBays){
      const y=drop?floor(x,z)-drop:floor(x,z)
      const bKey=`${x.toFixed(1)},${z.toFixed(1)}`
      const near=ex===undefined||Math.hypot(x-ex,y-ey,z-ez)<(fullState.has(bKey)?65:55)*lodScale
      if(!near){
        hulls.push({x,y,z,a,color:paints[paint]??paints[0]})
        continue
      }
      nextState.add(bKey)
      const key=model*paints.length+paint
      if(!pools.has(key)) pools.set(key,[])
      const pool=pools.get(key)
      let car=pool.find(c=>!c.root.visible)
      if(!car){
        car=new Vehicle(material,model,paints[paint],false)
        contactShadow(car)
        scene.add(car.root)
        pool.push(car)
      }
      car.root.visible=true
      Object.assign(car,{x,z,a,speed:0})
      car.pose({floor:drop?()=>floor(x,z)-drop:floor},1,false)
    }
    fullState.clear()
    for(const k of nextState) fullState.add(k)
    hullPool.write(hulls)
  }
  function set(bays,cameraPos){
    activeBays=bays??[]
    dirty=true
    cx=cameraPos?.x??Infinity;cy=cameraPos?.y??Infinity;cz=cameraPos?.z??Infinity
    draw(cameraPos)
    dirty=false
  }
  set.update=cameraPos=>{
    if(!cameraPos) return
    if(!dirty&&(cameraPos.x-cx)**2+(cameraPos.y-cy)**2+(cameraPos.z-cz)**2<9) return
    dirty=false;cx=cameraPos.x;cy=cameraPos.y;cz=cameraPos.z
    draw(cameraPos)
  }
  set.setScale=s=>{lodScale=s;dirty=true;cx=Infinity}
  return set
}

// A slot keeps its mesh and skeleton when the simulation recycles its route.
// Walkers beyond 46 m (hysteresis 38/46 m) and cars beyond 65 m (55/65 m)
// switch to shared instanced silhouettes.
export function streetActors(scene,floor,walkFloor=floor,pavementFloor=floor,deck,outdoorLights){
  const carMaterial=actorMat(.3,.08,outdoorLights)
  const walkerMaterial=actorMat(.86,0,outdoorLights)
  const hullPool=createInstancePool(scene,carHullGeometry(),actorMat(.35,.08,outdoorLights))
  const walkerPool=createInstancePool(scene,walkerSilhouetteGeometry(),actorMat(.86,0,outdoorLights))
  const cars=[],people=[],riders=[]
  const nearPeople=new Set(),nearCars=new Set()
  let lane,clock=0,lodScale=1
  const world={floor:(x,z)=>deck?.(x,z,lane)??floor(x,z)}
  const walking={floor:walkFloor},pavement={floor:(x,z)=>deck?.(x,z,lane)??pavementFloor(x,z)}
  function drawRider(agent,dt){
    const {slot,rider,x,z,a,speed}=agent
    let pair=riders[slot]
    if(!pair){
      const vehicle=new Vehicle(carMaterial,MODELS.findIndex(s=>s.kind===rider),paints[(slot+3)%paints.length])
      const person=new Walker(walkerMaterial,false,349+slot*47)
      contactShadow(vehicle)
      contactShadow(person)
      vehicle.ridden=true
      scene.add(vehicle.root,person.root)
      pair=riders[slot]={vehicle,person}
    }
    const {vehicle,person}=pair
    vehicle.root.visible=person.root.visible=true
    const delta=pair.agent===agent?a-vehicle.a:0
    pair.agent=agent
    const steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(delta),Math.cos(delta))/Math.max(.01,dt*2.4)))
    Object.assign(vehicle,{x,z,a,speed,steer,pedalling:rider==='bicycle'&&speed>.2})
    vehicle.pose(pavement,dt,agent.stopped)
    rideCycle(vehicle,person,dt)
  }
  const draw=(agents,dt,cameraPos)=>{
    clock+=dt
    for(const pair of riders) if(pair) pair.vehicle.root.visible=pair.person.root.visible=false
    for(const pool of [cars,people]) for(const actor of pool) if(actor) actor.root.visible=false
    const hulls=[],silhouettes=[]
    const nextPeople=new Set(),nextCars=new Set()
    const ex=cameraPos?.x,ey=cameraPos?.y??0,ez=cameraPos?.z
    for(const agent of agents){
      lane=agent.lane?.road
      if(agent.rider){drawRider(agent,dt);continue}
      const {foot,slot,x,z,a,speed}=agent
      const w=foot?(agent.visit?walking:pavement):world
      const y=w.floor(x,z)
      if(ex!==undefined){
        const d=Math.hypot(x-ex,y-ey,z-ez)
        if(foot){
          const near=d<(nearPeople.has(slot)?46:38)*lodScale
          if(!near){
            const bob=speed>.15?Math.abs(Math.sin(clock*speed*2.4+slot))*.04:0
            silhouettes.push({x,y:y+.02+bob,z,a,color:walkerColors[slot%walkerColors.length]})
            continue
          }
          nextPeople.add(slot)
        }else{
          const near=d<(nearCars.has(slot)?65:55)*lodScale
          if(!near){
            hulls.push({x,y,z,a,color:paints[slot%paints.length]})
            continue
          }
          nextCars.add(slot)
        }
      }
      const pool=foot?people:cars
      if(!pool[slot]){
        const actor=foot?new Walker(walkerMaterial,false,231+slot*71):
          new Vehicle(carMaterial,[1,2,1,0,2][slot%5],paints[slot%paints.length],false)
        contactShadow(actor)
        scene.add(actor.root)
        pool[slot]=actor
      }
      const actor=pool[slot]
      actor.root.visible=true
      if(foot){
        actor.place(x,y+.024,z,a)
        actor.pose(dt,speed,false,0,{w,p:{x,y,z,a}})
      }else{
        const snap=actor.assignment!==agent
        actor.assignment=agent
        Object.assign(actor,{x,z,a,speed})
        actor.pose(world,snap?1:dt,agent.stopped)
      }
    }
    nearPeople.clear();for(const k of nextPeople) nearPeople.add(k)
    nearCars.clear();for(const k of nextCars) nearCars.add(k)
    hullPool.write(hulls)
    walkerPool.write(silhouettes)
  }
  draw.setScale=s=>{lodScale=s}
  return draw
}
