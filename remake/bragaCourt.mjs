// Inferred from Mundicenter's Braga Parque gallery and Alves Ribeiro's 2022
// portfolio (p. 55). The remade balconies, tables and lights follow the fixed
// leases, the stair runs and the two separate ceiling cuts in gallery().
import {S} from '../src/render/surfaces.js'
import {tint} from '../src/render/geometry.js'
import {clearPane} from './masonry.mjs'
import {clump} from './shrub.mjs'

const ink=0x2a373f,rim=0x83989e,stone=0xe6dbca,white=0xf7f4ed,light=0xffefcf
const sides=[-1,1]
const seats=[0x9dab44,0xd78e33,0x6d8d85,0xcacbc1,0x773c4c]
const DOWN=1,UP=2,XN=4,XP=8,ZN=16,ZP=32,plainUV=[0,0,1,0,1,1,0,1]

// Match Batch.box's faces, UVs and exterior default finish, omitting faces
// that sit inside a floor, another solid or a backing panel.
function box(b,x,y,z,w,h,d,col,tex=S.rust,skip=0){
  if(!skip) return b.box(x,y,z,w,h,d,col,tex)
  const a=x-w/2,rx=x+w/2,j=y-h/2,k=y+h/2,u=z-d/2,v=z+d/2
  const p=[[a,j,u],[rx,j,u],[rx,j,v],[a,j,v],[a,k,u],[rx,k,u],[rx,k,v],[a,k,v]]
  const s=w/2,r=h/2,m=d/2,ux=tex?[0,0,s,0,s,r,0,r]:plainUV,uz=tex?[0,0,m,0,m,r,0,r]:plainUV
  if(!(skip&ZP)) b.face(p[3],p[2],p[6],p[7],col,tex,ux)
  if(!(skip&ZN)) b.face(p[1],p[0],p[4],p[5],col,tex,ux)
  if(!(skip&XN)) b.face(p[0],p[3],p[7],p[4],col,tex,uz)
  if(!(skip&XP)) b.face(p[2],p[1],p[5],p[6],col,tex,uz)
  if(!(skip&UP)) b.face(p[7],p[6],p[5],p[4],col,tex,tex?[0,0,s,0,s,m,0,m]:plainUV)
  if(!(skip&DOWN)) b.face(p[0],p[1],p[2],p[3],tint(col,.87),tex,plainUV)
}
function litBox(b,x,y,z,w,h,d,c,tex=S.rust,skip=0){
  const first=b.tex.length
  box(b,x,y,z,w,h,d,c,tex,skip)
  b.lit.push([first,b.tex.length])
}

// Inferred proportions from the blue and gold suspended sign in Mundicenter's
// frontal and oblique entrance photos. The letters have solid slab silhouettes.
const bowl=[[0,1],[.67,1],[.82,.97],[.94,.88],[.99,.74],[.99,.57],[.92,.45],[.8,.37]]
const round=Array.from({length:24},(_,j)=>[.5+.5*Math.cos(j*Math.PI/12),.5+.5*Math.sin(j*Math.PI/12)])
const letters={
  B:[[0,1],[.77,1],[.91,.96],[.98,.85],[.98,.7],[.91,.54],[.99,.39],[.99,.21],[.93,.08],[.79,0],[0,0],[0,.32],[.14,.32],[.14,.68],[0,.68]],
  R:[...bowl,[.99,0],[.59,0],[.49,.21],[.49,0],[0,0],[0,.32],[.13,.32],[.13,.68],[0,.68]],
  A:[[.1,1],[.9,1],[.9,.68],[.79,.68],[.89,.32],[1,.32],[1,0],[.58,0],[.55,.12],[.45,.12],[.42,0],[0,0],[0,.32],[.11,.32],[.21,.68],[.1,.68]],
  G:[...round.slice(1,21),[.87,0],[1,0],[1,.49],[.51,.49],[.51,.38],[.43,.41],[.39,.51],[.44,.61],[.54,.63],[.61,.56],[1,.56]],
  P:[...bowl,[.56,.33],[.56,0],[0,0],[0,.32],[.12,.32],[.12,.68],[0,.68]],
  Q:[...round.slice(0,21),[1,0],[.92,.24],...round.slice(22)],
  U:[[0,1],[.44,1],[.44,.41],[.5,.35],[.56,.41],[.56,1],[1,1],round[0],...round.slice(12).reverse()],
  E:[[0,1],[1,1],[1,.69],[.77,.69],[.77,.63],[.93,.63],[.93,.37],[.77,.37],[.77,.31],[1,.31],[1,0],[0,0],[0,.32],[.14,.32],[.14,.68],[0,.68]]
}

export function bragaEntry(b){
  // Large pale stone courses frame the entire cutout, including the lintel.
  const stone=[0xe4e1db,0xdedbd6,0xe7e5df,0xe1dfd9]
  // The deep shop partitions below and above terminate on the footprint
  // centreline. Carry the cladding past their outer halves at both jambs.
  for(const s of sides){
    b.box(16.2*s,8.98,.036,9,18.86,.132,0xa9a7a5,S.limestone)
    // Cover the partition cap seen obliquely from inside the upper reveal.
    b.box(11.66*s,8.62,-2.74,.14,4.12,5.65,ink)
  }
  b.box(0,14.55,.036,23.4,7.7,.132,0xa9a7a5,S.limestone)
  for(let row=0;row<17;row++) for(let i=0;i<23;i++){
    if(row<10&&i>=5&&i<18) continue
    const color=stone[(i*7+row*5+Math.floor(i*row/7))%stone.length]
    b.panel((i-11)*1.8,.25+row*1.1,.115,1.774,1.076,color,S.limestone)
  }
  for(const x of [-9.49,-6.18,-2.84]){
    b.box(x,8.48,-.77,.114,4.32,.19,ink)
    b.box(x,10.58,-.77,.34,.12,.43,ink)
  }
  for(const y of [6.82,8.49]) b.box(-5.27,y,-.77,9.45,.14,.12,ink)
  for(const [text,y,c] of [['BRAGA',7.72,0xffad00],['PARQUE',6.03,0x423eae]]){
    for(let i=0;i<text.length;i++){
      const points=letters[text[i]].map(([u,v])=>[-10.15+i*1.68+u*1.51,y+v*1.59])
      if(!'GQ'.includes(text[i])) points.reverse()
      b.poly(points,-.446,.5,c,S.rust)
    }
  }
  // Fixed glazed returns sit beside the clear sliding door opening.
  for(const s of sides){
    b.panel(s*7.71,2.02,-5.408,7.77,3.8,0xb7d2dc,clearPane)
    for(let i=0;i<6;i++) b.box(s*(3.84+1.55*i),2,-5.36,.068,3.84,.13,ink)
    for(const y of [.37,1.32,1.5,3.1]) b.box(s*7.71,y,-5.338,7.77,y>3?.12:.044,.056,rim)
    b.box(s*3.86,1.5,-5.259,.052,.77,.1,white)
  }
  b.screen(0,3.61,-5.395,7.54,.31,5,1,0x627780)
}

// Downward-facing luminous strips stop at the edge of each stair opening.
// Only the underside needs triangles, as the backing is the ceiling slab.
function lighting(b,l){
  const paths=l?[
    [45,-93,4,50],[46,-119,5,50],[55,-99,13,4],[110,-100,39,4],
    [68,-117,4,29],[43,-153,4,40],[88,-161,4,31]
  ]:[
    [17,-2,22,4],[35,-34,3,54],[43.9,-31,1,39],[35,14,2,23],
    [85.5,-30,4,130],[58,-57,35,3],[59,-69,45,2],
    [44,-101,4,57],[35,-144,3,32],[44,-164,4,22],
    [59,-139,4,60],[88,-139,4,62],[62,-102,14,3],[69,-139,31,2]
  ]
  const start=b.tex.length
  for(const [x,z,w,d] of paths){
    const length=Math.max(w,d),n=Math.ceil(length/4.5)
    b.in(x,0,z,w<d?Math.PI/2:0,()=>{
      for(let j=0;j<n;j++) for(const s of sides){
        const u=(j/n-.5)*length+.29,v=s*Math.min(w,d)*.38,end=u+length/n-.58
        b.face([u,5.81,v],[end,5.81,v],[end,5.81,v+.14],[u,5.81,v+.14],light,S.rust)
      }
    })
  }
  b.lit.push([start,b.tex.length])
}

function skylight(b,lightBox,obstruction){
  // Raised glass lantern over the two wells and the connecting bridge.
  const x=40.4,z=-22
  lightBox(x,10.43,z,23.5,.14,82.1,0xa9d9ed)
  for(const s of sides){
    const side=x+s*11.7
    b.box(side,8,z,.17,4.52,82,white,S.stucco)
    b.box(side,6.42,z,.42,1.26,82,ink)
    for(let i=0;i<5;i++) box(b,side-s*.23,5.98+i*.22,z,.06,.065,82,rim,S.rust,ZN|ZP)
    b.box(x,8.07,z+s*41,23.5,4.56,.2,white,S.stucco)
    b.box(x,6.42,z+s*41,23.5,1.26,.39,ink)
    for(let j=0;j<10;j++){
      const v=-59+8*j
      b.beam([side,6.83,v],[side-s*1.17,6.52,v],.19,.21,rim)
      lightBox(side-s*1.13,6.4,v,.23,.09,.19,light)
    }
  }
  for(let j=0;j<=6;j++) b.box(x-11.7+3.9*j,10.24,z,.135,.28,82,ink)
  for(let j=0;j<=20;j++) b.box(x,10.1,z-41+4.1*j,23.5,.23,.153,rim)
  // Mundicenter 03 shows four tensioned corners and a shallow saddle.
  // Inferred alternating twist, with the hems pulled in between cables.
  for(let j=0;j<7;j++){
    const s=j%2?1:-1,v=-56.85+j*10.25
    const cloth=(u,w)=>[x+1.25*s+u*(4.1+w*w),7.69+1.14*s*u*w+.31*(u*u+w*w),v+w*(3.74+.94*u*u)]
    for(const u of sides) for(const w of sides){
      const p=cloth(u,w)
      b.beam(p,[x+Math.round((p[0]-x)/3.9)*3.9,10.21,p[2]],.036,.036,ink)
    }
    for(let u=-1;u<1;u+=.5) for(let w=-1;w<1;w+=.5){
      const a=cloth(u,w),d=cloth(u+.5,w),e=cloth(u+.5,w+.5),f=cloth(u,w+.5)
      const color=u===w?0xe3dccb:0xf4eedf
      b.face(a,d,e,f,color,S.stucco)
      b.face(e,d,a,f,color,S.stucco)
    }
  }
  // Slim horizontal louvres below the glazed balustrades, and planters with
  // integrated seating along their public side.
  function fascia(u,v,angle,length){
    // Local +Z faces the void. Both galleries can see the projecting
    // edges, while the slab hides the backs.
    b.in(u,0,v,angle,()=>{
      const strip=(y,h,z,back,c)=>{
        const r=length/2
        b.face([-r,y,z],[r,y,z],[r,y+h,z],[-r,y+h,z],c,S.rust)
        b.face([-r,y,back],[r,y,back],[r,y,z],[-r,y,z],c,S.rust)
        b.face([-r,y+h,z],[r,y+h,z],[r,y+h,back],[-r,y+h,back],c,S.rust)
      }
      strip(-.67,.66,.0975,0,ink)
      for(let j=0;j<4;j++) strip(-.61+j*.16,.04,.134,.0975,rim)
    })
  }
  for(const s of sides) for(const [v,d,r] of [[-32,36,3.5],[7,11,3.5]]){
    const u=39.7+s*r
    fascia(u,v,s*Math.PI/2,d)
    for(let j=2.6;j<d;j+=2.6) box(b,u,.53,v-d/2+j,.12,1.13,.061,rim,S.rust,DOWN)
    box(b,u+s*1.07,.005,v,1.98,.012,d+.12,0xcac7b9,S.marble,DOWN)
    box(b,u+s*2.08,.007,v,.052,.016,d+.12,rim,S.rust,DOWN)
    const w=2*r,z=v+s*d/2
    fascia(39.7,z,s>0?Math.PI:0,w)
    // The gallery's glass guard already supplies the corner posts.
    for(const k of sides) box(b,39.7+k*w/6,.53,z,.061,1.13,.12,rim,S.rust,DOWN)
  }
  for(const s of sides) for(const v of [-44,-30,-16,7]){
    const u=39.7+s*4.38
    box(b,u,.48,v,1.56,.96,1.56,0x80999a,S.rust,DOWN)
    box(b,u,.96,v,1.43,.04,1.43,0x554937,S.earth,DOWN)
    b.cyl(u,2.1,v,.072,.15,2.27,0x87623e,6,S.door)
    for(const i of [-1,0,1]) clump(b,u+.58*i,3.43+(i?.28*Math.sin(v+i):.96),v+.48*i*Math.cos(v),1.01,1.23+.23*Math.sin(u+i),1.07,
      i===-1?0x588238:i===1?0x748e39:0x96a64e,u+v+i)
    obstruction(1,u,v,1.56,1.56)
    box(b,u,.24,v+2.28,.92,.48,2.92,ink,S.stucco,DOWN)
    box(b,u-.39*s,.79,v+2.28,.14,.67,2.92,ink,S.stucco,DOWN)
    obstruction(1,u,v+2.28,.92,2.92)
  }
}

function foodCourt(b,lightBox,obstruction,plant){
  // The barrel vault sits on parallel clerestories, above two ranks of
  // columns. End arches close the volume inside the existing high roof.
  const height=x=>10.55-2.02*((x-67)/12.5)**2
  for(let i=0;i<32;i++){
    const u=54.5+25*i/32,v=54.5+25*(i+1)/32
    const a=height(u),d=height(v)
    b.face([u,a,-175],[v,d,-175],[v,d,-133],[u,a,-133],i%2?0xa9a299:0xa39c93,S.rust)
    for(const z of [-175,-133]){
      const x=z===-175?u:v,y=z===-175?v:u
      b.face([x,5.78,z],[y,5.78,z],[y,height(y),z],[x,height(x),z],stone,S.stucco)
    }
  }
  for(const s of sides){
    const u=67+12.5*s
    // Glazing closes the spring of the vault at either end.
    const end=-154+s*20.94
    b.box(67,7.21,end,23.36,2.38,.16,ink)
    for(let i=-6;i<=6;i++)
      litBox(b,67+i*1.78,7.23,end-s*.086,1.72,2.19,.058,0xcce3ee,S.rust,s>0?ZP:ZN)
    b.box(u,6.53,-154,.68,1.52,42,stone,S.limestone)
    lightBox(u,7.88,-154,.14,1.39,42,0xc0e1e9)
    b.box(u,7.27,-154,.31,.095,42,ink)
    b.box(u,8.48,-154,.31,.115,42,ink)
    for(let i=0;i<=12;i++) b.box(u,7.92,-175+i*3.5,.27,1.21,.11,ink)
    for(const z of [-173,-166,-159,-152,-145,-138]){
      // The deep island kiosks carry the beam along the west side.
      if(s===-1&&z< -146&&z> -171) continue
      b.cyl(u,2.93,z,.35,.35,5.86,0xc9d2d3,10)
      b.cyl(u,.14,z,.39,.39,.28,ink,10)
      obstruction(1,u,z,.78,.78)
    }
    for(let j=0;j<7;j++){
      const x=67+s*5.7,z=-172+j*6
      b.cyl(x,9.68,z,.063,.063,1.01,ink,5)
      b.cyl(x,8.84,z,.64,.48,.76,white,10)
      const first=b.tex.length
      b.cyl(x,8.44,z,.43,.43,.065,light,10)
      b.lit.push([first,b.tex.length])
    }
    // Trees repeat the paired pots seen further down the flight. The metal
    // floor edging stops clear of the stair, leaving the full landing free.
    plant(67+s*5.12,-155.55)
    plant(67+s*5.5,-140.3)
    for(const z of [-146,-151]) plant(67+s*5.5,z)
    box(b,67+s*5.13,.006,-154,.16,.014,40,0xb99872,S.stone,DOWN)
    box(b,67+s*5.29,.006,-154,.053,.014,40,ink,S.rust,DOWN)
  }
  for(let j=0;j<7;j++){
    const z=-172+j*6
    b.cyl(67,10.5,z,.41,.41,.12,white,10)
    b.cyl(67,10.42,z,.33,.33,.046,ink,10)
    b.cyl(67,10.38,z,.23,.27,.055,rim,10)
  }
  // Parallel sets leave a continuous central aisle from the upper landing.
  let number=0
  for(const [x,z,n] of [[43,-160,4],[49,-160,4],[61,-170,3],[60,-159.35,4],[74,-170,7],
    [76,-170,7],[84,-170,5],[89,-170,5],
    [58,-137,3],[61,-137,3],[65.5,-137,3],[68.5,-137,3],[72,-137,3],[76,-137,3]]){
    for(let j=0;j<n;j++){
      const v=z+j*3.55
      box(b,x,.39,v,.106,.78,.106,ink,S.rust,DOWN|UP)
      box(b,x,.046,v,.56,.091,.47,rim,S.rust,DOWN)
      b.box(x,.81,v,1.38,.078,.86,white,S.stone)
      for(const s of sides){
        const c=seats[number++%seats.length]
        const side=v+s*.82
        box(b,x,.23,side,.28,.46,.33,rim,S.rust,DOWN|UP)
        b.box(x,.46,side,.56,.085,.51,c,S.stucco)
        box(b,x,.67,side+s*.214,.56,.44,.079,c,S.stucco,DOWN)
      }
      obstruction(1,x,v,1.38,2.16)
    }
  }
}

export function bragaCourt(b,l,{obstruction,lightBox,plant,track}){
  lighting(b,l)
  if(l){
    skylight(b,lightBox,obstruction)
    foodCourt(b,lightBox,obstruction,plant)
    return
  }
  track(17.5,-1.7,23,0,0x977659)
  for(const u of [10,23]) plant(u,-6.2)
  for(const u of [14.2,18.9]){
    // Inferred from the teal and timber gallery seating in CC-Braga-Parque-02:
    // recessed dark plinths, timber seat slabs and a metal backrest reveal.
    // The detailing stays inside the existing collision rectangles.
    box(b,u,.03,-6.2,3.62,.06,.62,ink,S.rust,DOWN)
    b.box(u,.26,-6.2,3.98,.40,.86,0x294f53,S.stucco)
    box(b,u,.49,-6.16,3.86,.06,.66,0xba8450,S.woodDeck,DOWN)
    box(b,u,.79,-6.56,3.98,.69,.15,0xba8450,S.woodDeck,DOWN)
    box(b,u,.82,-6.478,3.90,.03,.022,ink,S.rust,ZN)
    obstruction(0,u,-6.2,3.98,.9)
  }
  track(39.7,-32,33,Math.PI/2,0xa78a6f)
  for(const v of [-40,-26]){
    plant(39.7,v)
    for(const s of sides){
      const z=v+s*1.94
      box(b,39.7,.23,z,.86,.46,2.35,0x446165,S.stucco,DOWN)
      box(b,39.7,.69,z,.13,.49,2.35,0xb69063,S.woodDeck,DOWN)
      obstruction(0,39.7,z,.86,2.35)
    }
  }
  for(const x of [72.35,61.65]) for(const z of [-144,-151]){
    plant(x,z)
    lightBox(x,.12,z,1.06,.17,1.06,light)
  }
}
