// Bom Jesus chapels. The stair views show a barred window under a shallow
// curved pediment, a white hexagonal drum and dark stone roof courses.
// The rear oak entrance, ironwork and proportions are inferred.
import {S} from '../src/render/surfaces.js'
import {finishPlain} from './masonry.mjs'

const granite=0xa79e8f,edge=0xc4bbaa,shadow=0x6a655b,iron=0x2a3430,oak=0x69402c
const sixth=Math.PI/3,apothem=Math.cos(sixth/2)

// Each course tapers to the crown. Lay alternate joints across the slope
// rather than projecting the vertical wall blocks onto a steep pyramid.
function roofFace(b,r){
  const slates=[0x65655e,0x565956,0x5e605c,0x62645c],joint=0x393e3b
  const point=(u,t)=>{
    const radius=r*(.971-.923*t)
    return [(u-.5)*radius,r*(1.744+1.23*t),apothem*radius]
  }
  const slab=(lo,hi,a,d,c)=>b.face(point(lo,a),point(hi,a),point(hi,d),point(lo,d),c,S.stone)
  const rows=9
  for(let i=0;i<rows;i++){
    const low=i/rows,high=(i+1)/rows,count=4-Math.floor(i/2.5)
    const gap=.005/(1-low)
    let left=0
    for(let j=1;j<=count;j++){
      const end=j===count?1:(j+(i%2?.21:-.16))/count
      slab(left,end,low,high-.005,slates[(i*3+j)%slates.length])
      if(j<count) slab(end,end+gap,low,high-.005,joint)
      left=end+gap
    }
    slab(0,1,high-.005,high,joint)
  }
}

export function sanctuaryChapel(b,blocks,{x,z,angle,radius:r,base}){
  // Use one physical frame for the footing, overhead mouldings and walking.
  // The six full-width facets are normal to local +Z and its 60° rotations.
  b.in(x,base,z,angle,()=>finishPlain(b,S.stone,()=>{
    const ring=[]
    for(let i=0;i<6;i++){
      const [px,,pz]=b.xyz(r*Math.cos(i*sixth),0,r*Math.sin(i*sixth))
      ring.push(px,pz)
    }
    blocks.push({rings:[ring]})
    // All lengths below are fractions of the circumscribed plan radius.
    const course=(y,h,bottom,top,colour,tag=S.stone)=>
      b.cyl(0,(y+h/2)*r,0,top*r,bottom*r,h*r,colour,6,tag)
    const box=(u,y,v,w,h,d,colour,tag=S.stone)=>{
      const first=b.tex.length
      b.box(u*r,y*r,v*r,w*r,h*r,d*r,colour)
      b.tex.fill(tag,first)
    }
    course(-.075,.127,1,1,granite,S.granite)
    course(.051,.031,1,.953,shadow)
    course(.081,.071,.953,.953,granite,S.granite)
    course(.151,.024,.955,.918,edge)
    course(.173,1.421,.889,.889,0xfffcf6,S.stucco)
    course(1.562,.049,.933,.942,granite)
    course(1.61,.075,.94,.94,granite,S.granite)
    course(1.684,.025,.957,.987,edge)
    course(1.708,.042,1,1,shadow)

    for(let i=0;i<6;i++){
      b.in(0,0,0,(i+.5)*sixth,()=>{
        box(0,.201,.865,.198,.069,.131,granite)
        box(0,.238,.873,.18,.03,.118,edge)
        box(0,.872,.866,.156,1.247,.097,granite,S.granite)
        box(0,1.502,.87,.171,.035,.114,shadow)
        box(0,1.539,.867,.194,.048,.125,edge)
        box(0,1.587,.865,.21,.062,.14,granite)
      })
      b.in(0,0,0,i*sixth,()=>roofFace(b,r))
    }
    // Turned base and the small faceted pinecone visible on the skyline.
    b.lathe(0,2.966*r,0,[[0,.054],[.023,.072],[.047,.042],[.069,.048],
      [.111,.086],[.167,.076],[.204,.044],[.222,.012]].map(([h,d])=>[h*r,d*r]),granite,8)

    function surround(sill,head){
      for(const s of [-1,1]){
        box(s*.191,(sill+head)/2,.789,.058,head-sill+.026,.059,granite)
        box(s*.164,(sill+head)/2,.814,.017,head-sill+.01,.018,edge)
      }
      box(0,sill-.022,.803,.469,.05,.106,granite)
      box(0,head+.019,.797,.445,.049,.079,granite)
      box(0,head+.067,.8,.498,.054,.096,edge)
      box(0,head+.094,.824,.541,.026,.067,shadow)
      const y=(head+.104)*r
      b.disc(0,y,.808*r,.239*r,shadow,12,.085*r,0,Math.PI,S.stone)
      b.arc(0,y,.803*r,.228*r,.046*r,.076*r,granite,12,.084*r)
      b.arc(0,y,.82*r,.254*r,.031*r,.082*r,edge,12,.115*r)
    }
    surround(.31,.936)
    b.panel(0,.623*r,.778*r,.336*r,.64*r,0x1f292a,S.darkWindow)
    for(let i=-2;i<=2;i++) box(i*.055,.623,.789,.009,.63,.015,iron,S.rust)
    for(let i=-4;i<=4;i++) box(0,.623+i*.067,.799,.334,.009,.012,iron,S.rust)

    // The closed entrance shares the window trim. Nothing projects beyond
    // the granite footing or obstructs the steps between the two chapels.
    b.in(0,0,0,Math.PI,()=>{
      surround(.165,.891)
      for(const s of [-1,1]){
        box(s*.082,.533,.779,.163,.728,.023,oak,S.door)
        for(const y of [.359,.702]){
          box(s*.082,y,.794,.13,.303,.019,0x452817,S.door)
          box(s*.082,y,.803,.11,.279,.018,oak,S.door)
        }
        box(s*.025,.534,.815,.027,.044,.035,iron,S.rust)
      }
      const y=1.339*r
      b.disc(0,y,.78*r,.118*r,0x303738,16,.118*r,0,2*Math.PI,S.darkWindow)
      b.arc(0,y,.793*r,.113*r,.03*r,.062*r,granite,16,.113*r,0,2*Math.PI)
      box(0,1.339,.814,.016,.234,.022,iron,S.rust)
      box(0,1.37,.814,.23,.016,.022,iron,S.rust)
    })
  }))
}
