type Front={x:number;z:number;angle:number}
export function seminary(site:Front & {pio:Front},source:{rings:number[][]},
  floor:(x:number,z:number)=>number):{
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
