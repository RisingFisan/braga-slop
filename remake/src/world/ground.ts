import type {Tile} from '../worker.js'
import {cell} from '../cells.js'
import {grade,type HeightGrid} from '../terrain.js'
import {sidewalkHeight} from '../sidewalk.js'
import {bridgeFloor,onBridge} from '../bridges.js'
import {lowered} from '../crossing.js'
import {garageSurface} from '../sites/garages.js'
import {sameiroFloor} from '../../sites/sameiroSteps.mjs'

export function groundQueries(grid:HeightGrid,resident:()=>ReadonlyMap<string,Tile>){
  const floor=(x:number,z:number)=>grade(grid,x,z)
  const lowerFloor=(x:number,z:number)=>(garageSurface(x,z,floor,true)??floor(x,z))-lowered(x,z)
  function streetSurface(x:number,z:number){
    const front=garageSurface(x,z,floor)
    if(front!==undefined) return front
    const y=floor(x,z),tile=resident().get(cell(x,z).join(','))
    const paved=tile&&sidewalkHeight(tile.layers,x,z,8)
    return paved!==undefined&&Math.abs(paved-y)<.24?paved:y
  }
  function upper(x:number,z:number,near?:number,driving=false){
    const tile=resident().get(cell(x,z).join(','))
    const y=(!driving?sameiroFloor(x,z):undefined)??(tile&&bridgeFloor(tile.roads,x,z,near,undefined,driving))
    return onBridge(y,floor(x,z),near)
  }
  return {floor,lowerFloor,streetSurface,upper}
}
