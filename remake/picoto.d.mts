type Site={x:number;z:number;angle:number;boardwalk:readonly (readonly number[])[]}
type Floor=(x:number,z:number)=>number
export function picoto(site:Site,source:unknown,floor:Floor):{
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
export function picotoFloor(site:Site,x:number,z:number,floor:Floor):number|undefined
