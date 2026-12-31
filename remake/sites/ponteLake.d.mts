type Bridge={path:number[];width:number;landing:number[];rise:number}
type Lake={
  x:number;z:number;angle:number;rings:number[][];level:number;bridges:Bridge[]
  jets:number[][];boats:number[][];trees:number[][];bench:number[]
}
export function lakeFloor(site:Pick<Lake,'bridges'>,x:number,z:number):number|undefined
export function ponteLake(site:Lake,source:{rings:number[][]},floor:(x:number,z:number)=>number):{
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
