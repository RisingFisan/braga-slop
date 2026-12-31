export function terrace(site:{x:number;z:number;angle:number;style:string},y:number|((x:number,z:number)=>number)):{
  positions:number[];colors:number[];indices:number[];blocks:{rings:number[][]}[]
}
