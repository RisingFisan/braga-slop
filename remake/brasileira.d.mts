export function brasileira(site:{x:number;z:number;angle:number;facade:{height:number;ironTint:number;trimTint:number;tint:number}},source:{rings:number[][]},
  floor:(x:number,z:number)=>number):{
  positions:number[];colors:number[];indices:number[];blocks:{rings:number[][]}[]
  masonry:Uint8Array;tiles:{start:number;pattern:number}[]
}
