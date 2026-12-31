// Miradouro do Monte do Picoto, adapted from panorama() in the original
// landmarks/parks.js. The timber grades, framing and planting are inferred.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,iron,stone,light} from '../src/scenery/architecture.js'
import {stem,LEAF_PALETTE} from '../src/scenery/foliage.js'
import {clump} from './shrub.mjs'
import {picotoRails} from '../src/world/sites/picoto.js'
import {frame,mix,rect,rng,TAU} from '../src/core/math.js'
import {finishPlain,masonry,parkBench} from './masonry.mjs'

export const picotoDeck={halfWidth:10.925,halfDepth:8.115,rise:.148,run:2.705,plankHalf:.77}
const {halfWidth,halfDepth,rise,run,plankHalf}=picotoDeck
const boardHeight=.052,thickness=.135,epsilon=1e-8
const wood=0xb89062,post=0x875b37,bronze=0x416057
const granite=0xb8a58d,rock=0xa98b69,shadow=0x8e785f

// Both the deck and the apron refer to the central rock support. The outer
// corners overhang the slope, one almost directly above the lower spiral.
function apron(t){
  return {left:-4.4+.4*t,right:4.4-3.4*t,y:mix(rise,boardHeight,t)}
}

// Keep only the plan in this cache. Baking and walking can sample different
// terrain grids, and neither should retain the other's elevations.
const paths=new WeakMap()
export function picotoPlan(site){
  if(paths.has(site)) return paths.get(site)
  // The final two snapshot path points lie on the apron and the deck.
  const path=site.boardwalk.slice(0,-2)
  const normals=path.slice(1).map(([x,z],i)=>{
    const dx=x-path[i][0],dz=z-path[i][1],length=Math.hypot(dx,dz)
    return [-dz/length,dx/length]
  })
  const edges=path.map(([x,z],i)=>{
    const [a,b]=normals[i-1]??normals[i],[c,d]=normals[i]??normals[i-1]
    // Mitre the 1.5 m boards at each bend. The slight overhang covers the
    // edges of the source path, including the round caps at its joints.
    const width=plankHalf/(1+a*c+b*d)
    let u=(a+c)*width,v=(b+d)*width
    if(!i){
      // Leave the junction clear of the raised pavement round its corner.
      x+=b
      z-=a
    }
    if(i===path.length-1){
      // Cut the final plank parallel to the toe of the apron.
      const cs=Math.cos(site.angle),sn=Math.sin(site.angle)
      const distance=((z-site.z)*cs-(x-site.x)*sn-halfDepth-run)/(a*cs+b*sn)
      x+=distance*b
      z-=distance*a
      u=plankHalf*cs/(a*cs+b*sn)
      v=plankHalf*sn/(a*cs+b*sn)
    }
    return [x-u,z-v,x+u,z+v]
  })
  const line=edges.map(([x,z,u,v])=>({x:(x+u)/2,z:(z+v)/2,d:0}))
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i]
    b.d=a.d+Math.hypot(b.x-a.x,b.z-a.z)
  }
  const length=line.at(-1).d
  const strips=edges.slice(1).map((end,i)=>{
    const start=edges[i],a=line[i],b=line[i+1],n=Math.round((b.d-a.d)/.27)
    // The middle value is distance along the walk as a fraction of its
    // length. Include the dark joint in the exact same triangulation.
    const cuts=Array.from({length:2*n+1},(_,j)=>{
      const t=(Math.floor(j/2)+(j%2)*.95)/n,f=mix(a.d,b.d,t)/length
      const [x,z,u,v]=start.map((p,k)=>mix(p,end[k],t))
      return [[x,f,z],[u,f,v]]
    })
    const xs=[start[0],start[2],end[0],end[2]],zs=[start[1],start[3],end[1],end[3]]
    return {cuts,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...zs),bottom:Math.max(...zs)}
  })
  const plan={line,strips,length}
  paths.set(site,plan)
  return plan
}

// The surveyed earth is not the top of the planks. Infer a uniform climb
// between the low entry lip and the apron toe, level across each cut.
export function plankHeight(entry,summit,f){
  return mix(entry+.026,summit+boardHeight,f)
}

function fractionAt(x,z,a,b,c){
  const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex
  const u=((x-a[0])*ez-(z-a[2])*ex)/det,v=((z-a[2])*dx-(x-a[0])*dz)/det
  if(u>=-epsilon&&v>=-epsilon&&u+v<=1+epsilon)
    return a[1]*(1-u-v)+b[1]*u+c[1]*v
}

export function picotoFloor(site,x,z,floor){
  const dx=x-site.x,dz=z-site.z
  if(Math.abs(dx)>64||Math.abs(dz)>64) return
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const u=dx*c+dz*s,v=dz*c-dx*s
  if(Math.abs(u)<=halfWidth+epsilon&&Math.abs(v)<=halfDepth+epsilon) return floor(site.x,site.z)+rise
  if(v>halfDepth&&v<=halfDepth+run+epsilon){
    const {left,right,y}=apron((v-halfDepth)/run)
    if(u>=left-epsilon&&u<=right+epsilon) return floor(site.x,site.z)+y
  }
  const {line,strips}=picotoPlan(site)
  for(const strip of strips){
    if(x<strip.left-epsilon||x>strip.right+epsilon||z<strip.top-epsilon||z>strip.bottom+epsilon) continue
    for(let j=1;j<strip.cuts.length;j++){
      const [a,b]=strip.cuts[j-1],[d,c]=strip.cuts[j]
      const f=fractionAt(x,z,a,b,c)??fractionAt(x,z,a,c,d)
      if(f!==undefined) return plankHeight(floor(line[0].x,line[0].z),floor(site.x,site.z),f)
    }
  }
}

// Drive each pile below the downhill edge of its own footing.
function footing(b,floor,x,z,r){
  let low=Infinity
  for(const i of both) for(const j of both){
    const [a,y,c]=b.xyz(x+i*r,0,z+j*r)
    low=Math.min(low,floor(a,c)-y)
  }
  return low-.12
}

function upright(b,floor,[x,y,z],angle){
  b.in(x,y,z,angle,()=>{
    const r=.074,low=Math.min(-.2,footing(b,floor,0,0,r))
    // The bottom is buried. Keep the end grain visible on the top.
    const cap=[[-r,1.13,r],[r,1.13,r],[r,1.13,-r],[-r,1.13,-r]]
    for(let i=0;i<4;i++){
      const a=cap[i],c=cap[(i+1)%4]
      b.face([a[0],low,a[2]],[c[0],low,c[2]],c,a,post,S.door)
    }
    b.face(...cap,wood,S.woodDeck)
  })
}

// Two continuous rails along each straight run. Both ends are housed in
// the uprights, so only the four long faces of a rail need to be drawn.
function guard(b,blocks,[x,y,z],[u,h,v]){
  const angle=Math.atan2(v-z,u-x),span=Math.hypot(u-x,v-z)
  blocks.push({rings:[rect((x+u)/2,(z+v)/2,span+.148,.148,angle)]})
  b.in(x,y,z,angle,()=>{
    const r=.052,ring=[[-r,-r],[-r,r],[r,r],[r,-r]]
    for(const level of [.48,1.04]) for(let i=0;i<4;i++){
      const [a,c]=ring[i],[d,e]=ring[(i+1)%4]
      b.face([0,level+a,c],[span,h-y+level+a,c],
        [span,h-y+level+d,e],[0,level+d,e],wood,S.woodDeck)
    }
  })
}

function timberPath(b,blocks,site,floor){
  const random=rng(166257079),{line,strips}=picotoPlan(site)
  const entry=floor(line[0].x,line[0].z),summit=floor(site.x,site.z)
  const top=([x,f,z])=>[x,plankHeight(entry,summit,f),z]
  const low=([x,y,z])=>[x,y-thickness,z]
  for(const [i,{cuts}] of strips.entries()){
    const start=cuts[0].map(top),end=cuts.at(-1).map(top)
    let [a,d]=start
    const [e,c]=end
    if(!i) b.face(low(a),low(d),d,a,post,S.woodDeck)
    b.face(low(d),low(c),c,d,post,S.woodDeck)
    b.face(low(e),low(a),a,e,post,S.woodDeck)
    b.face(low(a),low(e),low(c),low(d),post,S.woodDeck)
    for(let j=1;j<cuts.length;j++){
      const [e,c]=cuts[j].map(top)
      b.face(a,d,c,e,j%2?tint(wood,.88+random()*.2):0x694831,S.woodDeck)
      a=e
      d=c
    }
    for(const side of [0,1]){
      const p=start[side],q=end[side],dx=q[0]-p[0],dz=q[2]-p[2]
      const n=Math.ceil(Math.hypot(dx,dz)/3.2),angle=Math.atan2(dz,dx)
      for(let j=0;j<n;j++) upright(b,floor,p.map((v,k)=>mix(v,q[k],j/n)),angle)
      guard(b,blocks,p,q)
      if(i!==strips.length-1) continue
      // Close the two exposed returns at the wider apron, leaving the
      // mitred last board open between the posts.
      const at=frame(site.x,site.z,site.angle),{left,right,y}=apron(1)
      const [x,z]=at(side?right:left,halfDepth+run),toe=[x,summit+y,z]
      const [,,returnX,returnZ]=picotoRails[2+2*side]
      const [u,v]=at(returnX,returnZ)
      upright(b,floor,q,angle)
      upright(b,floor,toe,site.angle)
      guard(b,blocks,q,toe)
      guard(b,blocks,toe,[u,summit+rise,v])
    }
  }
}

function footprint(b,blocks,x,z,width,depth){
  const ring=[]
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const [px,,pz]=b.xyz(x+i*width/2,0,z+j*depth/2)
    ring.push(px,pz)
  }
  blocks.push({rings:[ring]})
}

function decking(b,floor){
  const random=rng(4107)
  // The deck bridges the rock at the cross and the much lower switchback.
  // Transverse bearers carry the overhanging edges on independent piles.
  for(let i=-2;i<=2;i++){
    const v=i*(halfDepth-.65)/2
    finishPlain(b,S.woodDeck,()=>b.box(0,-.21,v,2*halfWidth-.72,.26,.26,post,S.woodDeck))
    for(let j=-2;j<=2;j++){
      const u=j*(halfWidth-.7)/2,low=footing(b,floor,u,v,.14)
      if(low<-.3) b.box(u,(low-.26)/2,v,.28,-.26-low,.28,post,S.door)
    }
  }
  // Stagger the butt joints. A continuous dark backing closes the narrow
  // seams so neither the mapped loop nor the grass shows through them.
  finishPlain(b,S.woodDeck,()=>b.box(0,rise-.13,0,2*halfWidth,.238,2*halfDepth,0x694831,S.woodDeck))
  for(let i=0;i<60;i++){
    const v=-halfDepth+(i+.5)*halfDepth/30
    let left=-halfWidth
    for(let j=0;j<5;j++){
      const right=j===4?halfWidth:-halfWidth+2.7+(i*3%7)*.49+4.66*j
      const colour=tint(wood,.9+random()*.16),a=left+.006,d=right-.006
      // Only the top and the two bevels are exposed above the backing.
      const strip=(y,z,Y,Z,c)=>b.face([a,y,z],[d,y,z],[d,Y,Z],[a,Y,Z],c,S.woodDeck)
      strip(rise-.011,v+.13,rise,v+.122,colour)
      strip(rise,v+.122,rise,v-.122,colour)
      strip(rise,v-.122,rise-.011,v-.13,colour)
      left=right
    }
  }
  // Straight cuts across a gently sloping frame. The board faces and
  // walking height use exactly the same two cross sections.
  const across=t=>{
    const {left,right,y}=apron(t),v=halfDepth+run*t
    return [[left,y,v],[right,y,v]]
  }
  const [a,d]=across(0),[e,c]=across(1)
  const low=([x,,v])=>[x,boardHeight-thickness,v]
  b.face(low(a),low(d),low(c),low(e),post,S.woodDeck)
  for(const [p,q] of [[a,e],[c,d],[e,c]]) b.face(low(p),low(q),q,p,post,S.woodDeck)
  for(let i=0;i<10;i++){
    const [left,right]=across(i/10),[l,r]=across((i+.96)/10),[farLeft,farRight]=across((i+1)/10)
    b.face(l,r,right,left,tint(wood,.91+random()*.14),S.woodDeck)
    b.face(farLeft,farRight,r,l,0x694831,S.woodDeck)
  }
}

function balustrade(b,blocks){
  for(const [index,[x,z,X,Z,n]] of picotoRails.entries()){
    const span=Math.hypot(X-x,Z-z),bay=span/n
    b.in(x,0,z,Math.atan2(Z-z,X-x),()=>{
      footprint(b,blocks,span/2,0,span+.165,.165)
      for(let j=0;j<=n;j++){
        // The side and return spans start at an existing corner post.
        if(!j&&index) continue
        const u=j*bay
        b.box(u,.56,0,.165,1.3,.165,post,S.door)
        b.box(u,.042,0,.182,.084,.182,bronze)
        b.box(u,1.214,0,.184,.028,.184,wood,S.woodDeck)
        for(const y of [.39,1.128]) for(const side of both)
          b.in(u,y,side*.084,side>0?0:Math.PI,()=>b.disc(0,0,0,.023,iron,6))
      }
      b.moulding(span/2,.39,0,span,.139,.118,tint(wood,.9),.012,S.woodDeck)
      b.moulding(span/2,1.128,0,span,.152,.147,wood,.017,S.woodDeck)
    })
  }
}

function monument(b,blocks){
  b.in(3.342,0,.642,.128,()=>{
    footprint(b,blocks,0,0,2.566,2.4)
    b.box(0,.201,0,2.566,.418,2.4,rock,S.ashlar)
    b.box(0,.429,0,2.53,.042,2.37,shadow)
    b.box(0,.485,0,2.556,.07,2.39,granite)
    b.box(0,.678,0,1.857,.316,1.804,stone,S.granite)
    b.box(0,.868,0,1.918,.064,1.86,light)
    b.box(0,1.19,0,.679,.58,.663,granite,S.stone)
    b.box(0,1.514,0,.739,.068,.723,stone)
    b.box(0,1.57,0,.383,.044,.366,bronze)
    b.box(0,3.933,0,.166,4.78,.181,0x283932)
    b.box(0,5.193,0,2.63,.163,.189,iron)
    b.arc(0,5.193,.093,.48,.054,.083,bronze,28,.48,0,TAU)
    for(let k=0;k<8;k++) b.box(0,1.969+k*.243,.097,.192,.058,.094,k%2?0xa57a55:0xd19a68)
    for(const i of both) for(const j of both)
      b.cyl(i*.147,1.603,j*.141,.022,.022,.028,iron,6)
  })
}

function furniture(b,blocks,floor){
  for(const side of both){
    parkBench(b,side*9.739,0,2.095,side*Math.PI/2)
    footprint(b,blocks,side*9.739,2.095,.64,1.94)
    b.in(side*5.378,-rise,8.487,Math.PI,()=>{
      footprint(b,blocks,0,0,.4,.4)
      const low=footing(b,floor,0,0,.2)
      if(low<0) b.box(0,low/2,0,.4,-low,.4,rock,S.ashlar)
      b.cyl(0,.06,0,.16,.2,.14,0x454d4d,8)
      b.cyl(0,2.2,0,.055,.085,4.4,0x59524a,8)
      b.beam([0,4.35,0],[0,4.62,.55],.07,.07,0x59524a)
      b.beam([0,4.62,.55],[0,4.66,1.25],.065,.06,0x59524a)
      b.box(0,4.6,1.45,.52,.09,.9,0x3c4343)
      b.box(0,4.54,1.45,.42,.04,.8,0xffe6af)
    })
  }
  // Retain the original information panel without the text atlas.
  b.in(-5.924,0,4.608,-.32,()=>{
    footprint(b,blocks,0,0,2.414,.194)
    b.box(0,.905,0,2.414,1.81,.194,0x26373e)
    b.box(0,1.674,.113,2.39,.14,.054,0xf4bc39)
    b.panel(0,1,.1,1.94,.857,0x9abdc5)
    b.poly([[-.97,.572],[-.97,1.11],[-.51,.94],[.06,1.21],[.55,.97],[.97,1.03],[.97,.572]],.104,0,0x658882)
    b.poly([[-.97,.572],[-.97,.89],[-.3,1.04],[.32,.81],[.97,.916],[.97,.572]],.108,0,0x46635c)
  })
}

// Frame the open north-west view with short stands on the two flanks.
// Keep trunks away from the circular footpath and the approach switchback.
function hillside(b,blocks,floor){
  const trees=[[-17,-15],[-23,-10],[-18,-.3],[-15,5],[-20,9],[-13,14],[-22,18],
    [16,-12],[21,-8],[17,-3],[20,5],[16,8],[10,18],[4,14],[1,19],[-11,22]]
  const soil=(u,v)=>{
    const [x,y,z]=b.xyz(u,0,v)
    return floor(x,z)-y
  }
  const random=rng(4107)
  for(const [i,[u,v]] of trees.entries()){
    const h=2.2+random()*1.3,c=LEAF_PALETTE.greens[i%LEAF_PALETTE.greens.length]
    b.in(u,soil(u,v),v,random()*TAU,()=>{
      footprint(b,blocks,0,0,.454,.454)
      stem(b,[0,-.24,0],[.14,h,0],.227,.133,LEAF_PALETTE.wood,8)
      for(let j=0;j<5;j++){
        const a=j*TAU/5,x=Math.sin(a)*1.47,z=Math.cos(a)*1.47
        const y=h+1.12+random()
        stem(b,[.104,h-.62,0],[x,y,z],.112,.045,LEAF_PALETTE.wood)
        clump(b,x,y,z,1.76,1.6,1.84,tint(c,.87+.23*random()),i*11+j,6,3)
      }
      clump(b,0,h+2.87,0,2.1,1.7,2.1,tint(c,1.13),i*11+5,8,4)
    })
  }
  const scrub=[[-8.6,-9.2],[-6,-9.6],[7,-9.2],[11.52,-5],[11.54,4],[-11.8,-1],[-12.6,6],
    [-8,9.43],[8,9.3],[6.4,12.7],[-8.8,14.4],[-1,16.3]]
  for(const [i,[u,v]] of scrub.entries()){
    const narrow=u>11
    for(let k=0;k<5;k++){
      const x=u+(random()-.5)*(narrow?.36:1.42),z=v+(random()-.5)*1.09
      const w=(.27+.44*random())*(narrow?.5:1),h=.18+.45*random()
      clump(b,x,soil(x,z)+h*.4,z,w,h,w*.85,LEAF_PALETTE.scrub[k%2],i*19+k,6,3)
    }
  }
  // Slender conifers on the lower slopes leave the bends visible uphill.
  const pines=[[-30,15],[-34,28],[-32,36],[-29,45],[-29,53],[-19,55],[-20,48],
    [-20,41],[-18,30],[-12,34],[-14,45],[-14,60],[-8,60],[-2,56],[1,46],[-6,40]]
  for(const [i,[u,v]] of pines.entries()){
    const h=5.8+random()*2.9,c=LEAF_PALETTE.conifer[i%3]
    b.in(u,soil(u,v),v,random()*TAU,()=>{
      footprint(b,blocks,0,0,.36,.36)
      stem(b,[0,-.24,0],[0,h*.78,0],.18,.047,LEAF_PALETTE.wood,6)
      for(let j=0;j<3;j++){
        const w=1.57-.35*j
        clump(b,0,h*(.42+.2*j),0,w,h*.22,w,tint(c,.93+.1*j),i*17+j,6,3)
      }
    })
  }
}

export function picoto(site,_source,floor){
  const b=new Batch(),blocks=[]
  timberPath(b,blocks,site,floor)
  b.in(site.x,floor(site.x,site.z),site.z,site.angle,()=>{
    decking(b,floor)
    b.in(0,rise,0,0,()=>{
      balustrade(b,blocks)
      monument(b,blocks)
      furniture(b,blocks,floor)
    })
    hillside(b,blocks,floor)
  })
  return {positions:b.p,colors:b.c.map(v=>v*.68),masonry:masonry(b,[granite,rock,shadow]),indices:b.index,blocks}
}
