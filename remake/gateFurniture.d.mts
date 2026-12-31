export function gateFurniture(site:{kind:string;x:number;z:number;angle:number},grade:number|((x:number,z:number)=>number)):{
  positions:number[];colors:number[];indices:number[];masonry:Uint8Array;blocks:{rings:number[][]}[]
}
