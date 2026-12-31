import {Color} from 'three'
import {Finish} from './finishes.mjs'

// Endpoints of the staircase and linking paths. Retain the transverse
// walks and the last two paths across the church forecourt.
export const sameiroPaths=[
  [4398.6,868.1,4333.5,856.2],
  [4414.2,871,4398.6,868.1],
  [4480.4,882.8,4414.2,871],
  [4480.4,882.8,4505.9,887.3],
  [4505.9,887.3,4535.3,892.6],
  [4535.3,892.6,4554.6,896.2],
  [4554.6,896.2,4558.7,896.9],
  [4558.7,896.9,4560.8,897.3],
  [4560.8,897.3,4565.5,898.1],
  [4565.5,898.1,4567.3,898.4],
  [4567.3,898.4,4574.1,899.7],
  [4574.1,899.7,4577.7,900.3]
]
export const sameiroKeys=['45,8','46,9','47,9']

// DGT 50 cm MDT, median central section along the source ways. Metres
// uphill from the avenue, elevation relative to 185 m. Straighten the
// small lateral digitising bends so consecutive risers remain parallel.
// The last apron blends into the summit before the monument bases.
export const profile=[
  [-74.202,342.368],
  [-72.619,342.356],
  [-69.149,344.039],
  [-66.507,344.151],
  [-63.099,345.837],
  [-60.522,345.93],
  [-56.928,347.629],
  [-37.053,347.891],
  [-34.337,349.236],
  [-31.895,349.31],
  [-28.494,351.061],
  [-25.972,351.122],
  [-22.561,352.882],
  [-20.113,352.955],
  [-16.557,354.723],
  [-9.283,354.974],
  [-5.855,356.746],
  [2.588,356.951],
  [6.075,358.666],
  [13.407,358.937],
  [16.83,360.637],
  [18.987,360.72],
  [22.754,362.437],
  [24.991,362.515],
  [28.6,364.266],
  [35.846,364.554],
  [39.261,366.246],
  [41.652,366.329],
  [45.16,368.063],
  [47.498,368.155],
  [50.922,369.904],
  [58.257,370.186],
  [61.618,371.907],
  [63.962,371.955],
  [67.571,373.718],
  [69.761,373.76],
  [73.323,375.512],
  [77.245,375.57],
  [77.633,375.704],
  [82.101,375.762],
  [98.138,375.72],
  [129.099,377.121],
  [131.04,378.16],
  [133.462,378.2],
  [137.024,379.959],
  [139.267,380.022],
  [142.926,381.794],
  [145.086,381.824],
  [148.49,383.667],
  [153.091,383.809],
  [154.513,384.548],
  [160.006,384.671],
  [161.676,385.465],
  [169.583,385.715],
  [172.249,387.168],
  [178,387.42]
]
const sn=.178,cs=Math.sqrt(1-sn*sn)
export const point=(s,t)=>[4406.48778+s*cs-t*sn,869.56632+s*sn+t*cs]
export function local(x,z){
  const a=x-4406.48778,b=z-869.56632
  return [a*cs+b*sn,b*cs-a*sn]
}
const mix=(a,b,f)=>a+(b-a)*f
// Width changes are on open terraces. The arch is a little wider on
// its southern side, as seen in the transverse survey sections.
function edges(s){
  if(s< -55) return [-7,7]
  if(s<80) return [-9,10.6]
  if(s<125) return [-3,3]
  if(s<151) return [-8,8]
  return [-3.6,3.6]
}
const sections=profile.slice(1).map(([b,h],i)=>{
  const [a,y]=profile[i],s=(a+b)/2
  // Inferred tread counts, including the single low kerb on the upper court.
  const n=(h-y)/(b-a)>.2?Math.ceil((h-y)/.18):0
  const [left,right]=edges(s)
  const owner=s<13.407?0:s<98.138?1:2
  return {a,b,y,h,n,left,right,owner}
})
export {sections}
export function sameiroFloor(x,z){
  if(x<4328||x>4586||z<842||z>914) return
  const [s,t]=local(x,z)
  const r=sections.find(r=>s>=r.a&&s<=r.b)
  if(!r||t<r.left||t>r.right) return
  const f=(s-r.a)/(r.b-r.a)
  return mix(r.y,r.h,r.n?Math.min(r.n,1+Math.floor(f*r.n))/r.n:f)
}

// Local coordinates are uphill, elevation, south. Faces share a single
// finish each so a nosing never picks up the joints of its backing wall.
const granite=0xb3ada1,shade=0x817e78,cap=0xccc6b8,wall=0x928e85
const {carved,ashlar,slabs,metal,plaster}=Finish
export function sameiroSteps(key,floor){
  const owner=sameiroKeys.indexOf(key)
  if(owner<0) return
  const positions=[],indices=[],colors=[],tags=[],blocks=[],palette=new Map()
  function quad(a,b,c,d,hex,finish=carved){
    if(!palette.has(hex)) palette.set(hex,new Color(hex).multiplyScalar(.68))
    const color=palette.get(hex),i=tags.length
    for(const [s,y,t] of d?[a,b,c,d]:[a,b,c]){
      const [x,z]=point(s,t)
      positions.push(x,y,z)
      colors.push(color.r,color.g,color.b)
      tags.push(finish)
    }
    indices.push(i,i+1,i+2)
    if(d) indices.push(i,i+2,i+3)
  }
  function beam(a,b,l,r,y,h,depth,color,finish=carved){
    const A=[a,y,l],B=[a,y,r],C=[b,h,r],D=[b,h,l]
    const bottom=([s,v,t])=>[s,v-depth,t]
    const E=bottom(A),F=bottom(B),G=bottom(C),H=bottom(D)
    quad(A,B,C,D,color,finish)
    quad(H,G,F,E,color,finish)
    quad(E,F,B,A,color,finish)
    quad(F,G,C,B,color,finish)
    quad(G,H,D,C,color,finish)
    quad(H,E,A,D,color,finish)
  }
  function post(s,t,y,width,height,color,finish){
    const d=width/2
    beam(s-d,s+d,t-d,t+d,y+height,y+height,height,color,finish)
  }
  function rail({a,b,y,h},t){
    beam(a,b,t-.23,t+.23,y+.23,h+.23,.32,wall,ashlar)
    beam(a,b,t-.21,t+.21,y+.99,h+.99,.13,cap)
    const count=Math.ceil((b-a)/.49)
    for(let i=0;i<count;i++){
      const f=(i+.5)/count,s=mix(a,b,f),v=mix(y,h,f)
      post(s,t,v+.21,.16,.68,granite)
      post(s,t,v+.38,.23,.22,granite)
      post(s,t,v+.75,.24,.13,cap)
    }
    // Side barriers stop either side of the road. An upper-only fence
    // across the span cannot be represented by the planar collision map.
    for(const [p,q] of [[a,Math.min(-5.4,b)],[Math.max(5.4,a),b]]) if(q>p)
      blocks.push({rings:[[...point(p,t-.22),...point(q,t-.22),...point(q,t+.22),...point(p,t+.22)]]})
  }
  function pier(s,t,y,lamp){
    post(s,t,y-.13,.59,1.21,granite,ashlar)
    post(s,t,y+.1,.68,.21,shade)
    post(s,t,y+1,.72,.15,cap)
    post(s,t,y+1.15,.57,.1,granite)
    if(!lamp) return
    // Inferred lanterns on the long landing piers.
    const iron=0x45473f
    post(s,t,y+1.25,.25,.24,iron,metal)
    post(s,t,y+1.49,.105,1.7,iron,metal)
    post(s,t,y+3.19,.42,.09,iron,metal)
    post(s,t,y+3.28,.34,.49,0xeee2ba,Finish.glass)
    post(s,t,y+3.77,.5,.09,iron,metal)
    post(s,t,y+3.86,.31,.14,iron,metal)
    post(s,t,y+4,.09,.13,iron,metal)
  }
  for(const section of sections){
    const {a,b,y,h,n,left:l,right:r,owner:id}=section
    if(id!==owner) continue
    const front=(s,v,w,color=shade)=>quad([s,v,l],[s,v,r],[s,w,r],[s,w,l],color)
    if(n){
      for(let i=0;i<n;i++){
        const s=mix(a,b,i/n),end=mix(a,b,(i+1)/n),v=mix(y,h,i/n),top=mix(y,h,(i+1)/n)
        front(s,v,top-.036)
        front(s,top-.036,top,cap)
        quad([s,top,l],[s,top,r],[end,top,r],[end,top,l],i%3===0?0xbcb7ac:granite)
        for(const t of [l,r]){
          const A=[s,v,t],B=[end,top,t],C=[s,top,t]
          if(t===r) quad(A,B,C,null,granite)
          else quad(C,B,A,null,granite)
        }
      }
    }else quad([a,y,l],[a,y,r],[b,h,r],[b,h,l],granite,slabs)
    // Sloping backing under the sawtooth. Carry the cheeks below the
    // terrain, leaving the barrel completely open between its springers.
    const cuts=[a,...[-4.7,4.7].filter(s=>s>a&&s<b),b]
    const level=s=>mix(y,h,(s-a)/(b-a))
    for(let i=1;i<cuts.length;i++){
      const p=cuts[i-1],q=cuts[i],over=p>=-4.7&&q<=4.7
      for(const t of [l,r]){
        const base=s=>over?356.42:Math.min(level(s)-4,floor(...point(s,t))-2,Math.abs(s)<14?345:Infinity)
        const A=[p,base(p),t],B=[q,base(q),t],C=[q,level(q),t],D=[p,level(p),t]
        if(t===r) quad(A,B,C,D,wall,ashlar)
        else quad(D,C,B,A,wall,ashlar)
      }
    }
    if(a===profile[0][0]||sections.some(v=>v.b===a&&v.left>l)) front(a,y-3,y)
    if(b===178||sections.some(v=>v.a===b&&v.left>l))
      quad([b,h,l],[b,h,r],[b,h-3,r],[b,h-3,l],wall,ashlar)
    const fenced=s=>s>=-72.619&&s< -56.928||s>=-37.053&&s<73.323||s>=129.099&&s<148.49
    if(fenced(a)) for(const t of [l+.28,r-.28]){
      rail(section,t)
      pier(a,t,y,!n&&b-a>5)
      if(!fenced(b)) pier(b,t,h,false)
    }
  }
  if(owner===0) arch(quad)
  return {positions,indices,colors,masonry:Uint8Array.from(tags),blocks}
}

// Mapillary 531606478001907 shows a tall pale vault, recessed mouldings
// and stepped voussoirs. The ellipse and clearances are inferred from the
// two approach grades and the surveyed height of the landing above.
function arch(quad){
  const count=32,l=-9,r=10.6
  function arc(i,t,d=0){
    const theta=Math.PI*i/count
    return [-(4.7+d)*Math.cos(theta),346.9+(8.31+d)*Math.sin(theta),t]
  }
  for(let i=0;i<count;i++){
    quad(arc(i,l),arc(i+1,l),arc(i+1,r),arc(i,r),0xadaba3,plaster)
    for(const side of [-1,1]){
      const t=side<0?l:r
      function face(a,b,c,d,color,finish){
        if(side>0) quad(a,b,c,d,color,finish)
        else quad(d,c,b,a,color,finish)
      }
      const A=arc(i,t),B=arc(i+1,t)
      face(A,B,[B[0],356.42,t],[A[0],356.42,t],wall,ashlar)
      for(const [inner,outer,depth,tint] of [[0,.17,.17,cap],[.17,.35,.11,granite],[.35,i%2?.91:1.04,.05,i%3?granite:cap]]){
        const u=t+side*depth
        const a=arc(i,u,inner),b=arc(i+1,u,inner),c=arc(i+1,u,outer),d=arc(i,u,outer)
        face(a,b,c,d,tint)
        face(arc(i,t,inner),arc(i+1,t,inner),b,a,shade)
        face(d,c,arc(i+1,t,outer),arc(i,t,outer),shade)
        face(a,d,arc(i,t,outer),arc(i,t,inner),shade)
        face(c,b,arc(i+1,t,inner),arc(i+1,t,outer),shade)
      }
    }
  }
  for(const s of [-4.7,4.7]){
    const [a,b]=s<0?[r,l]:[l,r]
    quad([s,345,a],[s,345,b],[s,346.9,b],[s,346.9,a],shade,ashlar)
  }
}

