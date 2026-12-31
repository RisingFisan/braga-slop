// Parque da Ponte, adapted from parkCoreto and gazeboGarden in landmarks/parks.js.
// The snapshot has no building for way 1190012855. The garden is freestanding.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {TAU,rng,choose} from '../src/core/math.js'
import {both,stone,cross,finial} from '../src/scenery/architecture.js'
import {stem,blossom,LEAF_PALETTE} from '../src/scenery/foliage.js'
import {clump} from './shrub.mjs'
import {masonry,finishPlain,parkBench} from './masonry.mjs'

const iron=0x24473c,teal=0x4d968b,patina=0x3f8578,trim=0xe7ebe2
const rocks=[0x8d8271,0x77694f,0x9c8f76],edging=0xb3a58c,ashlar=0x9a8d76,paving=0xa89a82
// Batch.cyl tags the flanks, but its flat caps carry only their colour.
const extraStoneColors=[...rocks,edging,ashlar,paving]
const sector=TAU/8,s=Math.sin(sector/2),c=Math.cos(sector/2)
const polar=(a,r)=>[r*Math.sin(a),r*Math.cos(a)]

function block(b,blocks,outline){
  const ring=[]
  for(const [u,v] of outline){
    const [x,,z]=b.xyz(u,0,v)
    ring.push(x,z)
  }
  blocks.push({rings:[ring]})
}

function plinth(b,blocks){
  b.cyl(0,.35,0,4,4.12,.98,ashlar,8,S.ashlar,sector/2)
  b.cyl(0,.88,0,4.18,4.22,.14,edging,8,S.stone,sector/2)
  b.cyl(0,.97,0,3.85,3.9,.1,paving,8,S.stone,sector/2)
  // Follow the rocky skirt around the seven closed bays. Stop at each
  // cheek of the stairs so the collision follows the narrower front edge.
  const random=rng(6931),outline=[[1.1,4.22*c]]
  for(let i=2;i<=30;i++){
    const a=i*TAU/32,r=4.22*c/Math.cos(a-Math.round(a/sector)*sector)+random()*.15
    const [x,z]=polar(a,r),depth=.34+random()*.15
    b.in(x,0,z,-a,()=>{
      b.ell(0,.14+random()*.09,0,.45+random()*.12,.26+random()*.16,depth,choose(random,rocks),7,4,.21)
    })
    outline.push(polar(a,r+depth))
  }
  block(b,blocks,[...outline,[-1.1,4.22*c]])
  for(let i=0;i<3;i++){
    const top=.765-i*.255,end=4.32+i*.42,start=i?end-.42:3.65
    b.box(0,(top-.12)/2,(start+end)/2,2.2,top+.12,end-start,stone,S.granite)
  }
  block(b,blocks,[[-1.1,3.65],[1.1,3.65],[1.1,5.16],[-1.1,5.16]])
}

function ironwork(b,open){
  const span=3.55*s,z=3.55*c
  b.lathe(span,1,z,[[0,.165],[.16,.13],[.23,.085],[2.12,.064],[2.24,.104],[2.35,.098],[2.5,.19]],iron,8)
  b.cyl(span,1.3,z,.105,.105,.05,trim,8)
  b.box(0,3.439,z,span*2,.08,.105,iron)
  // Paired curved brackets spring from the capitals, including over the steps.
  for(const side of both){
    const a=side>0?0:TAU/4
    b.arc(side*(span-.64),2.82,z,.595,.053,.064,iron,6,.595,a,a+TAU/4)
    b.arc(side*(span-.15),3.29,z,.105,.035,.057,trim,7,.105,0,TAU)
  }
  if(open) return
  for(const y of [1.14,1.44,1.84]) b.box(0,y,z,span*2,.055,.063,trim)
  for(let j=-2;j<=2;j++){
    const x=j*span*.4
    b.arc(x,1.636,z,.211,.033,.039,trim,8,.175,0,TAU)
    b.box(x,1.292,z,.037,.31,.045,trim)
    if(j<2) b.box(x+span*.2,1.49,z,.037,.7,.045,trim)
  }
}

function canopy(b){
  const half=4.95*s,reach=4.95*c
  b.cyl(0,3.51,0,4.95,4.95,.1,0x93b5a2,8,0,sector/2)
  for(let i=0;i<8;i++) b.in(0,0,0,i*sector,()=>{
    ironwork(b,i===0)
    b.beam([0,3.438,0],[half,3.438,reach],.077,.077,iron)
    // Keep the scallops against the flat faces of the eaves. A circular
    // fringe would leave the middle of every run suspended beyond the roof.
    b.box(0,3.46,reach-.048,2*half,.135,.105,patina)
    for(let j=-3;j<3;j++){
      const x=(j+.5)*half/3
      b.poly([[x-.135,3.45],[x-.085,3.27],[x,3.21],[x+.085,3.27],[x+.135,3.45]],reach-.04,.05,trim)
    }
    b.face([half,3.56,reach],[1.15*s,4.85,1.15*c],[-1.15*s,4.85,1.15*c],[-half,3.56,reach],
      i%2?teal:tint(teal,.95))
    b.beam([half,3.56,reach],[1.15*s,4.86,1.15*c],.072,.075,0x79b2a1)
    b.beam([0,3.57,reach],[0,4.86,1.15*c],.028,.036,patina)
    b.box(0,4.93,1.13*c,.086,.2,.08,iron)
  })
  b.cyl(0,4.94,0,1.13,1.18,.21,patina,8,0,sector/2)
  b.cyl(0,5.25,0,.16,1.26,.5,teal,8,0,sector/2)
  finial(b,0,5.46,0,.4,iron)
  cross(b,0,5.79,0,.65,iron)
}

// Inferred seasonal planting on the level apron. The scalloped bed ends
// pull back from the southern path fork and the wide gap facing the steps.
function bed(b,blocks,seed,rear){
  const random=rng(seed),radius=rear?7.56:7.13,inside=[],outside=[]
  const main=rear?0xbc6cbe:0xe73457,accent=rear?0xffe6d9:0xffae35
  const width=t=>.42+.54*Math.sin(t*Math.PI)**.55
  const top=([x,z])=>[x,.2,z]
  for(let i=0;i<=12;i++){
    const a=(i/12-.5)*.95,w=width(i/12)
    inside.push(polar(a,radius-w))
    outside.push(polar(a,radius+w))
    if(!i) continue
    b.face(top(inside[i-1]),top(outside[i-1]),top(outside[i]),top(inside[i]),0x547536)
    const t=(i-.5)/12
    for(let j=-1;j<=1;j++){
      const r=radius+j*width(t)*.55+(random()-.5)*.09
      const [x,z]=polar((t-.5)*.95+(random()-.5)*.034,r)
      const shrub=rear&&!j&&i%3===2
      const h=shrub?.52:.19+random()*.085
      const y=.18+h*.68,green=choose(random,LEAF_PALETTE.sapling)
      clump(b,x,y,z,.39,h,.37,green,seed+i*3+j,5,3)
      const colour=j===1?accent:j===-1&&i%3===0?0xfff3cf:main
      blossom(b,x-.1,y+h*.78,z,.177,tint(colour,.89),random()*TAU)
      blossom(b,x+.1,y+h*.87,z+.05,.14,colour,random()*TAU)
      if(shrub) for(let k=0;k<5;k++){
        const [u,v]=polar(k*TAU/5+i,.245)
        clump(b,x+u,y+.22+random()*.12,z+v,.15,.13,.15,k%2?0xd86797:main,seed+i*5+k,5,2)
      }
    }
  }
  // Follow the same outline for the walking solid and the coursed kerb.
  // Only the outside and top are exposed above the planting.
  const loop=[...outside,...inside.reverse()]
  block(b,blocks,loop)
  const lip=loop.map(([x,z],i)=>{
    const r=Math.hypot(x,z)+(i<outside.length?-.125:.125)
    const a=Math.atan2(x,z)
    return polar(Math.max(-.458,Math.min(.458,a)),r)
  })
  for(let i=0;i<loop.length;i++){
    const j=(i+1)%loop.length,[x,z]=loop[i],[u,v]=loop[j],col=i%2?edging:stone
    const a=[x,.238,z],d=[u,.238,v]
    b.face([x,-.12,z],[u,-.12,v],d,a,col,S.granite)
    b.face(a,d,top(lip[j]),top(lip[i]),col,S.granite)
  }
}

function floweringTree(b,blocks,seed,scale,colour){
  const random=rng(seed),wood=LEAF_PALETTE.wood
  const trunk=.2*scale
  stem(b,[0,-.22,0],[0,2.66*scale,0],trunk,.092*scale,wood,8)
  block(b,blocks,Array.from({length:8},(_,i)=>polar(i*sector,trunk)))
  for(let i=0;i<6;i++){
    const a=i*TAU/5+random()*.34
    const [x,z]=polar(a,i===5?0:scale*(1.07+random()*.47))
    const h=(i===5?4.65:3.35+random()*.69)*scale
    const fork=[x*.59,h*.72,z*.59]
    stem(b,[0,(1.7+random()*.72)*scale,0],fork,.096*scale,.069*scale,wood)
    stem(b,fork,[x,h,z],.069*scale,.039*scale,wood)
    clump(b,x,h,z,1.3*scale,1.12*scale,1.23*scale,choose(random,LEAF_PALETTE.greens),seed+i,7,3)
    for(let k=0;k<3;k++){
      const [dx,dz]=polar(a+(k-1)*1.55,.76*scale)
      clump(b,x+dx,h+(.43+random()*.48)*scale,z+dz,.77*scale,.62*scale,.71*scale,
        tint(colour,.83+random()*.24),seed+i*3+k,5,3)
    }
  }
}

// The original park's bent-arm lamps, facing across the approaches.
function lamp(b,blocks){
  b.cyl(0,.01,0,.16,.2,.24,0x454d4d,8)
  b.cyl(0,2.2,0,.055,.085,4.4,0x59524a,8)
  b.beam([0,4.35,0],[0,4.62,.55],.07,.07,0x59524a)
  b.beam([0,4.62,.55],[0,4.66,1.25],.065,.06,0x59524a)
  b.box(0,4.6,1.45,.52,.09,.9,0x3c4343)
  b.box(0,4.54,1.45,.42,.04,.8,0xffe6af,S.lamp)
  block(b,blocks,Array.from({length:8},(_,i)=>polar(i*sector,.2)))
}

export function ponteGarden(site,_source,floor){
  const b=new Batch(),blocks=[]
  b.in(site.x,0,site.z,site.angle,()=>{
    // Sample each outlying prop separately. The ground falls several metres
    // between the level plinth and the young trees in the northern clearing.
    function at(u,v,a,draw){
      const [x,,z]=b.xyz(u,0,v)
      b.in(u,floor(x,z),v,a,draw)
    }
    at(0,0,0,()=>{
      plinth(b,blocks)
      finishPlain(b,S.rust,()=>canopy(b))
      for(const side of both){
        b.in(0,0,0,side*.88,()=>bed(b,blocks,730+side,false))
        b.in(0,0,0,side*2.26,()=>bed(b,blocks,960+side,true))
      }
    })
    // Three original northern saplings and an inferred flowering group
    // behind the beds. Keep the centreline through the clearing open.
    for(const [u,v,seed,size,colour] of [
      [6.22,-22.68,2,1.09,0xf6c7d2],[-4.9,-30.2,3,.89,0xe6aabf],[13.1,-13.71,4,1.15,0xf9e2cb],
      [-6.6,-10,5,1.08,0xed9db8],[-3.4,-13.7,6,.86,0xf8d6d3],[7.35,-9.6,7,1.04,0xdda1c8]
    ]) at(u,v,seed*.79,()=>floweringTree(b,blocks,seed,size,colour))
    for(const [u,v,a] of [[-9.4,.15,-TAU/4],[9.4,.15,TAU/4],[-7.62,9.67,Math.PI+.38]]){
      at(u,v,a,()=>{
        parkBench(b,0,0,0)
        block(b,blocks,[[-.97,-.31],[.97,-.31],[.97,.31],[-.97,.31]])
      })
    }
    for(const [u,v,a] of [[-9.26,4.63,.37],[9.26,5.45,-.34],[-9,-6.46,TAU/4]]){
      at(u,v,a,()=>finishPlain(b,S.rust,()=>lamp(b,blocks)))
    }
  })
  return {positions:b.p,colors:b.c.map(v=>v*.68),masonry:masonry(b,extraStoneColors),indices:b.index,blocks}
}
