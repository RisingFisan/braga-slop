import type {Group} from 'three'
export function character(floor:(x:number,z:number)=>number):{
  root:Group
  update(dt:number,x:number,z:number,heading:number,speed:number):{phase:number;run:number;blend:number}
}
