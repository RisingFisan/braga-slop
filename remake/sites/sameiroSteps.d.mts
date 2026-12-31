export const sameiroPaths:[number,number,number,number][]
export const sameiroKeys:string[]
export function sameiroFloor(x:number,z:number):number|undefined
export function sameiroSteps(key:string,floor:(x:number,z:number)=>number):{
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}|undefined
