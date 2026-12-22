import {world} from './world.js'
import {cellSize} from './cells.js'

// Upper edges are exclusive. One ring of scenery surrounds the playable cells.
const d=world.district
export const west=d.west*cellSize,east=d.east*cellSize,north=d.north*cellSize,south=d.south*cellSize
export function inside(x:number,z:number,margin=0){
  return x>=west+margin&&x<east-margin&&z>=north+margin&&z<south-margin
}
export function districtKeys(){
  const keys:string[]=[]
  for(let i=west/cellSize-1;i<=east/cellSize;i++)
    for(let j=north/cellSize-1;j<=south/cellSize;j++) keys.push(i+','+j)
  return keys
}
export function bounds(key:string){
  const [i,j]=key.split(',').map(Number)
  const x=i!*cellSize,z=j!*cellSize
  return {left:x,top:z,right:x+cellSize,bottom:z+cellSize}
}
