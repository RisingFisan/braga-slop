// Inferred exterior adaptations of museums.js, culture.js, modern.js and
// ferreiraSalgado.js. Local +Z points out towards each approach.
import {ShapeUtils,Vector2} from 'three'
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,stone,light,dark,white,iron,gilt,cap,pediment,belfry,cross,archRim} from '../src/scenery/architecture.js'
import {frontage} from '../src/scenery/modernkit.js'
import {finishPlain,landmarkMesh,tiledHipRoof} from './masonry.mjs'
import {bakeRoof} from './dist/roof.js'

const blue=0x304958,sky=0x79929a,copper=0xba6441,teal=0x254942

class Collection extends Batch {
  constructor(floor){
    super()
    this.floor=floor
    this.blocks=[]
  }
  // The source box has an untagged underside even on a projecting sill.
  box(x,y,z,w,h,d,c,tag=c===iron||c===gilt?S.rust:S.stone,repeat){
    super.box(x,y,z,w,h,d,c,tag,repeat)
    this.tex.fill(tag,this.tex.length-4)
  }
  beam(a,b,w,d,c,tag){
    if(tag) finishPlain(this,tag,()=>super.beam(a,b,w,d,c,tag))
    else super.beam(a,b,w,d,c)
  }
  ground(u,v){
    const [x,y,z]=this.xyz(u,0,v)
    return this.floor(x,z)-y
  }
  ring(points){
    const ring=[]
    for(const [u,v] of points){
      const [x,,z]=this.xyz(u,0,v)
      ring.push(x,z)
    }
    return ring
  }
  block(x,w,back,front){
    const l=x-w/2,r=x+w/2
    this.blocks.push({rings:[this.ring([[l,back],[r,back],[r,front],[l,front]])]})
  }
  // Probe both edges of a footing. The detached tombs at Dume lie on
  // opposite sides of a two-metre change of level.
  range(x,w,back,front){
    let low=Infinity,high=-Infinity
    const n=Math.ceil(w/.4)
    for(let i=0;i<=n;i++) for(const z of [back,front]){
      const y=this.ground(x+w*(i/n-.5),z)
      low=Math.min(low,y)
      high=Math.max(high,y)
    }
    return [low-.35,high]
  }
  base(x,w,back,front,top,c=dark,tag=S.granite){
    const [low]=this.range(x,w,back,front)
    this.box(x,(low+top)/2,(back+front)/2,w,top-low,front-back,c,tag)
    this.block(x,w,back,front)
  }
}

function sash(b,x,y,w,h,arch=false){
  const r=w/2,k=arch?h-r:h
  b.panel(x,y+k/2,.037,w,k,[blue,blue,sky,sky],S.glass)
  if(arch){
    b.disc(x,y+k,.037,r,sky,18,r,0,Math.PI,S.glass)
    finishPlain(b,S.stone,()=>b.arc(x,y+k,.105,r,.18,.25,light,18))
  }else b.box(x,y+h+.083,.113,w+.36,.17,.27,stone)
  for(const s of both) b.box(x+s*(r+.09),y+k/2,.104,.18,k,.25,stone)
  b.box(x,y-.07,.122,w+.54,.154,.36,light)
  b.box(x,y+h/2,.085,.057,h,.074,white,S.door)
  for(const a of [.5,1]) b.box(x,y+k*a-.026,.081,w,.052,.054,white,S.woodDeck)
}

function door(b,x,w,h,arch=false){
  const [,ground]=b.range(x,w+.66,0,.49),sill=ground+.155
  b.base(x,w+.66,-.05,.49,sill,light,S.stone)
  const head=sill+h-(arch?w/2:0)
  if(arch){
    b.disc(x,head,.066,w/2,blue,18,w/2,0,Math.PI,S.glass)
    finishPlain(b,S.stone,()=>archRim(b,x,head,.153,w/2,.26,.34,stone,16))
    for(let j=1;j<8;j++){
      const a=j*Math.PI/8
      b.beam([x,head,.094],[x+Math.cos(a)*w/2,head+Math.sin(a)*w/2,.094],.036,.045,iron,S.rust)
    }
  }else cap(b,x,head+.09,.124,w+.69,.462,stone)
  for(const s of both){
    const u=x+s*w/4,jamb=x+s*(w/2+.13),mid=(sill+head)/2
    b.box(jamb,mid,.147,.26,head-sill,.346,stone)
    b.box(jamb,head-.09,.147,.35,.18,.39,light)
    b.box(u,mid,.045,w/2,head-sill,.13,teal,S.door)
    for(let j=0;j<3;j++){
      const d=(head-sill)/3,v=sill+d*(j+.5)
      b.box(u,v,.117,w/2-.157,d-.128,.053,0x597369,S.door)
      b.box(u,v,.147,w/2-.231,d-.204,.032,teal,S.door)
    }
    b.box(x+s*.11,sill+1.05,.194,.069,.235,.07,gilt,S.rust)
  }
  b.box(x,head-.04,.119,w,.086,.092,teal,S.woodDeck)
}

function rail(b,x,y,w){
  b.box(x,y-.1,.28,w+.22,.2,.9,light)
  for(const h of [.11,.89]) b.box(x,y+h,.681,w,.061,.061,iron,S.rust)
  const n=Math.ceil(w/.174)
  for(let i=0;i<=n;i++) b.box(x+(i/n-.5)*w,y+.439,.681,.032,.88,.036,iron,S.rust)
  for(const s of both) b.box(x+s*w/2,y+.89,.341,.061,.061,.68,iron,S.rust)
}

// Keep the full snapshot outline, including the L-shaped parish house
// and church returns. Level roof, stepped footings and local sill heights.
function shell(b,site,ring,height,style){
  const base=b.floor(site.x,site.z),top=base+height
  const granite=style==='dume',museum=style==='muzeu'
  b.blocks.push({rings:[ring]})
  frontage(b,[ring],base,(w,i,x,z,a)=>{
    const [low,high]=b.range(0,w,0,.06)
    const plinth=high+.44
    b.panel(0,(low+plinth)/2,0,w,plinth-low,dark,S.granite)
    b.panel(0,(height+plinth)/2,0,w,height-plinth,granite?stone:white,granite?S.ashlar:S.stucco)
    b.box(0,height-.123,0,w+.06,.243,.284,stone)
    if(Math.cos(a-site.angle)>.998&&Math.hypot(x-site.x,z-site.z)<1) return
    if(museum&&w>14&&Math.cos(a-site.angle)<-.999&&Math.hypot(x-site.x,z-site.z)>44) return
    if(style==='church'&&Math.cos(a-site.angle)>.99) return
    const n=Math.floor(w/4.15)
    for(let j=0;j<n;j++){
      const u=w*((j+.5)/n-.5)
      const y=Math.max(b.ground(u,0)+.78,height-(museum?5.1:granite?2.45:3.26))
      if(y+1.88<height-.28) sash(b,u,y,1.14,1.76,granite||style==='church')
      if(height>=7&&b.ground(u,0)+2.79<y-.55) sash(b,u,b.ground(u,0)+.79,1.15,1.87)
    }
  })
  const loop=[]
  for(let j=0;j<ring.length;j+=2) loop.push(new Vector2(ring[j],ring[j+1]))
  if(granite||museum){
    const vertex=i=>[loop[i].x,top,loop[i].y]
    for(const [i,j,k] of ShapeUtils.triangulateShape(loop,[])) b.tri(vertex(i),vertex(k),vertex(j),0xa19788,S.graniteFloor)
  }else if(style!=='cordofones'){
    bakeRoof({id:site.building,height:top,roof:true,exterior:{roof:0xba6145}},[loop],
      (c,p,q,r,t)=>b.face(p,q,r,t,c,S.roof))
  }
}

function instrument(b,x){
  finishPlain(b,S.door,()=>{
    b.ell(x,1.45,.132,.346,.326,.128,0xa65832,16,8)
    b.ell(x,1.774,.131,.253,.235,.123,0xc37840,16,8)
  })
  b.box(x,2.126,.21,.115,.9,.103,0x543529,S.door)
  b.box(x,2.596,.216,.159,.229,.105,0x75452c,S.door)
  b.box(x,1.375,.268,.24,.062,.04,0x533227,S.woodDeck)
  finishPlain(b,S.door,()=>b.disc(x,1.66,.262,.092,0x201c1a,18))
  for(let j=-1;j<=1;j++){
    b.box(x+j*.036,2.016,.291,.009,1.285,.01,gilt,S.rust)
    b.box(x,2.59+j*.07,.211,.249,.027,.039,gilt,S.rust)
  }
}

function parish(b,site,source){
  const house=site.id==='priscos'
  shell(b,site,source.rings[0],house?7.46:4,site.id)
  b.in(site.x,b.floor(site.x,site.z),site.z,site.angle,()=>{
    const n=house?4:3
    for(let j=-n;j<=n;j++){
      const x=j*(house?3.14:Math.abs(j)===1?2.937:2.44)
      if(j) sash(b,x,Math.max(.94,b.ground(x,0)+.66),1.27,1.89)
      if(house){
        sash(b,x,4.478,1.38,2.04)
        rail(b,x,4.36,1.84)
      }
    }
    door(b,0,2.035,house?3.23:2.804,house)
    if(house){
      cap(b,0,7.265,.088,27,.56,stone)
      finishPlain(b,S.stone,()=>pediment(b,0,7.54,-.411,27.4,2.156,1.867,light,true))
      finishPlain(b,S.rust,()=>cross(b,0,9.744,.024,1.479))
    }else{
      tiledHipRoof(b,0,4.03,-5.11,17.84,10.994,2.013)
      for(const s of both) instrument(b,s*1.736)
    }
  })
  if(!house) return
  const c=site.church
  shell(b,c,c.ring,10.113,'church')
  b.in(c.x,b.floor(c.x,c.z),c.z,c.angle,()=>{
    b.base(0,7.99,-5.78,1.038,11.75,white,S.stucco)
    b.in(0,0,1.038,0,()=>{
      door(b,0,2.457,4.481)
      sash(b,0,6.45,2.027,3.743,true)
    })
    finishPlain(b,S.stone,()=>pediment(b,0,11.599,.569,8.521,2.182,1.731,light,true))
    finishPlain(b,S.rust,()=>cross(b,0,13.74,1,1.981))
    b.base(-5.231,3.734,-2.655,1.839,12.66,stone)
    finishPlain(b,S.stone,()=>belfry(b,-5.231,12.554,-.405,3.795,stone,'needle'))
  })
}

function dume(b,site,source){
  shell(b,site,source.rings[0],4.68,'dume')
  b.in(site.x,b.floor(site.x,site.z),site.z,site.angle,()=>{
    for(let j=-4;j<=4;j++) if(j){
      const x=j*3.834
      sash(b,x,Math.max(1.11,b.ground(x,0)+.536),1.422,2.571,true)
    }
    door(b,0,2.837,3.58,true)
    cap(b,0,4.422,.038,35.81,.5,stone)
    for(const s of both){
      const u=9.43*s
      // Step the two platforms independently. Keep the centre path open.
      const [,high]=b.range(u,9.561,1.48,4.53),lip=high+.275
      b.base(u,9.561,1.48,4.53,lip,0xad8a63)
      for(let j=-2;j<=2;j++){
        const x=u+j*1.768
        b.box(x,lip+.142,2.882,1.121,.296,1.964,stone,S.ashlar)
        b.box(x,lip+.295,2.882,.76,.018,1.553,0x584c41,S.earth)
        for(const t of both){
          b.box(x+t*.457,lip+.361,2.882,.191,.157,1.956,light)
          b.box(x,lip+.361,2.882+t*.867,.729,.157,.22,light)
        }
      }
    }
  })
}

// The former court spans seven anonymous infill lots. Trace their outside
// edges in one continuous wall, closing the small cracks between lots and
// retaining the dog-leg in the east wing. Both façades share one roof datum.
const court=[[-16.45,0],[16.18,0],[15.8,-9.09],[14.62,-15.26],[14.03,-18.79],
  [13.52,-27.64],[2.2,-27.35],[1.21,-30.97],[.31,-34.32],[-1.29,-46.08],
  [-16.45,-46.08],[-16.01,-32.04],[-19.99,-31.9],[-27.68,-31.7],[-27.58,-26.52],
  [-30.3,-23.96],[-35.49,-23.86],[-35.83,-18.22],[-28.14,-18.64],[-28.15,-23.12],
  [-16.49,-23.95],[-16.49,-16.79]]
const grey=0xa59383
function copperWall(b,x,y,z,w,h,n){
  b.box(x,y+h/2,z-.17,w,h,.34,copper,S.rust)
  for(let i=0;i<8;i++){
    b.panel(x,y+h*(i+.5)/8,z+.013,w,h/8-.027,tint(copper,1+.12*Math.sin(i*.781)),S.rust)
    b.box(x,y+h*i/8,z+.023,w+.019,.039,.093,0x743c2c,S.rust)
  }
  for(let i=0;i<=n;i++) b.box(x+w*(i/n-.5),y+h/2,z+.045,.031,h,.041,0xe29b73,S.rust)
  b.box(x,y+h,z,w+.118,.116,.271,0x94513a,S.rust)
}

function lantern(b,x,w,front,back,h,k){
  const l=x-w/2,r=x+w/2
  b.face([l,h,front],[r,h,front],[r,k,back],[l,k,back],copper,S.rust)
  for(const s of both){
    const u=x+s*w/2,p=[u,0,front],q=[u,0,back],a=[u,h,front],d=[u,k,back]
    if(s>0) b.face(p,q,d,a,copper,S.rust)
    else b.face(q,p,a,d,copper,S.rust)
  }
  for(let i=0;i<=w;i++) b.beam([l+i,h,front],[l+i,k,back],.053,.068,0xde8b62,S.rust)
}

function muzeu(b,site){
  const y=b.floor(site.x,site.z)
  let ring,rear
  b.in(site.x,y,site.z,site.angle,()=>{
    ring=b.ring(court)
    rear=b.ground(-8.87,-46.08)
  })
  const top=Math.max(13.71,rear+12)
  shell(b,site,ring,top,'muzeu')
  b.in(site.x,y,site.z,site.angle,()=>{
    // Campo da Vinha. The entrance is offset one bay from centre.
    for(const x of [-15.91,-13.75,-1.28,5.28,15.92]){
      const w=x===-13.75?.421:.655
      b.base(x,w,-.07,.258,top,grey,S.ashlar)
      for(const h of [.73,4.606,9.246,12.737]) b.box(x,h,.215,w+.22,.252,.513,light)
    }
    for(const x of [-14.951,-11.886,-8.51,-5.154,2,7.733,11.114,14.293]){
      if(x!==2) sash(b,x,Math.max(1.288,b.ground(x,0)+.56),1.207,2.22)
      sash(b,x,5.056,x===2?1.686:1.29,3.158)
      finishPlain(b,S.stone,()=>pediment(b,x,8.52,.252,x===2?2.894:2.05,.56,.452,grey))
      sash(b,x,10.072,1.199,1.818)
    }
    door(b,2,2.32,4.1)
    for(const [x,w] of [[2,5.39],[-8.52,8.85],[11.047,8.85]]) rail(b,x,4.838,w)
    for(const h of [4.526,9.381,12.834]) cap(b,0,h,.073,32.61,.55,grey)
    finishPlain(b,S.stone,()=>pediment(b,2,13.18,.189,7.235,2.1,1.023,grey,true))

    // Praça do Município. Five stone arches with recessed glazing.
    b.in(-8.87,rear,-46.08,Math.PI,()=>{
      for(let j=-2;j<=2;j++){
        const x=j*2.916
        sash(b,x,9.423,1.19,1.715)
        sash(b,x,5.105,1.592,2.536)
        b.box(x,7.972,.217,2.341,.224,.594,light)
        const bottom=b.ground(x,0)-.36
        b.panel(x,(bottom+2.892)/2,.057,2.5,2.892-bottom,j<0?0xc2b6a2:blue,j<0?S.stone:S.glass)
        b.disc(x,2.892,.057,1.253,blue,18,1.253,0,Math.PI,S.glass)
        b.box(x,2.89,.103,2.495,.102,.136,iron,S.rust)
        if(j>=0){
          b.box(x,1.238,.094,.069,3.21,.098,iron,S.rust)
          for(const s of both) b.box(x+s*.146,1.25,.182,.039,.65,.085,gilt,S.rust)
        }
        finishPlain(b,S.stone,()=>archRim(b,x,2.892,.217,1.253,.194,.317,grey,14))
        b.box(x,4.13,.263,.27,.39,.57,light)
      }
      for(let j=0;j<=5;j++){
        const x=(j-2.5)*2.916
        b.base(x,.506,-.04,.382,2.962,grey,S.stone)
        b.box(x,2.806,.173,.714,.22,.557,light)
        b.box(x,9.372,.118,.145,5.058,.253,stone)
      }
      for(const h of [4.457,8.552,11.747]) cap(b,0,h,.14,15.38,.55,grey)
    })
    b.in(0,top,0,0,()=>{
      copperWall(b,0,0,-.52,31,3.63,51)
      lantern(b,0,31,-.52,-15.53,3.63,7.09)
      b.in(0,0,-15.53,Math.PI,()=>{
        b.box(0,3.54,-.061,31,7.08,.12,0x4d6c77,S.glass)
        for(let i=0;i<=23;i++) b.box(31*(i/23-.5),3.54,.024,.104,7.08,.12,0x91482d,S.rust)
      })
      lantern(b,-8.87,14,-15.53,-45.64,4.61,3.31)
      b.in(-8.87,0,-45.64,Math.PI,()=>copperWall(b,0,0,0,14,3.31,27))
    })
  })
}

// The original station only marks the bath with an interpretation panel.
// Mount an inferred cutaway relief on the west bay, clear of the diagonal
// pedestrian path. No second station entrance or freestanding obstruction.
function bath(b){
  b.box(0,1.62,.052,3.54,1.94,.152,0x26373e,S.rust)
  b.box(0,2.44,.151,3.48,.088,.05,0xf4bc39,S.rust)
  b.box(0,1.568,.146,3.17,1.398,.05,0x66544b,S.stone)
  for(let i=-1;i<=1;i++) for(let j=-3;j<=3;j++){
    const x=j*.411+(i===0?.077:0)
    if(i<=0&&Math.abs(j)<2) continue
    b.box(x,1.56+i*.396,.196,.393,.38,.081,tint(stone,1+.084*Math.sin(i+3*j)))
  }
  finishPlain(b,S.stone,()=>b.arc(0,1.113,.211,.356,.218,.14,light,20))
  b.box(0,1.004,.223,1.482,.15,.14,dark)
  b.box(0,.68,.131,3.65,.085,.296,0x677778,S.rust)
  b.block(0,3.65,0,.293)
}

// Leave the reviewed three bays and upper railing by Porta Nova intact.
// A pair of framed, monochrome city studies flanks the existing door.
function imagem(b){
  for(const s of both){
    const x=s*1.534
    b.in(x,b.ground(x,0),0,0,()=>{
      b.box(0,1.51,.069,1.189,1.59,.16,iron,S.rust)
      b.panel(0,1.51,.158,1.104,1.506,0xf3ebd7,S.stone)
      b.panel(0,1.51,.164,.958,1.313,[0x5e6367,0x5e6367,0xbec5c8,0xbec5c8],S.glass)
      finishPlain(b,S.glass,()=>b.disc(.231*s,1.929,.171,.12,0xebe9da,18))
      for(let i=-2;i<=2;i++){
        const u=.18*i,h=i===s?.83:.34+.102*Math.cos(5*i+s),c=i%2?0x3e4548:0x606666
        b.panel(u,.856+h/2,.182,.18,h,c,S.glass)
        b.tri([u-.09,.856+h,.183],[u+.09,.856+h,.183],[u,.975+h,.183],c,S.glass)
        for(let j=0;j<(i===s?4:1);j++) b.panel(u,.98+.178*j,.191,.047,.093,0xcac9c1,S.glass)
      }
      b.box(0,.717,.102,1.216,.061,.225,0x826b51,S.rust)
      b.block(0,1.216,0,.215)
    })
  }
}

// The shop occupies just the last 6.36 m bay before the covered passage.
// Keep the two ranks of boxed sets and the navy awning, without the fascia text.
function brickStore(b){
  const navy=0x143653,slate=0x364853
  const [,y]=b.range(-1.77,1.59,0,.46)
  b.base(0,6.32,-.03,.187,y+3.1,navy,S.rust)
  b.in(0,y+.105,0,0,()=>{
    b.base(-1.77,1.59,.16,.46,0,0x999eaa,S.stone)
    b.panel(-1.77,1.37,.203,1.55,2.74,[blue,blue,sky,sky],S.glass)
    b.box(-1.77,1.37,.232,.046,2.74,.06,slate,S.rust)
    b.box(-1.93,1.03,.265,.034,.88,.132,0xc9c9c4,S.rust)
    b.base(.91,3.77,.16,.539,.283,slate,S.rust)
    b.box(.91,.286,.354,3.73,.038,.381,white)
    b.panel(.91,1.524,.211,3.71,2.55,[blue,blue,sky,sky],S.glass)
    for(const x of [-.951,2.768]){
      b.box(x,1.51,.36,.039,2.58,.35,0x52646b,S.glass)
      b.box(x,1.51,.54,.028,2.58,.027,navy,S.rust)
    }
    b.box(.91,2.734,.357,3.735,.067,.4,white,S.rust)
    const palette=[0xac2934,0x318fc0,0x27466a,0xe89b37,0x238478,0x78578a,0x273342]
    for(let i=0;i<4;i++){
      const v=1.09+i*.361
      b.box(.522,v,.269,1.35,.037,.119,0xcedce1,S.rust)
      for(let j=0;j<6;j++){
        const x=-.04+j*.222
        b.box(x,v+.156,.266,.211,.269,.084,palette[(i+j*3)%7],S.stucco)
        b.panel(x,v+.158,.314,.154,.175,palette[(i*3+j+2)%7],S.stucco)
      }
    }
    for(let row=0;row<2;row++){
      const n=row?12:8,pitch=3.63/n
      for(let j=0;j<n;j++){
        const x=.91+(j+.5-n/2)*pitch,z=.291+row*.152
        const h=(row?.2:.43)+.067*((j*3+row)%5),k=(j*5+row)%7
        b.box(x,.304+h/2,z,pitch-.026,h,.118,palette[k],S.stucco)
        b.panel(x,.304+h*.46,z+.064,pitch*.77,h*.6,palette[(k+3)%7],S.stucco)
        for(let i=-1;i<=1;i++) b.panel(x+i*pitch*.18,.304+h*(i?.38:.49),z+.069,pitch*.17,h*.21,palette[(k+i+4)%7],S.stucco)
      }
    }
    const l=-3.089,r=2.701
    b.face([l,2.91,.158],[l,2.71,1.11],[r,2.71,1.11],[r,2.91,.158],navy,S.stucco)
    b.face([r,2.91,.158],[r,2.71,1.11],[l,2.71,1.11],[l,2.91,.158],navy,S.stucco)
    for(const x of [l,r]) b.beam([x,2.408,.17],[x,2.71,1.11],.051,.049,slate,S.rust)
    b.box(-.194,2.586,1.11,5.79,.268,.035,navy,S.stucco)
    b.box(-.194,2.705,1.129,5.83,.056,.06,white,S.rust)
  })
}

export function collections(site,source,floor){
  const b=new Collection(floor)
  switch(site.id){
    case 'cordofones':
    case 'priscos': parish(b,site,source); break
    case 'dume': dume(b,site,source); break
    case 'muzeu': muzeu(b,site); break
    case 'balneario':
    case 'imagem':
    case 'brickstore': {
      const draw={balneario:bath,imagem,brickstore:brickStore}[site.id]
      b.in(site.x,floor(site.x,site.z),site.z,site.angle,()=>draw(b))
      break
    }
    default: throw Error('Unknown collection '+site.id)
  }
  return landmarkMesh(b,b.blocks)
}
