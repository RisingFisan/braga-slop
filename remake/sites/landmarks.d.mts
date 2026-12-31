import type {LandmarkSite,modelGroups} from '../src/world.js'
import type {Building} from '../src/buildings.js'
import type {rodovia} from './rodovia.mjs'
type Floor=(x:number,z:number)=>number
type Model=(site:LandmarkSite,source:Building|{rings:number[][]},floor:Floor)=>ReturnType<typeof rodovia>
export const builders:Record<typeof modelGroups[number],Model>
export const athleticsFloor:(site:LandmarkSite,x:number,z:number,floor:Floor)=>number|undefined
export const cavadoFloor:typeof athleticsFloor
export function beachCover(site:LandmarkSite,x:number,z:number,margin:number):boolean
