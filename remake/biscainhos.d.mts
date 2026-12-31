export function biscainhos(site:{x:number;z:number;angle:number},source:{rings:number[][]},
  floor:(x:number,z:number)=>number):{
  positions:number[];colors:number[];indices:number[];blocks:{rings:number[][]}[]
}
