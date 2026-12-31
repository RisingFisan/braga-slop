export function theatro(site:{x:number;z:number;angle:number},source:{rings:number[][]},
  floor:(x:number,z:number)=>number,wing?:boolean):{
  positions:number[];colors:number[];indices:number[];blocks:{rings:number[][]}[]
}
export function theatroBeds(site:{beds:readonly (readonly number[])[]},
  floor:(x:number,z:number)=>number):ReturnType<typeof theatro>
