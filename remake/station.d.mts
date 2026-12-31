type Site={building:number;x:number;z:number;angle:number}
export function platformFloor(site:Site,x:number,z:number,ground:(x:number,z:number)=>number):number|undefined
export function station(site:Site,y:number):{
  positions:number[];colors:number[];indices:number[];blocks:{rings:number[][]}[];masonry:Uint8Array
}
