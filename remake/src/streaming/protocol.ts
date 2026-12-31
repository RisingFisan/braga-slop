import type {Pond} from '../../sites/pond.mjs'
import type {Road,Point as PlanPoint} from '../terrain.js'
import type {Sidewalk} from '../sidewalk.js'
import type {Edit} from '../authoring.js'
import type {Building,Packet} from '../buildings.js'
import type {furniture,Prop,Ground} from '../scenery.js'
import type {LargeMesh} from '../outdoors.js'

export interface Source {sidewalk?:Sidewalk;buildings:Building[];roads:Road[];props:Prop[];ground:Ground;paint:PlanPoint[][];bridgePaint?:Record<number,number>;yellow:PlanPoint[][];railway?:number[][];ponds?:Pond[]}
export interface Tile {
  reviewed:Record<string,Edit>
  runs?:{paths:number[];streets:number[]}
  roads:Road[];packets:Packet[];layers:Float32Array[];layerNormals?:Float32Array[];indices:Uint16Array
  scenery:ReturnType<typeof furniture> & {normals?:Float32Array;glassNormals?:Float32Array;ceramic?:Float32Array;sprigs?:Float32Array;treeInstances?:Float32Array;propInstances?:Float32Array};pixels:Uint8Array;grass?:Float32Array;parked:Prop[]
}

export interface BakeRequest {id:number;key:string;raw:string;reviewed:Tile['reviewed'];profile?:boolean}
export type WorkerRequest=BakeRequest|
  {grid:Float64Array;buildLandmarks:boolean}|
  {gridCompressed:Uint8Array<ArrayBuffer>;overflow:number[];cols:number;rows:number;buildLandmarks:boolean}
export type WorkerReply={terrainBytes:number}|{landmarks:LargeMesh[]}|(Tile&{id:number;bakeMs:number;parseMs:number})
