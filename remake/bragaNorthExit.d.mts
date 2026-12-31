export const northExit:Readonly<{
  mall:string;building:number;level:number;edge:number;u:number;v:number;
  width:number;half:number;doorHeight:number;jamb:number;
  threshold:number;ramp:number;flatHalf:number;fadeHalf:number;
  fromV:number;flatEnd:number;edgeLine:number[]
}>
export function mallPlanFrame(site:{x:number;z:number;angle:number},plan?:{origin?:number[];rotation?:number}):{
  x:number;z:number;angle:number;
  at(u:number,v:number):[number,number];
  local(x:number,z:number):[number,number]
}
export function northExitEdge():{a:number[];b:number[];length:number;start:number[];end:number[];centre:number[]}
export function northExitFrontage(w:number):{x:number;half:number}
export function northExitGradeLocal(u:number,v:number,natural:number,upper:number):number
export function applyNorthExitGrade(grid:number[],layout:{west:number;north:number;step:number;columns:number;rows:number},site:{x:number;z:number;angle:number},plan:{origin?:number[];rotation?:number},upper:number):number[]
export function northExitFloor(site:{x:number;z:number},plan:{sill:number;rise:number},floor:(x:number,z:number)=>number):number
