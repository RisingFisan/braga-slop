import {finishPlain,landmarkMesh,tiledHipRoof} from './masonry.mjs'
// Exterior adapter for the two station buildings in src/landmarks/modern.js.
// Reference frames, inferred dimensions and local axes are in world/station.md.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'

const sides=[-1,1],steel=0x303443,concrete=0xc6c5c1,granite=0xb3a99b,white=0xf5f3ed

// Batch leaves the underside of boxes, beam ends and arch reveals untagged.
class StationBatch extends Batch {
  box(x,y,z,w,h,d,colour,tag=S.stone){
    finishPlain(this,tag,()=>super.box(x,y,z,w,h,d,colour,tag))
  }
  beam(a,b,w,d,colour,tag=S.rust){
    finishPlain(this,tag,()=>super.beam(a,b,w,d,colour,tag))
  }
}

// The old game's atlas labels don't survive a vertex-colour bake. Draw just the
// two legible names in relief, including the tilde and cedilla on the portico.
const A=[[0,0,4,10,8,0],[1.5,3.8,6.5,3.8]]
const C=[8,8,6.4,9.7,4,10,1.8,9.4,.4,7.5,0,5,.4,2.5,1.8,.6,4,0,6.4,.3,8,2]
const letters={
  A,Ã:[...A,[1.6,11.8,2.8,12.5,5.2,11.6,6.5,12.3]],
  B:[[0,0,0,10,5.4,10,7.4,9,7.4,6.5,5.6,5.1,0,5.1],[5.6,5.1,8,3.9,8,1.4,6,0,0,0]],
  Ç:[C,[4,0,3.5,-1,5,-1.7,4,-2.5,2.6,-2.1]],
  D:[[0,0,0,10,4.2,10,6.4,9.3,7.6,7.5,8,5,7.6,2.5,6.4,.7,4.2,0,0,0]],
  E:[[7.4,0,0,0,0,10,7.4,10],[0,5,6.5,5]],
  G:[[...C,8,4.6,4.6,4.6]],O:[[...C,8.5,5,8,8]],
  R:[[0,0,0,10,5.5,10,7.6,8.8,7.6,6.4,5.5,5,0,5],[4.2,5,8,0]],
  S:[[7.6,8.5,6.1,9.8,3.2,10,1,9.2,.3,7.5,1.3,6,6.8,4,7.8,2.4,6.8,.6,4.7,0,1.8,.3,0,1.9]],
  T:[[0,10,8,10],[4,10,4,0]]
}
function name(b,text,y,z,width,height,colour){
  const step=width/text.length
  for(let i=0;i<text.length;i++){
    if(text[i]===' ') continue
    for(const line of letters[text[i]]){
      const p=j=>[(i+.5-text.length/2)*step+(line[j]-4)*step/11,y+line[j+1]*height/10,z]
      for(let j=2;j<line.length;j+=2) b.beam(p(j-2),p(j),height*.112,height*.12,colour)
    }
  }
}

// The metal sphere projects out of the curtain wall at the roof edge. The two
// outer hoops extend above the lattice and return underneath the lower ribs.
function globe(b){
  const turn=Math.PI*2,r=4.68
  b.in(0,24.15,4.65,0,()=>{
    const point=(a,t)=>[r*Math.cos(t)*Math.cos(a),r*Math.sin(t),r*Math.cos(t)*Math.sin(a)]
    for(let i=0;i<24;i++){
      const a=i*turn/24,next=(i+1)*turn/24
      for(let k=-6;k<6;k++){
        const t=k*turn/24,p=point(a,t)
        b.beam(p,point(a,t+turn/24),.135,.12,steel)
        if(Math.abs(k)<6) b.beam(p,point(next,t),k===0?.19:.115,.13,0x443b42)
      }
    }
    for(const side of sides){
      const hoop=a=>[side*(2.94+.54*Math.cos(a)),4.22*Math.sin(a),4.24*Math.cos(a)]
      for(let i=0;i<32;i++) b.beam(hoop(i*turn/32),hoop((i+1)*turn/32),.15,.16,0x5b4b50)
      const joint=[side*r/Math.SQRT2,-r/Math.SQRT2,0]
      b.beam([side*3.3,-3.31,-4.55],joint,.19,.23,steel)
      b.beam([side*3.3,-.48,-4.55],joint,.13,.16,steel)
    }
  })
}

// Fine joints, broad changes in reflected sky colour and the grouped dark
// fins remain visible with the remake's single opaque building material.
function glazing(b,width,bottom,top,depth,cols,rows,shade){
  const w=width/cols,h=(top-bottom)/rows
  for(let i=0;i<cols;i++){
    const u=(i+.5)*w-width/2,light=1+.048*Math.cos(i*1.7)+.035*Math.sin(i*.48)
    for(let j=0;j<rows;j++){
      const v=bottom+(j+.5)*h
      const colour=t=>tint(shade,light*(.73+.42*t+.09*Math.sin(t*7+i*.16)))
      const low=colour(j/rows),high=colour((j+1)/rows)
      b.panel(u,v,depth,w-.035,h-.038,[low,low,high,high],S.glass)
    }
  }
}

function modern(b,solid){
  // The footprint steps back at both ends. Leave the corner by the Rua do
  // Caires footway open and use the centre door as the end of path 15984.
  solid(-24.68,22.4,-19.35,-3.85,-.6,24.32,0x343d48)
  solid(-21.95,18.64,-3.85,-.69,-.6,24.32,0x232b34)
  solid(18.64,22.4,-3.85,-1.6,-.6,24.32,0x919397)
  b.box(-1.14,24.43,-11.6,47.38,.26,15.74,0x616873)
  b.box(0,16.98,-.25,44.1,15.14,1.02,0x262d37)
  glazing(b,44,9.46,24.54,.28,40,13,0x87929d)
  for(const s of sides){
    for(const u of [8.8,10.15,11.1,12.05,13,17.92,18.87,19.82,20.77,21.72])
      b.box(u*s,16.99,.42,.18,15.1,.38,0x222534,S.rust)
    // Two projecting blade-like horizontal bands around the recessed glazing.
    const edge=s<0?21.95:18.64
    solid(...(s<0?[-edge,-7.2]:[7.2,edge]),-.69,-.24,-.6,5.6,0x514f55)
    for(const h of [1.84,3.67,5.45]) b.panel(s*(edge+7.2)/2,h,-.22,edge-7.2,.042,0x383740,S.rust)
    b.in(s*14.75,0,0,0,()=>{
      b.box(0,7.64,-.51,14.93,3.84,1.12,0x242931)
      glazing(b,14.9,6.12,9.05,.075,11,1,0x536471)
      b.box(-s*7.44,7.62,1.69,.2,3.15,3.39,0x72787c)
      for(const h of [6,9.24]){
        b.box(0,h,1.23,15.5,.32,4.34,0x747678)
        b.box(0,h-.12,3.39,15.5,.105,.07,0x45494c)
      }
    })
  }
  // Closed glazing behind the real open colonnade. No room or walk-in marker.
  glazing(b,14.4,0,5.4,-.65,12,2,0x394857)
  glazing(b,14.4,5.42,9.45,-.65,8,2,0x5e6671)
  for(let i=-6;i<=6;i++) b.box(i*1.2,2.65,-.62,.09,5.5,.12,0x797e80,S.rust)
  for(const h of [.11,2.7,5.35]) b.box(0,h,-.59,14.4,.14,.15,0x696d71,S.rust)
  for(const u of [-4.8,-2.4,0,2.4,4.8]){
    b.box(u,1.35,-.607,.13,2.66,.15,0x919599,S.rust)
    b.panel(u,2.48,-.534,2.32,.095,0x929698,S.rust)
  }
  b.panel(0,1.21,-.54,14.38,.068,0x60988f,S.glass)
  b.box(0,2.77,-.05,11.5,.12,1.19,0x60696c,S.rust)
  for(const s of sides){
    // Leave room both behind the piers (17624) and diagonally between them
    // from the bus stop (15985). The lintel projects over both footways.
    for(const [u,w] of [[6.51,1.64],[3.33,.88]]){
      solid(s*u-w/2,s*u+w/2,3.72,4.22,-.55,11.85,concrete)
      for(const h of [3.9,7.86]) b.panel(s*u,h,4.235,w,.024,0x969797,S.stone)
    }
  }
  b.box(0,14.01,2,14.66,4.34,4.44,concrete)
  b.box(0,16.37,2.41,15.08,.4,5.3,0xa7a59f)
  // The white capitals sit on the leading edge. Keep the cedilla above it.
  b.box(0,16.68,4.89,13.72,.23,.1,0x55575c)
  name(b,'ESTAÇÃO DE BRAGA',16.84,4.99,13.55,.86,white)
  globe(b)

  // West exit seen from the old building. Its canopy is above head height.
  b.in(22.4,0,-11.3,-Math.PI/2,()=>{
    glazing(b,15.9,0,22.9,.03,20,6,0x647180)
    b.panel(0,2.63,.055,6.7,5.55,0x202832,S.rust)
    glazing(b,6.36,0,5.12,.08,6,2,0x404f5c)
    b.box(0,3.03,1.25,7.08,.11,2.6,0x819598,S.glass)
    for(let i=-3;i<=3;i++) b.box(i*1.14,2.96,1.27,.077,.14,2.67,steel,S.rust)
  })
  b.in(-23.3,0,-3.85,0,()=>{
    glazing(b,2.44,0,2.66,.038,2,1,0x506273)
    b.box(0,2.84,.35,2.78,.16,.9,0x91989b)
  })
  b.in(-24.68,0,-11.6,Math.PI/2,()=>glazing(b,15.4,5.6,23.98,.03,16,6,0x596573))
  b.in(-1.14,0,-19.35,Math.PI,()=>glazing(b,46.94,3.4,22.95,.04,38,7,0x626e7c))
}

// Stylised two-colour azulejo repeat. The original S.blue atlas layer isn't
// available in the worker's plain geometry. Stop the pattern at each reveal.
function tiles(b,left,right){
  const count=Math.round((right-left)/.21)
  for(let i=0;i<count;i++) for(let j=0;j<7;j++){
    const u=left+(i+.5)*(right-left)/count,v=.42+j*.21,z=.056
    b.face([u-.09,v,z],[u,v-.09,z],[u+.09,v,z],[u,v+.09,z],0x6378a0,S.stone)
    b.panel(u,v,z+.011,.074,.074,0xc0cfdd,S.stone)
  }
}

function arch(b,u,leaves,window){
  const r=.82,h=3.35
  b.panel(u,h/2,.081,2*r,h,white,S.door)
  b.disc(u,h,.081,r,white,14,r,0,Math.PI,S.door)
  finishPlain(b,S.stone,()=>b.arc(u,h,.096,r,.23,.21,granite,14))
  for(const s of sides) b.box(u+s*(r+.115),h/2,.096,.23,h,.21,granite)
  b.box(u,.045,.112,2*r+.12,.09,.22,granite)
  // White timber panels below the glazing and a divided fanlight.
  const pitch=1.48/leaves
  b.disc(u,h,.098,.719,0x4c6069,14,.719,0,Math.PI,S.glass)
  if(window){
    for(let i=0;i<4;i++) for(let j=0;j<4;j++)
      b.panel(u+(i-1.5)*.367,1.15+j*.604,.098,.31,.535,0x536971,S.glass)
    for(const s of sides) b.beam([u,h,.117],[u+s*.57,h+.46,.117],.06,.04,white,S.door)
    b.box(u,.415,.114,1.82,.81,.21,granite)
  }
  for(let i=0;i<leaves;i++){
    const x=u+(i+.5-leaves/2)*pitch
    if(!window){
      for(const y of [.57,1.48]){
        b.panel(x,y,.096,pitch-.1,.77,0xc7c8c0,S.door)
        b.panel(x,y-.019,.11,pitch-.157,.699,0xebeae2,S.door)
      }
      b.panel(x,2.65,.098,pitch-.11,1.24,0x556975,S.glass)
    }
    if(i>0){
      const t=(i-leaves/2)*pitch,l=Math.sqrt(.72**2-t*t)
      b.panel(u+t,h+l/2,.115,.114,l+.05,white,S.door)
    }
  }
  b.panel(u,h,.122,1.55,.112,white,S.woodDeck)
}

function upperWindow(b,u){
  b.panel(u,7.88,.04,1.91,2.85,granite,S.stone)
  b.panel(u,7.88,.064,1.54,2.48,0x566976,S.glass)
  b.panel(u,7.88,.09,.12,2.5,white,S.door)
  for(const h of [7.49,8.29]) b.panel(u,h,.092,1.56,.106,white,S.woodDeck)
  for(const h of [6.43,9.33]) b.box(u,h,.108,2.18,.16,.29,granite)
  b.box(u,6.83,.24,1.76,.058,.056,steel,S.rust)
  for(let i=-4;i<=4;i++) b.panel(u+i*.2,6.66,.25,.036,.34,steel,S.rust)
}

function oldWall(b,width,count,upper=false,end=false){
  const spacing=width/count
  b.panel(0,1.04,.024,width,1.62,0xdce3ec,S.stone)
  b.panel(0,1.86,.043,width,.078,0x506286,S.stone)
  b.box(0,.14,.018,width,.28,.112,granite)
  for(const s of sides) b.box(s*(width/2-.18),upper?5.36:2.86,.055,.36,upper?10.72:5.72,.18,granite)
  let left=-width/2+.36
  for(let i=0;i<count;i++){
    const u=(i+.5-count/2)*spacing
    tiles(b,left,u-1.05)
    left=u+1.05
    arch(b,u,end?2:3,end&&i!==1)
    if(upper) upperWindow(b,u)
  }
  tiles(b,left,width/2-.36)
  for(const h of upper?[5.51,10.58]:[5.51]){
    b.box(0,h,.082,width+.18,.24,.31,granite)
    b.box(0,h+.164,.09,width+.29,.092,.38,0xe3d9cd)
  }
  if(end){
    b.box(0,4.89,.074,2.19,.53,.077,0x303f65)
    b.panel(0,4.89,.123,2.1,.45,white,S.stone)
    name(b,'BRAGA',4.735,.151,2.02,.315,0x303f65)
  }
}

// Inferred level apron and wraparound granite steps. Keep the west projection
// under the central range only, clear of the car park footway to the north.
const landing=.15,rise=.16,run=.3
const levels=Array.from({length:8},(_,i)=>{
  const d=i*run
  return {top:landing-i*rise,rects:[
    [-31.35-d,31.25+d,-9.35-d,6.85+d],
    [-14.45-d,13.95+d,6.85+d,9.85+d]
  ]}
})

export function platformFloor(site,x,z,ground){
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const u=(x-site.x)*c+(z-site.z)*s,v=(z-site.z)*c-(x-site.x)*s
  for(const {top,rects} of levels) for(const [left,right,back,front] of rects){
    if(u<left||u>right||v<back||v>front) continue
    const height=ground(site.x,site.z)+top
    // Let the lower steps die into the slope wherever it rises above them.
    return height>ground(x,z)?height:undefined
  }
}

function historic(b,solid){
  const floor=landing+.02,centre=-.25
  for(const {top,rects} of levels) for(const [left,right,back,front] of rects){
    const depth=top===levels.at(-1).top?top+4.8:rise
    b.box((left+right)/2,top-depth/2,(back+front)/2,right-left,depth,front-back,
      top===landing?0xd4cfc5:0xbcb4a7,top===landing?S.slabs:S.stone)
  }
  for(const [left,right,front] of [[-30,-12.9,5.12],[-12.9,12.4,8.25],[12.4,29.86,5.36]]){
    solid(left,right,-5.24,front,-4.8,floor,0x958e83,S.ashlar)
    const tall=front===8.25,w=right-left,u=(left+right)/2,h=tall?10.83:5.77
    b.box(u,floor+h/2,(front-5.24)/2,w,h,front+5.24,white,S.stucco)
    b.in(u,floor,front,0,()=>oldWall(b,w,tall?7:5,tall))
    b.in(u,floor,-5.24,Math.PI,()=>oldWall(b,w,tall?7:5,tall))
  }
  // Northern return toward the car park. Three arches and a small name tile
  // above the centre door, as seen past the modern building's west exit.
  b.in(-30,floor,-.06,Math.PI/2,()=>oldWall(b,10.36,3,false,true))
  tiledHipRoof(b,0,floor+5.77,0,60.9,11.07,2.74,0xba7148)
  tiledHipRoof(b,centre,floor+10.83,1.505,26.57,14.43,3.28,0xb96b45)
}

export function station({building,x,z,angle},y){
  const b=new StationBatch(),blocks=[]
  function solid(left,right,back,front,bottom,top,colour,tag=S.stone){
    const ring=[]
    for(const [u,v] of [[left,back],[right,back],[right,front],[left,front]]){
      const [px,,pz]=b.xyz(u,0,v)
      ring.push(px,pz)
    }
    blocks.push({rings:[ring]})
    b.box((left+right)/2,(bottom+top)/2,(back+front)/2,right-left,top-bottom,front-back,colour,tag)
  }
  b.in(x,y,z,angle,()=>{
    if(building===570465035) modern(b,solid)
    else if(building===267328255) historic(b,solid)
    else throw Error('Unknown station building '+building)
  })
  return landmarkMesh(b,blocks,{gain:.64})
}
