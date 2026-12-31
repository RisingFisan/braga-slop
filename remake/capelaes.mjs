// Casa dos Capelães. The Confraria describes a terrace, pergola and arched
// loggia facing the Elevador. Bay spacing, finishes and accessible edges
// are inferred. Keep the uphill edge flush with the chapel court.
// https://bomjesus.pt/wp-content/uploads/2025/10/Jornal-Bom-Jesus-Outubro-25-1.pdf#page=10
import {S} from '../src/render/surfaces.js'
import {finishPlain,parkBench} from './masonry.mjs'
import {barrier,post,coping,granite,wall,white} from './sanctuaryStone.mjs'
import {clump} from './shrub.mjs'

const wood=0x594532,frame=0x395147,glass=0x324855,dark=0x47483e

function casement(b,x,y,z,w,h){
  b.box(x,y,z,w+.26,h+.32,.105,granite,S.stone)
  b.box(x,y,z+.055,w+.062,h+.086,.103,frame,S.door)
  b.panel(x,y,z+.116,w-.09,h-.08,glass,S.glass)
  b.box(x,y,z+.13,.054,h,.051,0xeee7d8,S.door)
  b.box(x,y+.164,z+.132,w,.056,.055,0xeee7d8,S.woodDeck)
  b.box(x,y-h/2-.121,z+.07,w+.442,.137,.29,coping,S.stone)
}

// Two faces share each arch spring. The intrados goes all the way back
// to the walk so a low view from the car can't see through the roof.
function arch(b,x,span){
  const spring=-2.039,r=span/2-.232,depth=1.285
  const p=(a,k,z)=>[x+Math.cos(a)*k,spring+Math.sin(a)*k,z]
  const atTop=([x,,z])=>[x,-.227,z]
  b.box(x,-2.059,-depth,span,3.966,.19,0xe6d9bf,S.stucco)
  casement(b,x,-2.125,-depth+.131,1.091,1.988)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/12,t=(i+1)*Math.PI/12
    const l=p(t,r,.04),q=p(a,r,.04),L=p(t,r+.191,.04),Q=p(a,r+.191,.04)
    b.face(l,q,Q,L,i%2?granite:coping,S.stone)
    b.face(L,Q,atTop(Q),atTop(L),white,S.stucco)
    b.face(q,l,p(t,r,-depth),p(a,r,-depth),wall,S.stone)
  }
  // An iron balustrade inside the arch, with granite sill and timber top.
  b.box(x,-3.846,-.36,2*r,.285,.87,wall,S.granite)
  b.box(x,-2.869,-.167,2*r,.097,.117,wood,S.woodDeck)
  for(let i=-4;i<=4;i++) b.box(x+i*r*.21,-3.296,-.167,.044,.86,.044,frame,S.rust)
}

function arcade(b,width,n){
  const pitch=width/n
  b.box(0,-4.032,-.594,width,.263,1.557,coping,S.stone)
  b.box(0,-.17,-.55,width,.31,1.458,wall,S.granite)
  b.box(0,-6.244,-.291,width,4.27,.538,white,S.stucco)
  for(let i=0;i<=n;i++){
    const x=-width*.5+pitch*i
    b.box(x,-2.072,-.586,.464,3.971,1.253,granite,S.ashlar)
    b.box(x,-2.062,-.026,.552,.182,.337,coping,S.stone)
    b.box(x,-3.781,-.033,.535,.331,.35,wall,S.granite)
    if(i===n) continue
    arch(b,x+pitch/2,pitch)
    casement(b,x+pitch/2,-6.08,.015,1.014,1.631)
  }
}

function parapet(b,blocks,width,count){
  b.box(0,.348,0,width,.807,.307,white,S.stucco)
  b.box(0,.807,0,width,.13,.416,coping,S.stone)
  barrier(b,blocks,0,0,width,.404)
  for(let j=0;j<count;j++){
    const x=width*(j/count-.5)
    post(b,x,0,0,.958,false)
    barrier(b,blocks,x,0,.619,.619)
  }
}

function pergola(b,blocks){
  const length=11.46
  for(const z of [-1.22,1.22]){
    for(let i=-2;i<=2;i++){
      const x=i*length/4
      b.box(x,.278,z,.44,.556,.44,granite,S.ashlar)
      b.box(x,1.593,z,.246,2.14,.246,coping,S.stone)
      b.box(x,2.668,z,.396,.177,.396,granite,S.stone)
      barrier(b,blocks,x,z,.458,.458)
    }
    b.box(0,2.857,z,length+.82,.218,.204,frame,S.woodDeck)
  }
  for(let i=-11;i<=11;i++) b.box(i*.536,3.025,0,.122,.157,3.328,wood,S.woodDeck)
  for(const x of [-3.631,3.631]){
    parkBench(b,x,0,-.168)
    barrier(b,blocks,x,-.168,1.92,.687)
  }
}

export function capelaes(b,blocks,ring,top){
  const points=Array.from({length:ring.length/2},(_,i)=>ring.slice(i*2,i*2+2))
  finishPlain(b,S.stone,()=>{
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i],[u,v]=points[(i+1)%points.length]
      const w=Math.hypot(u-x,v-z)
      b.tri([-46,top,48],[u,top,v],[x,top,z],0xe3d6c1,S.slabs)
      b.in((x+u)/2,top,(v+z)/2,Math.atan2(z-v,x-u),()=>{
        // Only the rail-side and city elevations fall clear of the bank.
        if(i>=4){
          b.box(0,-13.534,-.47,w+.25,10.48,.93,wall,S.ashlar)
          b.box(0,-8.351,0,w+.22,.271,.289,granite,S.stone)
          if(i<7) arcade(b,w,3)
          else{
            b.box(0,-4.229,-.464,w,8.448,.932,0xefe9d4,S.stucco)
            const pitch=w/10
            for(let j=0;j<10;j++) for(const y of [-2.235,-6.05])
              casement(b,(j-4.5)*pitch,y,.034,1.207,1.941)
            b.box(0,-4.144,.137,w,.193,.232,coping,S.stone)
          }
          parapet(b,blocks,w,Math.ceil(w/4.5))
        }else if(i===3){
          const d=49.8-39.57
          b.in((d-w)/2,0,0,0,()=>parapet(b,blocks,d,3))
          b.box(0,-4.392,-.21,w,8.784,.404,wall,S.ashlar)
        }else if(i<2){
          b.box(0,-8.4,-.17,w,16.79,.398,wall,S.ashlar)
          parapet(b,blocks,w,2)
        }
        if(i!==2){
          b.box(0,-.081,0,w+.162,.199,.466,coping,S.stone)
          if(i!==3||w<12) b.box(-w/2,-4.428,0,.487,8.855,.467,granite,S.ashlar)
        }
      })
    }
    // The pergola follows the south-west wall and opens onto the view.
    b.in(-49.8,top,55.94,Math.atan2(24.98,20.93),()=>pergola(b,blocks))
    for(const [x,z] of [[-54.28,41.51],[-39.46,54.15],[-40.23,63.4],[-57.93,45.936]]){
      b.box(x,top+.276,z,1.43,.551,1.43,granite,S.ashlar)
      b.box(x,top+.538,z,1.525,.134,1.525,coping,S.stone)
      b.box(x,top+.606,z,1.315,.026,1.315,dark,S.earth)
      clump(b,x,top+1.452,z,.82,1.109,.85,0x506829,Math.round(z*435),10,6)
      barrier(b,blocks,x,z,1.52,1.52)
    }
  })
}
