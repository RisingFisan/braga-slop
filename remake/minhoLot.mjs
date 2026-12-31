import {A,xy,local,columns,bays,lamps,shelters,ramp,drop,walks} from '../src/world/sites/minhocenter.js'
import {rect,hash} from '../src/core/math.js'
import {CARS} from '../src/vehicles/models.js'
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {finishPlain,landmarkMesh} from './masonry.mjs'
import {clump} from './shrub.mjs'

const {u,half:r,top,end}=ramp,depth=drop-.1
const sides=[-1,1],metal=0x465059,white=0xf5f2e7,yellow=0xffbc28
const solid=(x,z,w,d)=>({rings:[rect(...xy(x,z),w,d,A)]})
// Both original pedestrian banks run beside the front wall instead of
// through the mall interior. Keep their longitudinal top/base endpoints and
// 4 m clear rectangular width, moved outside to an inferred offset of 5.7 m.
// The east bank's first half metre steps clear of the entrance canopy column.
const WALK_V=5.7,BANK_HALF=2,BANK_TRUSS=.16,BANK_EDGE=BANK_HALF+BANK_TRUSS
const TREADS=44,TOP_STOP=1,LANDING=1.4,NOTCH_LENGTH=.5,NOTCH_EDGE=4.9
const banks=walks.map((w,i)=>{
  const length=Math.abs(w.base-w.top)
  return {top:w.top,base:w.base,hand:w.hand,mid:w.mid,length,v:WALK_V,notch:i===1}
})
function bankClear(w,s){
  if(w.notch&&s<NOTCH_LENGTH) return [NOTCH_EDGE-WALK_V,BANK_HALF]
  return [-BANK_HALF,BANK_HALF]
}
function bankAt(a,b){
  for(const w of banks){
    const s=(a-w.top)*w.hand
    if(s<0||s>w.length) continue
    const l=b-WALK_V,[lo,hi]=bankClear(w,s)
    if(l>=lo-1e-6&&l<=hi+1e-6) return {w,s,l}
  }
  return null
}
// The two shaft bases reach under the angled storefront wings. A visitor
// already walking on the mall floor above is never the lower pedestrian.
function inMinhoFront(a,b){
  if(a>21.114&&a<31.775) return b<.077+(a-21.114)*(7.307-.077)/(31.775-21.114)
  if(a>85.322&&a<93.037) return b<6.094+(a-85.322)*(1.065-6.094)/(93.037-85.322)
  return false
}
export const walkRings=banks.map(w=>{
  let poly
  if(!w.notch) poly=[[w.top,WALK_V-BANK_EDGE],[w.base,WALK_V-BANK_EDGE],
    [w.base,WALK_V+BANK_EDGE],[w.top,WALK_V+BANK_EDGE]]
  else{
    const inner=WALK_V-BANK_EDGE,notch=NOTCH_EDGE-BANK_TRUSS,outer=WALK_V+BANK_EDGE
    const cut=w.top+w.hand*NOTCH_LENGTH
    poly=[[w.base,inner],[cut,inner],[cut,notch],[w.top,notch],[w.top,outer],[w.base,outer]]
  }
  return poly.flatMap(([a,b])=>xy(a,b))
})
export const lotCentre=xy(65,60)
export const deckOrigin=xy(0,0)
export const rampRing=solid(u,(top+end)/2,2*r,end-top).rings[0]
// The two snapshot access roads end at local v=19 and 28.1. The
// original garage switches levels ahead of the parapet at u=-23.
export const frontageRing=solid(-26,56,18,110).rings[0]
const portal=v=>v>15&&v<23.4||v>24.2&&v<33
const stairs=v=>Math.abs(v-12.5)<2.12
export function frontageHeight(x,z,level){
  if(x<1850||x>1975||z<920||z>966) return
  const [a,b]=local(x,z)
  if(a< -35||a> -17||b<1||b>111) return
  if(stairs(b)&&a< -23) return level-depth*(-23-a)/12
  return a>=-23?level:level-depth
}
export const garageWalls=[]
export function inLot(x,z){
  return Math.abs(x-lotCentre[0])<88&&Math.abs(z-lotCentre[1])<112
}
export function garageLevel(x,z,lower,walking=false){
  const [a,b]=local(x,z)
  if(a< -13) return a< -23?a>=-26.5&&portal(b):lower&&b>=1&&b<=111
  if(walking) for(const w of banks){
    const s=(a-w.top)*w.hand,l=b-WALK_V
    if(s<-TOP_STOP-1e-6||s>w.length+1e-6) continue
    if(s<0){
      const [lo,hi]=bankClear(w,0)
      if(l>=lo-1e-6&&l<=hi+1e-6) return false
      continue
    }
    const [lo,hi]=bankClear(w,s)
    if(l<lo-1e-6||l>hi+1e-6) continue
    if(lower===false&&inMinhoFront(a,b)) continue
    return true
  }
  const throat=Math.abs(a-u)<r&&b>=top&&b<end
  if(Math.abs(a-u)<r&&b>=top-2.7&&b<top) return false
  return throat||lower&&a>=-13&&a<=140&&b>=1&&b<=112
}
export function garageDrop(x,z){
  const [a,b]=local(x,z)
  const bank=bankAt(a,b)
  if(bank) return depth*bank.s/bank.w.length
  return Math.abs(a-u)<r+.16&&b>=top-2.7&&b<end?depth*Math.max(0,(b-top)/(end-top)):depth
}
const walls=[[-18,1.4,10,.6],[-18,110.7,10,.6],[139.6,56.5,.5,111],[63.5,1.4,152,.6],[63.5,111.5,152,.6],
  [u,55.9,7.44,.36],...sides.map(k=>[u+k*r,73.45,.32,35.1])]
for(const p of walls) garageWalls.push(solid(...p))
const facadePosts=[1.6,9.95,14.8,23.8,33.3,41,49,57,65,73,81,89,97,105,110.6]
const bollards=[15.3,23.1,24.5,32.7]
for(const v of bollards) garageWalls.push(solid(-23.6,v,.22,.22))
garageWalls.push(solid(-29.5,23.8,8.6,2.1))
for(const v of facadePosts) garageWalls.push(solid(-22.8,v,.6,.6))
for(const [lo,hi] of [[1,15],[23.4,24.2],[33,111]]) garageWalls.push(solid(-23,(lo+hi)/2,.3,hi-lo))
for(const v of [15,23.4,24.2,33]) garageWalls.push(solid(-24.75,v,3.5,.15))
const posts=columns.filter(([x,z])=>z<110)
for(const [x,z] of posts) garageWalls.push(solid(x,z,.62,.62))
// Keep both pedestrian shafts open along their centre line, closed across
// the top head and guarded around the surface rim. The lower steelwork
// encloses a 1 m dead-band behind each top landing so a garage walker can
// never enter the level-switch zone from underneath.
const bankRect=(w,s0,s1,l0,l1)=>{
  const a=w.top+w.hand*s0,b=w.top+w.hand*s1
  return solid((a+b)/2,WALK_V+(l0+l1)/2,Math.abs(b-a),Math.abs(l1-l0))
}
// Keep plaza-level footprints out of the two storefront wings that overhang
// the lower ends of the shafts. Lower garage collision keeps the full shaft.
const frontLines=[
  (a,b)=>b-(.077+(a-21.114)*(7.307-.077)/(31.775-21.114)),
  (a,b)=>b-(6.094-(a-85.322)*(6.094-1.065)/(93.037-85.322))
]
function clippedRectOutside(u0,u1,v0,v1,line){
  const poly=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],out=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],fa=line(a[0],a[1]),fb=line(b[0],b[1])
    if(fa>=0) out.push(a)
    if((fa>=0)!==(fb>=0)){
      const t=fa/(fa-fb)
      out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])
    }
  }
  return {rings:[out.flatMap(([a,b])=>xy(a,b))]}
}
const bankBlocks=[],bankLower=[]
for(const w of banks){
  const L=w.length,notch=w.notch
  const fullInner=[-BANK_EDGE,-BANK_HALF],outer=[BANK_HALF,BANK_EDGE]
  if(!notch){
    for(const [l0,l1] of [fullInner,outer]){
      bankLower.push(bankRect(w,-TOP_STOP-.08,L,l0,l1))
    }
    bankLower.push(bankRect(w,-TOP_STOP-.08,-TOP_STOP+.08,-BANK_EDGE,BANK_EDGE))
    bankBlocks.push(bankRect(w,0,18,fullInner[0],fullInner[1]))
    bankBlocks.push(bankRect(w,0,L+.16,outer[0],outer[1]))
    bankBlocks.push(clippedRectOutside(30,30.16,5.7-BANK_EDGE,5.7+BANK_EDGE,frontLines[0]))
  }else{
    const notchInner=[NOTCH_EDGE-WALK_V-BANK_TRUSS,NOTCH_EDGE-WALK_V]
    const transition=[-BANK_EDGE,NOTCH_EDGE-WALK_V]
    bankLower.push(bankRect(w,-TOP_STOP-.08,NOTCH_LENGTH+.08,notchInner[0],notchInner[1]))
    bankLower.push(bankRect(w,NOTCH_LENGTH-.08,NOTCH_LENGTH+.08,transition[0],transition[1]))
    bankLower.push(bankRect(w,NOTCH_LENGTH-.08,L,fullInner[0],fullInner[1]))
    bankLower.push(bankRect(w,-TOP_STOP-.08,L,outer[0],outer[1]))
    bankLower.push(bankRect(w,-TOP_STOP-.08,-TOP_STOP+.08,notchInner[0],outer[1]))
    bankBlocks.push(bankRect(w,0,NOTCH_LENGTH+.08,notchInner[0],notchInner[1]))
    bankBlocks.push(bankRect(w,NOTCH_LENGTH-.08,NOTCH_LENGTH+.08,transition[0],transition[1]))
    bankBlocks.push(bankRect(w,NOTCH_LENGTH-.08,20,fullInner[0],fullInner[1]))
    bankBlocks.push(bankRect(w,0,L+.16,outer[0],outer[1]))
    bankBlocks.push(clippedRectOutside(87.3,87.46,5.7-BANK_EDGE,5.7+BANK_EDGE,frontLines[1]))
  }
}
garageWalls.push(...bankLower)
export const garageCars=[]
for(const {u:x,v:z,hand} of bays){
  const seed=hash(x*100,z*100)>>>0
  if(seed%6||x< -10||z>109||Math.abs(x-u)<8) continue
  const model=(seed>>>5)&1,{w,len}=CARS[model],a=A+hand*Math.PI/2
  const [X,Z]=xy(x,z)
  garageCars.push({kind:'parked',x:X,z:Z,a,scale:1,model,paint:(seed>>>7)%8,drop:depth})
  garageWalls.push({rings:[rect(X,Z,w,len,a)]})
}

function drawPedestrianBanks(b){
  const bx=(x,y,z,w,h,d,c,t=S.rust)=>b.box(x,y,z,w,h,d,c,t)
  const V=WALK_V
  const quad=(a,p1,p2,d,col,tag,out)=>{
    const e1=[p1[0]-a[0],p1[1]-a[1],p1[2]-a[2]]
    const e2=[d[0]-a[0],d[1]-a[1],d[2]-a[2]]
    const n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]]
    if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0) b.face(a,d,p2,p1,col,tag)
    else b.face(a,p1,p2,d,col,tag)
  }
  for(const w of banks){
    const L=w.length,run=L/TREADS,rise=depth/TREADS
    const ys=s=>-depth*s/L
    const at=(s,l,y)=>[w.top+w.hand*s,y,V+l]
    const sl=(s,l,o)=>[w.top+w.hand*s,ys(s)+o,V+l]
    const boxSlope=(w,s0,s1,l0,l1,o0,o1,c,t=S.rust)=>{
      const A=sl(s0,l0,o0),B=sl(s1,l0,o0),C=sl(s1,l1,o0),D=sl(s0,l1,o0)
      const E=sl(s0,l0,o1),F=sl(s1,l0,o1),G=sl(s1,l1,o1),H=sl(s0,l1,o1)
      quad(E,F,G,H,c,t,[0,1,0]);quad(A,B,C,D,c,t,[0,-1,0])
      quad(A,B,F,E,c,t,[0,0,-1]);quad(D,C,G,H,c,t,[0,0,1])
      quad(A,D,H,E,c,t,[-w.hand,0,0]);quad(B,C,G,F,c,t,[w.hand,0,0])
    }
    // Under-truss soffit and the dark treads. Each tread top sits on
    // the linear 20% walking grade at its own centre (4.4 m over 22 m).
    boxSlope(w,0,L,-BANK_EDGE,BANK_EDGE,-.18,-.12,0x343b40)
    for(let j=0;j<TREADS;j++){
      const s0=j*run,s1=(j+1)*run
      const [l0,l1]=bankClear(w,s0+run*.5)
      const y=-depth*(j+.5)/TREADS,prev=j===0?0:y+rise
      quad(at(s0,l0,y),at(s1,l0,y),at(s1,l1,y),at(s0,l1,y),0x4b545a,S.rust,[0,1,0])
      const nose=Math.min(s1,s0+run*.16)
      quad(at(s0,l0,y+.006),at(nose,l0,y+.006),at(nose,l1,y+.006),at(s0,l1,y+.006),yellow,S.rust,[0,1,0])
      quad(at(s0,l0,y),at(s0,l1,y),at(s0,l1,prev),at(s0,l0,prev),0x2f363b,S.rust,[w.hand,0,0])
    }
    const lastTop=-depth*(TREADS-.5)/TREADS
    quad(at(L,-BANK_HALF,-depth),at(L,BANK_HALF,-depth),at(L,BANK_HALF,lastTop),at(L,-BANK_HALF,lastTop),
      0x2f363b,S.rust,[w.hand,0,0])
    // Level top and P-1 landings outside the 22 m original run.
    const [cl0,cl1]=bankClear(w,0)
    const topU=w.top-w.hand*LANDING/2
    bx(topU,.014-.02,V+(cl0+cl1)/2,LANDING,.04,cl1-cl0,0xc9c6bb,S.stone)
    bx(w.top-w.hand*.1,.006,V+(cl0+cl1)/2,.2,.036,cl1-cl0,0x879296,S.rust)
    const botU=w.top+w.hand*(L+LANDING/2)
    bx(botU,-depth+.014-.015,V,LANDING,.03,BANK_HALF*2,0xc9c6bb,S.stone)
    bx(w.top+w.hand*(L+.1),-depth+.009,V,.2,.036,BANK_HALF*2,0x879296,S.rust)
    // Sloping escalator balustrades. The glass and handrail remain inside
    // the 4.32 m structural opening; the clear walking width is 4 m.
    const sideStrip=(lEdge,s0,s1)=>{
      const sg=Math.sign(lEdge)
      const la=lEdge,lb=lEdge+sg*BANK_TRUSS
      const l0=Math.min(la,lb),l1=Math.max(la,lb),lc=(l0+l1)/2
      boxSlope(w,s0,s1,l0,l1,-.18,.16,0x424a50)
      boxSlope(w,s0,s1,lc-.025,lc+.025,.16,.9,0x8eafb7,S.glass)
      boxSlope(w,s0,s1,lc-.045,lc+.045,.13,.2,0xaab3b5)
      boxSlope(w,s0,s1,lc-.075,lc+.075,.9,.99,0x23292e)
      const n=Math.max(2,Math.round((s1-s0)/2.2))
      for(let j=0;j<=n;j++){
        const s=s0+(s1-s0)*j/n,base=ys(s)+.16,top=ys(s)+.91
        bx(w.top+w.hand*s,(base+top)/2,V+lc,.07,top-base,.07,0x4e585e,S.rust)
      }
    }
    if(!w.notch){
      sideStrip(-BANK_HALF,0,L)
      sideStrip(BANK_HALF,0,L)
    }else{
      sideStrip(BANK_HALF,0,L)
      sideStrip(NOTCH_EDGE-V,0,NOTCH_LENGTH)
      sideStrip(-BANK_HALF,NOTCH_LENGTH,L)
      // Close the short notch step around the entrance canopy column.
      const s=NOTCH_LENGTH,u=w.top+w.hand*s,l0=-BANK_EDGE,l1=NOTCH_EDGE-V
      const vc=V+(l0+l1)/2,dv=l1-l0
      bx(u,ys(s)-.09,vc,.12,.18,dv,0x424a50,S.rust)
      bx(u,.46,vc,.08,1.12,dv-.02,0x8eafb7,S.glass)
      bx(u,1.06,vc,.14,.08,dv,0x23292e,S.rust)
      bx(u,.04,vc,.12,.08,dv,0xaab3b5,S.rust)
    }
    // Plaza-level rim fence around the open garage ceiling slots.
    const rimSide=(lEdge,s0,s1)=>{
      const sg=Math.sign(lEdge),lc=lEdge+sg*.06
      const u=w.top+w.hand*(s0+s1)/2,v=V+lc,len=s1-s0
      bx(u,.5,v,len,1.08,.1,0x8eafb7,S.glass)
      bx(u,1.07,v,len+.04,.08,.14,0x323a3f,S.rust)
      bx(u,.04,v,len+.02,.1,.12,0x424a50,S.rust)
      const n=Math.max(1,Math.round(len/2.8))
      for(let j=0;j<=n;j++){
        const s=s0+len*j/n
        bx(w.top+w.hand*s,.55,v,.07,1.14,.07,0x465059,S.rust)
      }
    }
    rimSide(BANK_EDGE,0,L)
    if(!w.notch) rimSide(-BANK_EDGE,0,18)
    else{
      rimSide(NOTCH_EDGE-V-BANK_TRUSS,0,NOTCH_LENGTH)
      rimSide(-BANK_EDGE,NOTCH_LENGTH,20)
    }
    // The end fence stops at the angled storefront rather than crossing it.
    const bv0=w.notch?4.86:6.25,bv1=BANK_EDGE+V+.11,bvc=(bv0+bv1)/2,bdv=bv1-bv0
    const bs=L+.06,bu=w.top+w.hand*bs
    bx(bu,.5,bvc,.1,1.08,bdv,0x8eafb7,S.glass)
    bx(bu,1.07,bvc,.12,.08,bdv+.04,0x323a3f,S.rust)
    bx(bu,.04,bvc,.1,.1,bdv+.02,0x424a50,S.rust)
    for(const v of bdv>2.5?[bv0+.04,bvc,bv1-.04]:[bv0+.04,bv1-.04])
      bx(bu,.55,v,.07,1.14,.07,0x465059,S.rust)
  }
}

export function minhoLot(floor){
  const b=new Batch(),blocks=[...bankBlocks],level=floor(...xy(0,0))
  const box=(x,y,z,w,h,d,c,t=S.rust)=>b.box(x,y,z,w,h,d,c,t)
  const lamp=(x,z)=>{
    b.cyl(x,.27,z,.22,.36,.56,0xb6b1a7,10,S.stone)
    b.cyl(x,5.75,z,.083,.125,11,0xacb5b9,10,S.rust)
    for(const k of sides) for(const j of sides){
      box(x+.35*k,11.23,z+.35*j,.64,.38,.64,metal)
      box(x+.35*k,11.03,z+.35*j,.48,.04,.48,white,S.glass)
    }
    blocks.push(solid(x,z,.65,.65))
  }
  const [X,Z]=xy(0,0)
  finishPlain(b,S.rust,()=>b.in(X,level,Z,A,()=>{
    for(const [x,z] of lamps) lamp(x,z)
    for(const [x,z] of shelters){
      blocks.push(solid(x,z,1.94,6.1))
      b.in(x,0,z,0,()=>{
        for(let i=0;i<12;i++){
          const p=(j,v)=>[1.08*Math.cos(j*Math.PI/12),2.27+.54*Math.sin(j*Math.PI/12),v]
          const a=p(i,-3.15),d=p(i+1,-3.15),e=p(i+1,3.15),f=p(i,3.15)
          b.face(a,d,e,f,0xb6cbd0,S.rust)
          b.face(f,e,d,a,0x829494,S.rust)
          for(const s of sides) b.beam(p(i,3.1*s),p(i+1,3.1*s),.08,.08,metal,S.rust)
        }
        for(const s of sides){
          for(const v of [-3,-1,1,3]) box(.94*s,1.15,v,.08,2.38,.08,metal)
          box(.94*s,1.18,0,.045,1.82,6,0x73949e,S.glass)
          box(.94*s,2.14,0,.14,.26,6.16,0xbe2933)
          box(.94*s,.29,0,.14,.13,6.15,metal)
          for(let j=0;j<4;j++){
            const v=s*(2.76-j*.52)
            box(0,.61,v,.65,.44,.47,0x949e9c)
            for(const k of sides){
              box(k*.29,.54,v,.041,.88,.055,metal)
              box(k*.29,.12,v,.085,.19,.16,metal)
            }
            box(0,.98,v,.72,.061,.067,0xc43236)
          }
        }
      })
    }
    // B3Kf30uyh9E at 284–304 s. Low olive tubs, silver spheres and
    // black/yellow flexible posts. Preserve the full central approach.
    for(const [x,z,hand] of [[0,0,1],[117.46,1.254,-1]]){
      for(const s of sides) for(const d of [4,6,8]){
        const a=x+s*d,v=z+12.6
        b.cyl(a,.19,v,.16,.17,.38,0x9ca7a9,10,S.rust)
        b.cyl(a,.41,v,.17,.27,.25,0xb7c2c1,10,S.rust)
        blocks.push(solid(a,v,.5,.5))
      }
      for(const d of [11.64,14.65]){
        const a=x-hand*d,v=z+7.82
        box(a,.36,v,1.8,.72,1.42,0x876855,S.stone)
        box(a,.73,v,1.65,.04,1.28,0x544331,S.earth)
        b.cyl(a,1.54,v,.065,.13,1.72,0x705543,8,S.door)
        for(let i=0;i<5;i++) clump(b,a+.55*Math.sin(i*3),2.4+i*.13,v+.55*Math.cos(i*3),.87,.79,.8,0x73865a,i)
        blocks.push(solid(a,v,1.8,1.42))
      }
    }
    for(let i=0;i<9;i++){
      const a=32+i*3,v=13.95-.009*(a-57)**2
      b.cyl(a,.44,v,.072,.089,.88,metal,10,S.rust)
      for(const h of [.48,.67,.83]) b.cyl(a,h,v,.091,.091,.075,yellow,10,S.rust)
      blocks.push(solid(a,v,.18,.18))
    }
    for(let i=0;i<3;i++){
      const a=24.316+i*1.646
      box(a,1.24,10.43,1.28,2.48,.21,metal)
      box(a,1.4,10.55,1.12,1.79,.05,i===1?0xa73132:0xf1dabe)
      for(let j=0;j<4;j++) box(a,1+j*.31,10.59,.84,.13,.04,j%2?0xb67e3e:0x653c32)
      blocks.push(solid(a,10.43,1.28,.25))
    }
    box(25.96,2.51,10.43,5.1,.12,.87,metal)
    // North frontage seen from Rua Doutor Egídio Guimarães, March 2024.
    // The survey transition is removed from every ground layer in worker.ts.
    box(-18,-depth-.1,56,10,.2,110,0x49494b,S.stone)
    for(const [lo,hi,tint] of [[1,10.38,0xb7b2aa],[14.62,33.6,0x747678],[33.6,111,0x889b53]])
      box(-29,-depth-.1,(lo+hi)/2,12,.2,hi-lo,tint,lo>33?S.earth:S.stone)
    for(const v of facadePosts){
      box(-22.8,-1.7,v,.6,5.4,.6,0xccc8bf,S.stone)
      blocks.push(solid(-22.8,v,.6,.6))
    }
    box(-23,-.46,56,.38,.92,110,0x473b3b)
    // Low planted splitter between entry and exit, clear of the zebra.
    box(-29.5,.1-depth,23.8,8.6,.2,2.1,0xb6b1a7,S.stone)
    box(-29.5,.205-depth,23.8,8.22,.04,1.76,0x665342,S.earth)
    for(let i=0;i<8;i++) clump(b,-33+i,.48-depth,23.8,.72,.44,.74,0x627449,i)
    blocks.push(solid(-29.5,23.8,8.6,2.1))
    // The entrance header is visible, but its small lettering is unresolved.
    box(-23.24,-.62,28.6,.18,.75,8.17,0xbc572d)
    box(-23.32,-1.1,28.6,.16,.13,7.9,white)
    for(let i=0;i<12;i++) box(-23.41,-1.1,25.05+i*.64,.025,.13,.3,0xbb4339)
    for(const v of bollards){
      b.cyl(-23.6,.48-depth,v,.09,.11,.96,metal,10,S.rust)
      for(const h of [.46,.73]) b.cyl(-23.6,h-depth,v,.11,.11,.13,yellow,10,S.rust)
    }
    for(const [lo,hi] of [[1,10.38],[14.62,111]]){
      blocks.push(solid(-23,(lo+hi)/2,.24,hi-lo))
      for(const h of [.16,.49,.82,1.05]) box(-23,h,(lo+hi)/2,.07,.07,hi-lo,metal)
      for(let v=lo;v<hi;v+=2) box(-23,.53,v,.08,1.06,.08,metal)
    }
    for(let i=0;i<26;i++){
      const h=depth*(i+1)/26
      box(-35+(i+.5)*12/26,-depth+h/2,12.5,12/26,h,4.24,0xbdb7ad,S.stone)
    }
    for(const v of [10.38,14.62]){
      blocks.push(solid(-29,v,12,.12))
      for(let j=0;j<=8;j++) box(-35+j*1.5,-depth*(1-j/8)+.52,v,.09,1.04,.09,metal)
      for(const h of [.46,1]) b.beam([-35,h-depth,v],[-23,h,v],.09,.09,white,S.rust)
    }
    // Side returns conceal the cut at the ends of the deck.
    for(const v of [1,111]){
      for(let j=0;j<18;j++){
        const height=depth*Math.max(.05,Math.min(1,(j-3)/8))
        box(-34.5+j,-depth+height/2,v,1,height,.18,0xa7a29b,S.stone)
      }
      blocks.push(solid(-26,v,18,.18))
    }
    box(63.5,-depth-.1,56.5,153,.2,111,0x999998,S.stone)
    for(const [x,z,w,d] of walls) box(x,-depth/2,z,w,depth,d,0xbfb9ab,S.stone)
    // Leave the same shafts in the structural slab as in the plaza mesh.
    const slab=(x0,x1,z0,z1)=>box((x0+x1)/2,-.17,(z0+z1)/2,x1-x0,.3,z1-z0,0xc9c6bb,S.stone)
    slab(-23,-13,1,111)
    const inner=WALK_V-BANK_EDGE,outer=WALK_V+BANK_EDGE
    const [west,east]=banks
    slab(-13,140,1,inner)
    slab(-13,west.top,inner,outer)
    slab(west.base,east.base,inner,outer)
    slab(east.top-NOTCH_LENGTH,east.top,inner,NOTCH_EDGE-BANK_TRUSS)
    slab(east.top,140,inner,outer)
    slab(-13,140,outer,top)
    slab(-13,u-r,top,end)
    slab(u+r,140,top,end)
    slab(-13,140,end,112)
    for(const [x,z] of posts){
      box(x,-2.2,z,.62,4.4,.62,0xe3ddd0,S.stone)
      box(x,-3.54,z,.64,.31,.64,0x38866a)
      box(x,-.55,z,14.99,.5,.34,0xdedbd6,S.stone)
      box(x+3,-.84,z,2.4,.09,.19,0xfff3cf,S.glass)
    }
    for(const {u:x,v:z} of bays){
      if(z>110||x< -10) continue
      b.face([x-2.37,-depth+.013,z+1.3],[x+2.37,-depth+.013,z+1.3],
        [x+2.37,-depth+.013,z+1.21],[x-2.37,-depth+.013,z+1.21],white,S.rust)
    }
    const p=(x,t,h=0)=>[x,h-depth*t,top+t*(end-top)]
    b.face(p(u-r,0),p(u-r,1),p(u+r,1),p(u+r,0),0x777878,S.stone)
    for(const s of sides){
      const x=u+s*r
      blocks.push(solid(x,75,.32,32.4))
      box(x,.15,75,.32,.32,32.2,0xb4afa6,S.stone)
      for(const h of [.63,1.12]) box(x,h,75,.09,.09,32,metal)
      for(let j=0;j<=16;j++) box(x,.64,top+j*2,.09,1.08,.09,metal)
      b.beam(p(x-s*.24,0,.05),p(x-s*.24,1,.05),.13,.09,yellow,S.rust)
    }
    box(u,.56,end+.16,7.42,1.16,.32,metal)
    blocks.push(solid(u,end+.16,7.42,.32))
    for(let j=0;j<9;j++) b.beam(p(u,j/9,.02),p(u,(j+.53)/9,.02),.12,.025,white,S.rust)
    drawPedestrianBanks(b)
  }))
  return landmarkMesh(b,blocks,{gain:.86})
}

