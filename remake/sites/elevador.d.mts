type Mesh={
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
export const INCLINE:{x:number;z:number;a:number;length:number;rise:number;base:number}
export function railXY(u:number,v:number):[number,number]
export function railY(u:number):number
export function railLocal(x:number,z:number):{u:number;v:number}
export function stationFloor(x:number,z:number):number|undefined
export const stationAprons:[number[],number[]]
export const railOffset:number,carStart:number,carEnd:number
export const railCentres:[number,number][]
export const boarding:[[number,number],[number,number]]
export const carEye:[number,number,number]
export function passengerEye(up:boolean):[number,number,number]
export function carriage():Mesh
export function elevador(segment:number,floor:(x:number,z:number)=>number):Mesh
