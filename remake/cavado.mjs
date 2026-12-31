// Inferred exterior adaptations of modern.js, motorsport.js and riverside.js.
// The airfield and circuit share the same infield. The mapped asphalt, river
// and roads remain ground layers, independent of these individual owner cells.
import earcut from 'earcut'
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {rect,mix,TAU} from '../src/core/math.js'
import {herald} from '../src/scenery/architecture.js'
import {PRADO} from '../src/world/sites/prado.js'
import {finishPlain,landmarkMesh,loose,parkBench} from './masonry.mjs'

const both=[-1,1],white=0xf5f2e8,blue=0x354e6e,iron=0x283743,steel=0x919da3,
  glass=0x38596b,red=0xd9342c,granite=0xa79d89,light=0xd3c6ae,green=0x1d463e

// The original kit omits finishes on soffits and end caps. Both are in
// view under the wing, behind the pit shutters and below the stone corbels.
class Exterior extends Batch {
  box(x,y,z,w,h,d,c,tag){
    finishPlain(this,tag??S.plain,()=>super.box(x,y,z,w,h,d,c,tag))
  }
  beam(a,b,w,d,c,tag){
    finishPlain(this,tag??S.plain,()=>super.beam(a,b,w,d,c,tag))
  }
  cyl(x,y,z,rt,rb,h,c,n,tag,...rest){
    finishPlain(this,tag??S.plain,()=>super.cyl(x,y,z,rt,rb,h,c,n,tag,...rest))
  }
}

function plotAt(b,blocks,floor){
  const at=(u,v)=>{
    const [x,,z]=b.xyz(u,0,v)
    return floor(x,z)
  }
  function block(u,v,w,d){
    const [x,,z]=b.xyz(u,0,v)
    blocks.push({rings:[rect(x,z,w,d,Math.atan2(b.sn,b.cs))]})
  }
  function patch(u,v,w,d,color,tag=S.stone,lift=.049,spacing=1.1){
    const n=Math.ceil(w/spacing),m=Math.ceil(d/spacing)
    function p(i,j){
      const x=u+w*(i/n-.5),z=v+d*(j/m-.5)
      return [x,at(x,z)+lift,z]
    }
    for(let i=0;i<n;i++) for(let j=0;j<m;j++)
      b.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),color,tag)
  }
  return {b,at,block,patch}
}

// Keep the faceted terminal and both pit wings, including the curved end.
// Turn each wall outwards and set its shutters down to the local apron.
function building({b,at},site,source){
  const r=source.rings[0],faces=earcut(r),pits=site.part==='pits',tower=site.part==='tower'
  let area=0,low=Infinity,high=-Infinity
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    area+=r[j]*r[i+1]-r[i]*r[j+1]
    const n=Math.ceil(Math.hypot(r[j]-r[i],r[j+1]-r[i+1]))
    for(let k=0;k<=n;k++){
      const y=at(mix(r[j],r[i],k/n),mix(r[j+1],r[i+1],k/n))
      low=Math.min(low,y)
      high=Math.max(high,y)
    }
  }
  const top=high+(tower?6.25:pits?7.53:8.75)
  const vertex=i=>[r[i*2],top,r[i*2+1]]
  for(let i=0;i<faces.length;i+=3)
    b.tri(vertex(faces[i]),vertex(faces[i+2]),vertex(faces[i+1]),0xbcbebd,S.stone)
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    const dx=r[j]-r[i],dz=r[j+1]-r[i+1],width=Math.hypot(dx,dz)
    const a=Math.atan2(dz,dx)+(area<0?Math.PI:0)
    const front=Math.cos(a-site.angle)>.75
    b.in(r[i]+dx/2,0,r[i+1]+dz/2,a,()=>{
      const base=low-.4
      b.panel(0,(top+base)/2,0,width,top-base,tower?0xeadcbb:0xe1dfd7,S.stucco)
      b.box(0,top-.24,.08,width+.07,.52,.33,tower?white:blue,S.rust)
      b.box(0,top+.055,.02,width+.12,.14,.43,steel,S.rust)
      const n=Math.max(1,Math.round(width/(tower?1.63:pits?5.25:3.52))),step=width/n
      for(let k=0;k<n;k++){
        const x=(k+.5)*step-width/2,y=at(x,0),cap=top-(pits?3.9:1.04)
        if(front&&!tower){
          const h=cap-y+.4,c=pits&&k%4===0?blue:steel
          b.box(x,cap-h/2,.055,step-.12,h,.11,iron,S.rust)
          const count=pits?10:4
          for(let j=0;j<count;j++){
            if(pits) b.box(x,cap-(j+.5)*h/count,.131,step-.32,h/count-.022,.061,c,S.rust)
            else b.box(x+((j+.5)/count-.5)*(step-.19),cap-h/2,.14,(step-.19)/count-.025,h,.085,c,S.rust)
          }
          b.box(x,cap+.15,.23,step-.012,.27,.54,pits&&k%5?red:white,S.rust)
          b.box(x,cap-.76,.19,step-.46,.48,.06,glass,S.glass)
        }
        if(!front||tower||pits){
          const h=tower?4.12:pits&&front?2.16:1.12,Y=top-h/2-1.11
          b.box(x,Y,.048,step-.12,h+.18,.115,iron,S.rust)
          b.panel(x,Y,.108,step-.22,h,glass,S.glass)
          b.box(x,Y+.23*h,.137,step-.12,.063,.078,white,S.rust)
          b.box(x,Y-h/2-.09,.147,step-.04,.135,.32,white,S.stone)
          if(step>2.65) b.box(x,Y,.127,.084,h,.068,white,S.rust)
        }
        if(!tower&&!pits&&!front)
          b.box(x-step/2,(top+base)/2,.089,.15,top-base,.21,steel,S.rust)
      }
    })
  }
  b.in(site.x,top,site.z,site.angle,()=>{
    if(tower){
      b.cyl(0,1.08,0,4.14,3.8,2.24,white,8,S.stucco,Math.PI/8)
      b.cyl(0,3.47,0,5.23,4.11,2.63,glass,8,S.glass,Math.PI/8)
      b.cyl(0,4.98,0,5.61,5.69,.55,white,8,S.rust,Math.PI/8)
      for(let i=0;i<8;i++){
        const a=i*TAU/8+Math.PI/8,c=Math.cos(a),s=Math.sin(a)
        b.beam([4.14*c,2.12,4.14*s],[5.29*c,4.8,5.29*s],.17,.17,white,S.rust)
      }
      b.cyl(0,6.99,0,.062,.105,3.63,iron,8,S.rust)
      b.ell(0,8.85,0,.17,.18,.17,red,10,6)
    }else if(pits&&site.building===825158014){
      b.box(12,1.91,0,23.9,3.82,6.45,iron,S.rust)
      for(const s of both) b.in(12,0,0,s===1?0:Math.PI,()=>{
        b.panel(0,2.03,3.24,23.52,2.71,glass,S.glass)
        for(let i=-5;i<=5;i++) b.box(i*2.15,2.04,3.31,.13,3.21,.17,steel,S.rust)
      })
      b.box(12,3.92,0,25.15,.42,8.03,white,S.stone)
    }else if(!pits){
      const width=site.building===507427836?28:37
      for(let i=-1;i<=1;i++){
        b.box(0,.15,i*4.6,width,.3,1.14,steel,S.rust)
        b.box(0,.32,i*4.6,width-.19,.06,1,glass,S.glass)
        for(let x=1;x<width;x+=2) b.box(x-width/2,.35,i*4.6,.083,.09,1.06,white,S.rust)
      }
    }
  })
}

function apron({b,at,block,patch}){
  // Two concrete aprons meet the central taxiway. Preserve its open throat
  // and the line of sight from the hangars across the parked aircraft.
  b.in(0,0,0,-.487,()=>{
    for(const [x,w] of [[-25,33],[37,75]]){
      patch(x,14.95,w,44,0xa0a19d,S.stone,.03,2.1)
      patch(x,-6.5,w-.7,.16,0xeab847,S.stone,.056)
    }
  })
  // The landing struts meet three independently seated wheels.
  for(const [x,z,a,c] of [[-14,12,-.741,0xea5128],[7,-1,.364,0x3872b3],
    [23,-12,-1.027,0x227e68],[49,-20,-.641,0xdda435]]) b.in(x,0,z,a,()=>{
    const h=Math.max(at(-1,.44),at(1,.44),at(0,-1.9))
    function wheel(u,v){
      const y=at(u,v)+.03
      b.beam([u*.48,h+1.12,v],[u,y+.235,v],.096,.09,steel,S.rust)
      b.ell(u,y+.237,v,.127,.25,.268,iron,10,6)
      if(u) b.ell(u,y+.33,v-.036,.17,.18,.42,c,10,6)
    }
    wheel(0,-1.9)
    b.ell(0,h+1.323,.72,.69,.634,3.257,white,16,10)
    // Glazing uses individual flat panes. A continuous ellipsoid changes
    // its projection axis across the short edges of the windscreen.
    const pane=(i,t)=>[.63*t*Math.cos(i*TAU/12),h+2.33-(t-.72)*2.8,
      .05+1.17*t*Math.sin(i*TAU/12)]
    for(let i=0;i<12;i++){
      b.tri(pane(i,1),pane(i,.72),pane(i+1,.72),glass,S.glass)
      b.tri(pane(i,1),pane(i+1,.72),pane(i+1,1),glass,S.glass)
      if(i%2) b.beam(pane(i,1),pane(i,.72),.052,.051,white,S.rust)
    }
    b.ell(0,h+1.416,-1.936,.589,.541,.731,0xe1e0d9,12,8)
    b.ell(0,h+1.384,-2.628,.177,.17,.262,c,10,6)
    b.beam([-.678,h+.537,-2.514],[.678,h+2.242,-2.514],.112,.066,iron,S.rust)
    b.box(0,h+2.348,0,10.64,.15,1.478,white,S.rust)
    b.box(0,h+1.473,3.72,3.86,.107,.923,white,S.rust)
    for(const s of both){
      wheel(1.043*s,.443)
      b.ell(.607*s,h+1.347,0,.099,.149,1.936,c,10,6)
      b.box(5.302*s,h+2.355,0,.404,.193,1.456,c,S.rust)
      b.beam([s*.485,h+1.11,0],[s*3.46,h+2.311,.36],.07,.079,steel,S.rust)
      b.beam([s*.593,h+1.179,-1.14],[s*.38,h+2.321,-.585],.077,.091,white,S.rust)
    }
    b.in(0,h,0,-Math.PI/2,()=>b.poly([[-2.92,1.313],[-3.69,2.903],[-4.303,2.963],[-4.206,1.263]],0,.156,c,S.rust))
    block(0,.71,1.36,6.89)
    block(0,.12,6.72,.87)
    block(0,3.72,3.86,.92)
  })
  b.in(-48,0,-1,-.48,()=>{
    const y=at(0,0)
    block(0,0,.37,.37)
    b.cyl(0,y+3.68,0,.069,.094,7.46,steel,8,S.rust)
    // Open ends and a single drooping, tapered sleeve.
    const p=(j,i)=>{
      const r=.49-j*.041,a=TAU*i/12
      return [.13+j*.39,y+7.41-j*j*.012+r*Math.cos(a),r*Math.sin(a)]
    }
    for(let j=0;j<7;j++) for(let i=0;i<12;i++)
      b.face(p(j,i),p(j,i+1),p(j+1,i+1),p(j+1,i),j%2?white:0xe35227,S.stucco)
    b.beam([0,y+7.38,0],p(0,0),.044,.044,iron,S.rust)
    b.beam([0,y+7.38,0],p(0,6),.044,.044,iron,S.rust)
  })
}

function runway({patch},section){
  const half=Math.hypot(830.4,440)/12
  for(const s of both) patch(0,11.31*s,2*half,.21,white)
  for(let i=0;i<4;i++){
    if(section===0&&!i||section===5&&i===3) continue
    patch((i-1.5)*half/2,0,22,.45,white)
  }
  if(section===0||section===5){
    const s=section===0?-1:1
    patch((half-3)*s,0,.93,22.8,white)
    for(const k of both) for(let j=0;j<4;j++) patch((half-14)*s,k*(2+j*2.35),17,1.31,white)
  }
}

// Each section carries one extra snapshot point at both ends, so the two
// cells derive the same normal at the joint. The asphalt is road 924.
function kerbs({b,at},path){
  function normal(i){
    const dx=path[i+2]-path[i-2],dz=path[i+3]-path[i-1],len=Math.hypot(dx,dz)
    return [-dz/len,dx/len]
  }
  for(let i=2;i<path.length-4;i+=2){
    const [x,z,X,Z]=path.slice(i,i+4),p=normal(i),q=normal(i+2)
    const bend=Math.hypot(p[0]-q[0],p[1]-q[1])>.045
    const n=Math.ceil(Math.hypot(X-x,Z-z)/1.4)
    for(const s of both){
      function point(j,d){
        const t=j/n,u=mix(x,X,t)+s*d*mix(p[0],q[0],t),v=mix(z,Z,t)+s*d*mix(p[1],q[1],t)
        return [u,at(u,v)+.055,v]
      }
      const inner=bend?5.89:6.11,outer=bend?7.43:6.36
      for(let j=0;j<n;j++){
        const a=s>0?j:j+1,k=s>0?j+1:j
        b.face(point(a,inner),point(a,outer),point(k,outer),point(k,inner),
          bend&&(j+i/2)%2?red:white,S.stone)
      }
    }
  }
}

function start({b,at,block,patch}){
  const y=Math.max(at(-8,0),at(8,0))
  patch(13.13,0,13.88,150,0x777e81,S.stone,.033,1.8)
  patch(16.33,0,.15,150,0xf6d172,S.stone,.062)
  for(const s of both){
    const x=8.02*s,h=at(x,0)
    block(x,0,1.09,1.19)
    b.box(x,(h+y+6.6)/2,0,.61,y+6.6-h,.71,iron,S.rust)
    b.box(x,h+.89,0,1.08,2.38,1.18,white,S.stone)
    for(let i=0;i<3;i++) b.box(x,h+.42+i*.604,0,1.1,.29,1.2,red,S.stone)
    b.beam([s*7.92,y+3.57,0],[s*5.71,y+6.23,0],.25,.31,iron,S.rust)
    for(let i=0;i<32;i++) patch((i-15.5)*.392,s*.289,.392,.578,i%2===(s===1?0:1)?white:iron)
    for(let i=0;i<5;i++){
      const d=(i*2+(s===1?0:1))*8.673+8.573
      patch(s*2.675,d,2.54,.12,white)
      for(const k of both) patch(s*2.675+1.23*k,d+.7,.08,1.28,white)
    }
  }
  b.box(0,y+6.73,0,17.716,1.725,1.369,iron,S.rust)
  b.box(0,y+5.33,0,3.28,.904,.567,iron,S.rust)
  // Two steel hangers bite into both the gantry soffit and the light box.
  for(const s of both) b.box(s*1.186,y+5.825,0,.19,.18,.42,steel,S.rust)
  b.box(0,y+7.61,0,18.16,.183,1.518,red,S.rust)
  for(const s of both) b.in(0,y,0,s===1?0:Math.PI,()=>{
    for(let i=-9;i<=9;i++){
      const u=i*.89
      b.beam([u,6.12,.7],[u+.83,7.36,.7],.094,.12,i%3===0?red:steel,S.rust)
    }
    for(let j=-2;j<=2;j++){
      b.box(j*.593,5.36,.31,.49,.59,.19,0x151d27,S.rust)
      b.ell(j*.593,5.36,.406,.188,.19,.076,0xff3f29,12,6)
    }
  })
  // Leave the pit exit open. Sample both ends of each barrier and seat
  // every fence stanchion on the same grade as the concrete below it.
  for(let i=-14;i<14;i++){
    const u=i*5,h=at(10.49,u),k=at(10.49,u+5)
    b.beam([10.49,h+.33,u],[10.49,k+.33,u+5],.36,.99,0xbeb9b0,S.stone)
    b.box(10.49,h+1.34,u,.078,1.78,.082,iron,S.rust)
    for(const lift of [1.12,1.64,2.16]) b.beam([10.49,h+lift,u],[10.49,k+lift,u+5],.044,.044,iron,S.rust)
  }
  b.box(10.49,at(10.49,70)+1.34,70,.078,1.78,.082,iron,S.rust)
  block(10.49,0,.36,140)
}

// Share the same NW–SE diagonal and the same four vertices with the walk.
// In particular the landing crossfall must match both banks, even when the
// centreline is several metres above the river.
function triangle(h00,h01,h11,h10,u,v){
  return h00*(1-Math.max(u,v))+h11*Math.min(u,v)+(u>v?h10*(u-v):h01*(v-u))
}
const end=PRADO.end,half=4.53,kerb=3.31,intervals=96
const station=i=>end*(2*i/intervals-1)
const edges=[-half,-kerb,0,kerb,half]
function bridgeProfile(at){
  const level=at(0,0),crown=level+8.562
  function height(x,z=0){
    const t=Math.abs(x)/end
    const bank=at(x<0?-end:end,z)+.055
    return mix(crown,bank,t*t)
  }
  return {level,height}
}
function deckSurface(at,u,v){
  if(Math.abs(u)>end+1e-6||Math.abs(v)>half) return
  const i=Math.max(0,Math.min(intervals-1,Math.floor((u/end+1)*intervals/2)))
  const x=station(i),X=station(i+1),{height:h}=bridgeProfile(at)
  const k=v< -kerb?0:v<0?1:v<=kerb?2:3,z=edges[k],Z=edges[k+1]
  return triangle(h(x,z),h(x,Z),h(X,Z),h(X,z),(u-x)/(X-x),(v-z)/(Z-z))+(k===0||k===3 ? .085 : 0)
}

function bridge({b,at,block}){
  const {level,height:h}=bridgeProfile(at)
  const spans=[14.4,17.4,19.5,23,23.9,22.4,19.6,17.7,14.4],pier=2.385
  let u=-spans.reduce((a,v)=>a+v)/2
  // Nine unequal elliptical arches. The soffit faces down and the projecting
  // ring of wedge stones is closed along its intrados and outer edge.
  function arch(mid,r,i){
    const rise=h(mid)-level-1.74-(i%3)*.153,spring=level+.29
    const steps=24
    const p=(j,z,trim=0)=>[mid-(r+trim*.63)*Math.cos(j*Math.PI/steps),
      spring+(rise+trim*.53)*Math.sin(j*Math.PI/steps),z]
    for(let j=0;j<steps;j++){
      b.face(p(j,-half),p(j+1,-half),p(j+1,half),p(j,half),0x72695d,S.ashlar)
      for(const s of both){
        const z=half*s,v=z+s*.094,a=s>0?j:j+1,k=s>0?j+1:j
        const A=p(a,z),B=p(k,z)
        b.face(A,B,[B[0],h(B[0],z)-.14,z],[A[0],h(A[0],z)-.14,z],granite,S.ashlar)
        b.face(p(a,v),p(k,v),p(k,v,1),p(a,v,1),tint(light,.84+j%3*.065),S.stone)
        b.face(A,B,p(k,v),p(a,v),granite,S.stone)
        b.face(p(k,z,1),p(a,z,1),p(a,v,1),p(k,v,1),light,S.stone)
      }
    }
  }
  function abutment(x,X){
    for(const s of both){
      const a=s>0?x:X,k=s>0?X:x,z=half*s
      b.face([a,level-2,z],[k,level-2,z],[k,h(k,z)-.13,z],[a,h(a,z)-.13,z],granite,S.ashlar)
    }
  }
  for(let i=0;i<=spans.length;i++){
    const width=spans[i]
    if(width) arch(u+width/2,width/2-pier,i)
    abutment(u-pier,u+pier)
    for(const s of both){
      const z=half*s,F=level+(h(u,z)-level)*.68,w=2*s,tip=z+s*3.27
      const A=[u-w,level-1,z],B=[u+w,level-1,z],C=[u,level-1,tip]
      const D=[u-w,F,z],E=[u+w,F,z],G=[u,F,tip],peak=[u,F+1.25,z]
      b.face(A,C,G,D,granite,S.ashlar)
      b.face(C,B,E,G,granite,S.ashlar)
      b.tri(D,G,peak,granite,S.stone)
      b.tri(G,E,peak,granite,S.stone)
      b.beam(D,G,.21,.23,light,S.stone)
      b.beam(G,E,.21,.23,light,S.stone)
      b.beam(G,peak,.13,.14,light,S.stone)
      const x=u+s*pier
      b.face([x,level-2,-z],[x,level+.29,-z],[x,level+.29,z],[x,level-2,z],granite,S.ashlar)
    }
    u+=width??0
  }
  for(const s of both) for(let j=0;j<9;j++){
    const a=mix(u+pier,end,j/9),k=mix(u+pier,end,(j+1)/9)
    abutment(s>0?a:-k,s>0?k:-a)
  }
  for(let i=0;i<intervals;i++){
    const x=station(i),X=station(i+1)
    for(let k=0;k<4;k++){
      const z=edges[k],Z=edges[k+1],walk=k===0||k===3
      const p=(a,v)=>[a,h(a,v)+(walk?.085:0),v]
      b.face(p(x,z),p(x,Z),p(X,Z),p(X,z),walk?0xc9c0ae:0x99938a,walk?S.slabs:S.calçada)
    }
    for(const s of both){
      const a=s>0?x:X,k=s>0?X:x,z=half*s,v=kerb*s
      b.face([a,h(a,z)-.24,z],[k,h(k,z)-.24,z],[k,h(k,z)+.08,z],[a,h(a,z)+.08,z],light,S.stone)
      b.beam([x,h(x,z)-.18,z],[X,h(X,z)-.18,z],.41,.4,granite,S.stone)
      b.beam([x,h(x,z)+.11,z],[X,h(X,z)+.11,z],.2,.29,light,S.stone)
      b.beam([x,h(x,v)+.031,v],[X,h(X,v)+.031,v],.108,.066,light,S.stone)
      if(s<0&&i>=52&&i<55) continue
      const y=h(x,z),Y=h(X,z),m=(x+X)/2,H=(y+Y)/2
      b.beam([x,y+.19,z],[x,y+1.19,z],.072,.072,green,S.rust)
      for(const d of [.26,1.15]) b.beam([x,y+d,z],[X,Y+d,z],.074,.078,green,S.rust)
      for(const d of [.29,1.115]){
        b.beam([x,y+.7,z],[m,H+d,z],.039,.042,green,S.rust)
        b.beam([m,H+d,z],[X,Y+.7,z],.039,.042,green,S.rust)
      }
    }
  }
  for(const s of both){
    b.box(end,h(end,s*half)+.7,s*half,.072,1,.072,green,S.rust)
    block(0,s*half,2*end,.29)
  }
  // Varandim with carved seats above the upstream cutwater.
  const x=station(53.5),w=station(55)-station(52)
  b.in(x,h(x,-half),-half,0,()=>{
    b.box(0,-.52,-.35,w-.4,1.08,1.17,granite,S.ashlar)
    b.box(0,.1,-.38,w+.04,.35,1.45,light,S.stone)
    b.box(0,.56,-.92,w,.84,.29,granite,S.ashlar)
    b.box(0,1.03,-.92,w+.06,.17,.4,light,S.stone)
    for(const s of both){
      const a=s*w/2
      b.box(a,.67,-.51,.22,.93,1.15,light,S.stone)
      b.box(a,.8,-.94,.43,1.78,.44,granite,S.ashlar)
      b.box(a,1.67,-.94,.54,.19,.56,light,S.stone)
      b.ell(a,1.96,-.94,.24,.25,.24,light,12,8)
      const u=s*1.08
      b.box(u,.51,-.36,1.43,.56,.61,granite,S.ashlar)
      b.box(u,.79,-.36,1.77,.17,.78,light,S.stone)
      b.box(u,1.51,-.78,1.78,1.98,.31,light,S.stone)
      b.box(u,1.21,-.78,1.84,.14,.42,granite,S.stone)
      b.box(u,2.55,-.78,1.9,.18,.43,light,S.stone)
      b.box(u,2.69,-.78,.97,.14,.37,light,S.stone)
      for(const k of both) b.ell(u+k*.73,2.69,-.78,.15,.15,.15,granite,10,6)
      finishPlain(b,S.stone,()=>herald(b,u,1.94,-.59,.63))
    }
    block(0,-.43,w,1.1)
  })
}

// Set the timber walk slightly inland of Caminho Rio Cávado. Its full
// width follows the bank. The approach from the parking lane stays clear.
const shoreStart=-32,planks=200,pitch=.38,near=1.8,far=4.4
const plankX=i=>shoreStart+i*pitch
function boardHeight(at,u,v){
  if(u<shoreStart||u>plankX(planks)||v<near||v>far) return
  const i=Math.min(planks-1,Math.floor((u-shoreStart)/pitch)),x=plankX(i),X=plankX(i+1)
  return .103+triangle(at(x,near),at(x,far),at(X,far),at(X,near),(u-x)/pitch,(v-near)/(far-near))
}
// Adapt the original eight-rib parasol for front-face culling. Both the
// scalloped valance and the stretched fabric are visible from either side.
function sunshade(b,y,color){
  b.cyl(0,y+1.4,0,.033,.046,3,steel,10,S.rust)
  b.cyl(0,y+.045,0,.3,.38,.21,granite,12,S.stone)
  b.ell(0,y+2.94,0,.072,.088,.072,light,8,5)
  for(let i=0;i<8;i++){
    const a=TAU*i/8,d=TAU*(i+1)/8,c=tint(color,i%2?.91:1)
    const pole=[0,y+2.92,0]
    const cloth=(t,k)=>[1.77*k*mix(Math.sin(a),Math.sin(d),t),
      y+2.92-.65*k+.094*Math.sin(Math.PI*k)-.069*Math.sin(Math.PI*t)*k,
      1.77*k*mix(Math.cos(a),Math.cos(d),t)]
    const lower=([x,h,z])=>[x,h-.16,z]
    for(let j=0;j<4;j++){
      const A=cloth(j/4,.55),D=cloth((j+1)/4,.55),P=cloth(j/4,1),Q=cloth((j+1)/4,1)
      b.tri(A,pole,D,c)
      b.tri(D,pole,A,c)
      b.face(P,A,D,Q,c)
      b.face(Q,D,A,P,c)
      b.face(P,Q,lower(Q),lower(P),c)
      b.face(lower(P),lower(Q),Q,P,c)
    }
    b.beam(pole,cloth(0,.55),.024,.024,light,S.rust)
    b.beam(cloth(0,.55),cloth(0,1),.024,.024,light,S.rust)
  }
}
const sandBanks=[[-33,-1],[7,32]]
const sandStart=4.22,sandEnd=10.68,sideRipple=.42,endRipple=.54

// The grass pass uses the same two extents as the draped sand. Include
// the full wavy perimeter and the reach of a splayed blade at the edge.
export function beachCover(site,x,z,margin){
  const dx=x-site.x,dz=z-site.z,c=Math.cos(site.angle),s=Math.sin(site.angle)
  const u=c*dx+s*dz,v=c*dz-s*dx
  return v>=sandStart-margin&&v<=sandEnd+endRipple+margin&&
    sandBanks.some(([left,right])=>u>=left-sideRipple-margin&&u<=right+sideRipple+margin)
}

function shore({b,at,block}){
  for(let i=0;i<planks;i++){
    const x=plankX(i),X=plankX(i+1)
    const p=(u,v)=>[u,at(u,v)+.103,v]
    const corners=[p(x,near),p(x,far),p(X,far),p(X,near)]
    b.face(...corners,tint(0xbe8c60,.88+(i*7%5)*.043),S.woodDeck)
    for(const k of [0,1,2,3]){
      if(k===0&&i!==0||k===2&&i!==planks-1) continue
      const a=corners[k],c=corners[(k+1)%4]
      b.face(c,a,[a[0],a[1]-.23,a[2]],[c[0],c[1]-.23,c[2]],0x89583a,S.woodDeck)
    }
  }
  for(const u of [-28,-17,-5,12,25,40]){
    const y=boardHeight(at,u,4)
    parkBench(b,u,y,4,Math.PI)
    for(const s of both) for(const t of both){
      const x=u+s*.744,z=4+t*.207,H=at(x,z)
      b.box(x,(H+y)/2,z,.135,Math.abs(y-H)+.096,.15,iron,S.rust)
    }
    block(u,4,1.96,.6)
  }

  // Two banks of beach furniture leave the access road, riverside trail
  // and the small building behind the east bank unobstructed.
  for(const [left,right] of sandBanks){
    const p=(x,j)=>{
      const v=mix(sandStart,sandEnd+endRipple*Math.sin(x*.45),j/7)
      const u=x+Math.sin(j*.83+x*.22)*sideRipple
      return [u,at(u,v)+.036,v]
    }
    for(let i=left;i<right;i++) for(let j=0;j<7;j++)
      b.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),0xe5cc9d,loose.sand)
  }
  const colors=[0xf1c344,0xe1633d,0x448ba5,0xeeb876,0x216c80]
  for(const [i,x] of [-30,-24,-18,-12,-6,10,16,22,28].entries()){
    b.in(x,0,7.44+.57*Math.sin(i*2),.2*Math.sin(i*7),()=>{
      const y=at(0,0)+.036
      sunshade(b,y,colors[(i*3)%5])
      block(0,0,.74,.74)
      for(const s of both){
        const u=.948*s,Y=at(u,0)+.32
        b.box(u,Y,-.41,.74,.1,1.61,white,S.woodDeck)
        b.beam([u,Y,.37],[u,Y+.52,1.09],.74,.106,i%2?0x4c936c:0xe1864d,S.woodDeck)
        for(const v of [-.93,.11]){
          const base=at(u,v)-.045
          b.box(u,(Y+base)/2,v,.71,Y-base,.09,0x905837,S.woodDeck)
        }
        block(u,-.055,.74,2.31)
      }
    })
  }
  for(const [x,v,a,c] of [[-8,-18,1.12,0xe95437],[7,-21,.61,0xf0b133]]){
    b.in(x,at(x,v),v,a,()=>{
      b.ell(0,.048,0,.487,.201,2.429,c,16,8)
      b.ell(0,.24,.241,.338,.076,.679,iron,12,6)
      b.beam([-1.183,.384,.243],[1.157,.266,-.058],.042,.059,0xe7d2af,S.woodDeck)
      for(const s of both) b.ell(s*1.149,.314,.11-s*.173,.267,.07,.131,0x75b4b1,10,6)
      block(0,0,.92,4.52)
    })
  }
}

export function cavadoFloor(site,x,z,floor){
  if(site.part!=='bridge'&&site.part!=='shore') return
  const dx=x-site.x,dz=z-site.z,c=Math.cos(site.angle),s=Math.sin(site.angle)
  const u=c*dx+s*dz,v=c*dz-s*dx
  const at=(a,k)=>floor(site.x+a*c-k*s,site.z+a*s+k*c)
  return site.part==='bridge'?deckSurface(at,u,v):boardHeight(at,u,v)
}

export function cavado(site,source,floor){
  const b=new Exterior(),blocks=[],plot=plotAt(b,blocks,floor)
  if(site.building){
    blocks.push({rings:source.rings})
    building(plot,site,source)
  }else if(site.part==='kerbs') kerbs(plot,site.path)
  else b.in(site.x,0,site.z,site.angle,()=>{
    switch(site.part){
      case 'apron': apron(plot); break
      case 'runway': runway(plot,site.section); break
      case 'start': start(plot); break
      case 'shore': shore(plot); break
      case 'bridge': bridge(plot); break
      default: throw Error('Unknown Cávado site '+site.part)
    }
  })
  return landmarkMesh(b,blocks)
}
