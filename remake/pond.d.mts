export type Pond={x:number;z:number;level:number;terrace:boolean;parts:number[][][]}
export function pondBank(pond:Pond):{
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
