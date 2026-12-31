// Retain the original wheel stations, steering pivots and sprung body.
import {Vehicle} from '../../src/vehicles/vehicles.js'
import {contactShadow} from './contactShadow.js'
import {DoubleSide,MeshStandardMaterial} from 'three'
import {MeshStandardNodeMaterial} from 'three/webgpu'
export function hatch(floor,lampLight,outdoorLights){
  const body=lampLight
    ?Object.assign(new MeshStandardNodeMaterial({vertexColors:true,side:DoubleSide,roughness:.28,metalness:.08}),{emissiveNode:lampLight})
    :new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.28,metalness:.08})
  if(outdoorLights&&lampLight) body.lightsNode=outdoorLights
  const glass=new MeshStandardNodeMaterial({color:0x3a4f5b,transparent:true,opacity:.44,roughness:.12,metalness:.15,depthWrite:false,side:DoubleSide})
  if(outdoorLights) glass.lightsNode=outdoorLights
  const model=new Vehicle(body,1,0xd94728)
  contactShadow(model)
  model.body.traverse(node=>{
    if(Array.isArray(node.material)) node.material=node.material.map(m=>m===body?body:glass)
  })
  const {root,spec}=model
  return {root,spec,pose(car,dt){
    const {x,z,a,speed,steer,braking}=car
    Object.assign(model,{x,z,a,speed,steer:steer*2})
    model.pose({floor},dt,braking)
    // Let each tyre follow the ground while the chassis settles independently.
    root.updateMatrixWorld(true)
    let maxTravel=0
    for(const {m} of model.wheels){
      const hub=m.position.clone()
      hub.y=spec.tyre
      hub.applyMatrix4(root.matrixWorld)
      const travel=floor(hub.x,hub.z)+spec.tyre+.021-hub.y
      m.position.y=spec.tyre+Math.max(-.14,Math.min(.14,travel))
      maxTravel=Math.max(maxTravel,Math.abs(m.position.y-spec.tyre))
    }
    return {pitch:root.rotation.x,travel:maxTravel}
  }}
}
