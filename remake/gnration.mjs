import {masonry} from './masonry.mjs'
// Praça Conde de Agrolongo. Inferred adaptation of the original gnration
// elevation in src/landmarks/modern.js, without unverified sign lettering.
import {ShapeUtils,Vector2} from 'three'
import {Batch,tint} from '../src/render/geometry.js'
import {curtain,glass,metal,black} from '../src/scenery/modernkit.js'
import {planter} from '../src/scenery/props.js'
import {rng,choose,clamp} from '../src/core/math.js'

function shades(b){
  const rand=rng(95),palette=[0xb8bbba,0xb6b8af,0xe0e2e1,0x93989a,0x5e676a]
  const rail=.635,clearance=.675+.655*Math.sin(.3)+.0325*Math.cos(.3)
  for(let i=-6;i<=6;i++){
    const x=i*1.336,base=Math.abs(i)<4?4.7:1.55+rand()*2.38
    b.box(x,7.355,rail,.04,10.597,.036,metal)
    for(let v=base;v<12;v+=1.533){
      const color=choose(rand,palette),z=clearance+rand()*.65
      if(rand()<.23) continue
      const angle=clamp(rand()*.619-.358,-.3,.3)
      b.box(x,v+.162,(rail+z)/2,.045,.045,z-rail,metal)
      b.in(x,v+.162,z,angle,()=>{
        b.box(0,0,0,1.31,1.486,.065,color)
        for(let k=0;k<6;k++) b.panel(0,(k-2.5)*.22,.039,1.247,.043,tint(color,.73))
      })
    }
  }
}

export function gnration(site,source,floor){
  const b=new Batch(),y=floor(site.x,site.z),top=11.79,blocks=[{rings:source.rings}]
  const rings=source.rings.map(r=>{
    const points=[]
    for(let i=0;i<r.length;i+=2) points.push(new Vector2(r[i],r[i+1]))
    return points
  })
  // Both courtyard walls and the outer walls face the open side.
  for(const [index,ring] of rings.entries()){
    if(ShapeUtils.isClockWise(ring)!==!!index) ring.reverse()
    for(let i=0;i<ring.length;i++){
      const a=ring[i],q=ring[(i+1)%ring.length],width=a.distanceTo(q)
      b.in((a.x+q.x)/2,y,(a.y+q.y)/2,Math.atan2(a.y-q.y,a.x-q.x),()=>{
        b.panel(0,(top-2)/2,0,width,top+2,0xe0d5c9)
        b.box(0,top-.06,0,width,.24,.18,black)
        if(width>50) return // main façade below
        const n=Math.floor(width/3.6)
        for(let j=0;j<n;j++) for(const h of [2.7,8.2]){
          const x=width*((j+.5)/n-.5)
          b.panel(x,h,.02,1.74,3.37,0xafa69b)
          b.panel(x,h,.04,1.48,3.11,glass)
          b.panel(x,h,.06,.07,3.11,black)
        }
      })
    }
  }
  const points=rings.flat(),vertex=i=>[points[i].x,y+top,points[i].y]
  for(const [i,j,k] of ShapeUtils.triangulateShape(rings[0],rings.slice(1)))
    b.tri(vertex(i),vertex(k),vertex(j),0x6a7175)
  b.in(site.x,y,site.z,site.angle,()=>{
    const footprint=(u,v,w,d)=>{
      const ring=[]
      for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const [x,,z]=b.xyz(u+s*w/2,0,v+t*d/2)
        ring.push(x,z)
      }
      blocks.push({rings:[ring]})
    }
    b.box(0,5.57,.097,62.96,12.76,.413,0xe7dccc)
    b.box(0,12.032,0,63.26,.196,.796,black)
    footprint(0,.15,62.96,.6)
    for(const row of [0,1]) for(let j=-8;j<=8;j++){
      if(!row&&Math.abs(j)<2) continue
      const x=j*3.59,h=2.38+5.62*row
      b.box(x,h,.33,1.972,3.763,.165,0xa49d91)
      b.panel(x,h,.422,1.563,3.419,0x25394a)
      b.panel(x,h,.428,.079,3.42,metal)
      b.panel(x,h+.5,.43,1.57,.078,metal)
      b.box(x,h+1.887,.395,2.279,.2,.39,0xb5ab9b)
    }
    shades(b)
    curtain(b,0,-.22,.43,10.23,4.72,7,2)
    b.box(0,4.288,1.585,12.52,.265,3.28,black)
    b.box(0,3.804,3.19,10.205,1.29,.1,0x13232a)
    for(const u of [-6.452,6.452]){
      const [x,,z]=b.xyz(u,0,2.764)
      planter(b,u,floor(x,z)-y-.05,2.764,45,1.013)
      footprint(u,2.764,1.04,1.04)
    }
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks}
}

