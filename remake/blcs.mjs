// Biblioteca Lúcio Craveiro da Silva, Rua de São Paulo. Inferred exterior
// adapted from blcs in src/landmarks/culture.js, without the lettering.
import {ShapeUtils,Vector2} from 'three'
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,iron,stone} from '../src/scenery/architecture.js'
import {curtain,roofServices,slidingDoors} from '../src/scenery/modernkit.js'
import {landmarkMesh} from './masonry.mjs'

const ivory=0xf5f2e8,frame=0x344044,height=12.09

function footprint(b,blocks,points){
  const ring=[]
  for(const [u,d] of points){
    const [x,,z]=b.xyz(u,0,d)
    ring.push(x,z)
  }
  blocks.push({rings:[ring]})
}

function plinth(b,blocks,x,width,front,back=0){
  const l=x-width/2,r=x+width/2
  footprint(b,blocks,[[l,back],[r,back],[r,front],[l,front]])
}

function screen(b,width){
  const x=-4.39,span=width-9.24
  curtain(b,x,3.937,.276,span,8.05,11,2,0x293333,0x425d69)
  // Splayed leading edges and dark soffits keep the nine blades distinct
  // from below. Their ends disappear into the two concrete cheeks.
  const l=x-span/2,r=x+span/2
  for(let i=0;i<9;i++){
    const y=4.273+i*.821
    b.face([l,y+.18,.26],[l,y+.07,1.32],[r,y+.07,1.32],[r,y+.18,.26],0xb4a38c,S.stone)
    b.panel(x,y-.015,1.32,span,.17,i===8?0x9b8e7b:0x938472,S.stone)
    b.face([l,y+.01,.26],[r,y+.01,.26],[r,y-.1,1.32],[l,y-.1,1.32],0x65594b,S.stone)
    b.box(x,y-.102,1.12,span-.1,.059,.11,0x463f34)
  }
  for(let i=0;i<8;i++){
    const u=x+(span-.38)*(i/7-.5)
    b.box(u,7.97,1.106,.054,8.026,.101,0x514b43)
    b.box(u,3.351,1.023,.077,.026,1.747,0x908679)
  }
  // Carry the concrete finish around the exposed bottoms of the frame.
  const start=b.tex.length
  for(const u of [l,r]) b.box(u,7.99,.67,.462,7.975,2.517,0xcbbfaf,S.stone)
  b.box(x,3.676,.668,span+.462,.653,2.489,0xc8beac,S.stone)
  b.box(x,12.33,.35,span+.48,.736,3.19,0xc7c0b3,S.stone)
  b.tex.fill(S.stone,start)
  b.box(x,3.42,1.91,span+.454,.048,.024,0x84796b)
  b.box(-2.24,12.394,-4.445,25.351,.822,8.024,0x868076,S.stone)
  roofServices(b,4.8,12.805,-5.18,0,3)
}

function entrance(b,blocks,width){
  const side=width/2,door=.293,w=6.181,wing=9.24
  // Translucent glass bricks, the recessed lobby and the closed sliding pair.
  b.box(-side+2.39,1.54,.06,4.78,3.67,.154,0x668081,S.glass)
  const glass=[0x92b0ae,0xa5c3c0,0x9cb8b4,0x859f9e]
  for(let i=0;i<16;i++) for(let j=0;j<11;j++){
    const u=-side+.24+i*.286,y=.218+j*.289
    b.panel(u,y,.148,.269,.271,glass[(i+j*3+(i*j)%3)%4],S.glass)
    b.panel(u,y+.115,.153,.245,.023,0xbdd1c9,S.glass)
  }
  plinth(b,blocks,-side+2.39,4.78,.153)
  for(const [l,r,n] of [[-side+4.78,door-w/2,5],[door+w/2,side-wing,2]]){
    const u=(l+r)/2
    curtain(b,u,-.21,.185,r-l,3.59,n,1,frame,0x526964)
    b.box(u,2.69,.211,r-l,.063,.078,frame)
    b.box(u,.114,.145,r-l,.399,.29,frame)
    plinth(b,blocks,u,r-l,.29)
  }
  slidingDoors(b,door,.177,.2,w,3.08,0x68706e)
  for(const s of both){
    b.box(door+s*w/2,1.707,.326,.083,3.23,.13,frame)
    for(const y of [1.01,1.504]) b.box(door+s*.107,y,.387,.058,.054,.09,0xbac2bf)
  }
  b.box(door,.062,.357,w+.24,.254,.72,0x9d9587,S.granite)
  plinth(b,blocks,door,w+.24,.717)
  // Pull the feet of the columns and east wall back from the mapped
  // footway. The deeper lintel and the reading room project above it.
  for(const u of [-9.771,-4.195,5.136]){
    b.cyl(u,1.581,.435,.245,.245,3.68,0x998e81,12,S.stone)
    b.cyl(u,.132,.435,.26,.26,.342,0x81786e,12,S.granite)
    footprint(b,blocks,Array.from({length:12},(_,i)=>
      [u+.26*Math.cos(i*Math.PI/6),.435+.26*Math.sin(i*Math.PI/6)]))
  }
  const x=side-wing/2
  b.box(x,1.6435,.156,wing,2.515,.55,ivory,S.stucco)
  b.box(x,.146,.208,wing,.48,.488,0xb8b1a6,S.ashlar)
  plinth(b,blocks,x,wing,.452)
  const lintel=b.tex.length
  b.box(x,3.34,.56,wing,.878,1.121,ivory,S.stucco)
  b.tex.fill(S.stucco,lintel)
  b.box(x,6.766,.047,wing,5.974,.134,0xc9c5ba,S.stucco)
  for(let i=-1;i<=1;i++) b.box(x+i*wing/3,6.762,.11,wing/3-.027,5.9,.095,ivory,S.stucco)
  b.box(x,11.004,.26,wing,2.502,.786,ivory,S.stucco)
}

function archaeology(b,blocks){
  // Exposed Roman stones on a low gravel bed by the rounded west corner.
  b.box(0,.01,0,6.76,.44,1.4,0x857663,S.earth)
  for(let i=0;i<6;i++){
    const h=.483+.053*(i%3)
    b.in(-2.356+i*.95,.167,-.22+.26*(i%2),.068*(i%3-1),()=>{
      b.poly([[-.45,0],[.45,0],[.45,h-.115],[.352,h],[-.3,h+.03],[-.45,h-.053]],
        0,.811,tint(stone,1-.047*(i%4)),S.granite)
      if(i%3===0) b.poly([[-.32,0],[.408,0],[.375,.224],[.16,.313],[-.26,.27]],
        .033,.706,0xa59383,S.granite)
    })
  }
  b.box(0,.68,.7,6.8,.054,.067,iron)
  for(const u of [-3.24,0,3.24]) b.cyl(u,.316,.7,.037,.037,.782,iron,8)
  plinth(b,blocks,0,6.8,.737,-.7)
}

export function blcs(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(site.x,site.z)
  const ring=source.rings[0],outline=[]
  for(let i=0;i<ring.length;i+=2) outline.push(new Vector2(ring[i],ring[i+1]))
  if(ShapeUtils.isClockWise(outline)) outline.reverse()
  // Count around the imported outline from the entrance, even if the
  // snapshot starts the ring at a different vertex.
  const n=outline.length,distances=outline.map((p,i)=>{
    const q=outline[(i+1)%n]
    return Math.hypot((p.x+q.x)/2-site.x,(p.y+q.y)/2-site.z)
  })
  const front=distances.indexOf(Math.min(...distances))
  for(let i=0;i<n;i++){
    const a=outline[(front+i)%n],q=outline[(front+i+1)%n],w=a.distanceTo(q)
    b.in((a.x+q.x)/2,y,(a.y+q.y)/2,Math.atan2(a.y-q.y,a.x-q.x),()=>{
      b.panel(0,(height-2)/2,0,w,height+2,ivory,S.stucco)
      b.box(0,height-.044,.009,w+.047,.206,.246,0xb9afa4,S.stone)
      b.box(0,1.584,.04,w,4.254,.111,0xc2bdb0,S.ashlar)
      if(!i) return
      if(i<=5){
        curtain(b,0,-.205,.125,w-.075,3.634,Math.ceil(w/1.26),1,0x5a6866,0x4d736d)
        b.box(0,-.045,.102,w,.61,.252,0x928879,S.stone)
        b.box(0,7.742,.15,w+.103,8.966,.352,ivory,S.stucco)
        b.box(0,3.333,.203,w+.134,.144,.51,0xc1b9ab,S.stone)
      }else if(i===7||i===8){
        curtain(b,0,1.641,.123,w-.248,8.143,Math.ceil(w/1.58),2,0x665c54,0x435361)
        for(let j=0;j<5;j++) b.box(0,6.209+j*.744,.246,w-.13,.148,.748,0x978573,S.stone)
      }
      plinth(b,blocks,0,w,i<=5?.228:.0955)
    })
  }
  const v=i=>[outline[i].x,y+height,outline[i].y]
  for(const [a,q,r] of ShapeUtils.triangulateShape(outline,[])) b.tri(v(a),v(r),v(q),0x9b9b93,S.graniteFloor)
  const width=outline[front].distanceTo(outline[(front+1)%n])
  b.in(site.x,y,site.z,site.angle,()=>{
    screen(b,width)
    entrance(b,blocks,width)
    const u=-width/2-4.24,d=-2.604,[x,,z]=b.xyz(u,0,d)
    b.in(u,floor(x,z)-y,d,1.2315,()=>archaeology(b,blocks))
  })
  return landmarkMesh(b,blocks)
}
