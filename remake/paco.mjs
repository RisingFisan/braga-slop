// Largo do Paço. Only the fountain and the projecting west gallery belong
// here. Building 20123877 still provides the walls, roof and host collision.
// See world/paco.md for the snapshot alignment and the photographic evidence.
import {Batch,tint} from '../src/render/geometry.js'
import {basin} from '../src/landmarks/squares.js'
import {both,cross,iron} from '../src/scenery/architecture.js'
import {carvedHead,statue} from './sculpture.mjs'
import {landmarkMesh} from './masonry.mjs'
import {TAU} from '../src/core/math.js'

const ashlar=0xcbbfb0,stone=0xb3a698,edge=0xd6caba,shade=0x897d72
const shaft=0x756960,rim=0x97887b,carving=0x5e554f

function footprint(b,points){
  const ring=[]
  for(const [u,v] of points){
    const [x,,z]=b.xyz(u,0,v)
    ring.push(x,z)
  }
  return {rings:[ring]}
}

function fountain(b,blocks){
  // Keep the twelve-sided Paço basin from palace() in landmarks/squares.js.
  // Three concentric steps show in the street views. The lowest course cuts
  // into the slope and its actual vertices define the walk boundary.
  const n=12,outer=3.64
  blocks.push(footprint(b,Array.from({length:n},(_,i)=>{
    const a=TAU*(i+.5)/n
    return [outer*Math.cos(a),outer*Math.sin(a)]
  })))
  for(const [top,r,base] of [[.155,outer,-.28],[.29,3.31,.155],[.425,2.98,.29]]){
    b.cyl(0,(top+base)/2,0,r-.035,r,top-base,rim,n,0,Math.PI/n)
    b.cyl(0,top-.027,0,r,r-.025,.052,stone,n,0,Math.PI/n)
  }
  const first=b.c.length
  basin(b,0,.443,0,2.218,.575,n)
  for(let i=first;i<b.c.length;i++) b.c[i]*=.52

  // Retain the flared profile and six radial spouts of the original. The
  // photographs show a taller, dark stem and one raised bowl, with no spray.
  b.lathe(0,1.16,0,[
    [0,.49],[.14,.55],[.23,.53],[.31,.43],[.47,.41],[.58,.33],
    [.68,.45],[.81,.51],[.94,.47],[1.04,.34],[1.2,.36],[1.64,.42],
    [1.93,.55],[2.12,.84],[2.24,1.08],[2.32,1.23],[2.4,1.19]
  ],shaft,n)
  b.cyl(0,3.59,0,1.31,1.25,.12,rim,n,0,Math.PI/n)
  b.cyl(0,3.68,0,1.22,1.24,.08,carving,n,0,Math.PI/n)
  // The municipal fountain guide distinguishes the eight supporting putti
  // from the six spouts. Their poses are inferred from the flared shaft.
  for(let i=0;i<8;i++) b.in(0,0,0,i*TAU/8,()=>{
    const lean=i%2?1:-1
    b.ell(0,2.651,.478,.139,.227,.139,shaft,7,4)
    carvedHead(b,0,2.935,.548,1.035,0x93806f,{detail:'relief',turn:lean*.32})
    for(const s of both){
      b.tube([[s*.081,2.741,.494],[s*.188,2.94,.552+s*lean*.052],[s*.146,3.259,.675]],
        [.065,.055,.047],shaft,5,null,1,false)
      b.tube([[s*.069,2.551,.479],[s*.11,2.346+s*lean*.051,.568],
        [s*.073,2.138,.436],[s*.073,2.092,.511]],[.082,.071,.047,.05],shaft,5)
    }
  })
  for(let i=0;i<6;i++) b.in(0,0,0,i*TAU/6,()=>{
    b.ell(0,3.42,1.18,.118,.145,.2,carving,8,4)
    b.box(0,3.795,1.084,.422,.236,.234,shaft)
    b.box(0,3.923,1.084,.478,.061,.274,rim)
    for(const side of both) b.panel(side*.098,3.795,1.204,.063,.133,0x382f2a)
  })
  b.lathe(0,3.70,0,[
    [0,.31],[.15,.35],[.23,.29],[.66,.25],[.73,.285],[.82,.234],
    [1.27,.186],[1.33,.235],[1.42,.192],[1.65,.161],[1.73,.239],[1.82,.215]
  ],shaft,n)
  statue(b,0,5.51,0,.834,0x897462,{pose:'gathered',turn:-.197})
  // Small openwork crown above the figure. No inscriptions or flags.
  for(let i=0;i<3;i++) b.in(0,6.998,0,i*Math.PI/3,()=>{
    b.arc(0,0,0,.136,.026,.032,iron,10,.126,0,TAU)
  })
  cross(b,0,7.127,0,.286,iron)
}

function balcony(b,u,v){
  // The four pale shuttered openings sit above short projecting iron rails.
  b.box(u,5.902,v+.016,1.73,2.938,.103,shade)
  b.panel(u,5.89,v+.076,1.531,2.784,0x817e79)
  for(const side of both){
    const x=u+side*.37
    b.panel(x,5.88,v+.091,.698,2.74,0xe9e5dc)
    for(let i=0;i<5;i++){
      const y=4.802+i*.539
      b.panel(x,y,v+.1,.538,.43,0xcac9c5)
      b.panel(x,y+.018,v+.11,.49,.388,0xe1dfd9)
    }
    for(const z of [.165,.315]) b.box(u+side*.935,4.967,v+z,.032,.88,.032,iron)
    for(const y of [4.862,5.395]) b.box(u+side*.935,y,v+.232,.04,.045,.48,iron)
  }
  b.box(u,4.407,v+.208,2.108,.158,.644,shade)
  b.box(u,4.488,v+.218,2.186,.071,.667,edge)
  for(const h of [4.57,4.862,5.395]) b.box(u,h,v+.464,1.926,.039,.037,iron)
  for(let i=-6;i<=6;i++){
    const x=u+i*.156
    b.box(x,4.986,v+.464,.029,.914,.029,iron)
    if(i%2===0) b.ell(x,5.432,v+.464,.045,.054,.045,iron,7,3)
  }
}

// Two shallow stone courses by the colonnade. The court slopes both along
// the wall and away from it. Fit its sampled grade either side of the change
// at 10 m, keeping the flagstones close to the walk mesh through every gap.
function galleryGrade(u,v){
  return -.325-.0123*Math.min(u,10)-.00825*Math.max(0,u-10)+.028*v
}

function galleryPaving(b,length){
  const flag=(u,v,h)=>[u,galleryGrade(u,v)+h,v]
  for(const [back,front,h] of [[0,2.2,.063],[2.2,3.39,.031]]){
    for(let i=0;i<32;i++){
      const a=i*length/32,c=(i+1)*length/32
      const p=flag(a,front,h),q=flag(c,front,h)
      b.face(p,q,flag(c,back,h),flag(a,back,h),[shade,0x948a80,0x90867b][i%3])
      b.face(flag(a,front,-.02),flag(c,front,-.02),q,p,0x756a5e)
      if(i===0) b.face(flag(a,back,-.02),flag(a,front,-.02),p,flag(a,back,h),shade)
    }
  }
}

function gallery(b,blocks){
  // Local +X follows the west wall from Rua do Souto to the inner corner.
  // The oblique rear wall continues a little further at the beam's outer edge.
  const length=31.79,depth=2.02,axis=1.766,count=14
  const lintel=2.97,top=8.667
  b.box(length/2,(top+lintel)/2,depth/2,length,top-lintel,depth,ashlar)
  b.box(length/2,lintel+.067,depth/2,length,.134,depth+.19,stone)
  b.box(length/2,lintel+.161,depth,length,.073,.271,edge)
  b.box(length/2,top-.264,depth,length,.186,.235,stone)
  b.box(length/2,top-.132,depth,length,.098,.374,edge)
  b.box(length/2,top-.046,depth/2,length,.093,depth+.45,shade)
  // Cover generic ground-floor windows behind the gallery with the dark
  // stone return. The existing wall owns collision, the bays stay open.
  b.panel(length/2,1.095,.197,length,3.81,0x524c48)
  for(let row=0;row<8;row++){
    const width=length/24
    for(let j=0;j<24+(row%2);j++){
      const u=(j-row%2*.5)*width,a=Math.max(0,u),c=Math.min(length,u+width)
      b.panel((a+c)/2,-.435+row*.453,.205,c-a-.018,.44,tint(0x70665d,.96+((row*7+j*3)%11)*.009))
    }
  }
  galleryPaving(b,length)
  for(let i=0;i<count;i++){
    const u=.55+i*(length-1.1)/(count-1)
    // The local grade falls roughly 30 cm from the mouth to the back wall.
    // Level capitals, separate plinths and no raised floor over the walk mesh.
    const foot=galleryGrade(u,axis),w=.366
    b.box(u,foot+.009,axis,2*w,.44,2*w,shade)
    blocks.push(footprint(b,[[u-w,axis-w],[u+w,axis-w],[u+w,axis+w],[u-w,axis+w]]))
    b.lathe(u,foot+.218,axis,[
      [0,.353],[.103,.346],[.185,.282],[.248,.266],
      [lintel-foot-.574,.226],[lintel-foot-.52,.272],[lintel-foot-.45,.26],
      [lintel-foot-.336,.342]
    ],i%3===0?stone:tint(stone,1.032),12)
    b.box(u,lintel-.067,axis,.726,.139,.726,edge)
  }
  for(let i=0;i<4;i++){
    balcony(b,(i+.5)*length/4,depth)
    const u=(i+1)*length/4-.79
    b.panel(u,3.82,depth+.012,1.06,.431,stone)
    b.panel(u,3.82,depth+.023,.858,.264,0x3e3937)
    for(const j of [-1,0,1]) b.panel(u+j*.228,3.82,depth+.035,.036,.264,iron)
  }
  // Silhouette only. The relief between the middle openings is indistinct.
  b.in(length/2,5.924,depth,0,()=>{
    b.poly([[0,-.96],[.48,-.64],[.626,.44],[.36,.74],[0,.993],[-.36,.74],[-.626,.44],[-.48,-.64]],.082,.175,stone)
    b.poly([[0,-.54],[.322,-.267],[.387,.352],[0,.499],[-.387,.352],[-.322,-.267]],.18,.091,edge)
    b.box(0,-.95,.104,1.171,.148,.294,stone)
  })
}

export function paco({x,z,angle},y){
  const b=new Batch(),blocks=[]
  b.in(x,y,z,angle,()=>{
    fountain(b,blocks)
    b.in(-18.30223,0,14.48614,-Math.PI/2,()=>gallery(b,blocks))
  })
  return landmarkMesh(b,blocks,{stones:[stone,shaft,rim,edge,ashlar,shade,carving],gain:.72})
}
