import type {Scene} from 'three'
import type {Agent} from './activity.js'
import type {Floor} from './drive.js'
import type {Prop} from './scenery.js'
export function parking(scene:Scene,floor:Floor):(bays:Prop[])=>void

export function streetActors(scene:Scene,floor:Floor):(agents:Agent[],dt:number)=>void
