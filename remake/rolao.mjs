import {masonry} from './masonry.mjs'
// Casa Rolão on Avenida Central. Inferred five-bay elevation adapted from
// palaceFront in the original landmarks/civic.js, with untextured glazing.
import {Batch,tint} from '../src/render/geometry.js'
import {both,stone,light,iron,gilt,orb,cap,hipRoof,pediment,pillar,balusters} from '../src/scenery/architecture.js'
import {ShapeUtils,Vector2} from 'three'

const grey=0xab9987,green=0x264139,width=11.798,height=10.191
const bay=width/5,belt=height*.46

function scroll(b,x,y,z,s,c){
  for(const f of both){
    b.arc(x+f*.714*s,y+.096*s,z,.198*s,.066*s,.171,c,10,.236*s,0,2*Math.PI)
    b.beam([x+f*.89*s,y+.137*s,z],[x+f*1.051*s,y+.468*s,z],.085*s,.178,c)
    b.beam([x+f*1.046*s,y+.429*s,z],[x+f*.32*s,y+.831*s,z],.157*s,.236,c)
    b.ell(x+f*.275*s,y+.797*s,z,.174*s,.204*s,.152*s,c,7,5)
  }
  b.arc(x,y+.761*s,z+.022,.263*s,.166*s,.214,c,10,.291*s)
  b.ell(x,y+.719*s,z+.065,.162*s,.172*s,.091*s,light,6,4)
}

function windowBay(b,x,upper){
  const [y,w,h,c]=upper?[belt+.543,1.584,2.887,stone]:[1.196,1.454,2.178,grey]
  const t=y+h+.094,s=w*.713
  b.box(x,y+h/2,.12,w+.483,h+.492,.322,c)
  b.panel(x,y+h/2,.295,w,h,0x35485d)
  for(const dx of [-.47,0,.47]) b.panel(x+w*dx,y+h/2,.301,.077,h,0xf5ebd6)
  for(let i=0;i<=4;i++) b.panel(x,y+.044+(h-.088)*i/4,.305,w,.078,0xf5ebd6)
  b.box(x,y-.169,.217,w+.76,.146,.436,c)
  b.poly([[x-w*.851,t-.246],[x-w*.77,t+.261],[x,t+s*.93],[x+w*.771,t+.261],[x+w*.851,t-.246]],.211,.336,c)
  if(upper) scroll(b,x,t,.41,s,c)
  else pediment(b,x,t+.024,.304,w+.886,.737,.493,c)
  for(const f of both) b.ell(x+f*(w*.5+.167),t-.109,.277,.17,.22,.187,stone,6,3)
}

function balcony(b,x){
  b.in(x,belt+.301,.113,0,()=>{
    b.box(0,-.045,.406,bay,.201,.943,stone)
    for(const h of [.121,.785,.927]) b.box(0,h,.805,2.312,.046,.048,iron)
    for(const f of both){
      b.box(f*1.156,.511,.786,.054,.952,.064,iron)
      b.box(f*1.156,.944,.392,.052,.054,.802,iron)
    }
    for(let j=-5;j<=5;j++){
      const u=j*2.312/11
      b.box(u,.497,.805,.034,.898,.027,iron)
      if(j%2===0) b.arc(u,.477,.81,.149,.023,.039,iron,9,.265,0,2*Math.PI)
    }
  })
}

function doorway(b){
  b.in(0,.113,.11,0,()=>{
    const h=3.488
    b.box(0,h/2,.146,2.489,h+.298,.378,grey)
    b.box(0,h/2,.39,1.899,h+.074,.166,green)
    for(const f of both){
      pillar(b,f*1.27,0,.255,.331,h+.051,grey)
      b.box(f*1.327,h/2,.45,.095,h-.87,.099,tint(grey,.87))
      b.box(f*1.365,h+.221,.369,.561,.244,.735,light)
      const u=f*.459
      b.box(u,h/2,.481,.885,h-.114,.06,tint(green,1.096))
      for(const mid of [h*.252,h*.752]){
        b.box(u,mid,.522,.682,h*.386,.036,tint(green,.869))
        b.box(u,mid,.548,.578,h*.354,.036,tint(green,1.044))
      }
      b.ell(f*.128,h*.407,.646,.047,.061,.041,gilt,7,4)
    }
    b.poly([[-1.385,h-.017],[-1.124,h+.543],[0,h+1.068],[1.124,h+.543],[1.385,h-.017]],.213,.489,grey)
    scroll(b,0,h-.125,.516,1.312,grey)
    b.box(0,-.085,.505,3.535,.406,1.116,stone)
  })
}

export function rolao(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(site.x,site.z)
  const r=source.rings[0],outline=[]
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    outline.push(new Vector2(r[i],r[i+1]))
    const dx=r[j]-r[i],dz=r[j+1]-r[i+1]
    b.in(r[i]+dx/2,y,r[i+1]+dz/2,Math.atan2(dz,dx),()=>{
      b.panel(0,(height-3)/2,0,Math.hypot(dx,dz),height+3,0xe4c793)
    })
  }
  const v=i=>[outline[i].x,y+height,outline[i].y]
  for(const [i,j,k] of ShapeUtils.triangulateShape(outline,[])) b.tri(v(i),v(k),v(j),0xad6546)
  b.in(site.x,y,site.z,site.angle,()=>{
    // The eastern wing narrows behind the front block.
    hipRoof(b,0,height,-5.81,11.86,11.62,2.24)
    hipRoof(b,-.96,height,-16.39,9.94,9.56,1.86)
    b.panel(0,height/2,.055,width,height,0xf5dfaa)
    b.box(0,.241,.084,width,1.41,.404,grey)
    cap(b,0,height,.034,width+.417,.882,grey)
    cap(b,0,belt,.082,width,.506,grey)
    for(const f of both){
      pillar(b,f*(width/2-.338),-.181,.093,.611,height+.243,stone)
      orb(b,f*5.372,11.423,.141,.785)
    }
    balusters(b,0,10.543,.062,11.808,.993)
    for(let i=-2;i<=2;i++){
      if(i) windowBay(b,i*bay,false)
      else doorway(b)
      windowBay(b,i*bay,true)
      balcony(b,i*bay)
    }
    // Only the plinth, pillar bases and closed doorstep reach street level.
    for(const [center,w,depth] of [[0,width,.286],[-5.561,.807,.38],[5.561,.807,.38],[0,3.535,1.173]]){
      const loop=[]
      for(const [f,d] of [[-1,0],[1,0],[1,depth],[-1,depth]]){
        const [x,,z]=b.xyz(center+f*w/2,0,d)
        loop.push(x,z)
      }
      blocks.push({rings:[loop]})
    }
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks}
}
