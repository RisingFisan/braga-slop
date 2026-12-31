import {masonry} from './masonry.mjs'
// Inferred Casa dos Crivos shopfront adapted from src/landmarks/civic.js.
// The original crivos material becomes crossed timber strips in the untextured mesh.
import {Batch} from '../src/render/geometry.js'
import {ShapeUtils,Vector2} from 'three'
import {bakeRoof} from './dist/roof.js'

function lattice(b){
  const half=6.21,low=2.83,high=10.76
  b.box(0,6.777,-.257,12.61,8.354,1.345,0x224a4b)
  b.panel(0,6.795,.436,2*half,high-low,0x352e27)
  for(const direction of [-1,1]){
    const z=direction===1 ? .46 : .47
    for(let start=-half-(high-low);start<half;start+=.175){
      const a=Math.max(start,-half),q=Math.min(start+high-low,half)
      if(q-a<.02) continue
      const p=(u,v)=>[u*direction,low+u-start+v,z]
      const strip=[p(a,-.032),p(q,-.032),p(q,.032),p(a,.032)]
      if(direction<0)strip.reverse()
      b.face(...strip,direction===1?0xab7955:0xc38d63)
    }
  }
  for(let i=-6;i<=6;i++){
    b.box(i*1.024,6.735,.511,.11,8.169,.149,0x25464c)
    if(i<6)for(const h of [3.592,7.359]) b.panel(i*1.022+.488,h,.534,.843,.344,0xfff6dc)
  }
  for(const h of [2.83,3.292,3.821,5.416,6.876,7.115,7.617,9.529,10.76])
    b.box(0,h,.52,12.722,.186,.21,0x274448)
  b.box(0,10.962,.226,13.124,.301,1.459,0xb25439)
}

export function crivos(site,source,floor){
  const b=new Batch(),y=floor(site.x,site.z),top=10.876
  const loop=[]
  const raw=source.rings[0]
  for(let i=0;i<raw.length;i+=2)loop.push(new Vector2(raw[i],raw[i+1]))
  if(ShapeUtils.isClockWise(loop))loop.reverse()
  for(let i=0;i<loop.length;i++){
    const a=loop[i],q=loop[(i+1)%loop.length]
    b.in((a.x+q.x)/2,y,(a.y+q.y)/2,Math.atan2(a.y-q.y,a.x-q.x),()=>{
      b.panel(0,(top-2)/2,0,a.distanceTo(q),top+2,0xe1e6d3)
    })
  }
  bakeRoof({id:site.building,height:y+top,roof:true,exterior:{roof:0xb25439}},[loop],
    (color,p,q,r,t)=>b.face(p,q,r,t,color))
  const lip=[]
  b.in(site.x,y,site.z,site.angle,()=>{
    lattice(b)
    b.box(0,1.12,.052,12.61,2.95,.19,0xc3b39f)
    for(const side of [-1,1]){
      const x=side*3.58
      b.panel(x,1.31,.16,4.36,2.42,0x324d53)
      for(const u of [-1,0,1]) b.panel(x+u*1.09,1.31,.175,.064,2.42,0x779494)
      b.panel(x,2,.18,4.36,.06,0x779494)
    }
    b.box(0,1.209,.092,2.645,2.88,.268,0x264944)
    for(const side of [-1,1]){
      b.panel(side*.64,1.48,.24,1.086,1.86,0x1e363e)
      b.box(side*.122,1.22,.27,.035,.28,.05,0xc4aa6e)
    }
    for(const [u,v] of [[-6.305,-.06],[6.305,-.06],[6.305,.23],[-6.305,.23]]){
      const [x,,z]=b.xyz(u,0,v)
      lip.push(x,z)
    }
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks:[{rings:source.rings},{rings:[lip]}]}
}

