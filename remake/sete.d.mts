export function sete(site:{building:number;x:number;z:number;angle:number;tint:number;inferred?:boolean},source:{rings:number[][]},
  floor:(x:number,z:number)=>number):{
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
