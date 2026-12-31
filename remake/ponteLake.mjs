// Parque da Ponte, adapted from pond and lakeWalk in landmarks/parks.js.
// The rims, island and both crossings follow the snapshot. Water level,
// ironwork, planting and the arched deck profiles are inferred.
import {water,reeds,lilies} from './pond.mjs'
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {choose,mix,rng,TAU} from '../src/core/math.js'
import {both} from '../src/scenery/architecture.js'
import {blossom,stem} from '../src/scenery/foliage.js'
import {clump} from './shrub.mjs'
import {jet} from '../src/landmarks/squares.js'
import {masonry,finishPlain,parkBench,tiledHipRoof} from './masonry.mjs'

const granite=[0xa69682,0x948979,0x857a70,0xb7aa96,0xab9e8d,0x978c7e]
const iron=0x284944,patina=0x52766a,brass=0xcd9e55,wood=0xb78354
const planks=36

// The intermediate path nodes lie within 6 cm of the chord. Use that
// straight span for the handrails, tread edges, walking and water cut.
function span({path,width,landing,rise}){
  const [x,z]=path,dx=path.at(-2)-x,dz=path.at(-1)-z,length=Math.hypot(dx,dz)
  return {x,z,length,c:dx/length,s:dz/length,half:width/2,landing,rise}
}
function deck({landing,rise},t){
  return mix(landing[0],landing[1],t)+4*rise*t*(1-t)
}
export function lakeFloor(site,x,z){
  for(const bridge of site.bridges){
    const r=span(bridge),dx=x-r.x,dz=z-r.z
    const t=(dx*r.c+dz*r.s)/r.length
    if(t<0||t>1||Math.abs(dz*r.c-dx*r.s)>r.half) continue
    const i=Math.min(planks-1,Math.floor(t*planks))
    return mix(deck(r,i/planks),deck(r,(i+1)/planks),t*planks-i)
  }
}

// Locate each rail where it meets a bank, expressed as a fractional
// vertex index so a corner between the two rails is removed as well.
function intersection(ring,r,side){
  const across=i=>(ring[i+1]-r.z)*r.c-(ring[i]-r.x)*r.s-side*r.half
  for(let i=0;i<ring.length;i+=2){
    const j=(i+2)%ring.length,a=across(i),b=across(j)
    if((a<0)===(b<0)) continue
    const t=a/(a-b),x=mix(ring[i],ring[j],t),z=mix(ring[i+1],ring[j+1],t)
    const d=(x-r.x)*r.c+(z-r.z)*r.s
    if(d>=0&&d<=r.length) return {at:i/2+t,x,z}
  }
  throw Error('Parque da Ponte bridge misses the shore')
}
function bank(ring,start,end,side){
  const a=intersection(ring,start,side),b=intersection(ring,end,side)
  const out=[a.x,a.z],stop=b.at+(b.at<a.at?ring.length/2:0)
  for(let i=Math.floor(a.at)+1;i<stop;i++){
    const j=2*i%ring.length
    out.push(ring[j],ring[j+1])
  }
  out.push(b.x,b.z)
  return out
}

function rectangle(b,blocks,x0,x1,z0,z1){
  const ring=[]
  for(const [u,v] of [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]){
    const [x,,z]=b.xyz(u,0,v)
    ring.push(x,z)
  }
  blocks.push({rings:[ring]})
}

// A narrow bevel catches daylight along the top of the rail. The two
// ends have different heights on the arch. Keep the grain on the slope.
function handrail(b,v,h,u,y,d){
  const first=b.tex.length,[x,,z]=b.xyz((u+v)/2,0,d)
  b.moulding((u+v)/2,(y+h)/2+1.015,d,u-v,.085,.118,wood,.014,S.woodDeck)
  for(let i=first;i<b.tex.length;i++){
    const along=(b.p[3*i]-x)*b.cs+(b.p[3*i+2]-z)*b.sn
    b.p[3*i+1]+=along*(y-h)/(u-v)
  }
}

function footbridge(b,r,blocks,floor,fromIsland){
  const {x,z,length,half,c,s}=r,edge=half+.2
  b.in(x,0,z,Math.atan2(s,c),()=>{
    finishPlain(b,S.rust,()=>ironwork(b,r,blocks,edge))
    for(const t of [0,1]){
      b.box(length*t+(t?-.055:.055),deck(r,t)-.096,0,.11,.17,edge*2,granite[4],S.granite)
      // The path bends onto both bridges. Keep the inside of the island
      // turn bare, and set the western flowers past the pavement corner.
      for(const sign of both){
        if(!t&&fromIsland&&sign>0) continue
        const offset=t?length+(fromIsland?.25:.97):sign>0?1.46:-.09
        for(let j=0;j<5;j++){
          const a=offset+.26*(j-2),d=sign*(1.59+.14*Math.cos(j*2.7+t))
          const [u,,v]=b.xyz(a,0,d),y=floor(u,v),h=.41+.11*Math.sin(j+sign)
          clump(b,a,y+h*.37,d,.43,h*.68,.39,j%2?0x54783d:0x729742,j+813,6,3)
          for(let k=-1;k<=1;k++) blossom(b,a+.104*k,y+h*.93,d+.138*k,
            .093,k===sign?0xffe6c6:t?0xf9bd57:0xd85457,j+k)
        }
      }
    }
  })
}

function ironwork(b,r,blocks,edge){
  const {length,half}=r
  for(let i=0;i<planks;i++){
    const a=i/planks,u=a*length,v=(i+1)*length/planks
    const y=deck(r,a),h=deck(r,(i+1)/planks)
    const point=(t,d)=>[mix(u,v,t),mix(y,h,t),d]
    const tone=[0xc09265,0xb38253,0xbc8a5b,0xc7996a,0xb9885d][i%5]
    b.face(point(0,-edge),point(0,edge),point(.95,edge),point(.95,-edge),tone,S.woodDeck)
    b.face(point(.95,-edge),point(.95,edge),point(1,edge),point(1,-edge),0x60422f,S.woodDeck)
    b.face([u,y-.105,-edge],[v,h-.105,-edge],[v,h-.105,edge],[u,y-.105,edge],0x725440,S.woodDeck)
    for(const sign of both){
      const d=sign*edge
      b.beam([u,y-.062,d],[v,h-.062,d],.123,.062,iron)
      const nail=(t,z)=>[mix(u,v,t),mix(y,h,t)+.003,sign*(half-.094)+z]
      b.face(nail(.4,0),nail(.47,.018),nail(.54,0),nail(.47,-.018),0x594637)
    }
  }
  for(const sign of both){
    const d=(half+.1)*sign
    // The western approach turns sharply onto the first tread. Keep
    // the newels back from the sill so this corner can be walked.
    const setback=.36
    rectangle(b,blocks,setback-.06,length-setback+.06,half*sign,edge*sign)
    for(let i=0;i<=6;i++){
      const u=mix(setback,length-setback,i/6),y=deck(r,u/length)
      const end=!i||i===6
      if(end){
        const a=u+(i?-.16:.16)
        b.box(a,y-.22,d,.44,.67,.2,granite[1],S.granite)
        b.box(a,y+.13,d,.44,.09,.2,granite[3],S.granite)
      }
      b.box(u,y+.51,d,.1,1.14,.1,iron)
      b.box(u,y+.14,d,.15,.29,.15,patina)
      b.box(u,y+.275,d,.155,.037,.155,brass)
      b.box(u,y+1.052,d,.142,.085,.142,iron)
      b.ell(u,y+1.116,d,.074,.08,.074,brass,7,3)
      if(!i) continue
      const v=mix(setback,length-setback,(i-1)/6),h=deck(r,v/length)
      b.beam([v,h-.111,d],[u,y-.111,d],.2,.145,iron)
      b.beam([v,h+.09,d],[u,y+.09,d],.091,.118,patina)
      b.beam([v,h+.93,d],[u,y+.93,d],.054,.064,patina)
      handrail(b,v,h,u,y,d)
      for(const [lo,hi] of [[.107,.91],[.91,.107]])
        b.beam([v,h+lo,d],[u,y+hi,d],.043,.051,iron)
      b.ell((v+u)/2,(y+h)/2+.51,d,.085,.085,.052,brass,7,4)
    }
  }
}

function shore(b,line,floor,level,random){
  for(let i=2;i<line.length;i+=2){
    const [x,z,u,v]=line.slice(i-2,i+2),length=Math.hypot(u-x,v-z)
    const a=floor(x,z),c=floor(u,v)
    // The southwest edge of the 3 m terrain grid rises through the last
    // 65 cm of the pond. A wider sloping stone toe conceals that strip.
    const toe=Math.max(a,c)>level-.11?1.04:.46
    const y=Math.max(a+.124,level+.082),h=Math.max(c+.124,level+.082)
    b.in(x,0,z,Math.atan2(v-z,u-x),()=>{
      const left=-.18,right=length+.18
      b.face([left,a-.13,-.17],[left,y,-.17],[right,h,-.17],[right,c-.13,-.17],granite[1],S.granite)
      b.face([left,y,-.17],[left,y,.19],[right,h,.19],[right,h,-.17],granite[4],S.granite)
      b.face([left,y,.19],[left,level+.024,toe],[right,level+.024,toe],[right,h,.19],
        [granite[1],0x526962,0x526962,granite[1]],S.granite)
      b.face([left,level-.06,toe],[right,level-.06,toe],[right,level+.024,toe],[left,level+.024,toe],0x4c6059)
      const count=Math.ceil(length/1.53)
      for(let j=0;j<count;j++){
        const t=(j+.26+.48*random())/count,d=t*length
        if(i===2&&d<.8||i===line.length-2&&length-d<.8) continue
        const top=mix(y,h,t),w=.38+.49*random(),height=.13+.22*random()
        b.ell(d,top-.054,.24,w,height,.33+.23*random(),choose(random,granite),7,3,.32)
        if(random()<.36)
          b.ell(d+w*.71,level+.036,toe*.84,.26,.11,.21,granite[j%granite.length],6,3,.29)
        if(random()<.19){
          clump(b,d,top+.08,.08,.54,.27,.39,0x658442,i*107+j)
          for(let k=0;k<4;k++)
            blossom(b,d+.44*random()-.22,top+.282+random()*.032,.04+random()*.2,.085,k%2?0xffdc87:0xfff0c6,k)
        }
        if(Math.min(d,length-d)<1.36) continue
        if(random()<.24) b.in(d,level,toe+.1,0,()=>reeds(b,random))
        if(random()<.085) b.in(d,level,toe+1.23,0,()=>lilies(b,random))
      }
    })
  }
}

function ripple(b,x,z,w,d,a,sweep,thickness,colour=0x9bd1c7){
  const at=(t,k)=>[x+Math.cos(t)*(w+k),.021,z+Math.sin(t)*(d+k)]
  const count=Math.ceil(Math.max(5,sweep*4))
  for(let j=0;j<count;j++){
    const u=a+sweep*j/count,v=a+sweep*(j+1)/count
    b.face(at(u,0),at(v,0),at(v,thickness),at(u,thickness),colour)
  }
}

function fountain(b){
  b.ell(0,.026,0,1.34,.067,1.34,0x9ccfce,12,3)
  b.cyl(0,.092,0,.63,.76,.178,iron,12)
  b.cyl(0,1.74,0,.059,.245,3.32,0xc3ebf2,8)
  for(let i=0;i<20;i++){
    const a=TAU*i/20,r=2.139+(i%3)*.624,x=r*Math.sin(a),z=r*Math.cos(a)
    jet(b,0,.108,0,x,z,1.275+i%3*.47,9)
    b.ell(x,.046,z,.38,.085,.38,0xc2e9eb,7,3)
    ripple(b,x,z,.49,.49,a,3.2,.046)
    if(i%2) continue
    const u=.42*Math.sin(a),v=.42*Math.cos(a),y=2.88+.12*(i%5)
    b.beam([0,2.1,0],[u,y,v],.064,.05,0xd4f3f4)
    b.ell(u*1.24,y+.093,v*1.24,.05,.1,.049,0xbfe9f3,6,3)
    ripple(b,0,0,4.24,4.24,a,.43,.073,0x79bbb8)
  }
}

function rowboat(b,trim){
  // Open clinker hull with rising bow, an inner lining and two thwarts.
  function station(i,scale,y){
    const a=TAU*i/18,c=Math.cos(a)
    return [.94*Math.sin(a)*(1-.18*c)*scale,y+.135*c*c*scale,2.71*c*scale]
  }
  for(let i=0;i<18;i++){
    const a=(scale,y)=>station(i,scale,y),c=(scale,y)=>station(i+1,scale,y)
    b.face(a(.81,-.24),c(.81,-.24),c(.93,.118),a(.93,.118),trim)
    b.face(a(.93,.118),c(.93,.118),c(1,.343),a(1,.343),0xf3e7d0)
    b.face(a(1,.343),c(1,.343),c(1,.414),a(1,.414),trim)
    b.face(a(1,.414),c(1,.414),c(.91,.414),a(.91,.414),wood,S.woodDeck)
    b.face(a(.91,.414),c(.91,.414),c(.79,.051),a(.79,.051),0x92b7b7)
    b.tri([0,.051,0],a(.79,.051),c(.79,.051),0x507e82)
  }
  for(const s of both){
    b.box(0,.394,s*.83,1.54,.064,.34,wood,S.woodDeck)
    b.box(s*.899,.48,-.09,.086,.164,.101,brass)
    b.beam([s*.54,.59,.63],[s*1.534,.081,-1.62],.065,.065,0xe6b978,S.woodDeck)
    b.beam([s*1.46,.126,-1.45],[s*1.692,.032,-1.987],.059,.19,trim,S.woodDeck)
    ripple(b,0,0,1.14,2.82,s>0?-1.27:1.9,2.39,.064)
  }
}

function duck(b,drake,size){
  const egg=0xeee7d2,head=drake?0x285947:0x855937
  const body=(x,y,z,w,h,d,c)=>b.ell(x*size,y*size,z*size,w*size,h*size,d*size,c,7,4)
  body(0,.128,0,.185,.161,.313,drake?egg:0xc8996b)
  body(0,.192,.16,.148,.143,.132,drake?0x844b31:0xb88457)
  body(0,.265,.196,.1,.058,.098,egg)
  body(0,.339,.211,.119,.132,.124,head)
  body(0,.314,.345,.083,.038,.113,0xf5a536)
  for(const s of both){
    body(s*.142,.159,-.05,.057,.086,.198,drake?0x526576:0x916547)
    body(s*.103,.364,.24,.018,.02,.018,0x161b18)
    ripple(b,0,-.17*size,.25*size,.55*size,s>0?-.92:2.22,1.74,.026)
  }
}

function duckRaft(b){
  // The floating duck shelter from the original pond.
  b.box(0,.078,0,2.42,.155,3.03,0x604535,S.woodDeck)
  for(let i=-5;i<=5;i++) b.box(i*.223,.17,0,.214,.06,3.08,wood,S.woodDeck)
  b.box(0,.837,0,1.7,1.3,2.1,0x935e42,S.door)
  for(const s of both){
    b.box(0,.64,1.062*s,.68,.91,.05,0x302721)
    for(let i=-3;i<=3;i++) b.box(s*.86,.821,i*.293,.039,1.263,.043,0xba8453,S.door)
    b.beam([0,.192,1.4*s],[0,.02,2.32*s],.742,.076,wood,S.woodDeck)
    for(let i=0;i<4;i++) b.box(0,.22-i*.041,(1.48+i*.22)*s,.692,.057,.066,0xe1b472,S.woodDeck)
    ripple(b,0,0,1.68,2.66,s>0?-.92:2.22,1.74,.043,0x82bdba)
  }
  tiledHipRoof(b,0,1.491,0,2.15,2.55,.75,0xb75137)
}

function island(b,site,floor,blocks){
  for(const [x,z,seed] of site.trees){
    const random=rng(seed)
    b.in(x,floor(x,z),z,seed*.79,()=>{
      const fork=[.064,2.31,-.13]
      stem(b,[0,-.1,0],fork,.255,.164,0x76513a,8)
      const ring=[]
      for(let j=0;j<8;j++){
        const a=TAU*j/8
        ring.push(x+.25*Math.cos(a),z+.25*Math.sin(a))
        const u=Math.cos(a),v=Math.sin(a),height=3.63+random()*1.04
        const tip=[u*1.78,height,v*1.78],elbow=[u*.96,height-.99,v*.91]
        stem(b,fork,elbow,.101,.078,0x674832)
        stem(b,elbow,tip,.08,.037,0x87674b)
        const green=choose(random,[0x548043,0x658940,0x74964d,0x699349])
        clump(b,...tip,1.66,1.32,1.58,green,seed+j,8,5)
        clump(b,u*2.52,height-.28,v*2.5,.85,.77,.91,green,seed-j,6,4)
        clump(b,u*.57,.165,v*.57,.47,.29,.45,0x69813c,seed*4+j)
        blossom(b,u*.61,.426,v*.61,.144,j%2?0xf9cd61:0xfff1de,a)
      }
      clump(b,0,5.19,0,2.47,1.67,2.54,0x88a74f,seed,10,5)
      blocks.push({rings:[ring]})
    })
  }
  const [x,z,angle]=site.bench
  b.in(x,floor(x,z),z,angle,()=>{
    parkBench(b,0,0,0,Math.PI)
    rectangle(b,blocks,-.97,.97,-.28,.31)
    for(let j=0;j<20;j++){
      const a=j*TAU/20,u=-2.21+1.94*Math.cos(a),v=.64+.49*Math.sin(a)
      clump(b,u,.143,v,.43,.23,.32,0x749641,j+806)
      blossom(b,u,.357,v,.128,j%3?0xffbe44:0xffe6ce,a)
    }
  })
}

export function ponteLake(site,source,floor){
  const b=new Batch(),blocks=[],random=rng(692)
  const {rings=source.rings,level}=site,[outer,inner]=rings
  const [west,south]=site.bridges.map(span)
  water(b,rings,level,random,[357,953,88,117,410])
  // Both banks are open at each landing. A rectangular hole layered on
  // the lake would leave collision edges across the ends of the bridge.
  for(const side of both){
    const [a,c]=side<0?[west,south]:[south,west]
    const bankLine=bank(outer,a,c,side),islandLine=bank(inner,c,a,side)
    blocks.push({rings:[[...bankLine,...islandLine]],water:true})
    shore(b,bankLine,floor,level,random)
    shore(b,islandLine,floor,level,random)
  }
  // The posts, nails, finials and braces share the same weathered finish.
  footbridge(b,west,blocks,floor,false)
  footbridge(b,south,blocks,floor,true)
  for(const [x,z] of site.jets) b.in(x,level,z,0,()=>fountain(b))
  site.boats.forEach(([x,z,a],i)=>b.in(x,level,z,a,()=>rowboat(b,[0x2d687a,0xb9553d,0x3c7665][i])))
  b.in(407,level,1014,.5,()=>duckRaft(b))
  for(let i=0;i<5;i++)
    b.in(425.398+i*1.92,level,981.93+i*.641,-.633+i*.522,()=>duck(b,i%2,1))
  for(const [x,z,a,s] of [[370,1048,.67,1],[371,1047.6,1.02,.68],[371.5,1046.83,.56,.63],[372.23,1047.22,1.23,.61]])
    b.in(x,level,z,a,()=>duck(b,false,s))
  island(b,site,floor,blocks)
  return {positions:b.p,colors:b.c.map(v=>v*.68),masonry:masonry(b,granite),indices:b.index,blocks}
}
