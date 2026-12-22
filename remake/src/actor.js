// Adapt the original procedural rig without loading the full wardrobe atlas.
import {Walker} from '../../src/game/actors.js'
import {MeshStandardMaterial,DoubleSide} from 'three'
export function character(floor){
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.86})
  const actor=new Walker(material,true,8,{eyes:1,skin:2,hair:2,bag:0,jacket:0,shirt:3,legwear:1,pants:0})
  const ground={w:{floor},p:{x:0,y:0,z:0,a:0}}
  return {
    root:actor.root,
    update(dt,x,z,heading,speed){
      const y=floor(x,z)
      Object.assign(ground.p,{x,y,z,a:heading})
      actor.place(x,y+.024,z,heading)
      actor.pose(dt,speed,false,0,ground)
      return {phase:actor.phase,run:actor.run,blend:actor.blend}
    }
  }
}
