import type {escadaria} from './escadaria.mjs'
type Site={x:number;z:number;angle:number;approach:{square:number;bridge:number;centres:number[][]}}
export function approach(site:Site):ReturnType<typeof escadaria>
export function approachFloor(site:Site,x:number,z:number):number|undefined
export function underStairs(site:Site,x:number,z:number,wasBelow:boolean):boolean
export function abutments(site:Site):{rings:number[][]}[]
