import type {Group} from 'three'
import type {Car,Floor,Spec} from './drive.js'
export function hatch(floor:Floor):{root:Group;spec:Spec;pose(car:Car,dt:number):{pitch:number;travel:number}}
