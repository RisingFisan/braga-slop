import {finishPlain,landmarkMesh,tiledHipRoof} from './masonry.mjs'
import {footing,pavingRise} from './doorstep.mjs'
// Museu dos Biscainhos. Inferred elevation adapted from palaces() in
// src/landmarks/civic.js. Keep the imported garden wing and open courtyard.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,cap,circle,gilt,iron,pediment,pillar,stone} from '../src/scenery/architecture.js'
import {ShapeUtils,Vector2} from 'three'

const plaster=0xf4db95,granite=0xab9987,glass=0x35485d,frame=0xf4e8cc
const width=28.165,top=11.175,stepWidth=3.19,toe=1.14

function sash(b,x,y,w,h,z){
  b.box(x,y+h/2,z,w+.46,h+.44,.28,granite,S.stone)
  b.panel(x,y+h/2,z+.15,w,h,glass,S.glass)
  for(const u of [-.48,0,.48]) b.panel(x+w*u,y+h/2,z+.16,.065,h,frame,S.door)
  for(let i=0;i<=3;i++) b.panel(x,y+.035+(h-.07)*i/3,z+.17,w,.07,frame,S.woodDeck)
  b.box(x,y-.15,z+.08,w+.79,.16,.44,stone)
}

function balcony(b,x){
  b.in(x,5.21,.26,0,()=>{
    b.box(0,0,.39,2.52,.21,.97,stone)
    finishPlain(b,S.rust,()=>{
      for(const y of [.17,.88,.99]){
        b.box(0,y,.82,2.34,.05,.05,iron)
        for(const s of both) b.box(s*1.15,y,.41,.05,.05,.82,iron)
      }
      for(let i=-4;i<=4;i++) b.box(i*.287,.54,.82,.039,.9,.04,iron)
      for(let i=-3;i<=3;i+=2) b.arc(i*.287,.52,.83,.225,.028,.03,iron,10,.31,0,2*Math.PI)
    })
  })
}

function entrance(b){
  b.box(0,1.77,.35,2.42,3.69,.32,granite,S.stone)
  for(const s of both){
    pillar(b,s*1.23,0,.48,.35,3.66,stone)
    finishPlain(b,S.door,()=>{
      b.box(s*.48,1.78,.53,.95,3.42,.12,0x76232b)
      for(const y of [1.01,2.61]){
        b.box(s*.48,y,.61,.8,1.41,.07,0x581d23)
        b.box(s*.48,y,.66,.68,1.29,.05,0x902f32)
      }
    })
    finishPlain(b,S.rust,()=>b.ell(s*.16,1.47,.74,.064,.071,.061,gilt,7,4))
  }
  pediment(b,0,3.66,.47,2.84,.85,.39,stone,true)
}

function frontage(b,floor){
  b.box(0,4.4,.04,width,12.7,.37,plaster,S.stucco)
  b.box(0,.24,.21,width,1.41,.4,granite,S.granite)
  const {bottom,high}=footing(b,floor,0,stepWidth,0,toe),sill=high+pavingRise+.09
  b.box(0,(bottom+sill)/2,toe/2,stepWidth,sill-bottom,toe,stone,S.stone)
  cap(b,0,10.76,.15,width+.42,.88,granite)
  cap(b,0,4.93,.21,width,.51,granite)
  for(const s of both) pillar(b,s*(width/2-.34),-.18,.23,.61,10.96,stone)
  for(let i=-3;i<=3;i++){
    const x=i*width/7
    if(i===0) b.in(0,sill-.145,0,0,()=>entrance(b))
    else {
      sash(b,x,1.2,1.45,2.18,.32)
      pediment(b,x,3.55,.37,2.34,.73,.35,granite)
    }
    sash(b,x,5.47,1.58,2.89,.32)
    pediment(b,x,8.52,.39,2.37,.78,.34,stone)
    for(const s of both) b.arc(x+s*.88,8.53,.65,.19,.074,.11,stone,10,.23,0,2*Math.PI)
    circle(b,x,9.93,.32,.4,glass,18,S.glass)
    b.arc(x,9.93,.4,.39,.13,.25,stone,14,.39,0,2*Math.PI)
    balcony(b,x)
  }
  // Two-colour cloth in place of the original texture atlas.
  b.beam([1.63,5.74,.32],[1.63,7,1.94],.047,.047,iron)
  const edge=(u,v)=>[1.63+.16*Math.sin(4*u),7-.6*v-1.11*u,1.94-.77*v+.87*u]
  for(let i=0;i<5;i++){
    const a=i/5,d=(i+1)/5
    const colour=i<2?0x136443:0xc23029
    b.face(edge(a,0),edge(d,0),edge(d,1),edge(a,1),colour)
    b.face(edge(a,1),edge(d,1),edge(d,0),edge(a,0),colour)
  }
}

export function biscainhos(site,source,floor){
  const b=new Batch(),y=floor(site.x,site.z),blocks=[{rings:source.rings}]
  const contours=source.rings.map((ring,hole)=>{
    const points=[]
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      points.push(new Vector2(ring[i],ring[i+1]))
      const dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1],w=Math.hypot(dx,dz)
      b.in(ring[i]+dx/2,y,ring[i+1]+dz/2,Math.atan2(dz,dx),()=>{
        b.panel(0,(top-3)/2,0,w,top+3,plaster,S.stucco)
        if(!hole&&(i===8||i===10)) return // street elevation below
        b.box(0,top-.24,0,w,.34,.29,granite)
        b.box(0,4.96,0,w,.2,.17,stone)
        const n=Math.floor(w/4)
        for(let k=0;k<n;k++) for(const base of [1.38,6.1])
          sash(b,((k+.5)/n-.5)*w,base,1.24,2.1,0)
      })
    }
    return points
  })
  const vertices=contours.flat().map(p=>[p.x,y+top,p.y])
  for(const [a,d,c] of ShapeUtils.triangulateShape(contours[0],contours.slice(1)))
    b.tri(vertices[a],vertices[c],vertices[d],0xad6546,S.roof)
  b.in(site.x,y,site.z,site.angle,()=>{
    tiledHipRoof(b,-5,top,-4.24,18.55,8.63,2.26)
    tiledHipRoof(b,8.98,top,-1.97,10.6,4.07,1.25)
    tiledHipRoof(b,-10.24,top,-16,11.86,22.96,2.49)
    tiledHipRoof(b,-1.95,top,-23.68,27.98,9.45,2.31)
    tiledHipRoof(b,15.77,top,-32.09,6.57,32.24,1.77)
    frontage(b,floor)
    for(const [w,d] of [[width,.41],[stepWidth,toe]]){
      const loop=[]
      for(const [u,v] of [[-1,0],[1,0],[1,d],[-1,d]]){
        const [x,,z]=b.xyz(u*w/2,0,v)
        loop.push(x,z)
      }
      blocks.push({rings:[loop]})
    }
  })
  return landmarkMesh(b,blocks,{stones:[granite]})
}
