import {masonry} from './masonry.mjs'
// Way 167193932. Adapt the three-storey treatment in
// src/landmarks/brasileira.js to the mapped outline and an open gallery.
// Local +Z faces Rua do Castelo. See world/castelo.md for the two returns.
import {Batch} from '../src/render/geometry.js'

const cream=0xf5ebca,stone=0xb6ab9c,trim=0xcfc2ad,base=0x93887e,shade=0x786e64
const iron=0x283936,wood=0x753e33,glass=0x445462,slate=0x50494a
const spring=3.26,ceiling=4.91,eaves=11.36
const front=-4.32,corner=2.99
const south=[4.87,-2.38,3.84],north=[-58.66,-2.47,3.62]

function block(b,blocks,plan){
  const ring=[]
  for(const [u,v] of plan){
    const [x,,z]=b.xyz(u,0,v)
    ring.push(x,z)
  }
  blocks.push({rings:[ring]})
}

// Use the full plinth for walking clearance, including the broad corners
// where the straight rows of piers meet the round ends.
function pier(b,blocks,w=1.02,d=1.04,quoin=false){
  block(b,blocks,[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]])
  b.box(0,.026,0,w,.988,d,base)
  b.box(0,.678,0,w-.048,.316,d-.048,stone)
  b.box(0,.888,0,w-.024,.104,d-.024,trim)
  if(quoin){
    b.box(0,2.904,0,w-.17,4.01,d-.17,shade)
    for(let i=0;i<8;i++) b.box(0,1.158+i*.5,0,w-.09,.461,d-.09,stone)
  }else{
    b.box(0,2.01,0,w-.277,2.18,d-.23,stone)
    b.box(0,3.087,0,w-.155,.09,d-.136,base)
    b.box(0,3.161,0,w-.085,.076,d-.067,trim)
    b.box(0,3.239,0,w,.092,d,stone)
  }
}

// Develop the arch in a plane, then wrap its faces and soffit on the same
// radius as the balcony. The remake renders only front-facing triangles.
function arch(b,width,r=0){
  const half=width/2,rx=half-.398,ry=Math.min(rx,1.337)
  function point(u,h,v){
    return r?[(r+v)*Math.sin(u/r),h,(r+v)*Math.cos(u/r)]:[u,h,v]
  }
  let last
  for(let i=-1;i<=15;i++){
    const end=i===-1||i===15
    const a=Math.max(0,Math.min(i,14))*Math.PI/14,c=-Math.cos(a),s=Math.sin(a)
    const x=end?half*c:rx*c,t=end?half*c:(rx+.164)*c
    const side=v=>[point(x,spring+ry*s,v),point(t,spring+(ry+.164)*s,v),point(t,ceiling,v)]
    const faces=[side(.017),side(-.785)]
    if(last){
      for(let j=0;j<2;j++){
        const [p,q]=j?[faces[j],last[j]]:[last[j],faces[j]]
        if(i>0&&!end) b.face(p[0],q[0],q[1],p[1],i===7||i===8?trim:stone)
        b.face(p[1],q[1],q[2],p[2],cream)
      }
      b.face(last[0][0],last[1][0],faces[1][0],faces[0][0],base)
    }
    last=faces
  }
}

function window(b,bottom,w,h,balcony=false){
  const y=bottom+h/2
  b.panel(0,y,.014,w+.32,h+.29,stone)
  b.panel(0,y,.032,w+.094,h+.115,wood)
  b.panel(0,y,.044,w-.06,h-.06,glass)
  b.panel(0,y,.056,.053,h,wood)
  for(const f of balcony?[.25,.5,.75]:[.34,.68])
    b.panel(0,bottom+h*f,.059,w,f===.75?.073:.038,wood)
  b.box(0,bottom-.062,.06,w+.434,.115,.208,base)
  if(balcony){
    b.box(0,bottom+h+.182,.071,w+.47,.151,.239,stone)
    b.box(0,bottom+h+.287,.117,w+.625,.074,.336,trim)
  }
}

function upper(b){
  window(b,5.045,1.398,2.823,true)
  window(b,8.898,1.398,1.903)
}

function barredWindow(b){
  b.panel(0,2.495,.026,1.55,2.127,wood)
  b.disc(0,3.558,.026,.775,wood,10,.254,0,Math.PI)
  b.panel(0,2.51,.045,1.37,2.001,0x353639)
  b.disc(0,3.51,.045,.686,0x353639,10,.218,0,Math.PI)
  b.box(0,1.404,.075,1.837,.137,.296,base)
  for(let i=-3;i<=3;i++) b.panel(i*.19,2.55,.095,.028,2.08,iron)
  for(const h of [1.73,2.385,3.04,3.47]) b.panel(0,h,.114,1.419,.046,iron)
}

// On the keep side the three iron gates are shut. Their fanlights and the
// neighbouring panelled doors sit against the solid rear of the gallery.
function courtArch(b,kind){
  const gate=0x345754,paint=0x426963
  const h=3.294,r=kind==='paired'?.949:1.298
  b.disc(0,h,.027,r+.203,stone,14,r+.203,0,Math.PI)
  b.disc(0,h,.046,r,0x26373e,14,r,0,Math.PI)
  b.panel(0,1.754,.046,2*r,3.08,0x26373e)
  for(const s of [-1,1]){
    b.panel(s*(r+.099),1.754,.027,.206,3.08,stone)
    b.box(s*(r+.099),h-.059,.057,.375,.138,.117,base)
  }
  if(kind==='paired'){
    b.panel(0,h-.441,.068,.186,2.746,stone)
    b.panel(0,.881,.061,2*r,1.225,stone)
    for(let i=0;i<5;i++) b.panel(0,1.61+i*.38,.073,2*r,.04,iron)
    return
  }
  for(let i=1;i<8;i++){
    const a=i*Math.PI/8,x=Math.cos(a),y=Math.sin(a)
    b.beam([.287*x,h+.287*y,.066],[r*x,h+r*y,.066],.039,.039,paint)
  }
  b.arc(0,h,.069,.282,.043,.039,paint,10)
  b.panel(0,h,.072,2*r,.074,paint)
  if(kind==='infill'){
    b.panel(0,1.447,.066,2*r,2.403,base)
    for(let i=-1;i<=1;i++) b.panel(i*.838,2.176,.078,.711,.556,iron)
    return
  }
  const top=kind==='gate'?1.06:h-.041
  b.panel(0,(top+.215)/2,.064,2*r,top-.215,gate)
  const bars=kind==='gate'?6:1
  for(let i=-bars;i<=bars;i++) b.panel(i*r/(bars+1),1.763,.085,.039,3.015,paint)
  for(let i=0;i<(kind==='gate'?2:6);i++) b.panel(0,.645+i*.437,.089,2*r,.044,paint)
}

function courtBay(b,j,pitch){
  if(j===5||j===14) courtArch(b,'paired')
  else if(j===4||j===6) courtArch(b,'door')
  else if(j===13||j===15) courtArch(b,'infill')
  else if(j>=8&&j<=10) courtArch(b,'gate')
  else if(j===7) window(b,1.322,1.64,2.755)
  else barredWindow(b)
  if(j>=7&&j<=11){
    window(b,5.045,1.398,2.823,true)
    b.box(0,4.946,.213,pitch,.183,.605,base)
    if(j===7||j===11) railEnd(b,j===7?-pitch/2:pitch/2,.477,0)
    for(const y of [5.119,5.897]) b.box(0,y,.477,pitch,.046,.048,iron)
    for(let i=0;i<16;i++) b.panel((i/16-.5)*pitch,5.5,.477,.026,.81,iron)
  }else window(b,5.698,1.128,2.049)
  window(b,8.937,1.128,1.805)
}

function lantern(b){
  b.cyl(0,4.61,0,.016,.016,.64,iron,6)
  b.cyl(0,4.243,0,.061,.215,.132,iron,6)
  b.cyl(0,4.001,0,.182,.123,.36,0xb09264,6)
  b.cyl(0,3.8,0,.151,.044,.094,iron,6)
  for(let i=0;i<6;i++) b.in(0,0,0,i*Math.PI/3,()=>{
    b.beam([.187,4.191,0],[.124,3.808,0],.021,.021,iron)
  })
}

// Narrow iron scrolls against the pale plaster are visible from both
// approaches. Each short straight section is tangent to the rounded rail.
function rail(b,width){
  for(const y of [5.13,5.823,5.903]) b.box(0,y,0,width+.014,.04,.044,iron)
  b.box(-width/2,5.478,0,.041,.841,.052,iron)
  for(const s of [-1,1]){
    // Thin scrollwork faces the street. Keep the handrail and posts solid.
    const scroll=[[0,.812],[.21,.751],[.369,.626],[.416,.488],[.38,.327],
      [.286,.242],[.177,.267],[.122,.347],[.132,.455],[.209,.509],[.273,.462],[.255,.393]]
    let last
    for(let i=0;i<scroll.length;i++){
      const [x,y]=scroll[i],[a,h]=scroll[i-1]??scroll[i],[c,k]=scroll[i+1]??scroll[i]
      const dx=s*width*(c-a),dy=k-h,f=.014/Math.hypot(dx,dy)
      const p=[s*width*x-dy*f,5+y+dx*f,0],q=[s*width*x+dy*f,5+y-dx*f,0]
      if(last) b.face(last[0],last[1],q,p,iron)
      last=[p,q]
    }
  }
}

function railEnd(b,x,z,angle){
  b.in(x,0,z,angle,()=>{
    b.box(0,5.473,0,.052,.864,.052,iron)
    for(const y of [5.13,5.823,5.903]) b.box(0,y,-.348,.046,.043,.697,iron)
  })
}

function gallery(b,blocks,a,d,count){
  const dx=d[0]-a[0],dz=d[1]-a[1],length=Math.hypot(dx,dz),pitch=length/count
  b.in(a[0],0,a[1],Math.atan2(dz,dx),()=>{
    for(let i=0;i<=count;i++) b.in(i*pitch,0,-.384,0,()=>{
      pier(b,blocks)
      b.box(0,4.825,.539,.199,.274,.913,base)
      b.beam([0,4.534,.325],[0,4.808,.896],.158,.183,stone)
      if(i<count) b.box(0,4.795,-1.972,.217,.254,3.619,trim)
    })
    for(let i=0;i<count;i++) b.in((i+.5)*pitch,0,0,0,()=>{
      arch(b,pitch)
      upper(b)
      if(i%4===1) b.in(0,0,-2.312,0,()=>lantern(b))
      for(let j=-1;j<=1;j++) b.in(j*pitch/3,0,.676,0,()=>rail(b,pitch/3))
    })
    const mid=length/2
    for(const u of [0,length]) railEnd(b,u,.676,0)
    b.box(mid,4.966,.288,length+.54,.202,.925,base)
    b.box(mid,5.048,.288,length+.567,.075,.993,stone)
    b.box(mid,8.545,.043,length+.82,.119,.191,stone)
    b.box(mid,11.115,.039,length+.834,.193,.227,base)
    b.box(mid,11.278,.121,length+.914,.141,.468,trim)
  })
}

function turret(b,blocks,[u,v,r],angle,finial){
  b.in(u,0,v,angle,()=>{
    // Three arched openings below a continuous curved balcony. The piers
    // stand under the springers, leaving the full centre of the turn open.
    for(let i=-1;i<=1;i++) b.in(0,0,0,i*Math.PI/3,()=>{
      arch(b,r*Math.PI/3,r)
      b.in(0,0,r,0,()=>upper(b))
    })
    for(let i=0;i<4;i++) b.in(0,0,0,(i-1.5)*Math.PI/3,()=>{
      b.in(0,0,r-.384,0,()=>pier(b,blocks))
    })
    lantern(b)
    b.cyl(0,8.076,0,r,r,6.374,cream,40)
    b.cyl(0,8.565,0,r+.107,r+.069,.136,stone,40)
    b.cyl(0,4.938,0,r+.673,r+.564,.227,base,40)
    b.cyl(0,4.835,0,r-.754,r-.754,.061,cream,40)
    b.cyl(0,5.057,0,r+.722,r+.722,.071,stone,40)
    for(let i=0;i<12;i++) b.in(0,0,0,(i-5.5)*Math.PI/12,()=>{
      b.in(0,0,r+.631,0,()=>rail(b,2*(r+.631)*Math.tan(Math.PI/24)))
    })
    for(const s of [-1,1]) railEnd(b,s*(r+.631)/Math.cos(Math.PI/24),0,-s*Math.PI/2)
    b.cyl(0,11.177,0,r+.209,r+.087,.249,base,40)
    b.cyl(0,11.365,0,r+.368,r+.368,.162,trim,40)
    for(let i=0;i<32;i++) b.in(0,0,0,i*Math.PI/16,()=>{
      b.box(0,11.178,r+.201,.158,.225,.21,stone)
    })
    b.cyl(0,12.076,0,r-.325,r-.325,1.323,cream,32)
    for(let i=0;i<6;i++) b.in(0,0,0,(i+.5)*Math.PI/3,()=>{
      b.box(0,12.071,r-.332,.682,1.34,.319,stone)
      b.box(0,12.558,r-.332,.814,.142,.402,trim)
    })
    b.cyl(0,12.751,0,r-.129,r-.14,.139,base,32)
    b.cyl(0,13.231,0,.23,r-.025,.847,slate,40)
    if(finial) b.lathe(0,13.64,0,[[0,.219],[.125,.14],[.25,.165],[.56,.027]],shade,8)
  })
}

// The back wall is oblique to the street, and the two ends are different
// widths. Use a tapered volume instead of a bounding rectangle over the lane.
function shell(b,plan,low,high,color){
  const row=h=>plan.map(([x,z])=>[x,h,z])
  const bottom=row(low),top=row(high)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face(bottom[i],bottom[j],top[j],top[i],color)
  }
  b.face(...bottom.reverse(),cream)
  b.face(...top,color)
}

// Shallow granite treads follow the rise towards the Largo. Approximate
// the local grade at the ends and crest so the walk surface stays within
// one low step of the existing continuous terrain under the colonnade.
function apron(b){
  const [u,v,r]=south
  function point(x,z,h){
    const level=x<-44?(x+44)*.0085:x<-28?(x+44)*.00375:Math.min(.06,-x*.005)
    return [x,level-z*.0215+h,z]
  }
  function rim(offset,h){
    const row=[-55.8,-44,-28,-12].map(x=>point(x,offset,h))
    // Intersect each concentric tread with the two straight runs.
    const radius=r+offset,a=Math.acos((offset-v)/radius)
    for(let i=0;i<=20;i++){
      const t=Math.PI/2+a-(Math.PI/2+2*a)*i/20
      row.push(point(u+radius*Math.cos(t),v+radius*Math.sin(t),h))
    }
    row.push(point(6.817+offset,-18.39,h))
    return row
  }
  const inner=[-55.8,-44,-28,-12,corner].map(x=>point(x,front,.109))
  const turn=inner.at(-1)
  for(let i=0;i<20;i++) inner.push(turn)
  inner.push(point(corner,-18.39,.109))
  let back=inner
  for(const [offset,height,lower] of [[.217,.109,.067],[1.268,.067,.028],[1.657,.028,-.26]]){
    const top=rim(offset,height),foot=rim(offset,lower)
    for(let i=1;i<top.length;i++){
      if(back[i]===back[i-1]) b.tri(top[i-1],top[i],back[i],stone)
      else b.face(top[i-1],top[i],back[i],back[i-1],stone)
      b.face(foot[i-1],foot[i],top[i],top[i-1],base)
    }
    for(const i of [0,top.length-1]){
      const [a,d]=i?[top[i],back[i]]:[back[i],top[i]]
      b.face([a[0],-.45,a[2]],[d[0],-.45,d[2]],d,a,base)
    }
    back=foot
  }
}

function building(b,blocks){
  const core=[[-57.29,front],[corner,front],[corner,-18.714],[-57.29,-17.36]]
  block(b,blocks,core)
  shell(b,core,-.58,ceiling,cream)
  const plan=[[-61.66,0],[7.49,0],[6.795,-18.80],[-61.36,-17.267]]
  shell(b,plan,ceiling,eaves,cream)
  for(const [i,count] of [17,3,18,3].entries()){
    const [x,z]=core[i],[dx,dz]=core[(i+1)%4],width=Math.hypot(dx-x,dz-z)
    b.in(x,0,z,Math.atan2(dz-z,dx-x),()=>{
      b.panel(width/2,.488,.009,width,.79,base)
      b.panel(width/2,1.118,.009,width,.479,0xbc8e71)
      for(let j=0;j<count;j++) b.in((j+.5)*width/count,0,0,0,()=>{
        if(i===2) courtBay(b,j,width/count)
        else barredWindow(b)
      })
    })
  }
  const [a,d,e,f]=plan.map(([x,z])=>[x,eaves,z])
  const left=[-55.4,eaves+2,-8.714],right=[.71,eaves+2,-9.285]
  b.face(a,d,right,left,0xb06249)
  b.tri(d,e,right,0x9e5441)
  b.face(e,f,left,right,0xb5664a)
  b.tri(f,a,left,0x9e5441)
}

export function castelo({x,z,angle},y){
  const b=new Batch(),blocks=[]
  b.in(x,y,z,angle,()=>{
    building(b,blocks)
    apron(b)
    gallery(b,blocks,[-55.2,0],[1.08,0],17)
    gallery(b,blocks,[7.256,-6.174],[6.812,-18.362],3)
    gallery(b,blocks,[-61.368,-16.823],[-61.553,-6.16],3)
    turret(b,blocks,south,-Math.PI/4,true)
    turret(b,blocks,north,Math.PI/4,false)
    for(const [u,v,a] of [[1.789,-.286,0],[-55.841,-.281,0],
      [7.016,-5.459,-Math.PI/2],[-61.091,-5.347,Math.PI/2]]){
      b.in(u,0,v,a,()=>{
        pier(b,blocks,1.187,1.193,true)
        b.box(0,8.108,.298,.878,6.396,.262,shade)
        for(let i=0;i<13;i++) b.box(0,5.176+i*.49,.298,.913,.458,.326,stone)
        b.cyl(-.357,5.651,.514,.052,.052,11.384,iron,8)
      })
    }
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks}
}
