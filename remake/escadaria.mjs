// Inferred Escadório do Bom Jesus, adapted from the original sanctuaries.js
// and world/sites/hills.js. Local u runs across the hill, v uphill (−Z).
import {choose,clamp,frame,rect,rng,TAU} from '../src/core/math.js'
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,cap,finial,herald,light,pillar,stone,windowArch} from '../src/scenery/architecture.js'
import {plinthCap,statue} from './sculpture.mjs'
import {LEAF_PALETTE} from '../src/scenery/foliage.js'
import {clump,flowerHead} from './shrub.mjs'
import {rockChapel} from './courtGardens.mjs'
import {classicLamp} from '../src/scenery/props.js'
import {landmarkMesh} from './masonry.mjs'

const base=179.12,rise=2.1,depth=3.75,inner=1.6,run=6.7,outer=inner+run,edge=9.53
const terrace=37.5,restart=51.5,summit=74,flights=16,treads=15
const pearl=0xfff9f1,grey=0xa7a093,ash=0x938a7e,stepStone=0xa79d91,railStone=0x9d958c
const extraStoneColors=[grey,ash,stepStone,railStone,tint(light,1.04),tint(light,1.05),
  tint(grey,1.08),tint(grey,.87),tint(railStone,1.08),tint(railStone,.87)]
const front=i=>i*depth+(i>=10?restart-terrace:0)
const across=u=>clamp((u-inner)/run,0,1)

// Each stone ball and neck is a single closed profile. The original
// stacked cylinders enclosed several flat caps inside each of the 48
// finials. Keep the eight-sided silhouette and share each shoulder ring.
function orb(b,x,y,z,size,color){
  const first=b.tex.length,n=8
  for(const [h,r,slope] of [[-.018,.54,0],[.12,.54,.52],[.18,.34,1],
    [.407,.24,-.22],[.515,.33,-.547],[.791,.36,0],[1.075,.244,1.14]]){
    const start=b.tex.length
    for(let i=0;i<n;i++){
      const a=(i+.5)*TAU/n,c=Math.cos(a),s=Math.sin(a),k=1/Math.hypot(1,slope)
      b.vert(x+c*r*size,y+h*size,z+s*r*size,c*k,slope*k,s*k,color,0,0,S.stone)
      const p=start+i,q=start+(i+1)%n
      if(start>first) b.index.push(p-n,p,q,q,q-n,p-n)
      else if(i>=2) b.index.push(first,p-1,p)
    }
  }
  const top=b.tex.length
  b.vert(x,y+size*1.18,z,0,1,0,color,0,0,S.stone)
  for(let i=0;i<n;i++) b.index.push(top-n+i,top,top-n+(i+1)%n)
}

function local(site,x,z){
  const c=Math.cos(site.angle),s=Math.sin(site.angle),dx=x-site.x,dz=z-site.z
  return [Math.abs(dx*c+dz*s),dx*s-dz*c]
}

// Under the treads the three-metre ground grid must stay below the *low*
// end of each switchback. Delay the start of each ramp by one full grid
// interval so its first rising triangle cannot poke through the first row.
export function stairGrade(site,x,z,originalY){
  if(Math.abs(x-site.x)>81||Math.abs(z-site.z)>81) return originalY
  const [u,v]=local(site,x,z)
  if(u>13||v<0||v>summit+3) return originalY
  if(v>=summit-depth+2.25){
    // At the last inward flight the exit rises to the centre, while the
    // outside corners still need to sit a whole flight lower.
    const top=base+flights*rise-.048
    // The last tread meets a level central landing. Allow the higher
      // decking to continue a quarter metre across the uphill grid edge.
      if(u<inner+.7) return top-rise*across(u-(v>summit?.25:0))-(u>inner&&v<summit?.04:0)
    return Math.min(originalY,top-rise*across(u+.82)-.17)
  }
  const lower=v<depth+3?0:Math.min(v-depth,terrace)
  const upper=v<restart+depth+3?0:v-restart-depth
  const clearance=v>summit-6&&v<summit-1.5&&u<5?.98:0
  return Math.min(originalY,base-.12+(lower+upper)*rise/depth-clearance)
}

function profile(u,v){
  // Keep the landing flush with its adjoining runs and include the summit
  // in the last inward flight rather than adding an extra outward flight.
  if(v>=terrace&&v<restart) return 10*rise
  const i=clamp(Math.floor((v-(v>=restart?restart-terrace:0))/depth),0,flights-1)
  const t=across(u)
  return (i+(i%2?1-t:t))*rise
}

export function stairFloor(site,x,z){
  if(Math.abs(x-site.x)>76||Math.abs(z-site.z)>76) return
  const [u,v]=local(site,x,z)
  // Account for roundoff at the rotated thresholds.
  if(u>edge+1e-8||v< -1e-8||v>summit+1e-8) return
  return base+profile(u,v)
}

export function stairPath(site,side){
  const at=frame(site.x,site.z,site.angle)
  const path=[at(0,0)]
  for(let i=0;i<flights;i++){
    // Pass downhill of the projecting basins on the outward legs.
    const v=front(i)+(i%2?depth/2:1.5)
    const a=at(side*.72,-v),b=at(side*8.83,-v)
    if(i%2) path.push(b,a)
    else path.push(a,b)
  }
  path.push(at(0,-summit))
  return path
}

function basin(b,blocks){
  b.cyl(0,.27,.765,.871,.752,.54,ash,10,0,Math.PI/10,.565)
  // The ten-sided lip encloses a recessed pool. Use the same outside
  // corners for collision so a player can round the bowl on either side.
  const rim=[]
  const point=(i,r,y)=>{
    const a=(i+.5)*TAU/10
    return [r*Math.cos(a),y,.765+r*.59*Math.sin(a)]
  }
  for(let i=0;i<10;i++){
    const a=point(i,.915,.622),d=point(i+1,.915,.622)
    const innerA=point(i,.753,.622),innerD=point(i+1,.753,.622)
    const p=point(i,.753,.58),q=point(i+1,.753,.58)
    b.face(point(i,.885,.52),a,d,point(i+1,.885,.52),grey,S.stone)
    b.face(a,innerA,innerD,d,light,S.stone)
    b.face(innerA,p,q,innerD,ash,S.stone)
    b.tri([0,.58,.765],q,p,[0x97d8d9,0x68b7c8,0x68b7c8],S.water)
    const [x,,z]=b.xyz(...a)
    rim.push(x,z)
  }
  b.beam([0,1.682,.836],[0,.575,1.029],.042,.048,0xc0e5e3,S.water)
  blocks.push({rings:[rim]})
}

function sensesFountain(b,j,v,y,blocks){
  b.in(0,y,-v+.075,0,()=>{
    b.box(0,2.351,0,3.456,4.89,.365,pearl,S.stucco)
    cap(b,0,4.743,0,3.584,.576,railStone)
    for(const s of both){
      pillar(b,s*1.638,0,.131,.218,4.795,railStone)
      orb(b,s*1.638,4.91,.132,.481,railStone)
      for(const f of both) b.arc(s*(.712+f*.02),1.346+.595*f,.214,.328,.169,.413,stepStone,9,.391,0,TAU)
    }
    b.poly([[1.126,.113],[.784,1.303],[.801,2.203],[1.18,2.832],[.633,3.593],
      [0,4.514],[-.633,3.593],[-1.18,2.832],[-.801,2.203],[-.784,1.303],[-1.126,.113]],.227,.553,grey,S.stone)
    windowArch(b,0,.193,.529,1.085,1.922,stone,.182,false)
    b.ell(0,1.772,.621,.244,.25,.183,light,9,6)
    b.ell(0,1.682,.81,.068,.064,.08,ash,7,4)
    basin(b,blocks)
    if(j===0) herald(b,0,3.209,.562,1.43)
    else {
      b.arc(0,3.042,.53,.51,.144,.139,light,12,.741,0,TAU)
      b.box(0,2.364,.663,.571,.116,.432,grey,S.stone)
      statue(b,0,2.417,.704,.742,light,{detail:'relief',mirror:j%2===0,
        pose:['prayer','reading','gathered','teaching'][j%4],turn:.23})
    }
    orb(b,0,4.283,.457,.547,grey)
  })
}

function flight(b,s,v,y,inward,r){
  // Rotate each run to ascend along +X. The parapets enclose both ends
  // of every tread so only the riser, projecting nose and top are exposed.
  const d=depth/2
  b.in(s*(inward?outer:inner),y,-v-d,(s<0)!==inward?Math.PI:0,()=>{
    for(let i=0;i<treads;i++){
      const a=i*run/treads,x=(i+1)*run/treads,low=i*rise/treads,h=(i+1)*rise/treads
      const c=tint(stepStone,.945+r()*.092)
      b.face([a,low,-d],[a,low,d],[a,h-.038,d],[a,h-.038,-d],tint(c,.86),S.stone)
      b.face([a,h-.038,-d],[a,h-.038,d],[a-.02,h,d],[a-.02,h,-d],light,S.stone)
      b.face([a-.02,h,d],[a+.055,h,d],[a+.055,h,-d],[a-.02,h,-d],light,S.graniteFloor)
      b.face([a+.055,h,d],[x,h,d],[x,h,-d],[a+.055,h,-d],c,S.graniteFloor)
    }
  })
}

function parapet(b,block,s,v,y,inward){
  // Keep the sculpted pedestal inboard, leaving the full width of the
  // outer landing for the turn between it and the side wall.
  const a=s*inner,x=s*outer,z=-v
  const h=y+.91,t=h+(inward?rise:0),k=h+(inward?0:rise)
  // The two open starts in the original get a low string and balusters
  // here. Their rail keeps the steps visible from the approach.
  const open=v===0||v===restart,drop=open ? .71 : 0
  const points=[[a,y-2.3],[x,y-2.3],[x,k-drop],[a,t-drop]]
  b.poly(s<0?points.reverse():points,z,.31,pearl,S.stucco)
  if(open){
    b.beam([a,t-drop,z],[x,k-drop,z],.086,.352,grey)
    for(let i=0;i<treads;i++){
      const f=(i+.5)/treads,u=s*(inner+run*f),foot=y+rise*f+.18
      b.cyl(u,foot+.18,z,.107,.067,.36,pearl,5,S.stucco,0,1,false)
      b.cyl(u,foot+.493,z,.062,.107,.326,pearl,5,S.stucco,0,1,false)
    }
  }
  const post=s*7.93,stop=inward?post:x
  const top=inward?h+rise*(1-across(Math.abs(post))):k
  b.beam([a,t+.033,z],[stop,top+.033,z],.15,.426,railStone)
  b.beam([a,t-.063,z],[stop,top-.063,z],.056,.368,ash)
  if(inward){
    b.box(post,y+.87,z,.754,2.096,.608,grey,S.stone)
    plinthCap(b,post,y+1.892,z,.558,.676,railStone)
    const row=Math.floor(v/(depth*2))+(s>0?1:0)
    statue(b,post,y+2.165,z,1.117,light,{detail:'parapet',mirror:s<0,
      pose:['reading','teaching','prayer','gathered'][row%4],turn:row%3?.33:.08})
    block(post,v,.768,.806)
  }else{
    b.box(a,y-.67,z,.286,3.24,.439,railStone)
    b.box(a,t+.018,z,.425,.19,.503,grey)
    orb(b,a,t+.11,z,.55,grey)
    b.box(s*9.002,y+.36,z,1.526,5.23,.409,pearl,S.stucco)
    b.box(s*9.002,k+.036,z,1.59,.149,.48,railStone)
    for(const u of [x,s*9.57]) b.box(u,y+.36,z,.276,5.32,.486,railStone)
    b.box(x,k+.052,z,.425,.19,.503,grey)
    finial(b,x,k+.144,z,.619,grey)
    block(s*5.58,v,8.39,.504)
  }
}

function backWall(b,block,s,v,y){
  // The terrace and the summit both open only onto the central landing.
  const u=s*5.62
  b.box(u,y-1.28,-v,8.22,4.23,.36,pearl,S.stucco)
  cap(b,u,y+.847,-v,8.27,.483,grey)
  for(const f of both) orb(b,u+f*3.86,y+1.111,-v,.61,grey)
  block(u,v,8.48,.613)
}

function sideWall(b,s,v,y,length){
  b.box(s*9.57,y-2.29,-v-length/2,.34,6.45,length,pearl,S.stucco)
  b.box(s*9.57,y+1,-v-length/2,.44,.144,length,railStone)
}

const flowers=[0x8992eb,0xb0c3ff,0xd193d4,0xfffcfa]
function planting(b,s,floor,r){
  // The last two pairs are rooted in the chapel roof gardens, above
  // these flight walls. Their visible planting is built with the roofs.
  for(let i=0;i<18;i++){
    const v=(i+.5)*depth,u=s*11.08
    const y=profile(outer,v)
    const [x,,z]=b.xyz(u,0,-v)
    const soil=clamp(floor(x,z)-base,y-5.5,y+.2)
    const h=(y-soil+2.2+r()*.88)/2
    const seed=i*17+(s>0?1:3)
    clump(b,u,soil+h-.34,-v,1.36,h,2.37,LEAF_PALETTE.sanctuary[i%3],seed,7,4,floor)
    clump(b,s*10.39,y+1,-v,.76,.81,1.73,LEAF_PALETTE.sanctuary[(i+1)%3],seed+3,6,4)
    const c=choose(r,flowers)
    for(let j=0;j<4;j++){
      const w=.18+r()*.04,offset=j-1.5
      flowerHead(b,s*(9.77+r()*.08+.04*offset**2),y+1.21+r()*.2,-v+offset*.51+r()*.17,
        w,tint(c,.93+r()*.14),s*1.12)
    }
  }
}

function paving(b){
  // Inferred calçada border. Adjacent strips share their edges so the
  // pattern stays flush with both landings without overlapping faces.
  const y=10*rise,pale=0xeee7d8
  const corners=d=>[[-edge+d,y,-terrace-d],[edge-d,y,-terrace-d],
    [edge-d,y,-restart+d],[-edge+d,y,-restart+d]]
  let ring=corners(0)
  for(const [d,c] of [[.72,pale],[.91,0x726f67],[1.08,pale],[1.17,0x88847b]]){
    const next=corners(d)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      b.face(ring[i],ring[j],next[j],next[i],c,S.calçada)
    }
    ring=next
  }
  b.face(...ring,pale,S.calçada)
}

function belvedere(b,block,s){
  const y=10*rise
  sideWall(b,s,terrace,y,restart-terrace)
  for(const v of [terrace+1.45,restart-1.45]){
    classicLamp(b,s*6.775,y,-v)
    block(s*6.775,v,.64,.64)
    const u=s*5.312
    b.cyl(u,y+.328,-v,.49,.32,.676,railStone,8)
    b.cyl(u,y+.665,-v,.544,.54,.145,grey,8)
    // Keep the first leafy ring above the urn's lip. Buried leaf faces
    // could otherwise send sprigs through the outside of the stone pot.
    clump(b,u,y+.988,-v,.485,.32,.485,0x4d772c,Math.round(v*10)+s,7,4)
    for(let i=0;i<7;i++){
      const a=i*TAU/7
      flowerHead(b,u+.39*Math.cos(a),y+1.076,-v+.39*Math.sin(a),.141,flowers[i%4],a-Math.PI/2)
    }
    block(u,v,1.09,1.09)
  }
}

export function escadaria(site,source,floor){
  const b=new Batch(),blocks=[],r=rng(141)
  const block=(u,v,w,d)=>{
    const [x,,z]=b.xyz(u,0,-v)
    blocks.push({rings:[rect(x,z,w,d,site.angle)]})
  }
  b.in(site.x,base,site.z,site.angle,()=>{
    for(let i=0;i<flights;i++){
      const v=front(i),y=i*rise,inward=i%2===1,z=-v-depth/2
      const middle=y+(inward?rise:0),outside=y+(inward?0:rise)
      b.box(0,middle-1.35,z,2*inner,2.7,depth,stepStone,S.graniteFloor)
      if(inward){
        sensesFountain(b,i>>1,v,y-rise,blocks)
        block(0,v,2*outer,.426)
        block(0,v-.28,3.58,.46)
        block(0,v-.565,2.37,.288)
      }
      for(const s of both){
        b.box(s*(edge+outer)/2,outside-1.35,z,edge-outer,2.7,depth,stepStone,S.graniteFloor)
        flight(b,s,v,y,inward,r)
        parapet(b,block,s,v,y,inward)
        if(!inward){
          if(i===flights-2){
            // The final landing is level with both grotto thresholds.
            const thick=s>0?6.04:6.52
            b.in(s*(edge+.1),outside,-v-depth,s*Math.PI/2,()=>rockChapel(b,s,thick))
            block(s*(edge+(thick+.1)/2),v+depth,thick+.1,2*depth)
          }else sideWall(b,s,v,outside,2*depth)
        }
      }
    }
    paving(b)
    for(const s of both){
      // One footprint follows the coping's inside edge and the dense
      // hydrangea hedge outside it, without a collider for every plant.
      block(s*10.67,summit/2,2.64,summit)
      backWall(b,block,s,terrace,10*rise)
      backWall(b,block,s,summit,flights*rise)
      belvedere(b,block,s)
      planting(b,s,floor,r)
    }
  })
  return landmarkMesh(b,blocks,{stones:extraStoneColors})
}
