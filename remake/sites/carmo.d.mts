export function carmo(site:{building:number;x:number;z:number;angle:number},source:{rings:number[][]},
  floor:(x:number,z:number)=>number):ReturnType<typeof import('./portaNova.mjs').portaNova>
export function parishChurch(site:Parameters<typeof carmo>[0],floor:Parameters<typeof carmo>[2],
  width:number,depth:number,style:'carmo'|'vicente'):ReturnType<typeof carmo>
