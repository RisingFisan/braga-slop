import type {Scene,Vector3} from 'three'
import type {LightsNode} from 'three/webgpu'
import type {Agent} from './activity.js'
import type {Floor} from './drive.js'
import type {Prop} from './scenery.js'
export type ParkingUpdater = ((bays:Prop[],cameraPos?:Vector3)=>void) & {update:(cameraPos?:Vector3)=>void;setScale?:(scale:number)=>void}
export function parking(scene:Scene,floor:Floor,outdoorLights?:LightsNode):ParkingUpdater

export type StreetActorDrawer = ((agents:Agent[],dt:number,cameraPos?:Vector3)=>void) & {setScale?:(scale:number)=>void}
export function streetActors(scene:Scene,floor:Floor,walkFloor?:Floor,pavementFloor?:Floor,
  deck?:(x:number,z:number,id:number)=>number|undefined,outdoorLights?:LightsNode):StreetActorDrawer
