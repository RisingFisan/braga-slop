// Inferred exteriors adapted from the original Forum, central,
// shopping, Nova, Minho Center and enterprise builders. The site frame
// faces the main approach. Snapshot rings and collision stay in world space.
import city from './world/manifest.json' with {type:'json'}
import {gallery,portal} from './mallGeometry.mjs'
import {northExit,northExitFrontage} from './bragaNorthExit.mjs'
import {bragaEntry} from './bragaCourt.mjs'
import {novaLights,novaFrontage} from './novaCourt.mjs'
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {frame,inside,rect,rng,TAU} from '../src/core/math.js'
import {curtain,frontage,horizontal,roofServices} from '../src/scenery/modernkit.js'
import {clearPane,finishPlain,landmarkMesh} from './masonry.mjs'

const white=0xfaf8f1,ash=0xd4d3cb,steel=0x535f64,silver=0xacb4b6,ink=0x252c34,glass=0x486778
const both=[-1,1]

// Batch leaves box undersides and cylinder caps plain. Assign the finish
// per component so a glazed screen can still have separate metal fittings.
class Exterior extends Batch {
  constructor(floor){
    super()
    this.floor=floor
    this.blocks=[]
  }
  box(x,y,z,w,h,d,c,tag=S.rust){
    finishPlain(this,tag,()=>super.box(x,y,z,w,h,d,c,tag))
  }
  cyl(x,y,z,rt,rb,h,c,n=16,tag=S.rust){
    finishPlain(this,tag,()=>super.cyl(x,y,z,rt,rb,h,c,n,tag))
  }
  beam(a,d,w,h,c,tag=S.rust){
    finishPlain(this,tag,()=>super.beam(a,d,w,h,c,tag))
  }
  ground(u,v){
    const [x,y,z]=this.xyz(u,0,v)
    return this.floor(x,z)-y
  }
  block(u,v,w,d){
    const [x,,z]=this.xyz(u,0,v)
    this.blocks.push({rings:[rect(x,z,w,d,Math.atan2(this.sn,this.cs))]})
  }
  post(x,z,radius,count){
    const ring=[]
    for(let i=0;i<count;i++){
      const a=i*TAU/count,[u,,v]=this.xyz(x+radius*Math.cos(a),0,z+radius*Math.sin(a))
      ring.push(u,v)
    }
    this.blocks.push({rings:[ring]})
  }
  screen(x,y,z,width,height,cols,rows=1,color=glass){
    finishPlain(this,S.rust,()=>curtain(this,x,y,z,width,height,cols,rows,steel,color))
  }
}

// The source horizontal helper faces downwards in XZ. Reverse the roof
// triangles, retaining its original triangulation through re-entrant edges.
function deck(b,rings,y,color,down=false){
  const first=b.index.length
  horizontal(b,rings,y,color,S.stone)
  if(!down) for(let j=first;j<b.index.length;j+=3){
    const k=b.index[j]
    b.index[j]=b.index[j+2]
    b.index[j+2]=k
  }
}

function shell(b,rings,y,h,color,tag,detail,roof=0xb3b4ad){
  if(!b.plan) b.blocks.push({rings})
  if(b.plan?.id!=='nova') deck(b,rings,y+h,roof)
  frontage(b,rings,y,(w,i)=>{
    // A long wall can cross several cuts in the hillside. Extend the whole
    // wall below the lowest sample, keeping roof and parapet horizontal.
    let low=Infinity,high=-Infinity
    const n=Math.ceil(w)
    for(let k=0;k<=n;k++){
      const g=b.ground(w*(k/n-.5),0)
      low=Math.min(low,g)
      high=Math.max(high,g)
    }
    low-=.65
    const door=b.openings?.get(i)
    if(door){
      portal(b,w,door,low,h,color,tag)
    }else if(!b.skip?.includes(i)) b.panel(0,(h+low)/2,0,w,h-low,color,tag)
    b.box(0,h,.01,w+.06,.2,.26,ash,S.stone)
    detail(w,i,low,high)
  })
}

// Closed sliding pairs. Fit each threshold across its own width, including
// the returns. The granite apron ends flush with the collision footprint.
function doors(b,x,z,width,h=2.92){
  const edge=z+.27
  let bottom=Infinity,sill=-Infinity
  for(let i=-4;i<=4;i++) for(const v of [0,edge]){
    const g=b.ground(x+(width+.24)*i/8,v)
    bottom=Math.min(bottom,g-.35)
    sill=Math.max(sill,g+.06)
  }
  b.box(x,(bottom+sill)/2,edge/2,width+.24,sill-bottom,edge,0xb7b2aa,S.granite)
  b.box(x,sill+h/2,z/2,width+.2,h,z,ink)
  for(const s of both){
    for(let j=0;j<2;j++){
      const u=x+s*(j+.5)*width/4
      b.panel(u,sill+h/2,z+.02,width/4-.064,h-.12,[0x233640,0x233640,glass,glass],S.glass)
      for(const y of [.17,1.22,1.41]) b.panel(u,sill+y,z+.04,width/4-.06,y<1?.18:.049,silver,S.rust)
    }
    b.box(x+s*.115,sill+1.06,z+.102,.043,.66,.144,silver)
  }
  b.box(x,sill+h,z,width+.41,.22,.47,steel)
  b.block(x,edge/2,width+.24,edge)
}

function skylight(b,x,y,z,w,d){
  b.box(x,y+.21,z,w,.44,d,ash,S.stone)
  b.box(x,y+.48,z,w-.25,.12,d-.25,glass,S.glass)
  const n=Math.ceil(d/2.5)
  for(let j=1;j<n;j++) b.box(x,y+.56,z+d*(j/n-.5),w-.16,.07,.092,silver)
}

function battens(b,x,base,z,w,h){
  b.box(x,base+h/2,z,w,h,.18,0x62412d,S.door)
  const n=Math.ceil(w/.194)
  for(let j=0;j<n;j++) b.box(x+w*((j+.5)/n-.5),base+h/2,z+.125,.105,h,.169,
    [0x995f35,0xb07c4a,0xa46e3e,0xb57943][j%4],S.door)
  for(const y of [base,base+h]) b.box(x,y,z+.064,w+.14,.107,.323,white,S.stone)
}

function forum(b,site,rings,y){
  const h=13.22
  shell(b,rings,y,h,white,S.stucco,(w,i,lo,hi)=>{
    if(i===13){
      b.screen(0,lo,.12,w-.38,3.54-lo,24,2)
      for(const x of [-4.62,0,4.62]) doors(b,x,.68,3.44)
      for(const x of [-1.5,-.5,.5,1.5]){
        const bay=(w-1.72)/4
        battens(b,x*bay,5.12,.24,bay-.68,5.4)
        if(x<1.5) b.panel((x+.5)*bay,7.82,.12,.43,5.4,glass,S.glass)
      }
      for(const v of [4.24,11.86]) b.box(0,v,.17,w-.2,.32,.49,ash,S.stone)
    }else if(i===11||i===15){
      const offset=i===11?4.8:.14
      if(i===11) b.box(0,10.57,2.28,w,5.3,4.93,white,S.stucco)
      battens(b,0,8.27,offset,w-.79,4.58)
      b.screen(0,lo,.11,w-.6,5.54-lo,11,2,0x73949a)
    }else if(i>=19&&i<=23){
      const n=Math.floor(w/9.3)
      for(let j=0;j<n;j++){
        const x=w*((j+.5)/n-.5),g=b.ground(x,.2)
        b.box(x-w/n/2,(lo+h)/2,.05,.22,h-lo,.19,ash,S.stone)
        if(j%3===1&&g<h-5){
          b.panel(x,g+1.94,.04,5,4.7,steel,S.rust)
          for(let k=1;k<11;k++) b.panel(x,g+k*.39,.057,5,.055,ink,S.rust)
          b.box(x,g+4.4,.61,5.64,.18,1.37,ash)
        }
        b.panel(x,11.86,.08,w/n-.47,1.4,0x929e9f,S.rust)
      }
    }else if(w>12){
      const n=Math.floor(w/3.76)
      for(let j=0;j<n;j++) for(let v=10.1;v>hi+1;v-=3.9){
        const x=w*((j+.5)/n-.5)
        b.panel(x,v,.04,1.44,1.84,glass,S.glass)
        b.box(x,v-.96,.11,1.68,.12,.28,ash,S.stone)
      }
    }
  })
  b.in(site.x,y,site.z,site.angle,()=>{
    b.box(0,h-.19,6.1,30.5,.42,12.5,white,S.stone)
    b.box(0,h-.02,12.42,30.6,.62,.34,white,S.stone)
    for(let k=-6;k<=6;k++) b.box(k*2.46,h-.45,6.05,.14,.17,12.25,ash)
    b.box(-.76,14.092,-13.85,27.48,1.79,22.047,white,S.stucco)
    roofServices(b,17.4,h,-35.1,Math.PI/2,4)
    for(let i=0;i<9;i++){
      const z=1.537-i*9.692
      b.box(-32.8,h+1.12,z,13.66,2.29,7.88,white,S.stucco)
      b.panel(-32.8,h+1.05,z+3.96,13.23,1.77,glass,S.glass)
      b.box(-32.8,h+2.24,z,13.94,.15,8.19,ash)
    }
    for(let j=0;j<4;j++){
      const u=-56.7-j*30.81
      b.box(u,h+.68,-56.12,30.61,1.41,66.64,0xedece6)
      for(let k=0;k<12;k++) b.box(u+(k-5.5)*2.54,h+1.41,-56.12,.13,.104,66.51,ash)
    }
  })
}

function ipca(b,site,rings,y){
  const h=15.28
  shell(b,rings,y,h,white,S.stucco,(w,i)=>{
    if(i===1||i===6||i===7||w<4) return
    for(const v of [1.82,5.98,10.14]){
      b.screen(0,v-.93,.08,w-.94,1.89,Math.round(w/2.36))
      b.box(0,v-1.02,.148,w-.75,.167,.381,ash,S.stone)
    }
  })
  b.in(site.x,y,site.z,site.angle,()=>{
    b.box(0,9.2,.034,19.09,12.11,1.63,white,S.stucco)
    b.box(0,.89,-.42,18.88,4.58,.88,steel)
    b.screen(0,-1.4,.05,18.88,4.58,13)
    b.block(0,-.42,18.88,.88)
    doors(b,-2.083,.235,3.38,2.75)
    // Keep a shallow lintel behind the trees. The projecting slabs leave
    // the trunks at local (-5.64, 2.24) and (8.70, 2.15) open to the sky.
    b.box(0,3.04,.4,19.34,.25,1.61,white,S.stone)
    for(const [left,right] of [[-9.67,-6.65],[-4.7,7.65]])
      b.box((left+right)/2,3.04,2.435,right-left,.25,2.46,white,S.stone)
    for(const u of [-8.338,-4.169,0,4.169,6.95]){
      const lo=b.ground(u,2.818)-.45
      b.box(u,(lo+3)/2,2.818,.34,3-lo,.456,white,S.stone)
      b.block(u,2.818,.34,.456)
    }
    for(const v of [5.72,9.57]){
      b.screen(0,v-.55,.91,13,1.1,6,1,v>6?0x9caeb1:0x5d797f)
      b.box(0,v-.61,.93,13.07,.088,.26,ash,S.stone)
    }
    for(let j=0;j<4;j++) for(let k=0;k<13;k++){
      const x=-6.325+3.314*j,v=-10.89-k*3.82
      b.face([x,h+.14,v],[x,h+.14,v+3.77],[x+2.53,h+.75,v+3.77],[x+2.53,h+.75,v],0x526986,S.glass)
      b.box(x+2.48,h+.37,v+1.89,.12,.75,3.77,steel)
    }
    roofServices(b,0,h,-60.51,0,3)
  })
}

function bragashopping(b,site,rings,y){
  b.openings=new Map([[23,{x:0,width:10.4}]])
  const shellColor=0xefe9d9,trim=0xada491
  shell(b,rings,y,16.58,0xbfb8ab,S.stone,(w,i,lo,hi)=>{
    if(i!==23){
      if(w>6) for(let v=14.48;v>Math.max(hi+1,9);v-=3.54){
        const n=Math.round(w/4.15)
        for(let k=0;k<n;k++){
          const x=w*((k+.5)/n-.5)
          b.panel(x,v,.07,2.45,1.73,glass,S.glass)
          b.panel(x,v,.1,.077,1.73,trim,S.rust)
          b.box(x,v-.91,.11,2.74,.1,.28,ash,S.stone)
        }
      }
      if(w>8) b.box(0,9.25,.04,w,.36,.15,trim,S.stone)
      return
    }
    // Park the dark-framed leaves against the centre pier and outer jambs.
    // The two clear lanes remain aligned with the original door pairs.
    b.screen(0,3.35,.11,w-.68,.54,14,1,0x3e544f)
    b.box(0,1.67,0,1.54,3.17,.1,0xacc7cb,clearPane)
    b.box(0,1.32,0,1.54,.06,.12,silver)
    for(const s of both){
      b.box(s*2.83,3.17,.25,4.65,.18,.42,ink)
      for(const x of [.63,5.03]){
        b.box(s*x,1.67,.16,.51,3.06,.08,0xb3c9ce,clearPane)
        b.box(s*x,1.67,.235,.06,3.06,.08,ink)
        b.box(s*x,1.39,.39,.052,.44,.054,silver)
        for(const y of [1.19,1.59]) b.box(s*x,y,.3,.052,.048,.19,silver)
      }
    }
    for(const x of [-4.6,-1.84,1.84,4.6]){
      b.cyl(x,3.64,.93,.195,.195,.07,ink,20)
      b.cyl(x,3.6,.93,.165,.165,.02,0xffecc5,20,S.glass)
    }
    for(let j=-2;j<=2;j++){
      const x=(w-.812)*j*.25
      b.cyl(x,(lo+3.86)/2,.527,.273,.282,3.86-lo,0xbdb9ad,20,S.stone)
      b.cyl(x,(lo+1)/2,.527,.295,.324,1-lo,0x87857c,20,S.granite)
      b.cyl(x,3.46,.527,.32,.32,.736,silver)
      b.post(x,.527,.324,20)
    }
    for(let j=0;j<3;j++){
      const v=4.18+j*4.108
      b.screen(0,v,.132,w-.42,4.12,15,1,0x3f5154)
      for(let k=0;k<=7;k++) b.box((w-.315)*(k/7-.5),v+1.97,.87,.22,4.06,.51,shellColor,S.stone)
      b.box(0,v+.347,.597,w+.06,1.753,1.43,shellColor,S.stone)
      b.box(0,v+1.231,.602,w+.23,.117,1.51,trim,S.stone)
      for(let k=-7;k<=7;k++) b.panel(k*w/15,v+.35,1.325,.023,1.74,trim,S.stone)
    }
    b.box(0,16.36,.63,w+.14,.5,1.49,shellColor,S.stone)
    b.box(0,16.63,.66,w+.19,.091,1.64,trim)
  })
  roofServices(b,230.45,y+16.58,-220.6,-.137,4)
  roofServices(b,216.76,y+16.58,-342.6,.062,5)
}

// The west portal cuts 5.6 m into the ground-floor plan. The roof and
// upper limestone face carry across the accessible recess.
function bragaparque(b,site,[r],y){
  const pale=0xfff8ea,h=18.4
  const p=frame(site.x,site.z,site.angle)
  const inset=[...p(11.7,0),...p(11.7,-5.6),...p(-11.7,-5.6),...p(-11.7,0)]
  const knee=p(-72.7,-89),end=p(81.28,-89)
  const hall=[...r.slice(0,2),...inset,...r.slice(2,40),...knee,...end,...r.slice(66)]
  const annex=[...knee,...r.slice(38,66),...end]
  const draw=(w,i,lo)=>{
    if(i===northExit.edge+4){
      // Upper north entrance beside h3, matching the original shop's
      // 6.25 m stone portal, glazed side panels and projecting canopy.
      const e=northExitFrontage(w),floorY=b.plan.sill+b.plan.rise*northExit.level
      const top=floorY+northExit.doorHeight,stone=e.half*(6.25/6)
      for(const [a,d] of [[-w/2,e.x-stone],[e.x+stone,w/2]]){
        if(d>a) b.panel((a+d)/2,(h+lo)/2,0,d-a,h-lo,pale,S.limestone)
      }
      b.panel(e.x,(lo+floorY)/2,0,stone*2,floorY-lo,pale,S.limestone)
      b.panel(e.x,(top+h)/2,0,stone*2,h-top,pale,S.limestone)
      const jamb=e.half*(northExit.jamb/northExit.half),pane=e.half-jamb
      for(const s of both){
        if(pane>0) b.screen(e.x+s*(jamb+pane/2),floorY,.06,pane,northExit.doorHeight-.1,1,2,0x354459)
        b.box(e.x+s*jamb,floorY+northExit.doorHeight/2,.13,.1,northExit.doorHeight,.22,steel)
      }
      b.box(e.x,top,.08,e.half*2,.4,.6,ink)
      b.box(e.x,floorY+.01,0,e.half*2,.06,2.9,0x595351,S.granite)
      b.box(e.x,floorY+4.2,.9,12,.27,3.4,steel)
    }else if(i===2){
      // Open entrance under the deep recess.
      b.panel(0,7.36,.06,w,6.6,ink,S.rust)
    }else if(i===1||i===3){
      b.panel(0,(lo+10.7)/2,.013,w,10.7-lo,ink,S.rust)
    }else if(i>=6&&i<=22&&w>15){
      b.panel(0,14,.04,w-.7,5,ink,S.rust)
      for(let j=0;j<10;j++) b.box(0,11.8+.49*j,.21,w-.46,.22,.65,silver)
    }
  }
  b.openings=new Map([[2,{x:0,width:7.6}]])
  b.skip=[northExit.edge+4]
  shell(b,[hall],y,h,pale,S.limestone,draw)
  b.openings=undefined
  b.skip=undefined
  shell(b,[annex],y,13,0xccc8be,S.stone,(w,i)=>{
    if(i===0||w<18) return
    const base=b.ground(0,.1)
    b.panel(0,base+2.42,.09,w*.48,5,ink,S.rust)
    for(let j=0;j<8;j++) b.box(0,base+.34+j*.57,.13,w*.48,.065,.09,steel)
  },0x848887)
  b.in(site.x,y,site.z,site.angle,()=>{
    b.box(0,(h+10.7)/2,-2.8,23.41,h-10.7,5.6,pale,S.limestone)
    b.box(0,10.68,-2.8,23.42,.12,5.66,ink)
    bragaEntry(b)
    b.box(0,4.12,-4.21,23.45,.21,2.84,steel)
    for(let i=-10;i<=10;i+=2) b.cyl(i,3.99,-3.6,.095,.095,.055,0xffecc9)
    // The fitted bridge turns onto the staircase almost 7 m above the
    // main entrance. Keep the projecting sill above head height there.
    for(const [x,v,w,d] of [[-41,11.6,26,4.8],[-62,9,10,12],[32,9,12,10.6],[70,5.9,8.4,10.6]]){
      b.panel(x,v,.09,w,d,ink,S.rust)
      b.box(x,v-d/2,.12,w,.14,.44,silver)
      b.screen(x,v-d/2+.24,.15,w-.75,d-.52,Math.ceil(w/2),3,0x263645)
    }
    b.in(0,0,0,-Math.PI/2,()=>{
      b.box(40,h+1,-1,35,2,114,0xb9bdbb,S.stone)
      skylight(b,40,h+2,-1,21,104)
      for(let j=30;j<=50;j+=2) b.box(j,h+2.56,-1,.075,.12,104,silver)
      b.box(158,h+3,-92,91,6,36,0xb8b8b2,S.stone)
      for(const [x,z,v,w,d] of [[11,2,h,14,137],[70,-8,h,11,120],[40,68,h,53,18],
        [156,-92,h+6,82,28],[78,-174,h,51,31],[37,-145,h,22,83]]){
        for(let j=0;j<Math.floor(d/3);j++) b.box(x,v+.15,z-d/2+j*3+1.5,w,.3,2.68,0x355684,S.glass)
      }
      for(let j=0;j<8;j++) for(let k=0;k<9;k++) b.box(94+j*11,13.13,-67+k*16,2.9,.29,1.76,ash)
      b.box(53,24,-80,5,12,5,white,S.stone)
      b.box(53,30,-80,5.42,.28,5.42,steel)
      roofServices(b,64,h,57,0,4)
      roofServices(b,102,13,-23,0,4)
    })
  })
}

// Original car-park frame, src/landmarks/nova.js entrance(). Fit the
// shallow nosings to the sampled approach. The terrain is the walk surface.
function novaSteps(b){
  const front=i=>8-22*i/18
  for(let i=0;i<18;i++){
    const v=front(i),back=front(i+1)
    for(let j=0;j<10;j++){
      const x=-3+j*2,u=x+2
      const edge=(x,z)=>[x,b.ground(x,z)+.041,z]
      const a=edge(x,v),d=edge(u,v),p=edge(x,back),q=edge(u,back)
      // Raise the leading edge, keeping the body near the smooth walking
      // surface. A capped rise avoids floating treads on steep crossfalls.
      a[1]+=Math.max(0,Math.min(.113,p[1]-a[1]))
      d[1]+=Math.max(0,Math.min(.113,q[1]-d[1]))
      const lip=([x,y,z])=>[x,y,z-.09]
      b.face(a,d,lip(d),lip(a),white,S.stone)
      b.face(lip(a),lip(d),q,p,i%2?0xcfcac0:0xcac5bb,S.stone)
      b.face([x,a[1]-.19,v],[u,d[1]-.19,v],d,a,0x737d80,S.rust)
    }
  }
  for(const x of [1.9,12.1]) for(let i=0;i<11;i++){
    const z=7-i*2,a=b.ground(x,z+1),d=b.ground(x,z-1)
    const lo=Math.min(a,d)-.32,top=Math.max(a,d)+.12
    b.box(x,(lo+top)/2,z,.135,top-lo,2,silver)
    b.block(x,z,.135,2)
    b.box(x,a+.53,z+.96,.068,1.05,.068,steel)
    b.beam([x,a+1.04,z+1],[x,d+1.04,z-1],.084,.085,silver)
    if(i===10) b.box(x,d+.53,z-.96,.068,1.05,.068,steel)
  }
}

function nova(b,site,rings,y){
  const rand=rng(73172),deckY=13.2,top=21.6
  const at=frame(...frame(site.x,site.z,site.angle)(...b.plan.origin),site.angle+b.plan.rotation)
  const openings=novaLights(at)
  const puzzle=[0xc0ad9c,0x829e8c,0xaab777,0x726885,0xcac1b2,0xa198b7,0xa3aec1,0x737d87,0xdec991,0x6a5967,0xa7beb8,0x503f55]
  for(const wing of [false,true]){
    b.skip=wing?[27]:[0]
    b.openings=wing?undefined:new Map([[5,{x:0,width:4.7}]])
    const color=wing?0x175099:0x424957
    shell(b,wing?[site.wing]:rings,y,deckY,color,S.rust,(w,i,lo)=>{
      if(wing?i===27:i===0) return
      if(!wing&&i===5){
        b.screen(0,4,.09,w,8.95,5,3)
        return
      }
      const mosaic=wing?i>=19||i<=5:i<=4||i>=44
      const n=Math.ceil(w/1.49)
      for(let j=0;j<n;j++){
        const x=w*((j+.5)/n-.5)
        if(mosaic){
          for(let v=1.2;v<deckY-.3;){
            const size=Math.min(deckY-.25-v,2.3+rand()*5.17)
            b.panel(x,v+size/2,.08,w/n-.032,size-.032,puzzle[Math.floor(rand()*puzzle.length)],S.rust)
            v+=size
          }
        }else b.panel(x,(lo+deckY)/2,.04,w/n-.04,deckY-lo,tint(color,.93+rand()*.094),S.rust)
      }
      if(mosaic){
        if(lo<1) b.screen(0,lo,.09,w-.12,1.14-lo,n,2,0x243849)
        b.box(0,1.26,.14,w,.25,.37,ink)
      }else for(let v=1;v<deckY;v+=4) b.panel(0,v,.1,w,.052,ink,S.rust)
      if(!wing&&i>=9&&i<=16) novaFrontage(b,i,w,lo)
    })
  }
  // The cut bank rises above the lower podium behind the gallery. Close
  // its uphill end at the level of the original tall grey service wall.
  const terrace=[rings[0].slice(28,86)]
  deck(b,[...terrace,openings[2]],y+19.9,0x999b9b)
  frontage(b,terrace,y,(w,i)=>{
    // The final chord only closes the roof polygon. Its wall would cross
    // the food court all the way from the cinema wing to the restaurants.
    if(i<terrace[0].length/2-1) b.panel(0,16.55,.059,w,6.7,0x687282,S.rust)
  })
  const crown=[site.crown]
  // The upper gallery slab has open stairwells.
  deck(b,[...crown,...openings],y+top,white)
  frontage(b,crown,y,(w,i)=>{
    const n=Math.ceil(w/2.5)
    b.box(0,top-.69,0,w+.18,1.42,.51,ash,S.stone)
    b.box(0,top,.16,w+.26,.13,.32,white)
    b.box(0,top-1.49,0,w+.18,.21,.56,ink)
    if(i>=36||i<5||i>21&&i<32){
      b.screen(0,deckY,.13,w,6.94,n,3)
      // The interior return of the curved window wall behind the lantern.
      if(i>=38&&i<=46){
        for(let j=0;j<n;j++){
          const x=w*((j+.5)/n-.5)
          b.panel(x,16.56,-.15,-w/n+.068,5.25,0xaccdd9,S.glass)
          b.panel(x,15.92,-.17,-w/n,.088,white,S.rust)
        }
        b.box(0,13.83,-.21,w,.12,.43,silver)
      }
      for(let j=0;j<n;j++){
        const x=w*(j/n-.5)
        for(const k of [0,1]) b.beam([x+k*w/n,deckY,.23],[x+w/n/2,20,.23],.093,.125,silver,S.rust)
      }
    }else b.box(0,16.65,0,w+.19,7,.38,steel)
  })
  b.in(site.x,y,site.z,site.angle,()=>{
    // Shift from the doorway back to the original car park frame.
    b.in(-8.3,0,22.07,0,()=>{
      novaSteps(b)
      for(let i=0;i<20;i++){
        const p=t=>[7+19*Math.cos(t*Math.PI/20),6.17,-14+14*Math.sin(t*Math.PI/20)]
        const a=p(i),d=p(i+1),root=[7,6.17,-23]
        b.tri(root,d,a,0xb29157,S.rust)
        b.tri(root,a,d,0x907247,S.rust)
        b.beam(a,d,.46,.54,0xc7a260,S.rust)
        if(!(i%2)) b.beam(root,a,.14,.22,steel,S.rust)
      }
      for(const x of [-3,17]){
        const lo=b.ground(x,-3)-.45
        b.cyl(x,(lo+6.17)/2,-3,.18,.24,6.17-lo,silver)
        b.post(x,-3,.24,16)
      }
      for(let u=-151;u<28;u+=6.3) for(let v=-98;v<14;v+=5.2){
        if(Math.hypot(u-13.5,v+62.6)<21||Math.abs(v+56)<9&&u>-89) continue
        if(both.every(k=>both.every(j=>{
          const [x,,z]=b.xyz(u+6*k,0,v+6*j)
          return inside(x,z,crown)
        }))){
          const p=(s,k)=>[u+2.99*s,top+.04,v+2.455*k]
          b.face(p(-1,1),p(1,1),p(1,-1),p(-1,-1),0x70849e,S.glass)
        }
      }
      skylight(b,123,deckY,-57,11,29)
      skylight(b,78,deckY,-32,11,19)
      for(const [x,z,n] of [[74,-89,8],[125,-102,6],[150,-64,5]]) roofServices(b,x,deckY,z,0,n)
    })
  })
}

function minhoCanopy(b,hand){
  const left=hand>0?-12.5:-22.72,right=hand>0?22.72:12.5
  const height=x=>8.31-.01041*(hand*x+2.82)**2
  // The valley end of each original curved hood approaches head height.
  // Limit its drop so the pavement remains accessible below the return.
  const back=-.73,front=11.285
  for(let i=0;i<32;i++){
    const x=left+(right-left)*i/32,u=left+(right-left)*(i+1)/32
    const p=Math.max(3.24,height(x)),q=Math.max(3.24,height(u))
    b.face([x,p,back],[x,p,front],[u,q,front],[u,q,back],i%2?0x858581:0x928e87,S.rust)
    b.face([x,p-.54,front],[x,p-.54,back],[u,q-.54,back],[u,q-.54,front],0x383335,S.rust)
    for(const z of [back,front]){
      const a=[x,p-.54,z],d=[u,q-.54,z],e=[u,q,z],f=[x,p,z]
      if(z===front) b.face(a,d,e,f,0xa9a7a5,S.rust)
      else b.face(f,e,d,a,0x646565,S.rust)
    }
    b.box(u,q-.27,(back+front)/2,.064,.58,front-back,steel)
  }
  b.box(left,Math.max(3.24,height(left))-.27,(back+front)/2,.09,.58,front-back,silver)
  for(const x of [-7.675,7.675]){
    const lo=b.ground(x,2.822)-.57
    b.box(x,(lo+5.71)/2,2.822,.817,5.71-lo,.795,0xad5739,S.stucco)
    b.box(x,(lo+.97)/2,2.822,.972,.97-lo,.911,0x35272a,S.stone)
    b.block(x,2.822,.972,.911)
    b.box(x,(height(x)+5.42)/2,2.82,.38,height(x)-5.42,.54,steel)
    b.box(x,5.45,5.7,.58,.58,11.63,0xe6a43e)
    b.box(x,(height(x)+5.42)/2,10.6,.096,height(x)-5.42,.096,steel)
  }
  b.box(0,5.45,10.6,15.46,.17,.17,0xe6a43e)
  // Inferred recessed lights follow the curved soffit at both arrivals.
  for(const x of [-10,-5,0,5,10]) for(const z of [3.1,7.9]){
    const y=height(x)-.54
    b.box(x,y-.04,z,.36,.15,1.76,steel)
    const start=b.tex.length
    b.box(x,y-.13,z,.25,.04,1.62,0xffebc6,S.glass)
    b.lit.push([start,b.tex.length])
  }
}

// B3Kf30uyh9E at 5:04, over the curved drive-through frontage. The
// original roofSign anchors the rack. Infer the stroke paths and braces.
function minhoSign(b,h){
  const slat=0x613f40
  for(let i=-3;i<=3;i++){
    const x=3.45*i
    b.box(x,h+1.81,0,.115,3.68,.14,slat)
    b.beam([x,h+.02,-2.16],[x,h+2.92,0],.115,.115,steel)
    b.box(x,h+.06,-1.08,.22,.14,2.38,steel)
  }
  for(let j=0;j<11;j++) b.box(0,h+1+j*.255,.12,21,.167,.14,slat)
  const arch=[[0,4],[1,5],[2.5,5],[3.3,4],[3.3,0]]
  const paths={
    M:[[[0,0],[0,7],[2.5,.4],[5,7],[5,0]]],
    i:[[[0,0],[0,5]],[[0,6.25],[0,7]]],
    n:[[[0,0],[0,5]],arch],h:[[[0,0],[0,7]],arch],
    o:[[[0,1],[0,4],[1,5],[2.5,5],[3.5,4],[3.5,1],[2.5,0],[1,0],[0,1]]],
    C:[[[4.5,6.3],[3.5,7],[1.5,7],[0,5.5],[0,1.5],[1.5,0],[3.5,0],[4.5,.7]]],
    e:[[[3.4,.5],[2.5,0],[1,0],[0,1],[0,4],[1,5],[2.5,5],[3.5,4],[3.5,2.5],[0,2.5]]],
    t:[[[.8,6.5],[.8,.65],[1.5,0],[2.55,0]],[[0,5],[2.5,5]]],
    r:[[[0,0],[0,5]],[[0,3.8],[1.2,5],[2.5,5]]]
  }
  let x=-7.65
  for(const ch of 'Minho Center'){
    if(ch===' '){x+=.65;continue}
    let width=0
    for(const path of paths[ch]){
      const points=path.map(([u,v])=>{
        width=Math.max(width,u)
        return [x+.29*u,h+1.28+.29*v,.34]
      })
      for(let i=1;i<points.length;i++) b.beam(points[i-1],points[i],.234,.25,white)
    }
    x+=.29*width+.45
  }
}

function minho(b,site,rings,y){
  const h=11.28,orange=0xe38b47,cocoa=0x5b4038
  b.openings=new Map([[22,{at:frame(site.x,site.z,site.angle)(0,0),width:6}],
    [14,{at:frame(site.x,site.z,site.angle)(117.46,1.254),width:6}]])
  const serviceDoor=(x,base,width)=>{
    b.box(x,base+1.549,.16,width,3.575,.21,steel,S.rust)
    b.panel(x,base+1.451,.279,width-.254,3.023,0x899093,S.rust)
    for(let i=0;i<13;i++) b.panel(x,base+i*.236,.301,width-.254,.036,0x515455,S.rust)
    b.panel(x,base+1.876,.323,width-.262,.404,0x354549,S.glass)
    for(const k of both){
      b.box(x+k*width*.486,base+.845,.418,.191,1.976,.247,0xe5ca6d,S.rust)
      for(let i=0;i<4;i++) b.panel(x+k*width*.486,base+.256+.421*i,.553,.202,.16,0x35272a,S.rust)
    }
    b.box(x,base+3.263,.379,width+.11,.271,.745,ash,S.stone)
    b.box(x,base+3.403,.621,1.937,.083,.176,0xffe6af,S.glass)
  }
  shell(b,rings,y,h,0x483e40,S.rust,(w,i,lo)=>{
    if(i>=14){
      b.box(0,9.95,.104,w+.04,2.29,.19,0x765d51)
      for(const y of [8.72,11.18]) b.box(0,y,.19,w+.1,.16,.17,orange)
    }
    const n=Math.max(1,Math.round(w/3.37))
    if(i===0){
      // The owner view shows continuous brown ribbing; its pitch is inferred.
      b.panel(0,(h+lo)/2,.019,w,h-lo,cocoa,S.rust)
      const first=4.03-Math.ceil((4.03-lo)/.26)*.26
      for(let y=first;y<h-.12;y+=.26) b.panel(0,y,.035,w,.055,0x716966,S.rust)
    }
    if(!b.openings.has(i)) for(let j=1;j<n;j++) b.panel(w*(j/n-.5),(h+lo)/2,.028,.045,h-lo,0x463734,S.rust)
    for(const v of i>=14?[3.78,6.25]:i?[8.72,11.18]:[3.78,6.25,8.72,11.18]) b.box(0,v,.048,w+.12,.19,.19,orange)
    if(i===0){
      for(let j=0;j<3;j++){
        const x=48.22+j*14.216
        b.screen(x,.47,.246,13.42,2.77,9,2)
        b.screen(x,6.39,.23,13.42,2.16,9,2)
        for(let k=0;k<8;k++) b.box(x,4.03+.26*k,.16,13.58,.145,.287,0x716966)
        b.box(x-6.896,5.222,.262,.256,11.739,.594,0x352a2a,S.rust)
      }
      // Eight source bays run in the opposite direction from the three
      // glazed groups. Only bays three and six have ground service doors.
      for(let j=0;j<8;j++){
        const x=31.2-j*14.671
        b.box(x,(h+lo)/2,.107,.223,h-lo,.253,0x4c3a37,S.rust)
        if(!(j%2)) b.screen(x-5.966,3.966,.242,10.537,2.078,7,2)
        if(j===3||j===6) serviceDoor(x-4.852,b.ground(x-4.852,0),5.821)
      }
    }else if(i===18||i===19){
      // The two service bays in driveThrough() follow these same facets.
      // Keep the ribbed facing flush and cantilever the canopy over the lane.
      const x=i===19?-4.53:2.36
      b.panel(0,(lo+4.91)/2,.081,w,4.91-lo,0x714842,S.rust)
      for(let j=0;j<25;j++) b.panel(0,.64+j*.168,.098,w,.04,0x402c30,S.rust)
      b.screen(x,1.64,.15,3.65,2.1,4,1,0x253843)
      b.box(x,1.63,.18,3.86,.11,.44,silver)
      b.box(i===19?1.82:-1.14,2.65,.16,.87,4.2,.12,0x8c993e)
      b.box(0,4.91,1.1,w,.24,2.56,0xe2dfd8)
      b.box(0,4.76,2.24,w-.08,.067,.095,white)
      if(i===18) b.cyl(-w/2,4.91,1.1,1.28,1.28,.235,0xe2dfd8,24)
      if(i===19) b.cyl(-w/2,4.91,1.1,1.28,1.28,.235,0xe2dfd8,24)
    }else if(i>14&&i<21){
      b.screen(0,lo,.13,w-.24,3.57-lo,Math.ceil(w/1.82),2)
    }else if(i<14&&w>15){
      const count=i===4?8:i===12?3:1
      for(let j=0;j<count;j++){
        const x=w*((j+.5)/count-.5),g=b.ground(x,.1)
        b.panel(x,g+1.91,.067,4.2,4.72,steel,S.rust)
        for(let k=1;k<11;k++) b.panel(x,g+k*.39,.084,4.2,.045,silver,S.rust)
        b.box(x,g+4.3,.24,4.58,.19,.58,orange)
      }
    }
  },0x858681)
  b.in(site.x,y,site.z,site.angle,()=>{
    b.in(57.16,0,11.56,0,()=>minhoSign(b,h))
    for(const [x,z,hand] of [[0,0,1],[117.46,1.254,-1]]) b.in(x,b.ground(x,z),z,0,()=>{
      b.box(0,5.25,.027,15.76,4.02,.75,0x35272a)
      for(const s of both) b.screen(s*5.36,-1.56,.46,4.1,4.78,4,2)
      b.screen(0,3.24,.47,14.86,3.94,12,2)
      // Recessed sliding leaves are parked behind the jambs. Keep both
      // six-metre doorways clear along the public walk and the threshold.
      for(const side of both){
        const centre=side*3.94
        b.box(centre,1.59,.55,1.75,3.12,.09,0x557683,S.glass)
        for(const y of [.22,1.19,1.31,3.09])
          b.box(centre,y,.61,1.75,y<1?.18:.051,.038,silver)
        b.box(side*3.08,1.58,.59,.074,3.16,.11,silver)
        for(const x of [5.26,6.53,7.39]) b.box(side*x,3.61,.53,.064,7.15,.105,silver)
      }
      b.box(0,3.24,.63,10,.23,.49,steel)
      const start=b.tex.length
      b.box(0,3.125,.78,9.82,.044,.09,0xffe6bc,S.glass)
      b.lit.push([start,b.tex.length])
      minhoCanopy(b,hand)
    })
    for(const x of [.84,36.57,76.32,115.815]) for(const z of [-58,-77,-96,-115]){
      skylight(b,x,h,z,5.38,2.42)
      for(let j=0;j<5;j++) b.box(x+15.2,h+.12,z-7+j*3.48,20,.24,3.15,0x395270,S.glass)
    }
    for(const x of [12.4,97.64,133.95]) roofServices(b,x,h,-11.91,Math.PI/2,2)
    b.cyl(57.53,h+.57,-9.434,10.94,10.94,1.18,0x92979b,48)
    b.cyl(57.53,h+1.52,-9.434,10.66,10.66,.78,glass,48,S.glass)
    b.cyl(57.53,h+1.97,-9.434,10.97,10.97,.19,ash,48)
    for(const k of both) for(let j=0;j<3;j++) skylight(b,57.23+k*(23.38+j*10.04),h,-15.46,8.88,3.26)
  })
}

function cegid(b,site,rings,y){
  const ledge=10.55,top=35.4
  // Follow the surveyed lobby at street level. Above the projecting
  // eyebrow the slightly flared reflective skin carries a curtain grid.
  shell(b,rings,y,ledge-.86,0x2a4d5a,S.glass,(w,i,lo)=>{
    b.box(-w/2,(lo+ledge)/2,.03,.072,ledge-lo,.12,silver)
    b.box(0,4.74,.048,w+.03,.15,.13,steel)
    if(i===5||i===17) doors(b,0,.24,Math.min(w-.35,4.3),3.48)
  })
  const podium=[site.podium]
  shell(b,podium,y,ledge-.86,0xb6b8b7,S.stone,(w,i,lo)=>{
    if(i>=2&&i<=12){
      if(w>4) b.screen(0,5.74,.115,w-.65,1.86,Math.ceil(w/2))
    }else{
      const n=Math.ceil(w/1.72)
      b.screen(0,lo,.09,w-.1,4.54-lo,n,2)
      b.box(0,4.91,.1,w+.06,.63,.3,ash,S.stone)
      b.screen(0,5.28,.13,w-.09,4.35,n,2)
      for(let j=0;j<n;j++) if((i+j)%3===1) b.panel(w*((j+.5)/n-.5),7.52,.17,w/n-.14,3.94,ash,S.stone)
      // The midpoint of this wall crosses a steep cut. Place the doors
      // on the flatter northern landing beside the tower.
      if(i===13) doors(b,12,.26,4.32,3.55)
    }
  })
  const fascia=[1836,872,1837.42,866.1,1842.8,856.69,1850.2,850.7,1856.5,847.49,1864.29,846.8,1884,849.3,1906,852.28]
  for(let i=-1;i<34;i++) fascia.push(1918.112+19.621*Math.sin(Math.PI*i/32),873.854-20.59*Math.cos(Math.PI*i/32))
  fascia.push(1899.52,900.719,1871.27,906.6,1862.99,906.791,1854.746,904.833,1846.458,899.808,1840.91,892.49,1838.02,886.356,1836.449,878.926)
  deck(b,[fascia],y+ledge,0xb4b8b8)
  deck(b,[fascia],y+ledge-.86,ash,true)
  frontage(b,[fascia],y,w=>{
    b.panel(0,ledge-.43,0,w,.86,0xdde1e0,S.rust)
    b.box(0,ledge,0,w+.03,.087,.11,white)
  })
  for(let i=0;i<6;i++) for(let j=0;j<6;j++){
    const x=1849+i*8.15,z=855.948+j*8.176+(i%2?1.364:0)
    if(!inside(x,z,podium)||j===2&&i<5) continue
    b.cyl(x,y+ledge+.285,z,1.12,1.2,.63,steel)
    b.cyl(x,y+ledge+.666,z,.836,1.02,.202,0x91adba,16,S.glass)
  }
  skylight(b,1864,y+ledge,875.13,39.6,4.74)
  b.in(site.x,y,site.z,site.angle,()=>{
    const p=(j,h,s=1)=>[12.489*Math.sin(TAU*j/76)*s,h,17.503*Math.cos(TAU*j/76)*s]
    const shoulder=top-1.932
    // The March 2024 owner views show a fine curtain grid, not two smooth
    // bands: 76 tangent columns and 23 pane rows (21 below the shoulder,
    // 2 above), matching the original mounting joints. Each pane keeps its
    // own reflection tint; proud mullion strips draw the joints, with a
    // deeper, lighter transom every third row where floor slabs read
    // behind the glass.
    const bounds=[]
    for(let k=0;k<=21;k++){const t=k/21;bounds.push([ledge+(shoulder-ledge)*t,.989+.016*t])}
    for(let k=1;k<=2;k++){const t=k/2;bounds.push([shoulder+(top-shoulder)*t,1.005-.008*t])}
    const at=(th,h,s)=>[12.489*Math.sin(th)*s,h,17.503*Math.cos(th)*s]
    const proud=.0015,half=.025
    for(let i=0;i<76;i++){
      const a=TAU*i/76,d=TAU*(i+1)/76
      for(let k=0;k<23;k++){
        const [h0,s0]=bounds[k],[h1,s1]=bounds[k+1]
        const c=tint(k>20?0x92acbc:0x7094b8,.95+.064*Math.sin(i*.731)+.03*Math.sin(k*1.71+i*.53))
        b.face(at(a,h0,s0),at(d,h0,s0),at(d,h1,s1),at(a,h1,s1),c,S.glass)
      }
      for(const h of [ledge,shoulder,top]) b.beam(p(i,h,1.004),p(i+1,h,1.004),.084,.11,silver,S.rust)
      b.tri([0,top,0],p(i,top,.997),p(i+1,top,.997),ash,S.stone)
    }
    // Vertical mullions run the full band at each joint and the transoms
    // stop at their edges, so the strips never overlap. Both yield to the
    // three structural rings, which keep their deeper silver beams.
    for(let j=0;j<76;j++){
      const a=TAU*j/76
      const x=12.489*Math.cos(a),z=-17.503*Math.sin(a),l=Math.hypot(x,z)
      const tx=x/l*half,tz=z/l*half
      for(const [h0,s0,h1,s1] of [[ledge,.989,shoulder,1.005],[shoulder,1.005,top,.997]]){
        const [ax,ay,az]=at(a,h0,s0+proud),[bx,by,bz]=at(a,h1,s1+proud)
        b.face([ax-tx,ay,az-tz],[ax+tx,ay,az+tz],[bx+tx,by,bz+tz],[bx-tx,by,bz-tz],steel,S.rust)
      }
    }
    for(let k=1;k<23;k++){
      if(k===21) continue
      const [h,s]=bounds[k],slab=k%3===0,th=slab?.045:.0225
      for(let i=0;i<76;i++){
        const a=TAU*i/76,d=TAU*(i+1)/76
        const ax=12.489*Math.cos(a),az=-17.503*Math.sin(a),al=Math.hypot(ax,az)
        const dx=12.489*Math.cos(d),dz=-17.503*Math.sin(d),dl=Math.hypot(dx,dz)
        const [sx,,sz]=at(a,h,s+proud),[ex,,ez]=at(d,h,s+proud)
        const ux=sx+ax/al*half,uz=sz+az/al*half,vx=ex-dx/dl*half,vz=ez-dz/dl*half
        b.face([ux,h-th,uz],[vx,h-th,vz],[vx,h+th,vz],[ux,h+th,uz],slab?silver:steel,S.rust)
      }
    }
    b.box(0,top+.87,0,10.48,1.77,16.366,0xd4d8d6,S.stone)
    for(let j=0;j<4;j++) roofServices(b,0,top+1.75,-5.37+j*3.38,0,2)
  })
}

const exteriors={forum,ipca,bragashopping,bragaparque,nova,minho,cegid}
export function commercial(site,source,floor){
  const b=new Exterior(floor)
  b.plan=city.malls.find(plan=>plan.id===site.id)
  b.doors=[]
  b.lit=[]
  const y=floor(site.x,site.z)
  exteriors[site.id](b,site,source.rings,y)
  if(!b.plan) return landmarkMesh(b,b.blocks)
  const start=b.tex.length
  const mall=gallery(b,site,source.rings[0],y)
  const mesh=landmarkMesh(b,b.blocks)
  const emission=new Float32Array(b.tex.length).fill(.18,start)
  for(const [a,d] of b.lit) emission.fill(2.6,a,d)
  return {...mesh,mall,emission}
}
