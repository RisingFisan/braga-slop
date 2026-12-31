// Adapt the original procedural rig without loading the full wardrobe atlas.
import {Vehicle} from '../../src/vehicles/vehicles.js'
import {MODELS} from '../../src/vehicles/models.js'
import {rideCycle,dismountCycle,cycleDynamics} from '../../src/vehicles/cycles.js'
import {Walker} from '../../src/game/actors.js'
import {contactShadow} from './contactShadow.js'
import {MeshStandardMaterial,DoubleSide} from 'three'
import {MeshStandardNodeMaterial} from 'three/webgpu'
export function character(floor,lampLight,actorLights){
  const material=lampLight
    ?Object.assign(new MeshStandardNodeMaterial({vertexColors:true,side:DoubleSide,roughness:.86}),{emissiveNode:lampLight,...(actorLights?{lightsNode:actorLights}:{})})
    :new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.86})
  const actor=new Walker(material,true,8,{eyes:1,skin:2,hair:2,bag:0,jacket:0,shirt:3,legwear:1,pants:0})
  contactShadow(actor)
  const ground={w:{floor},p:{x:0,y:0,z:0,a:0}}
  const vehicles=new Map()
  return {
    root:actor.root,
    mount(kind,x,z,a){
      let model=vehicles.get(kind)
      if(!model){
        model=new Vehicle(material,MODELS.findIndex(s=>s.kind===kind),kind==='bicycle'?0x128787:0xe69632)
        contactShadow(model)
        vehicles.set(kind,model)
      }
      Object.assign(model,{x,z,a,ridden:true,speed:0,steer:0,slide:0,roll:0,grade:0})
      return {
        kind,root:model.root,front:model.spec.front,rear:model.spec.rear,
        dynamics(input,dt){
          return cycleDynamics(model,{forward:input.forward,turn:input.right,brake:input.brake,sprint:input.fast},dt)
        },
        pose(x,z,state,dt){
          Object.assign(model,state,{x,z})
          model.pose(ground.w,dt,state.braking)
          rideCycle(model,actor,dt)
        },
        dismount(){dismountCycle(actor);model.root.removeFromParent()}
      }
    },
    update(dt,x,z,heading,speed){
      const y=floor(x,z)
      Object.assign(ground.p,{x,y,z,a:heading})
      actor.place(x,y+.024,z,heading)
      actor.pose(dt,speed,false,0,ground)
      return {phase:actor.phase,run:actor.run,blend:actor.blend}
    }
  }
}
