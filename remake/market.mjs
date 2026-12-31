// Exterior adapted from src/landmarks/market.js. Glazing and doors are
// inferred in relief because the original shop atlas is unavailable here.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {finishPlain,landmarkMesh} from './masonry.mjs'

const sides=[-1,1],white=0xf6efde,stone=0xb6aea1,steel=0x30414a
const bronze=0xaf8056,trim=0x728587

// Batch.box leaves the underside bare, including the soffit over the gate.
function box(b,tag,...shape){
  finishPlain(b,tag,()=>b.box(...shape))
}

// Inferred fluted stone and ventilation grille in place of the sign atlas.
function parapet(b){
  box(b,S.stucco,0,6.085,35.582,15.77,3.673,5.33,white)
  box(b,S.stone,0,7.251,35.94,15.334,2.447,5.12,0xd4bea0)
  box(b,S.stone,0,8.48,35.94,15.75,.15,5.55,white)
  box(b,S.stone,0,8.33,38.52,15.42,.09,.16,stone)
  box(b,S.stone,0,6.07,38.49,15.5,.16,.4,white)
  for(let i=-6;i<=6;i++){
    const u=i*1.16
    box(b,S.stone,u,7.22,38.52,1.14,2.13,.09,i%2?0xf3e3cb:0xf8e8d2)
    for(let k=-2;k<=2;k++){
      const x=u+k*.215
      // Bevels catch light along the full height of each flute.
      b.face([x-.091,6.17,38.567],[x,6.17,38.65],[x,8.27,38.65],[x-.091,8.27,38.567],0xffefd7,S.stone)
      b.face([x,6.17,38.65],[x+.091,6.17,38.567],[x+.091,8.27,38.567],[x,8.27,38.65],0xd9c4a7,S.stone)
    }
  }
  b.panel(0,5.29,38.26,14.38,1.02,steel,S.rust)
  for(let i=-2;i<=2;i++) box(b,S.rust,0,5.29+i*.19,38.34,14.4,.085,.19,trim)
  for(let i=-5;i<=5;i++) box(b,S.stone,i*1.43,5.29,38.38,.09,1.06,.2,white)
}

function canopy(b){
  // Inferred timber lining below the bronze cap, between the steel ribs.
  box(b,S.woodDeck,0,4.372,37.31,18.41,.379,3.413,0x7d604e)
  box(b,S.rust,0,4.54,37.31,18.55,.09,3.57,bronze)
  box(b,S.rust,0,4.22,39.02,18.44,.08,.09,steel)
  for(let i=-9;i<=9;i++){
    box(b,S.rust,i,4.15,37.57,.085,.12,2.84,steel)
    b.panel(i,4.38,39.026,.038,.23,bronze,S.rust)
  }
  for(const s of sides){
    const x=s*5.096
    box(b,S.stone,x,4.05,37.44,.82,.22,2.21,0xd2c6af)
    box(b,S.stone,x,.31,37.44,.71,.62,2.05,0x968e83)
    for(let i=0;i<7;i++){
      const y=.86+i*.475
      b.panel(x,y,38.432,.64,.455,i%2?0xd4cab9:0xcac1b1,S.stone)
      for(const j of sides) b.in(x+j*.328,y,37.44,-j*Math.PI/2,()=>{
        b.panel(0,0,0,1.965,.455,i%2?0xd4cab9:0xcac1b1,S.stone)
      })
    }
    finishPlain(b,S.rust,()=>{
      for(const j of sides) b.beam([x+j*.3,3.27,38.2],[x+j*1.59,4.15,38.2],.11,.14,steel)
    })
  }
}

function frontage(b,solid){
  // Carry the shop plinth up to the face of the columns on either side
  // of the gate. The imported hall alone ends behind the shopfronts.
  for(const s of sides){
    solid(s*25.68,36.16,42.24,.85,.16,stone)
    for(let i=0;i<8;i++){
      const u=s*(7.512+5.137*i)
      box(b,S.rust,u,2.034,36.03,4.694,4.067,.32,steel)
      const sky=i%2?0x819dab:0x97b1ba
      b.panel(u,2.089,36.229,4.35,3.92,[0x263e48,0x344c55,sky,sky],S.glass)
      box(b,S.stone,u,4.19,36.391,4.753,.241,1.01,stone)
      box(b,S.rust,u,3.14,36.25,4.4,.11,.08,steel)
      for(const j of sides) box(b,S.rust,u+j*.74,2.07,36.25,.09,3.97,.08,steel)
      box(b,S.rust,u,.26,36.29,4.44,.18,.18,trim)
      b.panel(u,5.84,36.024,4.948,1.99,[0x395460,0x395460,sky,sky],S.glass)
      for(const j of sides) box(b,S.rust,u+j*.8,5.84,36.1,.075,2,.18,steel)
      box(b,S.stone,s*(5.14+i*5.137),3.488,36.264,.391,7,.64,white)
    }
    solid(s*5.096,37.44,.642,1.97,4.51,stone)
  }
  box(b,S.stucco,0,7.2,35.132,96,.647,4.531,white)
  parapet(b)
  canopy(b)
  // Closed gate under the canopy. Leave the space between the piers open.
  solid(0,36,9.7,.4,.12,stone)
  box(b,S.rust,0,2,36.04,9.7,4.4,.28,steel)
  for(let i=-3;i<3;i++){
    const u=(i+.5)*1.58
    b.panel(u,3.54,36.2,1.46,1.06,[0x4c6978,0x4c6978,0x99b5bf,0x99b5bf],S.glass)
    b.panel(u,1.56,36.2,1.46,2.69,[0x20343a,0x293f47,0x698692,0x5d7884],S.glass)
    box(b,S.rust,u,3.54,36.25,.046,1.08,.12,trim)
    box(b,S.rust,u,.32,36.24,1.47,.22,.11,trim)
    box(b,S.rust,u,1.08,36.26,1.48,.065,.12,bronze)
  }
  box(b,S.rust,0,2.96,36.26,9.64,.13,.16,trim)
  for(let i=-3;i<=3;i++) box(b,S.rust,i*1.58,2.12,36.27,.1,3.96,.19,trim)
  for(const s of sides){
    box(b,S.rust,s*.2,1.4,36.42,.06,.85,.08,0xe3bd86)
    for(const y of [1.04,1.76]) box(b,S.rust,s*.2,y,36.31,.07,.07,.23,bronze)
  }
  for(let i=-9;i<=9;i++) box(b,S.glass,48.02,4.647,i*3.572,.283,2.97,3.287,0x344c53)
}

export function market({x,z,angle},y){
  const b=new Batch(),blocks=[]
  function solid(u,v,w,d,top,color,tag=S.stone){
    const ring=[]
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [px,,pz]=b.xyz(u+i*w/2,0,v+j*d/2)
      ring.push(px,pz)
    }
    blocks.push({rings:[ring]})
    box(b,tag,u,(top-1)/2,v,w,top+1,d,color)
  }
  b.in(x,y,z,angle,()=>{
    solid(0,-35.83,96,71.8,7.59,white,S.stucco)
    box(b,S.stone,0,7.859,-35.652,96.85,.54,74.456,stone)
    for(const s of sides) b.in(0,0,-35.83,s===1?0:Math.PI,()=>frontage(b,solid))
  })
  return landmarkMesh(b,blocks,{gain:.64})
}
