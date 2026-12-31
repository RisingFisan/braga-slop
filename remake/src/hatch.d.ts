import type {Group} from 'three'
import type {LightsNode,Node} from 'three/webgpu'
import type {Car,Floor,Spec} from './drive.js'
export function hatch(floor:Floor,lampLight?:Node<'vec3'>,outdoorLights?:LightsNode):{root:Group;spec:Spec;pose(car:Car,dt:number):{pitch:number;travel:number}}
