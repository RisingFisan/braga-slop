export function convertidas(site:{x:number;z:number;angle:number},source:{id:number;rings:number[][]},
  floor:(x:number,z:number)=>number):{
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
