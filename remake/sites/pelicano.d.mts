import type {escadaria} from './escadaria.mjs'
type Site={x:number;z:number;angle:number;court:{lower:number;upper:number;centres:number[][];rider:number[];lookout:number[]}}
export function pelicano(site:Site):ReturnType<typeof escadaria>
export function pelicanoFloor(site:Site,x:number,z:number):number|undefined
export function gardenPath(site:Site,side:-1|1):[number,number][]
