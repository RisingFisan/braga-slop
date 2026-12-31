// Sete Fontes. Inferred exteriors adapted from waterHouse in heritage.js.
// Each pavilion belongs to its own snapshot building and streams with it.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,deep,herald,iron,light,orb,pediment,stone} from '../src/scenery/architecture.js'
import {landmarkMesh} from './masonry.mjs'
import {footing,pavingRise} from './doorstep.mjs'

const grey=0xa79d91,granite=0x938a7e,rib=0xc4b8a7
const extraStoneColors=[grey,granite,rib,tint(grey,1.08),tint(grey,.7)]
const circuit=new Set([1589952400,1590294759,1590294760])
// Flags reach at least one corner of these five portals. The other two
// open onto bare grade, including the house beside the southern fork.
const paved=new Set([...circuit,1589963366,1354762317])

function drum(b,outline,low,base,colour,front){
  // Follow the snapshot plinth, including the narrow rectangular house
  // beside the southern approach. The plaster tapers under the cornice.
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length]
    let a=[x,low,z],d=[u,low,v]
    function band(y,r,c,surface,lip=0){
      const p=[r*x,y,Math.min(front+lip,r*z)],q=[r*u,y,Math.min(front+lip,r*v)]
      b.face(a,p,q,d,c,surface)
      a=p;d=q
    }
    if(z>front||v>front) band(low+.05,1,granite,S.granite)
    band(base,1,granite,S.granite)
    band(base+.06,.964,rib,S.stone)
    band(2.07,.929,[tint(colour,.86),colour,colour,tint(colour,.86)],S.stucco)
    band(2.13,.97,granite,S.granite,.08)
    band(2.22,.97,grey,S.granite,.08)
    band(2.29,1.024,rib,S.stone,.19)
    band(2.36,1.024,grey,S.granite,.19)
    b.tri([0,2.36,0],d,a,granite,S.stone)
  }
}

function cupola(b,rx,rz){
  // Stop the eight stone ribs inside the socket of the original ball finial.
  const rows=[]
  for(let i=0;i<=8;i++){
    const a=1.39*i/8,r=rx*Math.cos(a),y=2.353+1.489*Math.sin(a)
    if(i){
      const [prev,h]=rows[i-1]
      b.cyl(0,(h+y)/2,0,r,prev,y-h,grey,24,0,0,rz/rx,false)
    }
    rows.push([r,y])
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4
    b.tube(rows.map(([r,y])=>[r*Math.cos(a),y,r*rz/rx*Math.sin(a)]),.053,rib,6)
  }
  b.cyl(0,3.8,0,.4,.46,.106,granite,16,S.granite)
  orb(b,0,3.822,0,.781,granite,12)
}

function portal(b,sill){
  // Closed timber door, iron straps and a carved shield without lettering.
  b.box(0,(2.06+sill)/2,-.25,1.55,2.06-sill,.56,deep,S.granite)
  b.panel(0,(1.89+sill)/2,.035,1.08,1.89-sill,0x302320,S.door)
  for(let i=-3;i<=3;i++)
    b.box(i*.143,(1.86+sill)/2,.057,.137,1.86-sill,.041,i%2?0x67493a:0x735242,S.door)
  for(const h of [sill+.32,1.55]){
    b.box(0,h,.094,1.03,.073,.04,iron)
    for(const x of [-.42,0,.42]) b.ell(x,h,.118,.022,.022,.016,0x897964,6,4)
  }
  b.box(.287,.926,.101,.114,.208,.052,iron)
  b.arc(.287,.878,.155,.05,.019,.027,iron,12,.07,0,2*Math.PI)
  for(const s of both){
    const x=s*.651
    b.box(x,(1.95+sill)/2,.091,.238,1.95-sill,.247,grey,S.granite)
    b.box(x,1.054,.218,.14,1.097,.031,rib)
    b.box(x,sill+.122,.091,.328,.25,.334,granite,S.ashlar)
    b.moulding(x,sill+.272,.094,.355,.072,.367,stone)
    b.moulding(x,1.79,.1,.325,.094,.355,rib)
  }
  b.box(0,1.948,.076,1.692,.215,.365,grey,S.granite)
  b.poly([[-.097,1.83],[.097,1.83],[.14,2.088],[-.14,2.088]],.256,.112,stone)
  pediment(b,0,2.151,-.099,2.01,1.138,.65,grey)
  herald(b,0,2.684,.227,.612)
}

function slab(b,points,ground,lo,hi,colour,surface){
  const top=[],bottom=[]
  for(const [u,v] of points){
    const y=ground(u,v)
    top.push([u,y+hi,v])
    bottom.push([u,y+lo,v])
  }
  for(let i=1;i<top.length-1;i++) b.tri(top[0],top[i],top[i+1],colour,surface)
  for(let i=0;i<top.length;i++){
    const j=(i+1)%top.length
    b.face(bottom[i],bottom[j],top[j],top[i],colour,surface)
  }
}

function channel(b,ground,block,start,covered){
  // Sample both sides of each section independently. The first stretch is
  // flush with the three ring paths, so the raised conduit cannot cut them.
  const section=(a,d,r)=>[[-r,-a],[r,-a],[r,-d],[-r,-d]]
  const cuts=[start,3.741,5.877,8.068],r=.7205
  for(let i=0;i<3;i++){
    const a=cuts[i],d=cuts[i+1],m=(a+d)/2
    if(covered&&!i){
      slab(b,section(a,d,r),ground,-.18,.047,grey,S.granite)
      continue
    }
    slab(b,section(a,d,r),ground,-.2,.09,granite,S.granite)
    slab(b,section(a,d,.582),ground,.08,.36,grey,S.ashlar)
    slab(b,section(a+.009,m-.009,r),ground,.32,.487,stone,S.stone)
    slab(b,section(m+.009,d-.009,r),ground,.32,.487,rib,S.stone)
  }
  block(section(cuts[covered?1:0],cuts[3],r))
}

export function sete(site,source,floor){
  const {x,z,angle,building}=site,y=floor(x,z),b=new Batch(),blocks=[{rings:source.rings}]
  b.in(x,y,z,angle,()=>{
    const ground=(u,v)=>{
      const [a,,d]=b.xyz(u,0,v)
      return floor(a,d)-y
    }
    function block(points){
      const ring=[]
      for(const [u,v] of points){
        const [a,,d]=b.xyz(u,0,v)
        ring.push(a,d)
      }
      blocks.push({rings:[ring]})
    }
    const ring=source.rings[0],outline=[]
    for(let i=0;i<ring.length;i+=2){
      const dx=ring[i]-x,dz=ring[i+1]-z
      outline.push([dx*b.cs+dz*b.sn,dz*b.cs-dx*b.sn])
    }
    const heights=outline.map(([u,v])=>ground(u,v))
    const low=Math.min(...heights)-.25,xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1])
    // Recess the portal and clip the step corners on the narrow circuits.
    const covered=circuit.has(building),rear=Math.min(...zs),nose=Math.max(...zs)
    const front=nose-(covered ? .37 : 0)
    drum(b,outline,low,Math.max(...heights)+.13,site.tint,front)
    cupola(b,(Math.max(...xs)-Math.min(...xs))*.454,(nose-rear)*.454)
    const {bottom,high}=footing(b,floor,0,1.74,front,front+.42)
    const sill=high+(paved.has(building)?pavingRise:0)+.09
    const step=[[-.87,-.52],[-.87,.23],[-.68,.42],[.68,.42],[.87,.23],[.87,-.52]].map(([u,v])=>[u,front+v])
    slab(b,step,()=>0,Math.min(low,bottom),sill,rib,S.granite)
    block(step)
    b.in(0,0,front,0,()=>portal(b,sill))
    channel(b,ground,block,-rear*.72,covered)
  })
  return landmarkMesh(b,blocks,{stones:extraStoneColors})
}
