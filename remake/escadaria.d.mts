type StairSite={x:number;z:number;angle:number;inferred?:boolean}

export function stairGrade(site:StairSite,x:number,z:number,originalY:number):number
export function stairFloor(site:StairSite,x:number,z:number):number|undefined
export function stairPath(site:StairSite,side:-1|1):[number,number][]
export function escadaria(site:StairSite,source:unknown,floor:(x:number,z:number)=>number):{
  positions:number[];colors:number[];masonry:Uint8Array;indices:number[];blocks:{rings:number[][]}[]
}
