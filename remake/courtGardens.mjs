// Bom Jesus upper gardens. The two grotto chapels face one another
// across the last turn. The Confraria describes rock-cut chambers with
// arched granite portals. The grilles, knots and planting are inferred.
// https://bomjesus.pt/bom-jesus/capela-de-maria-madalena/
import {TAU} from '../src/core/math.js'
import {S} from '../src/render/surfaces.js'
import {tint} from '../src/render/geometry.js'
import {statue} from './sculpture.mjs'
import {clump,flowerHead} from './shrub.mjs'
import {barrier,coping,granite,post,shadow,wall,white} from './sanctuaryStone.mjs'

const sides=[-1,1],bluestone=0x6d7069,iron=0x263336
// The flight-facing plane is Z = 0. Keep the floor and the deepest
// recess inside the same shell so the entire portal reads from below.
export function rockChapel(b,s,depth){
  const r=.863,spring=1.293,lip=2.52,span=7.5
  const p=(a,k,z)=>[k*Math.cos(a),spring+k*Math.sin(a),z]
  const atTop=([x,,z])=>[x,lip,z]
  b.box(0,-4.8,(.103-depth)/2,span,9.6,depth+.103,wall,S.ashlar)
  b.box(0,lip/2,-depth/2-.843,span,lip,depth-1.686,bluestone,S.ashlar)
  b.box(0,.098,-.754,2.1,.196,1.738,coping,S.stone)
  b.box(0,.261,-1.064,1.14,.161,.909,shadow,S.granite)
  statue(b,0,.341,-1.081,.887,0xd7c9ae,{pose:s>0?'prayer':'gathered',mirror:s<0,turn:.3*s,detail:'relief'})
  for(const d of sides){
    const w=span/2-r
    b.box(d*(r+w/2),lip/2,-.844,w,lip,1.688,wall,S.ashlar)
    b.box(d*(r+.138),spring/2,.017,.276,spring,.242,granite,S.stone)
    b.box(d*(r+.138),.137,.023,.383,.274,.386,shadow,S.granite)
    b.box(d*(r+.138),spring-.067,.035,.339,.134,.382,coping,S.stone)
    b.box(d*(span/2-.195),-1.87,.011,.391,8.796,.184,granite,S.ashlar)
  }
  for(let i=0;i<15;i++){
    const a=i*Math.PI/15,t=(i+1)*Math.PI/15
    const l=p(t,r,.138),q=p(a,r,.138),L=p(t,r+.276,.138),Q=p(a,r+.276,.138)
    b.face(l,q,Q,L,i%2?granite:coping,S.stone)
    b.face(q,l,p(t,r,-1.697),p(a,r,-1.697),bluestone,S.stone)
    b.face(L,Q,p(a,r+.276,-.037),p(t,r+.276,-.037),shadow,S.stone)
    const u=p(t,r+.276,.011),v=p(a,r+.276,.011)
    b.face(u,v,atTop(v),atTop(u),wall,S.ashlar)
  }
  // Fill the vertical slivers between the arch crown and the pilasters.
  for(const d of sides) b.box(d*(r+.139),1.898,-.116,.28,1.228,.255,wall,S.ashlar)
  for(let i=-5;i<=5;i++){
    const x=i*.154,h=spring+Math.sqrt(r*r-x*x)
    b.box(x,.089+h/2,-.061,.026,h-.146,.035,iron,S.rust)
  }
  for(const y of [.271,.86,1.326]) b.box(0,y,-.059,2*r,.044,.052,iron,S.rust)
  b.box(0,lip-.066,-depth/2,span+.052,.182,depth+.29,coping,S.stone)
  b.box(0,lip+.071,-depth/2,span-.34,.091,depth-.39,0x816746,S.earth)
  for(const x of [-1.873,1.873]){
    const seed=324+Math.round(30*x)+s
    clump(b,x,lip+.715,-depth/2,1.807,1.077,depth*.429,0x47692d,seed,10,5)
    clump(b,x,lip+.573,-1.19,1.749,.709,1.04,0x508131,seed+7,9,5)
    for(let i=-3;i<=3;i++)
      flowerHead(b,x+i*.446,lip+1.173-.03*i*i,-.774,.219,i%3?0xfff4da:0xac99da,i)
  }
}

// Narrow clipped hedges. The top and both flanks share the same sampled
// outline, without underside, internal joins or a draw per plant.
function hedge(b,x,y,z,width,height,n,profile,green){
  const points=Array.from({length:n},(_,i)=>profile(TAU*i/n))
  const stations=points.map(([u,v],i)=>{
    const [l,h]=points[(i+n-1)%n],[p,q]=points[(i+1)%n]
    const dx=p-l,dz=q-h,k=width*.5/Math.hypot(dx,dz)
    const at=(s,t)=>[x+u+dz*k*s,y+t,z+v-dx*k*s]
    return [at(1,-.027),at(.91,height),at(-.91,height),at(-1,-.027)]
  })
  for(let i=0;i<n;i++){
    const a=stations[i],q=stations[(i+1)%n]
    const c=tint(green,.934+.089*Math.cos(i*13.9))
    for(let j=0;j<3;j++)
      b.face(a[j],a[j+1],q[j+1],q[j],j===1?tint(c,1.23):c,S.leaves)
  }
}

function bed(b,x,z,w,d,y){
  b.box(x,y-5.67,z,w,11.31,d,wall,S.ashlar)
  b.box(x,y-.162,z,w+.117,.228,d+.112,coping,S.stone)
  b.box(x,y-.073,z,w-.387,.146,d-.387,0x88a052,S.grass)
  for(const s of sides){
    b.box(x+s*(w/2-.223),y+.115,z,.338,.336,d-.248,0x3e611c,S.leaves)
    b.box(x,y+.117,z+s*(d/2-.223),w-.458,.343,.337,0x385921,S.leaves)
  }
}

function scrolls(b,x,y,z){
  const circle=r=>a=>[r*Math.cos(a),r*Math.sin(a)]
  hedge(b,x,y,z,.358,.381,32,circle(1.38),0x466423)
  hedge(b,x,y,z,.404,.269,64,a=>{
    const r=4.34+1.078*Math.cos(4*a)
    return [r*Math.cos(a),r*Math.sin(a)]
  },0x385916)
  for(let i=0;i<4;i++) b.in(x,y,z,i*TAU/4,()=>{
    hedge(b,3.575,0,0,.344,.316,24,a=>[1.32*Math.cos(a),.92*Math.sin(a)],0x627d32)
    hedge(b,4.582,0,4.582,.402,.33,28,a=>{
      const r=1.667-.31*Math.cos(4*a)
      return [r*Math.cos(a),r*Math.sin(a)]
    },0x3b6019)
    clump(b,4.582,.663,4.582,.75,.93,.8,0x436926,19+i,8,5)
    for(let j=-2;j<=2;j++)
      flowerHead(b,3.575+j*.362,.155,.244*Math.cos(j*2.293),.296,0xa72929,j*.389)
    for(let j=-3;j<=3;j++)
      flowerHead(b,6.17,.155,j*.418,.292,j%2?0xffdf26:0xfff1de,j)
  })
  clump(b,x,y+.687,z,.924,.976,.941,0x5e742e,724,11,6)
}

export function courtGardens(b,blocks,low){
  const left=15.9,right=33.6,x=(left+right)/2,w=right-left
  const upper=low+.798,lower=low-2.56
  bed(b,x,49.53,w,15.74,upper)
  scrolls(b,x,upper,49.53)
  bed(b,x,60.9,w,7,lower)
  // Narrow lower parterre and stone returns facing the wooded bank.
  for(let i=-1;i<=1;i++){
    const u=x+i*5.56
    hedge(b,u,lower,60.9,.406,.443,28,a=>[2.132*Math.cos(a),2.238*Math.sin(a)],0x3a581e)
    clump(b,u,lower+.962,60.9,1.064,1.347,1.077,0x51752a,761+i,9,6)
  }
  for(const u of [left+.188,x,right-.188]){
    b.box(u,lower-3.59,64.429,.46,7.236,.28,granite,S.ashlar)
    b.box(u,upper-1.78,57.483,.431,3.53,.252,granite,S.ashlar)
  }
  for(const u of [left+.33,right-.33]) post(b,u,upper-.028,57.157,.913)
  // A low white wall separates the court and the formal planting.
  b.box(x,upper-.468,41.695,w,.794,.299,white,S.stucco)
  b.box(x,upper-.036,41.695,w,.176,.38,coping,S.stone)
  barrier(b,blocks,x,53.03,w,22.74)
  // Return the pilasters and stringcourse below the Longuinhos terrace.
  for(const u of [-23.9,-20.3,-16.7]){
    b.box(u,low-4.742,60.419,.631,9.498,.391,granite,S.ashlar)
    b.box(u,low-.391,60.462,.793,.356,.465,coping,S.stone)
  }
  b.box(-20.25,low-.209,60.378,8.738,.182,.264,coping,S.stone)
  b.box(-20.25,low-1.808,60.33,8.683,.209,.269,shadow,S.ashlar)
}
