export function amarante(site:{x:number;z:number;angle:number;width:number;depth:number;style:string},y:number):{
  positions:number[];colors:number[];indices:number[];blocks:{rings:number[][]}[]
}
export function convent(site:{x:number;z:number;angle:number},y:number):ReturnType<typeof amarante>
