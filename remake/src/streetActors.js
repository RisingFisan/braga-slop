import {DoubleSide,MeshStandardMaterial} from 'three'
import {Walker} from '../../src/game/actors.js'
import {Vehicle} from '../../src/vehicles/vehicles.js'

const paints=[0x305889,0xf5ebd7,0x99392a,0x438577,0xcacdd0,0x32353e,0x9b813c,0x882c43]

// Reuse stationary models on handover. Parking occupancy is independent of T.
export function parking(scene,floor){
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.3,metalness:.08})
  const pools=new Map()
  return bays=>{
    for(const pool of pools.values()) for(const car of pool) car.root.visible=false
    for(const {model,paint,x,z,a} of bays){
      const key=model*paints.length+paint
      if(!pools.has(key)) pools.set(key,[])
      const pool=pools.get(key)
      let car=pool.find(c=>!c.root.visible)
      if(!car){
        car=new Vehicle(material,model,paints[paint],false)
        scene.add(car.root)
        pool.push(car)
      }
      car.root.visible=true
      Object.assign(car,{x,z,a,speed:0})
      car.pose({floor},1,false)
    }
  }
}

// A slot keeps its mesh and skeleton when the simulation recycles its route.
export function streetActors(scene,floor){
  const carMaterial=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.3,metalness:.08})
  const walkerMaterial=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.86})
  const cars=[],people=[]
  const world={floor}
  return (agents,dt)=>{
    for(const pool of [cars,people]) for(const actor of pool) if(actor) actor.root.visible=false
    for(const agent of agents){
      const {foot,slot,x,z,a,speed}=agent
      const pool=foot?people:cars
      if(!pool[slot]){
        const actor=foot?new Walker(walkerMaterial,false,231+slot*71):
          new Vehicle(carMaterial,[1,2,1,0,2][slot%5],paints[slot%paints.length],false)
        scene.add(actor.root)
        pool[slot]=actor
      }
      const actor=pool[slot]
      actor.root.visible=true
      if(foot){
        const y=floor(x,z)
        actor.place(x,y+.024,z,a)
        actor.pose(dt,speed,false,0,{w:world,p:{x,y,z,a}})
      }else{
        const snap=actor.assignment!==agent
        actor.assignment=agent
        Object.assign(actor,{x,z,a,speed})
        actor.pose(world,snap?1:dt,agent.stopped)
      }
    }
  }
}
