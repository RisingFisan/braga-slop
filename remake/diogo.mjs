// Museu de Arqueologia D. Diogo de Sousa. Inferred exterior adapted from
// diogo in src/landmarks/museums.js. Local +Z faces the forecourt.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both} from '../src/scenery/architecture.js'
import {planter} from '../src/scenery/props.js'
import {ShapeUtils,Vector2} from 'three'
import {landmarkMesh} from './masonry.mjs'
import {footing} from './doorstep.mjs'

const marble=0xe6e1d9,limestone=0xf6efdf,metal=0x9ca1a1,steel=0x576568
const parapet=0xcac1b2,sill=0xc1b7ab,soffit=0xb5aa9a
// The kit shades box undersides separately, including the entrance canopy.
const undersides=[parapet,sill,soffit,limestone].map(c=>tint(c,.87))
const roof=6.99,bay=1.554

function shell(b,ring,y,floor){
  // Follow the two wings, including the deep open slot between them and
  // the short return projecting into the right side of the forecourt.
  const outline=[]
  for(let i=0;i<ring.length;i+=2) outline.push(new Vector2(ring[i],ring[i+1]))
  if(ShapeUtils.isClockWise(outline)) outline.reverse()
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const p=outline[i],q=outline[j],w=p.distanceTo(q)
    b.in((p.x+q.x)/2,y,(p.y+q.y)/2,Math.atan2(q.y-p.y,q.x-p.x),()=>{
      const {bottom}=footing(b,floor,0,w,0,0)
      const base=Math.min(bottom,0)
      b.panel(0,(base+.6)/2,0,w,.6-base,0xb6aca0,S.granite)
      b.panel(0,(roof+.6)/2,0,w,roof-.6,marble,S.stucco)
      b.box(0,roof+.04,0,w,.23,.22,parapet,S.stone)
      // Narrow clerestories on the long returns, above the stone base.
      if(w>9){
        const n=Math.floor((w-3)/1.6),span=n*1.6
        b.panel(0,5.46,.025,span,.78,[0x344653,0x344653,0x647d89,0x647d89],S.glass)
        for(let k=0;k<=n;k++) b.panel(k*1.6-span/2,5.46,.043,.076,.78,metal)
        b.box(0,5.02,.049,span+.18,.105,.23,sill,S.stone)
      }
    })
  }
  const v=i=>[outline[i].x,y+roof,outline[i].y]
  for(const [i,j,k] of ShapeUtils.triangulateShape(outline,[])) b.tri(v(i),v(k),v(j),0xa79f94,S.graniteFloor)
}

function rooflight(b,x){
  // Inferred roof lanterns sit entirely on their respective gallery wings.
  b.box(x,roof+.13,-14,3.42,.3,14.4,0xcbc7bd,S.stone)
  for(const s of both){
    const pane=z=>[x+s*1.55,roof+.28,z],ridge=z=>[x,roof+.86,z]
    b.face(pane(-14+s*7),pane(-14-s*7),ridge(-14-s*7),ridge(-14+s*7),0x526c78,S.glass)
    b.tri([x-s*1.55,roof+.28,-14+s*7],[x+s*1.55,roof+.28,-14+s*7],ridge(-14+s*7),metal)
    for(let i=-5;i<=5;i++) b.beam(pane(-14+i*1.4),ridge(-14+i*1.4),.084,.08,metal)
  }
  b.box(x,roof+.87,-14,.16,.11,14.14,0xd4d6cf)
}

function block(b,blocks,x,width,back,front){
  const ring=[]
  for(const [s,d] of [[-1,back],[1,back],[1,front],[-1,front]]){
    const [X,,Z]=b.xyz(x+s*width/2,0,d)
    ring.push(X,Z)
  }
  blocks.push({rings:[ring]})
}

function entrance(b,blocks,floor){
  // The unkerbed approach rises towards the viewer. Keep the paired leaves
  // and their hardware together and take the extra height out of the fanlight.
  const width=3.32,toe=1.299,{bottom,high}=footing(b,floor,0,width,.749,toe)
  const step=high+.125,lift=step-.102
  const base=footing(b,floor,0,13.8,.625,1.115)
  const lip=Math.min(step-.02,base.high+.09)
  // Blue-grey panes behind the nine original vertical aluminium fins.
  b.box(0,2.017,.647,13.777,4.952,.469,0x243849,S.glass)
  for(let i=-4;i<4;i++){
    const x=(i+.5)*bay
    const sky=i%2?0x668392:0x5d7887
    b.panel(x,1.405+lift/2,.897,bay,2.63+lift,[0x263e4d,0x263e4d,sky,sky],S.glass)
    b.panel(x,3.535+lift/2,.897,bay,1.53-lift,[0x4e6977,0x4e6977,0x293f4f,0x293f4f],S.glass)
  }
  for(let i=-4;i<=4;i++) b.box(i*bay,2.211,.948,.138,4.372,.346,metal)
  b.box(0,2.745+lift,.969,13.78,.098,.14,metal)
  b.box(0,(base.bottom+lip)/2,.87,13.8,lip-base.bottom,.49,0x9e9587,S.granite)
  block(b,blocks,0,13.8,.59,1.115)
  // Closed paired leaves, recessed transom, kick plates and pull handles.
  b.box(0,(bottom+step)/2,(.749+toe)/2,width,step-bottom,toe-.749,0xd0c6b7,S.stone)
  block(b,blocks,0,width,1,toe)
  for(const s of both) b.box(s*6.86,2.16,.975,.112,4.32,.246,metal)
  b.in(0,lift,0,0,()=>{
    b.box(0,2.726,1.057,width,.19,.228,steel)
    for(const s of both){
      b.box(s*bay/2,1.361,.974,bay-.14,2.497,.118,steel)
      b.panel(s*bay/2,1.395,1.041,bay-.246,2.278,[0x182b39,0x182b39,0x496777,0x496777],S.glass)
      b.box(s*bay/2,.196,1.057,bay-.15,.177,.04,metal)
      for(const h of [.9,1.58]) b.box(s*.232,h,1.114,.049,.051,.172,metal)
      b.box(s*.232,1.24,1.203,.053,.778,.058,0xe3ded1)
    }
  })
}

function canopy(b,blocks){
  b.box(0,5.633,1.137,16.99,2.541,3.771,marble,S.stucco)
  b.box(0,6.918,1.137,17.14,.108,3.9,limestone,S.stone)
  b.box(0,4.373,1.97,16.97,.106,2.18,soffit,S.stone)
  // The cantilever projects well beyond the fascia. The open grid and its
  // diagonal end braces land on the two flanking stone walls.
  for(let i=-2;i<=2;i++){
    b.box(0,4.292,3.164+i*1.118,16.25,.134,.137,metal)
    b.box(i*3.701,4.179,3.221,.105,.148,5.158,steel)
  }
  b.box(0,4.198,5.663,16.33,.174,.196,metal)
  for(const s of both){
    const x=s*7.858
    b.box(x,4.184,3.221,.159,.18,5.158,metal)
    b.beam([x,0,.951],[x,4.2,5.641],.119,.12,metal)
    b.box(x,.57,1.56,.277,.405,.1,steel)
    b.box(x,4.158,5.6,.245,.268,.268,steel)
    // Clip only the portion of the brace below head height.
    block(b,blocks,x,.16,1.53,3.1)
  }
}

export function diogo(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(site.x,site.z)
  shell(b,source.rings[0],y,floor)
  b.in(site.x,y,site.z,site.angle,()=>{
    for(const x of [-11.7,19.8]) rooflight(b,x)
    // End the front skin inside the projecting return instead of letting
    // the original 43.89 m wide facing emerge in the narrow side passage.
    const left=-21.945,right=15.6
    const skin=footing(b,floor,(left+right)/2,right-left,-.287,.651)
    b.box((left+right)/2,(skin.bottom+7.308)/2,.182,right-left,7.308-skin.bottom,.938,limestone,S.stone)
    block(b,blocks,(left+right)/2,right-left,-.287,.651)
    for(const s of both){
      const end=s<0?18.954:right,width=end-7.598,x=s*(end+7.598)/2
      const back=.59,front=1.532,{bottom}=footing(b,floor,x,width,back,front)
      b.box(x,(bottom+3.9415)/2,(back+front)/2,width,3.9415-bottom,front-back,marble,S.ashlar)
      b.box(x,3.975,1.061,width,.106,1.036,limestone,S.stone)
      block(b,blocks,x,width,back,front)
      const u=s*5.7,d=2.621,[X,,Z]=b.xyz(u,0,d)
      planter(b,u,floor(X,Z)-y,d,984+s,.85)
      block(b,blocks,u,.84,d-.42,d+.42)
    }
    entrance(b,blocks,floor)
    canopy(b,blocks)
  })
  return landmarkMesh(b,blocks,{stones:undersides})
}
