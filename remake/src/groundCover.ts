import {Finish as F} from '../sites/finishes.mjs'

// Indices 0–9 follow the snapshot's land uses. 10–23 are the original
// paving kinds, offset by ten. The last three are local paint overrides.
// A residential polygon says nothing about the finish of a courtyard.
type Ink=readonly [string,number]
export const unmapped:Ink=['#ad9e89',F.earth]
export const cover:readonly Ink[]=[
  ['#d9cdb6',F.slabs],['#518d97',F.water],['#699054',F.grass],['#99b568',F.grass],
  ['#b8be76',F.grass],['#bcb09d',F.earth],['#828384',F.asphalt],['#7faa6b',F.grass],
  ['#709645',F.grass],['#639c9c',F.water],
  ['#65696c',F.asphalt],['#978e82',F.calcada],['#c2af93',F.gravel],['#cdc5b7',F.calcada],
  ['#cdbfa9',F.slabs],['#ab7971',F.asphalt],['#e0d1b9',F.slabs],['#b4a998',F.slabs],
  ['#89898a',F.asphalt],['#d9cdb6',F.slabs],['#56585b',F.asphalt],['#aaa292',F.concrete],
  ['#bfbcb6',F.concrete],['#a78060',F.board],
  ['#e5cc9d',F.sand],['#958c7c',F.rock],['#a88c6f',F.earth]
]

// Preserve the RGB used for grass scatter. Store the material in the
// existing alpha byte before transferring the tile to the renderer. Resolve
// antialiased boundary pixels to the closest paint, never a new material
// invented by filtering neighbouring IDs. Reuse lookups along scanlines.
const palette=[unmapped,...cover].map(([ink,finish])=>({rgb:parseInt(ink.slice(1),16),finish}))
const kinds=new Map(palette.map(({rgb,finish})=>[rgb,finish]))
function closest(r:number,g:number,b:number){
  let best=Infinity,finish=F.earth
  for(const entry of palette){
    const c=entry.rgb,d=(r-(c>>16))**2+(g-(c>>8&255))**2+(b-(c&255))**2
    if(d<best){best=d;finish=entry.finish}
  }
  return finish
}
export function encodeGround(data:Uint8ClampedArray){
  let previous=-1,finish=F.earth
  for(let i=0;i<data.length;i+=4){
    const r=data[i]!,g=data[i+1]!,b=data[i+2]!,rgb=(r<<16)|(g<<8)|b
    if(rgb!==previous){
      finish=kinds.get(rgb)??closest(r,g,b)
      previous=rgb
    }
    // The extremes blend grass and water continuously along banks. ID
    // values occupy the middle band and are never filtered as categories.
    data[i+3]=finish===F.grass?255:finish===F.water?0:96+finish
  }
  return new Uint8Array(data.buffer,data.byteOffset,data.byteLength)
}

// Surface indices come from road_materials in tools/city.py. Keep omitted
// tags on ordinary streets so their existing authored treatment wins.
// A track with no recorded finish uses the source's coarse gravel style.
export function roadFinish({kind,surface,style}:{kind:number;surface:number;style:number}){
  if(kind===7||kind===9) return
  switch(surface){
    case 1:return kind>=6?F.asphalt:undefined
    case 2:case 5:case 15:return F.calcada
    case 3:return kind<6?F.slabs:undefined
    case 4:return F.concrete
    case 7:return F.board
    case 8:case 9:case 10:return F.gravel
    case 11:case 12:case 14:return F.earth
    case 13:return F.gravel
    default:return style===2?F.gravel:undefined
  }
}
