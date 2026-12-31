import type {Group} from 'three'
import type {LightsNode,Node} from 'three/webgpu'
export function character(floor:(x:number,z:number)=>number,lampLight?:Node<'vec3'>,actorLights?:LightsNode):{
  root:Group
  mount(kind:'bicycle'|'scooter',x:number,z:number,a:number):Ride
  update(dt:number,x:number,z:number,heading:number,speed:number):{phase:number;run:number;blend:number}
}
import type {InputFrame} from './input.js'
export type RideState={speed:number;steer:number;slide:number;a:number;braking:boolean}
export interface Ride {
  kind:'bicycle'|'scooter'
  root:Group
  front:number;rear:number
  dynamics(input:InputFrame,dt:number):RideState
  pose(x:number,z:number,state:RideState,dt:number):void
  dismount():void
}
