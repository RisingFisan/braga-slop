export function rodovia(site:{part:string;x:number;z:number;angle:number;building?:number},
  source:{rings:number[][]},floor:(x:number,z:number)=>number):{
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
