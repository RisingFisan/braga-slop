import type {Prop} from '../src/scenery.js'
import type {rodovia} from './rodovia.mjs'
export const lotCentre:[number,number]
export const deckOrigin:[number,number]
export const rampRing:number[]
export const frontageRing:number[]
export function frontageHeight(x:number,z:number,level:number):number|undefined
export const walkRings:number[][]
export const garageWalls:{rings:number[][]}[]
export const garageCars:Prop[]
export function inLot(x:number,z:number):boolean
export function garageLevel(x:number,z:number,lower:boolean,walking?:boolean):boolean
export function garageDrop(x:number,z:number):number
export function minhoLot(floor:(x:number,z:number)=>number):ReturnType<typeof rodovia>
