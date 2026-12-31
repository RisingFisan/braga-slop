// Inferred reconstruction of the Elevador. Keep the original survey anchors,
// livery, gauge and stepped carriage profile (src/landmarks/funicular.js).
import {rect} from '../src/core/math.js'
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,stone,light,dark,iron} from '../src/scenery/architecture.js'
import {INCLINE as I,railY,railXY,railLocal} from '../src/world/sites/incline.js'
import {finishPlain,landmarkMesh,tiledHipRoof} from './masonry.mjs'
export {INCLINE,railXY,railY,railLocal} from '../src/world/sites/incline.js'

const length=I.length,slope=I.rise/length,gauge=.693,railHead=.373
const green=0x21493c,cream=0xffefcf,oak=0xb77841,brass=0xc69b50,black=0x272d2c,pane=0x345260
export const railOffset=1.713,carStart=5.456,carEnd=length-5.656
export const railCentres=Array.from({length:3},(_,i)=>railXY((i+.5)*length/3,0))
export const boarding=[railXY(-5,0),railXY(length+2,1.8)]
const lowerY=I.base+.18,upperY=railY(length)+.115
const lowerWidth=10.48,upperWidth=8.24,upperDepth=5
const lowerEdge=v=>v< -1?-7.37-.32*v:v>1?-6.96-.46*v:-7.235-.185*v
// The imported paths stop on these same outlines. Packed X,Z rings follow
// the original rect() winding and do not duplicate the closing point.
export const stationAprons=[
  [...[lowerWidth/2,1,-1,-lowerWidth/2].flatMap(v=>railXY(lowerEdge(v),v)),
    ...railXY(0,-lowerWidth/2),...railXY(0,lowerWidth/2)],
  rect(...railXY(length+upperDepth/2,0),upperDepth,upperWidth,I.a)
]
export function stationFloor(x,z){
  if(x<I.x-12||x>I.x+length+8||z<I.z-35||z>I.z+9) return
  // Keep the exact platform edge after a world / rail round trip.
  const {u,v}=railLocal(x,z),eps=1e-8
  if(u<=eps&&Math.abs(v)<=lowerWidth/2+eps&&u>=lowerEdge(v)-eps) return lowerY
  if(u>=length-eps&&u<=length+upperDepth+eps&&Math.abs(v)<=upperWidth/2+eps) return upperY
}
export const carEye=[0,2.95,0]
export function passengerEye(up){
  const x=up?3.75:-3.75
  return [x,carEye[1]+slope*x,0]
}

// Unlike Batch.beam, mitre both ends vertically. The three cell sections
// meet at exactly the same plane, including the polished head of each rail.
function span(b,a,q,v,width,low,high,color,tag,base=I.base,underside=true){
  const vertex=(x,h,s)=>[x,base+slope*x+h,v+s*width/2]
  const A=vertex(a,low,1),B=vertex(q,low,1),C=vertex(q,high,1),D=vertex(a,high,1)
  const E=vertex(a,low,-1),F=vertex(q,low,-1),G=vertex(q,high,-1),H=vertex(a,high,-1)
  b.face(A,B,C,D,color,tag)
  b.face(F,E,H,G,color,tag)
  b.face(D,C,G,H,color,tag)
  if(underside) b.face(E,F,B,A,color,tag)
  b.face(E,A,D,H,color,tag)
  b.face(B,F,G,C,color,tag)
}
function box(b,x,y,z,w,h,d,color,tag=S.rust){
  finishPlain(b,tag,()=>b.box(x,y,z,w,h,d,color,tag))
}
function brace(b,a,q,w,d,color,tag=S.rust){
  finishPlain(b,tag,()=>b.beam(a,q,w,d,color,tag))
}
function solid(blocks,a,q,v,width){
  blocks.push({rings:[rect(...railXY((a+q)/2,v),q-a,width,I.a)]})
}

const bridgeStart=162.55,bridgeEnd=180.8
function track(b,blocks,part){
  const a=part*length/3,q=(part+1)*length/3
  const stop=Math.min(q,bridgeStart),start=Math.max(a,bridgeEnd)
  // The cut below the railway is a road. Keep its whole skewed crossing
  // free of the 2-D walking solids used to protect the working incline.
  for(const [x,y] of [[a,stop],[start,q]]) if(y>x){
    solid(blocks,x,y,0,8.12)
    span(b,x,y,0,7.61,-1.31,.052,0x94816e,S.earth,I.base,false)
    for(const s of both) span(b,x,y,3.91*s,.36,-1.31,.23,stone,S.ashlar,I.base,false)
  }
  for(const s of both){
    const v=s*railOffset
    for(const j of both){
      span(b,a,q,v+j*gauge,.089,.2,.34,0x615347,S.rust)
      span(b,a,q,v+j*gauge,.128,.34,railHead,0xbbb5a3,S.rust)
    }
    span(b,a,q,v,.114,.2,.312,0x655f57,S.rust)
    span(b,a,q,v,.054,.312,.345,black,S.rust)
    span(b,a,q,.146*s,.048,.213,.26,0x484742,S.rust)
    const from=Math.max(a,11),to=Math.min(q,length-11)
    for(const h of [.73,1.36]) span(b,from,to,3.91*s,.056,h-.03,h+.03,iron,S.rust)
    for(let i=0;i<50;i++){
      const x=11+i*(length-22)/49
      if(x>=a&&x<q) box(b,x,railY(x)+.77,3.91*s,.076,1.32,.076,iron)
    }
  }
  // Common oak sleepers across both tracks, pitched to stay in contact
  // with the bed. The buried underside is never visible.
  for(let i=0;i<100;i++){
    const u=a+(i+.5)*(q-a)/100
    span(b,u-.097,u+.097,0,6.14,.05,.201,i%3?0x76513a:0x684937,S.woodDeck,I.base,false)
  }
}

export function elevador(segment,floor){
  if(![0,1,2].includes(segment)) throw new RangeError('Expected an incline section 0, 1 or 2')
  const b=new Batch(),blocks=[]
  b.in(I.x,0,I.z,I.a,()=>{
    track(b,blocks,segment)
    if(segment===0) lowerStation(b,blocks,floor)
    else if(segment===2) upperStation(b)
    if(segment!==0) bridge(b,segment,floor)
  })
  return landmarkMesh(b,blocks)
}

// The downhill approach and the arch under the stairs are both visible
// from this separate plate-girder span. Its fixed bed follows the cars,
// while the abutments sink into the independently graded road cutting.
function bridge(b,part,floor){
  const split=2*length/3
  const a=part===1?bridgeStart:split,q=part===1?split:bridgeEnd
  span(b,a,q,0,8.07,-.195,.052,0x535756,S.rust)
  for(const s of both){
    span(b,a,q,3.98*s,.13,-.389,.088,iron,S.rust)
    span(b,a,q,3.98*s,.218,-.413,-.351,black,S.rust)
    span(b,a,q,2.4*s,.21,-.367,-.195,iron,S.rust)
    span(b,a,q,3.91*s,.055,.236,.297,iron,S.rust)
    for(let i=0;i<60;i++){
      const u=bridgeStart+(bridgeEnd-bridgeStart)*(i+.5)/60
      if(u<a||u>=q) continue
      box(b,u,railY(u)+.72,3.91*s,.029,1.31,.029,iron)
      if(i%6===0){
        box(b,u,railY(u)-.175,4.063*s,.084,.368,.067,black)
        if(s===1) box(b,u,railY(u)-.269,0,.146,.119,7.96,iron)
      }
    }
  }
  const end=part===1?bridgeStart:bridgeEnd,dir=part===1?-1:1
  const foot=(u,v)=>floor(...railXY(u,v))
  // Return walls back into the hill. The uphill pier is much taller than
  // its twin, and the skew of the road makes opposite corners differ too.
  const lengthInBays=dir>0?16:9
  for(let i=0;i<lengthInBays;i++){
    const u=end+dir*(i+.5)*1.25
    let low=-1
    for(const x of [u-.625,u,u+.625]) for(let v=-4;v<=4;v++) low=Math.min(low,foot(x,v)-railY(x)-.54)
    span(b,u-.625,u+.625,0,8.11,low,-.16,dark,S.ashlar,I.base,false)
  }
  const u=end+.62*dir
  // The projecting cap also covers the exposed rail-bed cut at the span.
  span(b,u-.674,u+.674,0,8.32,-1.34,-.14,stone,S.stone)
  // Carry the limewash across the inner face at road level, even where
  // the carriageway climbs diagonally between the two corners.
  b.in(end-dir*.016,0,0,dir*Math.PI/2,()=>{
    for(let i=0;i<8;i++){
      const a=i-4,q=a+1,lo=foot(end,a*dir),hi=foot(end,q*dir)
      b.face([a,lo-.41,0],[q,hi-.41,0],[q,hi+.692,0],[a,lo+.692,0],cream,S.ashlar)
    }
  })
  for(const s of both){
    const y=foot(end,4*s)
    const top=railY(end)-1.328,bottom=y+.694
    if(top>bottom) box(b,end-dir*.037,(top+bottom)/2,s*3.86,.112,top-bottom,.38,stone,S.ashlar)
    // Pale limewash and striped corner plates at bumper height.
    box(b,u,y-.04,s*4.06,1.24,1.48,.037,cream,S.ashlar)
    // Face oncoming traffic at the corner. A plate flush to the wall's
    // flank would disappear into the steep uphill shoulder.
    b.in(end-.035*dir,y,4.072*s,(s>0?0:Math.PI)+dir*s*.63,()=>{
      box(b,0,.94,0,.23,1.14,.056,black)
      for(let j=0;j<4;j++) b.face([-.113,.434+j*.258,.032],[.113,.54+j*.258,.032],
        [.113,.657+j*.258,.032],[-.113,.551+j*.258,.032],0xf1bc37,S.rust)
    })
  }
}

// A clay gable with an actual soffit. Reversing the far slope keeps the
// roof visible from above and the timber ceiling visible on board.
function canopy(b,a,q,y0,y1,half,rise){
  for(const s of both){
    const ridge=[a,y0+rise,0],far=[q,y1+rise,0],edge=[a,y0,half*s],last=[q,y1,half*s]
    const corners=s>0?[edge,last,far,ridge]:[ridge,far,last,edge]
    b.face(...corners,0xbb5c3a,S.roof)
    b.face(...corners.reverse().map(([x,y,z])=>[x,y-.134,z]),0x955d3a,S.woodDeck)
    brace(b,edge,last,.218,.14,green,S.woodDeck)
    for(const [x,y] of [[a,y0],[q,y1]]) brace(b,[x,y,half*s],[x,y+rise,0],.25,.25,green,S.woodDeck)
  }
  brace(b,[a,y0+rise,0],[q,y1+rise,0],.162,.184,0x93492e,S.roof)
}

// A bent is one load-bearing frame. Both knees enter a continuous tie
// underneath the rafters. The timber seats overlap the post and the tie,
// including on the downhill side of the pitched roof.
function bent(b,u,eave,half,post,rise,upper){
  const y=eave-.241,knee=upper ? .927 : 1.425
  box(b,u,y,0,.225,.261,2*post+.16,green,S.woodDeck)
  for(const s of both){
    const z=s*post
    brace(b,[u,eave-.192,half*s],[u,eave+rise-.192,0],.18,.185,green,S.woodDeck)
    brace(b,[u,y-knee,z],[u,y,s*(post-knee)],.136,.16,cream,S.woodDeck)
    box(b,u,y-knee-.068,z,.236,.149,.27,green)
    box(b,u,y-.088,s*(post-knee),.248,.152,.26,green)
    box(b,u,y-.177,z,.276,.163,.325,green)
    box(b,u,y-.252,z,.279,.042,.328,brass)
  }
}

// Meet the curved service road without a raised corner intruding into it.
// The calçada and perimeter flags are coplanar, with no overlapping faces.
function forecourt(b){
  const bounds=[-lowerWidth/2,-4.38,-1,1,4.38,lowerWidth/2]
  for(let i=1;i<bounds.length;i++){
    const a=bounds[i-1],q=bounds[i],inside=i>1&&i<bounds.length-1
    const A=[lowerEdge(a),lowerY,a],B=[lowerEdge(q),lowerY,q]
    const C=[B[0]+.39,lowerY,q],D=[A[0]+.39,lowerY,a]
    b.face(A,B,C,D,stone,S.slabs)
    b.face(D,C,[0,lowerY,q],[0,lowerY,a],inside?0xded6c4:stone,inside?S.calçada:S.slabs)
    b.face([A[0],I.base-.2,a],[B[0],I.base-.2,q],B,A,stone,S.stone)
    if(!inside){
      const v=a<0?a:q,u=lowerEdge(v)
      const edge=[[u,I.base-.2,v],[0,I.base-.2,v],[0,lowerY,v],[u,lowerY,v]]
      b.face(...(v<0?edge.reverse():edge),stone,S.stone)
    }
  }
}

function lowerStation(b,blocks,floor){
  const base=I.base
  canopy(b,-3.7,11.38,base+6.01,base+10.98,5.27,2.17)
  const columns=[-3.23,1.46,6.16,10.85]
  const eaves=u=>base+6.01+(u+3.7)*(10.98-6.01)/15.08
  for(const u of columns) bent(b,u,eaves(u),5.27,4.879,2.17,false)
  forecourt(b)
  // Two stucco wings with glazed ticket hatches and climbing stone
  // plinths. The opening between them stays walkable up to the track gate.
  for(const s of both){
    const v=s*7.61
    solid(blocks,-2.31,8.42,v,4.86)
    solid(blocks,0,11.1,s*4.65,1.22)
    let toe=base-.32
    for(const u of [-2.31,1,4,8.42]) for(const z of [-2.43,0,2.43]) toe=Math.min(toe,floor(...railXY(u,v+z))-.28)
    const head=base+1.23
    box(b,3.055,(toe+head)/2,v,10.73,head-toe,4.86,stone,S.ashlar)
    box(b,3.055,head,v,10.83,.146,4.94,light,S.stone)
    box(b,3.055,base+3.285,v,10.54,4.18,4.67,0xffedc7,S.stucco)
    box(b,3.055,base+5.33,v,10.86,.24,4.92,cream,S.stone)
    tiledHipRoof(b,3.055,base+5.45,v,11.12,5.22,1.55,0xad4f34)
    b.in(-2.218,base,v,Math.PI/2,()=>{
      box(b,0,2.55,.09,2.32,2.64,.157,green,S.door)
      b.panel(0,2.6,.176,2.03,2.263,pane,S.glass)
      for(const j of both){
        box(b,j*.385,2.6,.204,.065,2.3,.085,cream,S.door)
        box(b,j*1.382,2.625,.116,.265,2.759,.214,light,S.stone)
      }
      for(const y of [2.28,3.16]) box(b,0,y,.226,2.036,.068,.071,cream,S.woodDeck)
      box(b,0,4.081,.132,3.242,.186,.368,stone,S.stone)
      box(b,0,1.34,.229,2.768,.17,.566,oak,S.woodDeck)
    })
    for(let j=0;j<3;j++){
      const u=3.046*j-.85,h=base+3.19+j*.48
      b.in(u,h,s*9.952,s<0?Math.PI:0,()=>{
        box(b,0,0,.03,1.535,1.94,.104,green,S.door)
        b.panel(0,0,.094,1.3,1.72,pane,S.glass)
        box(b,0,0,.121,.07,1.732,.064,cream,S.door)
        box(b,0,.166,.126,1.34,.074,.062,cream,S.woodDeck)
      })
    }
    for(const u of columns){
      const z=4.879*s,foot=Math.min(railY(u),floor(...railXY(u,z)))-.235,eave=eaves(u)
      if(u<0) solid(blocks,u-.193,u+.193,z,.405)
      box(b,u,foot+.37,z,.389,.94,.403,dark,S.stone)
      box(b,u,(foot+eave)/2,z,.225,eave-foot,.225,green,S.rust)
    }
    // Narrow stepped boarding platforms behind the safety barrier. Each
    // tread is level, each rise follows the pitch of the carriage doors.
    for(let i=0;i<30;i++){
      const u=(i+.5)*.37,y=railY(u)
      box(b,u,y-.56,s*4.639,.37,1.652,1.178,stone,S.stone)
      if(i%4===0) box(b,u,y+.777,4.143*s,.052,1.12,.052,iron)
    }
    span(b,.1,10.6,4.143*s,.081,1.316,1.393,oak,S.woodDeck)
  }
  b.in(-3.29,base,0,Math.PI/2,()=>{
    b.tri([-5.25,6.023,0],[5.25,6.023,0],[0,8.217,0],cream,S.stucco)
    b.tri([5.25,6.023,0],[-5.25,6.023,0],[0,8.217,0],oak,S.woodDeck)
    for(let j=-10;j<=10;j++){
      const h=1.907-Math.abs(j)*.173
      box(b,j*.424,6.01+h/2,.055,.084,h,.104,oak,S.door)
    }
    box(b,0,5.919,.108,10.343,.436,.33,green,S.woodDeck)
    for(const j of both) box(b,0,5.919+.188*j,.275,10.34,.059,.054,brass)
  })
  // Low railing in front of the buffers separates people from the rack.
  for(let j=-3;j<=3;j++) box(b,0,base+.651,j*1.706,.1,1.264,.105,green)
  box(b,0,base+1.264,0,.146,.104,10.41,oak,S.woodDeck)
  box(b,0,base+.209,0,.155,.224,10.46,stone,S.stone)
}

function upperStation(b){
  const a=length-11.2,q=length,roof=5.1
  box(b,q+upperDepth/2,upperY-.644,0,upperDepth-.05,1.045,upperWidth-.05,0xcebea2,S.ashlar)
  box(b,q+upperDepth/2,upperY-.061,0,upperDepth,.122,upperWidth,0xdacdb6,S.slabs)
  canopy(b,a,q+.57,railY(a)+roof,railY(q)+roof+.57*slope,3.985,1.338)
  const columns=Array.from({length:4},(_,i)=>a+.39+i*3.57)
  for(const u of columns) bent(b,u,railY(u)+roof,3.985,3.76,1.338,true)
  for(const s of both){
    const v=3.76*s
    for(const u of columns){
      const y=railY(u)
      box(b,u,y+2.55,v,.164,5.22,.187,green)
      box(b,u,y+.47,v,.357,.94,.38,stone,S.stone)
      box(b,u,y+.975,v,.388,.141,.428,light,S.stone)
    }
    span(b,a,q,v,.188,4.72,5.068,green,S.woodDeck)
    for(let j=0;j<28;j++){
      const u=a+(j+.5)*.4
      box(b,u,railY(u)+.274,3.57*s,.4,.7,.816,stone,S.ashlar)
      if(j%2===0) box(b,u,railY(u)+1.146,3.938*s,.049,1.31,.064,green)
    }
    span(b,a,q,3.938*s,.077,1.711,1.792,oak,S.woodDeck)
  }
  b.in(q,railY(q),0,-Math.PI/2,()=>{
    box(b,0,-.418,0,8.18,1.08,.189,stone,S.ashlar)
    b.tri([-3.87,5.052,0],[3.87,5.052,0],[0,6.342,0],cream,S.stucco)
    b.tri([3.87,5.052,0],[-3.87,5.052,0],[0,6.342,0],oak,S.woodDeck)
    for(let j=-8;j<=8;j++){
      const h=1.238-Math.abs(j)*.143
      box(b,j*.403,5.052+h/2,.043,.095,h,.125,green,S.door)
    }
    box(b,0,4.69,.048,7.881,.75,.22,green,S.woodDeck)
    for(const j of both) box(b,0,4.69+j*.322,.173,7.88,.059,.058,brass)
    for(let i=-6;i<=6;i++) box(b,.605*i,.637,0,.085,1.274,.137,green)
    box(b,0,1.267,0,7.86,.107,.158,oak,S.woodDeck)
    box(b,0,.24,0,7.861,.325,.182,stone,S.stone)
  })
}

// One mesh for both cars. Its origin is the centre of its track on railY,
// +X uphill, +Y plumb. The floor is stepped rather than pitched like the
// chassis. Single-sided glazing faces out so the passenger sees the ride.
export function carriage(){
  const b=new Batch(),end=4.375
  const side=(z,w,lo,hi,color,tag)=>span(b,-end,end,z,w,lo,hi,color,tag,0)
  side(0,1.975,.979,1.156,black,S.rust)
  for(let i=0;i<7;i++){
    const x=(i-3)*1.25,y=x*slope
    box(b,x,y+1.182,0,1.25,.586,2.214,0x865532,S.woodDeck)
    if(i>0&&i<6){
      box(b,x+.262,y+1.637,0,.341,.325,1.91,0x814925,S.woodDeck)
      box(b,x+.262,y+1.854,0,.433,.12,1.95,oak,S.woodDeck)
      box(b,x+.46,y+2.035,0,.101,.348,1.95,0x925429,S.woodDeck)
    }
  }
  for(const s of both){
    const z=s*1.126
    side(z,.13,.636,1.22,iron,S.rust)
    side(z,.206,1.215,1.394,oak,S.woodDeck)
    side(z,.096,1.39,2.295,cream,S.door)
    side(z,.172,2.281,2.376,oak,S.woodDeck)
    side(z,.172,3.575,3.784,green,S.woodDeck)
    side(z,.205,3.784,3.877,oak,S.woodDeck)
    side(z,.222,3.876,3.99,green,S.woodDeck)
    for(let i=0;i<7;i++){
      const x=-end+i*1.25,q=x+1.25
      const window=[ [x,2.36+x*slope,z],[q,2.36+q*slope,z],
        [q,3.58+q*slope,z],[x,3.58+x*slope,z] ]
      b.face(...(s>0?window:window.reverse()),pane,S.glass)
      const u=x+.625,h=u*slope
      box(b,u,h+1.84,s*1.179,.875,.421,.042,brass)
      box(b,u,h+1.84,s*1.208,.767,.318,.032,0xf6e6c1,S.woodDeck)
      box(b,x+1.054,q*slope+2.084,s*1.241,.175,.038,.058,brass)
    }
    for(let i=0;i<8;i++){
      const x=-end+i*1.25,h=x*slope
      box(b,x,h+2.517,z,.102,2.392,.196,green,S.door)
      box(b,x,h+2.547,s*1.238,.034,2.177,.036,oak,S.door)
    }
    // Wheel centre offset is measured normal to the inclined rail head.
    for(const x of [-3.208,2.972]){
      const r=.374,h=x*slope+railHead+r*Math.hypot(1,slope)
      finishPlain(b,S.rust,()=>{
        b.tube([[x,h,s*(gauge-.077)],[x,h,s*(gauge+.099)]],r,black,14)
        b.tube([[x,h,s*(gauge+.095)],[x,h,s*(gauge+.179)]],.22,0x7d786d,10)
      })
    }
    // Rounded green coach roof, edged in varnished wood. A separate set
    // of inward faces keeps the passenger compartment shaded.
    const tip=4.82,ribs=[[0,4.291],[.863,4.193],[1.245,4.07],[1.392,3.981]]
    for(let i=1;i<ribs.length;i++){
      const [a,y]=ribs[i-1],[q,h]=ribs[i]
      const face=[[-tip,h-tip*slope,s*q],[tip,h+tip*slope,s*q],[tip,y+tip*slope,s*a],[-tip,y-tip*slope,s*a]]
      if(s<0) face.reverse()
      b.face(...face,green,S.rust)
      b.face(...face.reverse().map(([x,y,z])=>[x,y-.063,z]),oak,S.woodDeck)
      for(const edge of both){
        const x=tip*edge,H=y+x*slope,K=h+x*slope
        const lip=[[x,H,s*a],[x,K,s*q],[x,K-.063,s*q],[x,H-.063,s*a]]
        b.face(...(s===edge?lip:lip.reverse()),green,S.rust)
      }
    }
    span(b,-tip,tip,s*1.393,.095,3.887,4.017,oak,S.woodDeck,0)
    b.in(end*s,end*s*slope,0,-s*Math.PI/2,()=>{
      box(b,0,1.104,0,2.339,1.031,.163,green,S.woodDeck)
      box(b,0,1.919,.013,2.342,.921,.135,cream,S.door)
      b.panel(0,2.983,.025,2.277,1.315,pane,S.glass)
      for(const j of both){
        box(b,j*1.056,2.941,.091,.119,1.297,.143,oak,S.door)
        box(b,j*.878,1.568,.615,.077,.859,.088,iron)
        box(b,j*.655,.948,.53,.288,.253,.309,black)
        finishPlain(b,S.rust,()=>b.tube([[j*.73,1.827,.056],[j*.73,1.827,.268]],[.138,.19],brass,12))
        b.disc(j*.73,1.827,.274,.14,0xffe6aa,12,.14,0,2*Math.PI,S.glass)
      }
      for(const y of [1.435,2.321,3.648]) box(b,0,y,.093,2.37,.108,.112,green,S.woodDeck)
      box(b,0,3.829,0,2.476,.311,.176,green,S.woodDeck)
      b.tri([-1.315,3.977,0],[1.315,3.977,0],[0,4.253,0],green,S.woodDeck)
      b.tri([1.315,3.977,0],[-1.315,3.977,0],[0,4.253,0],oak,S.woodDeck)
      box(b,0,1.145,.336,2.025,.194,.653,iron)
      box(b,0,1.954,.615,1.844,.071,.089,brass)
    })
  }
  return landmarkMesh(b,[])
}
