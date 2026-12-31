import {masonry,parkBench} from './masonry.mjs'
import {clump} from './shrub.mjs'
// Museu Nogueira da Silva, inferred from the original landmarks/museums.js.
// The snapshot polygon includes the entire garden beyond the house.
import {tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {GardenBatch,statue} from './sculpture.mjs'
import {rng,TAU} from '../src/core/math.js'
import {both,stone,light,dark,white,finial,cap,windowArch,hipRoof,pediment,pillar,stoneDoor} from '../src/scenery/architecture.js'
import {balcony,flagCloth} from '../src/scenery/houses.js'
import {fountain} from '../src/landmarks/squares.js'

function rect(b,blocks,x,z,w,d){
  const ring=[]
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const [X,,Z]=b.xyz(x+u*w/2,0,z+v*d/2)
    ring.push(X,Z)
  }
  blocks.push({rings:[ring]})
}

function elevation(b,blocks,rise){
  b.box(0,1.97,.081,21.09,4.78,.346,0xc0ad97)
  // The garden is higher than Avenida Central. Shorten the lower openings
  // on that side while keeping both rows of upper windows level.
  const scale=(4.3-rise)/4.3
  for(let j=-3;j<=3;j++){
    const u=j*2.88
    if(!j){
      const h=3.714*scale
      stoneDoor(b,u,rise,.352,2.116,h,dark)
      for(const s of both){
        b.panel(s*.511,rise+h/2,.38,.99,h,0x56372e)
        for(const t of [.25,.75]) b.panel(s*.511,rise+h*t,.39,.79,h*.39,0x744c39)
      }
    }else windowArch(b,u,rise+.938*scale,.285,1.338,2.757*scale,light,.183)
    for(const l of [6.339,9.697]){
      b.box(u,l,.145,1.918,2.651,.218,dark)
      b.panel(u,l,.263,1.506,2.273,0x384e60)
      for(const dx of [-.72,0,.72]) b.panel(u+dx,l,.275,.064,2.273,white)
      for(const dy of [-1.1,-.37,.37,1.1]) b.panel(u,l+dy,.276,1.506,.065,white)
      b.box(u,l+1.31,.221,2.041,.173,.364,light)
    }
    if(Math.abs(j)<2)b.in(u,4.972,.238,0,()=>balcony(b,0,0,2.59,.763,j===0))
    else b.box(u,5.035,.316,2.151,.214,.532,stone)
  }
  cap(b,0,4.303,.275,21.35,.58,stone)
  cap(b,0,11.544,.12,21.444,.504,light)
  for(const s of both)pillar(b,10.22*s,-.284,.093,.533,11.824,stone)
  const base=[-2.01,6.927,.24],tip=[-2.01,7.786,1.346]
  b.beam(base,tip,.043,.043,0x3b4146)
  flagCloth(b,base,tip,.986,0xba3030)
  rect(b,blocks,0,.17,21.09,.54)
  rect(b,blocks,0,.606,2.698,.792)
}

function garden(b,blocks,floor){
  const random=rng(219034582)
  // Simplified clipped beds and potted orange trees for the streamed mesh.
  for(let i=0;i<5;i++)for(const s of both){
    const x=s*6.645,z=(i-2)*12.337
    const [X,,Z]=b.xyz(x,0,z),y=floor(X,Z)
    b.box(x,y+.16,z,7.18,.4,8.2,0x567333,S.leaves)
    b.box(x,y+.36,z,6.52,.13,7.54,0x839d45,S.leaves)
    // Use the same small flower clusters as Jardim de Santa Bárbara.
    const colour=i%2?0xa14884:0xd54d61
    b.box(x,y+.44,z,3.88,.15,4.43,0x44672e,S.leaves)
    for(let row=-3;row<=3;row++) for(let col=-3;col<=3;col++){
      const u=x+col*.54+random()*.12-.06,v=z+row*.62+random()*.12-.06
      const tip=[u,y+.63+random()*.16,v],r=.24+random()*.13
      const petal=random()<.14?0xffddbe:colour
      const edge=k=>[u+r*Math.cos(k*TAU/6),y+.51,v-r*Math.sin(k*TAU/6)]
      for(let k=0;k<6;k++) b.tri(tip,edge(k),edge(k+1),tint(petal,.82+random()*.38))
    }
    rect(b,blocks,x,z,7.18,8.2)
    const u=x+s*5.011
    b.cyl(u,y+.35,z,.52,.33,.7,0xb9613e,8)
    b.cyl(u,y+1.32,z,.07,.1,1.32,0x745031,6,S.door)
    clump(b,u,y+2.35,z,1.06,1.09,1.06,0x537d34,817+i*2+s,8,5)
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3
      b.ell(u+1.03*Math.sin(a),y+2.18+.23*(k%2),z+1.03*Math.cos(a),.1,.1,.1,0xf99825,5,3)
    }
    rect(b,blocks,u,z,1,1)
  }
  const [x,,z]=b.xyz(0,0,0)
  fountain(b,0,floor(x,z),0,2.657,'garden')
  const basin=[]
  for(let k=0;k<8;k++){
    const a=(k+.5)*Math.PI/4
    const [X,,Z]=b.xyz(3.139*Math.cos(a),0,3.139*Math.sin(a))
    basin.push(X,Z)
  }
  blocks.push({rings:[basin]})
}

export function nogueira(site,source,floor){
  const b=new GardenBatch(),blocks=[],y=floor(site.x,site.z)
  b.in(site.x,y,site.z,site.angle,()=>{
    b.box(0,4.78,-13.345,21.03,13.859,26.8,0xffefd2)
    rect(b,blocks,0,-13.345,21.03,26.8)
    hipRoof(b,0,11.72,-13.36,21.58,27.23,3.126)
    elevation(b,blocks,0)
    const [x,,z]=b.xyz(0,0,-26.74)
    b.in(0,0,-26.74,Math.PI,()=>elevation(b,blocks,Math.min(2.35,Math.max(0,floor(x,z)-y))))
  })
  b.in(263.39,0,-269,-.035,()=>garden(b,blocks,floor))
  b.in(261.78,floor(261.78,-304),-304,-.034,()=>{
    b.box(0,2.111,0,5.553,5.665,1.217,stone)
    windowArch(b,0,1.223,.635,2.804,3.468,light,.325,false)
    // The old figure stood beyond the niche sill in mid-air. Seat the
    // entire hem on a narrow pedestal, keeping the side paths clear.
    b.box(0,.388,1.103,.998,1.566,1.105,stone,S.granite)
    b.box(0,1.201,1.103,1.183,.164,1.215,light,S.stone)
    rect(b,blocks,0,1.103,1.183,1.215)
    statue(b,0,1.278,1.274,1.507,white,{pose:'open',turn:.37})
    pediment(b,0,4.92,0,6.12,2.23,1.44,light,true)
    rect(b,blocks,0,0,5.553,1.217)
    for(const s of both){
      finial(b,2.75*s,5.219,.251,.782)
      b.in(6.28*s,0,4.498,-.214*s,()=>{
        parkBench(b,0,0,0)
        rect(b,blocks,0,0,1.96,.6)
      })
    }
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks}
}
