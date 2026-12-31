export function liberdadePonte(site:{x:number;z:number;angle:number},source:{rings:number[][]}|null|undefined,
  floor:(x:number,z:number)=>number):{
  lamps:{x:number;y:number;z:number}[];positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
