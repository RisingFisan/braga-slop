// West of Arco da Porta Nova. See world/gate-furniture.md for the dated
// views and the limits of the inferred layout. Local +Z faces the street.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {clump} from './shrub.mjs'
import {finishPlain,landmarkMesh} from './masonry.mjs'

const sides=[-1,1]
const metal=0x9ca5a3,iron=0x373a3b

function granite(b,low){
  // A continuous weathered foot and a small dressed bevel on the seat.
  const r=.205,t=.193,h=.445
  for(let i=0;i<4;i++) b.in(0,0,0,i*Math.PI/2,()=>{
    b.face([-r,low,r],[r,low,r],[r,h-.012,r],[-r,h-.012,r],
      [0x827d73,0x928e84,0xaaa79f,0xb0aba2])
    b.face([-r,h-.012,r],[r,h-.012,r],[t,h,t],[-t,h,t],0xbdb9b1)
  })
  b.face([-t,h,t],[t,h,t],[t,h,-t],[-t,h,-t],0xb7b4ab)
}

function hydrant(b,low){
  const red=0xbd3930
  b.cyl(0,(low+.05)/2,0,.146,.16,.05-low,0x7d352f,10)
  b.lathe(0,0,0,[[.045,.133],[.09,.12],[.29,.109],[.35,.139],[.56,.139],
    [.59,.15],[.625,.15],[.68,.112],[.70,.052]],red,12)
  b.cyl(0,.718,0,.035,.035,.045,iron,6)
  for(const s of sides) b.tube([[s*.09,.494,0],[s*.158,.494,0],[s*.16,.494,0],[s*.192,.494,0]],
    [.065,.063,.078,.073],red,8)
  b.tube([[0,.414,.086],[0,.387,.17],[0,.38,.175],[0,.37,.211]],[.085,.08,.095,.09],red,10)
  b.tube([[0,.37,.208],[0,.367,.216]],.057,0x622925,10)
}

function hedge(b,low){
  b.box(0,(.59+low)/2,0,1.92,.59-low,.66,iron)
  b.box(0,.591,0,1.81,.018,.56,0x493a2e,S.earth)
  // Leave the slim windbreak frame open so views through it remain clear.
  for(const s of sides) b.box(s*.927,1.00,.293,.034,.84,.034,iron)
  b.box(0,1.424,.293,1.89,.032,.034,iron)
  for(let i=-1;i<=1;i++){
    const x=i*.578
    for(const s of sides){
      b.beam([x,.59,0],[x+s*.15,1.21,.06*i],.035,.035,0x62523a,S.door)
      const seed=331+11*i+3*s
      clump(b,x+s*.128,1.165+.054*s*i,.039*i,.232,.264,.216,s>0?0x4c653a:0x435f32,seed,7,4)
      clump(b,x+s*.124,1.327-.026*i,-.041*s,.217,.138,.212,s>0?0x6a8044:0x5e733a,seed+1,7,4)
      clump(b,x+s*.122,.735,-.088,.215,.157,.192,0x556932,seed+2,6,3)
    }
  }
}

function olive(b,floor){
  const blue=0xa3bdc2,edge=0x8fa9ad
  b.box(0,.491,0,.934,.75,.934,blue)
  b.box(0,.872,0,1.04,.042,1.04,edge)
  b.box(0,.899,0,.89,.02,.89,0x493e32,S.earth)
  for(const s of sides) for(const t of sides){
    const x=s*.465,z=t*.465,low=floor(x,z)-.014
    b.box(x,(.865+low)/2,z,.06,.865-low,.06,edge)
  }
  const bark=0x695742
  finishPlain(b,S.door,()=>b.tube([[0,.89,0],[-.086,1.27,.022],[.036,1.62,0],[.016,2.1,0]],
    [.191,.134,.159,.079],bark,7))
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,x=Math.cos(a)*.493,z=Math.sin(a)*.413
    b.beam([0,1.49+i*.043,0],[x,2.216,z],.085,.085,bark,S.door)
    clump(b,x,2.289+.093*(i%3),z,.465,.328,.476,i%2?0x576a41:0x687d50,481+i,8,4)
  }
  clump(b,0,2.53,0,.565,.369,.588,0x75875b,488,8,4)
}

function chair(b,floor){
  for(const s of sides){
    const x=s*.204
    for(const t of sides) b.beam([x,floor(x,t*.19)-.014,t*.19],[s*.174,.45,t*.128],.032,.036,metal)
    b.beam([s*.174,.428,-.128],[x,.774,-.219],.038,.033,metal)
  }
  b.box(0,.443,0,.43,.042,.382,0x998672,S.woodDeck)
  b.box(0,.741,-.21,.439,.083,.037,metal)
}

function parasol(b,low,floor){
  const w=1.63,d=1.39,cloth=0xe0ded4
  const corners=[[-w,-d],[-w,d],[w,d],[w,-d]]
  const hem=2.302+Math.max(...corners.map(([x,z])=>floor(x,z)))
  const tip=[0,hem+.51,0]
  b.box(0,(.094+low)/2,0,.47,.094-low,.47,0x756b5e)
  b.cyl(0,tip[1]/2,0,.03,.044,tip[1],metal,8)
  b.cyl(0,tip[1]+.021,0,.027,.049,.062,metal,8)
  // Both faces are needed under the cell material's back-face culling.
  for(let i=0;i<4;i++){
    const [x,z]=corners[i],[u,v]=corners[(i+1)%4]
    const a=[x,hem,z],c=[u,hem,v],mid=[(x+u)/2,hem-.057,(z+v)/2]
    b.beam([0,tip[1]-.041,0],[x*.985,hem-.025,z*.985],.028,.028,metal)
    for(const [p,q] of [[a,mid],[mid,c]]){
      b.tri(tip,p,q,cloth)
      b.tri(tip,q,p,tint(cloth,.88))
      const lower=([x,y,z])=>[x,y-.122,z]
      b.face(p,lower(p),lower(q),q,cloth)
      b.face(p,q,lower(q),lower(p),tint(cloth,.91))
    }
  }
}

export function gateFurniture({kind,x,z,angle},grade){
  const b=new Batch(),blocks=[]
  function floor(u,v){
    const [east,base,south]=b.xyz(u,0,v)
    return (typeof grade==='function'?grade(east,south):grade)-base
  }
  // Use one physical footprint per solid. Sink level plinths to the lowest
  // corner and let individual feet meet the grade independently.
  function place(u,w,d,draw,yaw=0){
    b.in(u,floor(u,0),0,yaw,()=>{
      const ring=[]
      let low=0
      for(const s of sides) for(const t of sides){
        const x=s*w/2,z=s*t*d/2
        const [px,,pz]=b.xyz(x,0,z)
        ring.push(px,pz)
        low=Math.min(low,floor(x,z))
      }
      blocks.push({rings:[ring]})
      if(kind==='parasol') draw(b,low-.014,floor)
      else finishPlain(b,kind==='granite'?S.stone:S.rust,()=>draw(b,low-.014,floor))
    })
  }
  b.in(x,0,z,angle,()=>{
    if(kind==='granite') place(0,.41,.41,granite)
    else if(kind==='hydrant') place(0,.39,.45,hydrant)
    else if(kind==='hedge') place(0,1.92,.66,hedge)
    else if(kind==='olive') place(0,1.04,1.04,()=>olive(b,floor))
    else if(kind==='parasol') place(0,.47,.47,parasol)
    else if(kind==='table'){
      place(0,.674,.674,(_,low)=>{
        b.cyl(0,(low+.052)/2,0,.182,.218,.052-low,iron,8)
        b.cyl(0,.385,0,.049,.054,.691,metal,8)
        b.box(0,.741,0,.674,.045,.674,metal)
      })
      for(const s of sides) place(s*.60,.45,.48,()=>chair(b,floor),s*Math.PI/2)
    }else throw Error('Unknown gate furniture '+kind)
  })
  return landmarkMesh(b,blocks,{gain:1})
}
