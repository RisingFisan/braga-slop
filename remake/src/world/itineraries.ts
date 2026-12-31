import {world} from '../world.js'
import type {Point} from '../lanes.js'

const centre=world.centre
const points=(line:number[][])=>line.map(p=>({x:p[0]!,z:p[1]!}))
export const walk=points(centre.walk),loop=points(centre.loop)
export const west=points(centre.fromCafe),east=points(centre.fromAvenue)
export const pickup=west.at(-1)!,bay=loop.at(-1)!
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
