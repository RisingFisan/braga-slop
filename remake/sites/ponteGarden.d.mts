export function ponteGarden(site:{x:number;z:number;angle:number},source:{rings:number[][]}|null|undefined,
  floor:(x:number,z:number)=>number):{
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
