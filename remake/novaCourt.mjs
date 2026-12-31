import {S} from '../src/render/surfaces.js'
import {rect} from '../src/core/math.js'

// The reference views in Sonae Sierra's Nova Arcada case study (pp. 3–9)
// show the lantern, perimeter lighting, picnic terraces and dining booths.
// Placement and dimensions are inferred within the game's public galleries.
const white=0xf5f2e8,aluminium=0xb9c5c6,iron=0x262b30,oak=0xb07c4b
const warm=0xffe6bc,porcelain=0xfff6df
const both=[-1,1],turn=Math.PI*2

// The roof, internal ceiling and old hillside return all need the same cuts.
// The two raised dining bays stay clear of the return's diagonal edge.
const diningBays=[[-19,28],[-68,34]]
export function novaLights(at){
  const well=[]
  for(let i=0;i<32;i++) well.push(...at(13.5+9*Math.cos(turn*i/32),-62.6+10*Math.sin(turn*i/32)))
  const [x,z]=at(0,0),[u,v]=at(1,0),a=Math.atan2(v-z,u-x)
  return [well,...diningBays.map(([x,w])=>rect(...at(x,-56),w,10,a))]
}

// Two signs on the curved podium. The May 2024 parking approach gives
// the blue lettering and stacked layout. Sierra p.11 shows both names.
const paths={
  N:[[0,0,0,6,4,0,4,6]],O:[[1,0,0,1,0,5,1,6,3,6,4,5,4,1,3,0,1,0]],
  V:[[0,6,2,0,4,6]],A:[[0,0,1.8,6,2.2,6,4,0],[.6,2,3.4,2]],
  R:[[0,0,0,6,3,6,4,5,4,4,3,3,0,3],[1.5,3,4,0]],
  C:[[4,5,3,6,1,6,0,5,0,1,1,0,3,0,4,1]],D:[[0,0,0,6,2.6,6,4,4.6,4,1.4,2.6,0,0,0]],
  T:[[0,6,4,6],[2,6,2,0]],I:[[2,6,2,0]],E:[[4,6,0,6,0,0,4,0],[0,3,3,3]]
}
function word(b,text,x,y,w,h,c){
  const step=w/(text.length-(text.includes('I')?.6:0))
  for(const ch of text){
    const advance=ch==='I'?.4:1
    for(const path of paths[ch]){
      const p=k=>[x+step*(advance/2+(path[k]-2)*.18),y+h*path[k+1]/6,.47]
      for(let i=2;i<path.length;i+=2) b.beam(p(i-2),p(i),.134*h,.28,c)
    }
    x+=step*advance
  }
}

export function novaFrontage(b,i,w,low){
  const blue=0x2184ba
  b.box(0,12.77,.16,w+.06,.26,.43,aluminium)
  if(i===14){
    for(const y of [7.03,9.81]) b.box(-1.5,y,-.04,14.9,.12,.8,iron)
    word(b,'NOVA',-4.6,8.52,10.6,3.07,blue)
    word(b,'ARCADA',-4.6,6.32,10.6,1.55,blue)
    for(let j=0;j<3;j++){
      const x=-8.82+1.25*j,h=[9.61,11.31,9.61][j]
      b.beam([x,6.26,.46],[x,h-.6,.46],.38,.3,blue)
      b.beam([x,h-.66,.46],[x+(j===2?.62:-.62),h,.46],.38,.3,blue)
    }
  }
  if(i===12){
    b.box(0,9.1,-.04,14.8,.12,.8,iron)
    b.box(0,6.93,-.04,12.65,.12,.64,iron)
    word(b,'CONTINENTE',-7.5,8.34,15,1.64,0xd7304d)
    const brands=[0xc8444f,0xae373b,0x699ec3,0xf2eddc,0x956baa,0xc96a6a,0xe0c076,0x4075ac]
    for(let j=0;j<brands.length;j++) b.box((j-3.5)*1.6,6.93,.36,1.39,1.17,.23,brands[j])
  }
  if(i<=11||i===16){
    const n=Math.ceil(w/2.1)
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5)
      b.panel(x,(low+4.4)/2,.16,w/n-.075,4.4-low,0x557785,S.glass)
      b.panel(x,2.93,.18,w/n,.072,aluminium,S.rust)
    }
    b.box(0,4.5,.51,w+.16,.18,1.15,aluminium)
    for(const s of both){
      b.panel(s*w*.34,8.52,.17,.28,7.86,0x808689,S.rust)
      b.box(s*w*.34,12.34,.32,.49,.12,.44,warm)
    }
  }
}

// Thin inlays sit above the stone floor without changing its walking height.
function inlay(b,x,y,z,w,d,color,tag){
  const u=w/2,v=d/2
  b.face([x-u,y,z+v],[x+u,y,z+v],[x+u,y,z-v],[x-u,y,z-v],color,tag)
}

function lit(b,draw){
  const start=b.tex.length
  draw()
  b.lit.push([start,b.tex.length])
}

// Elliptical profiles compose both the atrium and the rounded light wells.
// Radius zero closes a disc. Other spans form a horizontal or bevelled ring.
function ellipse(b,n,x,z,rx,rz,r,y,R,Y,c,tag,down){
  const p=(i,t,h)=>[x+t*rx*Math.cos(turn*i/n),h,z+t*rz*Math.sin(turn*i/n)]
  for(let i=0;i<n;i++){
    const a=down?i:i+1,d=down?i+1:i
    b.face(p(a,r,y),p(a,R,Y),p(d,R,Y),r?p(d,r,y):null,c,tag)
  }
}

function atrium(b,l,obstruction,lightBox){
  const x=13.5,z=-62.6
  const ring=(r,y,R,Y,c,tag=S.stucco,down=true)=>ellipse(b,32,x,z,9,10,r,y,R,Y,c,tag,down)
  ring(1.34,.014,1.35,.014,0xd3ac68,S.rust,false)
  // The official atrium views (1-min, 2-min) show tubular ties between
  // the inclined legs. Fit their radius to the legs at each inferred height.
  if(l!==1){
    const h=l?3.6:5.35,r=l?.73+.27*h/8.32:.57+.16*(h-.34)/6.26
    const profile=i=>[r+.014*Math.cos(turn*i/8),h+.13*Math.sin(turn*i/8)]
    for(let i=0;i<8;i++) ring(...profile(i),...profile(i+1),aluminium,S.rust)
  }
  if(l===2){
    // Inside and outside faces of the same lanterneau. The curved reveal
    // passes through the hollow crown and into the raised glazed drum.
    ring(1,8.35,1,5.84,white)
    ring(1,5.84,1.42,5.23,white)
    ring(1.42,5.23,1.42,5.85,white)
    lit(b,()=>ring(1.38,5.27,1.41,5.23,warm,S.rust))
    lit(b,()=>{
      ring(0,13.4,1.13,12.42,0xd5f3fd,S.glass)
      ring(1.13,12.42,1,8.34,0xb2deef,S.glass)
    })
    ring(0,13.5,1.15,12.52,0x598396,S.glass,false)
    ring(1.15,12.52,1.01,8.24,0x598396,S.glass,false)
    for(let i=0;i<=3;i++){
      const r=1+i*.043,h=8.34+i*1.36
      ring(r-.01,h+.09,r-.01,h-.09,aluminium,S.rust)
      ring(r+.023,h+.11,r+.023,h-.11,aluminium,S.rust,false)
    }
    b.cyl(x,13.24,z,1.25,1.25,.25,white,16)
  }else{
    ring(1,5.83,1.4,5.83,white)
    lit(b,()=>ring(1.36,5.81,1.39,5.81,warm,S.rust))
  }
  for(let i=0;i<16;i++){
    const t=turn*i/16,c=Math.cos(t),s=Math.sin(t)
    const p=(r,h)=>[x+r*9*c,h,z+r*10*s]
    if(l===2){
      b.beam(p(.11,13.29),p(1.13,12.39),.104,.135,aluminium)
      b.beam(p(1.13,12.42),p(1,8.28),.135,.38,aluminium)
    }
    else{
      const [u,,v]=p(.99,6.37)
      b.in(u,0,v,t,()=>{
        b.box(0,6.37,0,.19,.24,.14,iron)
        lightBox(-.05,6.24,0,.11,.033,.1,porcelain)
      })
    }
    if(i%4!==2) continue
    // A continuous splayed support from the plaza to the lantern. Keep
    // the columns within the well on the upper floors and out of the kiosk.
    if(!l){
      const [u,,v]=p(.57,0)
      b.cyl(u,.18,v,.31,.31,.36,iron,12)
      b.beam(p(.57,.34),p(.73,6.6),.33,.33,aluminium)
      obstruction(l,u,v,.62,.62)
    }else if(l===1) b.beam(p(.73,0),p(.73,6.6),.33,.33,aluminium)
    else b.beam(p(.73,0),p(1,8.32),.25,.25,aluminium)
  }
}

function diningRoof(b,x,w){
  // An opaque pale roof with a high, luminous window ribbon on four sides.
  // The cut leaves the dining floor and shop envelopes untouched.
  b.in(x,0,-56,0,()=>{
    b.box(0,10.48,0,w+.72,.34,10.72,white,S.stucco)
    for(let i=0;i<4;i++){
      const len=i%2?10:w,side=i%2?w/2:5,t=i*Math.PI/2
      b.in(side*Math.sin(t),0,-side*Math.cos(t),t,()=>{
        b.box(0,7.06,0,len+.02,2.44,.2,white,S.stucco)
        lit(b,()=>b.panel(0,9.28,.04,len,2.09,0xc0e4ef,S.glass))
        // Reverse the exterior face to see the glazing from outside.
        b.panel(0,9.28,-.05,-len,2.09,0x6a909e,S.glass)
        const n=Math.ceil(len/2.5)
        for(let j=0;j<n;j++) b.box(len*(j/n-.5),9.28,0,.088,2.1,.19,aluminium)
        lit(b,()=>b.panel(0,6.17,.108,len,.09,warm,S.rust))
      })
    }
    for(let i=1;i<5;i++) b.box(w*(i/5-.5),10.18,0,.14,.28,10,white)
  })
}

function cove(b,x,z,rx,rz){
  // Sierra pp. 6-7 show softly lobed, backlit ceiling coves rather than
  // repeated ovals. Inferred inward-only lobes stay within the planned ellipse.
  const n=rx>7?40:24,phase=x*.13+z*.19
  const shape=t=>1-.055*(1-Math.cos(2*t+phase))-.032*(1-Math.cos(3*t-phase*1.6))
  const p=(i,f,h)=>[x+f*rx*Math.cos(turn*i/n),h,z+f*rz*Math.sin(turn*i/n)]
  function band(r,y,R,Y,color){
    for(let i=0;i<n;i++){
      const d=(i+1)%n,a=shape(turn*i/n),c=shape(turn*d/n)
      const A=p(i,r*a,y),B=p(i,R*a,Y),D=p(d,R*c,Y),C=r?p(d,r*c,y):null
      b.face(A,B,D,C,color,S.stucco)
    }
  }
  lit(b,()=>band(0,5.815,.86,5.815,porcelain))
  lit(b,()=>band(.86,5.815,.93,5.53,warm))
  band(.93,5.53,1,5.45,0xc0ad83)
  band(1,5.45,1,5.85,white)
}

function picnic(b,booth,lightBox){
  const frame=booth?iron:0xd9d7cf,tag=booth?S.rust:S.woodDeck
  b.box(0,.745,0,2.1,.09,.92,booth?white:oak,booth?S.stone:S.woodDeck)
  for(const s of both){
    if(booth){
      b.box(.74*s,.35,0,.12,.7,.73,iron)
      b.box(.74*s,.255,0,.11,.12,1.77,iron)
    }else{
      // Local Piso 2 360 views show pale lapped X-trestles under timber
      // plank tables. Member count matches the old plate legs; section
      // sizes, paint tone and overlap are inferred within the footprint.
      const x=.74*s
      b.beam([x-.025,.05,-.82],[x-.025,.70,.38],.085,.105,frame,tag)
      b.beam([x+.025,.05,.82],[x+.025,.70,-.38],.085,.105,frame,tag)
    }
    b.box(0,.42,s*.82,2.1,.09,.41,booth?0x564841:oak,S.woodDeck)
    for(const z of [-.82,.82]) upright(b,.74*s,z,.11,.1,0,.38,frame,tag)
  }
  if(!booth) return
  for(const s of both){
    // Dark slate backs follow the moss-roofed dining pods in the terrace
    // reference; the thin roof infill is inferred from the open A-frame.
    b.box(0,.865,1.018*s,2.1,.94,.085,0x3b474d,S.stucco)
    for(const j of both){
      const x=j*1.03
      b.box(x,1,s*1.05,.08,2,.08,iron)
      b.beam([x,1.98,s*1.05],[x,2.88,0],.09,.09,iron)
    }
  }
  b.box(0,2.88,0,2.14,.085,.09,iron)
  b.box(0,2.66,0,.024,.44,.024,iron)
  lightBox(0,2.38,0,.17,.19,.17,porcelain)
  const half=1.07
  for(const [ridge,eave,color,finish,under] of [
    [2.977,2.067,0x65943b,S.grass,false],
    [2.932,2.022,0x33424a,S.stucco,true]
  ]) for(const s of both){
    const a=[-half,ridge,0],r=[half,ridge,0],c=[half,eave,s*half],d=[-half,eave,s*half]
    const quad=s>0?[a,d,c,r]:[a,r,c,d]
    if(under) quad.reverse()
    b.face(...quad,color,finish)
  }
}

function terrace(b,x,z,obstruction,lightBox){
  // Two picnic tables and a house-shaped booth on a common turf island.
  inlay(b,x,.012,z,10.5,3.55,0x65943b,S.grass)
  for(const i of [-1,0,1]){
    const u=x+i*3.48
    b.in(u,0,z,0,()=>picnic(b,!i,lightBox))
    obstruction(2,u,z,2.14,2.17)
  }
}

// The ends are buried in the seat and floor or the lantern and rail.
function upright(b,x,z,w,d,lo,hi,color,tag=S.rust){
  const a=x-w/2,c=x+w/2,p=z-d/2,q=z+d/2
  for(const [u,v,U,V] of [[a,q,c,q],[c,q,c,p],[c,p,a,p],[a,p,a,q]])
    b.face([u,lo,v],[U,lo,V],[U,hi,V],[u,hi,v],color,tag)
}

function cafe(b,x,z,obstruction,lightBox){
  inlay(b,x,.011,z,9.7,4.25,0xe5ccab,S.woodDeck)
  b.in(x,0,z,0,()=>{
    for(const s of both){
      const raised=diningBays.some(([u,w])=>Math.abs(x+4.5*s-u)<w/2&&Math.abs(z+56)<5)
      const h=raised?10.32:5.85
      b.box(4.5*s,h/2,0,.18,h,.18,white)
      b.box(4.5*s,4.17,0,.09,.13,2.7,iron)
      b.box(0,4.17,1.32*s,9.08,.14,.08,iron)
      obstruction(2,x+4.5*s,z,.18,.18)
    }
    for(const dx of [-3,0,3]){
      for(const s of both){
        const h=dx===s*3?3.16:3.47
        upright(b,dx,s*1.32,.031,.031,h,4.17,iron)
        b.box(dx,h,s*1.32,.43,.045,.43,iron)
        lightBox(dx,h-.125,s*1.32,.17,.21,.17,porcelain)
        b.box(dx,h-.33,s*1.32,.42,.032,.42,iron)
        for(const j of both) b.box(dx+j*.196,h-.16,s*1.32,.034,.34,.034,iron)
      }
      b.box(dx,.745,0,1.6,.065,.9,white,S.stone)
      b.box(dx,.36,0,.18,.72,.18,iron)
      b.box(dx,.045,0,.76,.09,.61,iron)
      for(const s of both) for(const j of both){
        const u=dx+.42*j
        b.box(u,.455,s*.79,.47,.055,.47,white)
        b.box(u,.68,s*1.005,.47,.435,.048,white)
        for(const k of both) upright(b,u+k*.18,s*.79,.04,.37,0,.43,aluminium)
      }
      obstruction(2,x+dx,z,1.6,2.06)
    }
  })
}

export function novaCourt(b,l,{obstruction,lightBox,plant,track}){
  atrium(b,l,obstruction,lightBox)
  if(!l){
    track(8.3,-31,17,Math.PI/2,oak)
    for(const x of [1,16]){
      plant(x,-32.8)
      inlay(b,x,.012,-32.8,3.92,4.72,0xaf764c,S.woodDeck)
    }
    for(const s of both) for(let j=0;j<4;j++)
      inlay(b,8.3+s*(2.14+j*.42),.023,-31,.4,16,[0x293a43,0x7d9554,0xb97142,0xba936c][j],S.woodDeck)
  }
  if(l===2){
    // Leave the two landings, central concessions and frontages connected
    // by broad cross-aisles. The stores retain independent edit handles.
    for(const [x,w] of diningBays) diningRoof(b,x,w)
    for(const [x,z] of [[-80,-60],[-62,-49],[-48,-56],[-31,-58],[-15,-65],[-9,-50],[-80,-40],
      [-1,-72],[13,-78],[-46,-70],[-80,-68],[-48,-41]])
      terrace(b,x,z,obstruction,lightBox)
    for(const [x,z] of [[-64,-59],[-78,-49],[-34,-42],[-12,-41],[-31,-67],[12,-47],[29,-61],[-1.5,-60]])
      cafe(b,x,z,obstruction,lightBox)
    for(const x of [-80,-53,-26,-6]){
      cove(b,x,-36,7.3,2.8)
    }
    for(const x of [-87,-72,-58,-43,-26,-15,-4]){
      for(const z of [-72,-45,-34]) b.in(x,0,z,Math.PI/4,()=>inlay(b,0,.018,0,.7,.7,0xf2bc59,S.stone))
    }
  }else{
    // Inferred lower gallery lights follow the open aisles. The west
    // partitions differ by floor and IKEA starts behind the east aisle.
    for(const x of [9,34]) cove(b,x,-34,6.8,1.9)
    for(const x of [65,96,125]) cove(b,x,-30,6.8,1.9)
    for(const x of (l?[-78,-49,-20]:[-35])) cove(b,x,-45,6.8,1.9)
    for(const x of (l?[-80,-47,-20]:[-61,-36,-20])) cove(b,x,-72,6.4,2.2)
    for(const z of [-46,-61,-78]) cove(b,30,z,2.7,5.5)
  }
}
