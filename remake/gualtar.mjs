// Inferred exteriors adapted from university.js, hospital.js, rodovia.js and
// streets/santacruz/santacruzheritage.js. All frames face out along local +Z.
import earcut from 'earcut'
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {TAU,rect} from '../src/core/math.js'
import {frontage,curtain,slidingDoors,roofServices} from '../src/scenery/modernkit.js'
import {finishPlain,landmarkMesh,tiledHipRoof} from './masonry.mjs'
import {turned} from './turned.mjs'

const both=[-1,1],pale=0xe7e6e3,zinc=0xb3b8b8,steel=0x5d686e,slate=0x37434e
const stone=0xcdc6b8,granite=0x9b9284,red=0xce1e2f,white=0xf5f4ed
const metal=(b,draw)=>finishPlain(b,S.rust,draw)

// Batch leaves the backs of beams and undersides of boxes untagged.
// Preserve the finish on those surfaces, especially above entrances.
class Exterior extends Batch{
  constructor(floor){
    super()
    this.floor=floor
    this.blocks=[]
  }
  box(x,y,z,w,h,d,color,tag=S.plain){
    finishPlain(this,tag,()=>super.box(x,y,z,w,h,d,color,tag))
  }
  beam(a,b,w,d,color,tag=S.plain){
    finishPlain(this,tag,()=>super.beam(a,b,w,d,color,tag))
  }
}

// Measure in the active facade frame. A long wall can cross several cuts
// in the three-metre grid between two nearly level endpoints.
function range(b,x,z,width,depth=0){
  let low=Infinity,high=-Infinity
  const n=Math.max(1,Math.ceil(width)),m=Math.ceil(depth)
  for(let i=0;i<=n;i++) for(let j=0;j<=m;j++){
    const [X,Y,Z]=b.xyz(x+width*(i/n-.5),0,z+depth*(j/(m||1)-.5))
    const y=b.floor(X,Z)-Y
    low=Math.min(low,y)
    high=Math.max(high,y)
  }
  return {low,high}
}
function block(b,x,z,w,d){
  const [X,,Z]=b.xyz(x,0,z)
  b.blocks.push({rings:[rect(X,Z,w,d,Math.atan2(b.sn,b.cs))]})
}
function footing(b,x,z,w,d,top,color,tag=S.stone){
  const y=range(b,x,z,w,d).low-.44
  b.box(x,(top+y)/2,z,w,top-y,d,color,tag)
  block(b,x,z,w,d)
}
function doors(b,x,z,width,height=3){
  const y=range(b,x,z+.25,width,.55).high+.04
  footing(b,x,z+.21,width+.12,.56,y,granite)
  metal(b,()=>slidingDoors(b,x,y,z,width,height,zinc,false))
}
function slab(b,rings,y,color,underside=false){
  const points=rings.flat(),holes=[]
  let count=0
  for(const ring of rings){
    if(count) holes.push(count)
    count+=ring.length/2
  }
  const indices=earcut(points,holes),v=i=>[points[2*i],y,points[2*i+1]]
  for(let i=0;i<indices.length;i+=3){
    const [a,c,d]=indices.slice(i,i+3).map(v)
    b.tri(a,underside?c:d,underside?d:c,color,S.stone)
  }
}
function shell(b,rings,y,h,color,face,{parts,arcade,base,tag=S.stone,roof=0x999891}={}){
  // The library has separate ground polygons and a continuous upper floor.
  if(parts){
    slab(b,rings,y+arcade,0x928e85,true)
    for(const section of parts){
      b.blocks.push({rings:section})
      frontage(b,section,y,w=>{
        const {low,high}=range(b,0,0,w)
        b.panel(0,(arcade+low-1)/2,0,w,arcade-low+1,granite,S.stone)
        if(w>2&&arcade>high+1) metal(b,()=>curtain(b,0,high+.36,.055,w-.18,arcade-high-.47,Math.ceil(w/2),1,steel,0x385361))
      })
    }
  }else if(base===undefined) b.blocks.push({rings})
  slab(b,rings,y+h,roof)
  frontage(b,rings,y,(w,i,x,z,a,inner)=>{
    const {low,high}=range(b,0,0,w)
    const bottom=arcade??base??low-1
    b.panel(0,(h+bottom)/2,0,w,h-bottom,color,tag)
    b.box(0,h+.025,0,w+.08,.22,.24,stone,S.stone)
    face?.(w,i,arcade??base??high,inner)
  })
}

// Concrete spandrels between the alternating blue-grey panes. The fins
// project beyond the glass so their shadows move with the sun.
function bands(b,w,base,top,rows,accent,spacing=3.12,fins=false){
  if(w<2.6||top-base<2.5) return
  const count=Math.max(1,Math.round(w/spacing)),step=w/count,h=(top-base)/rows
  for(let j=0;j<rows;j++){
    const v=base+(j+.53)*h
    b.panel(0,v,.025,w-.12,h*.61,slate,S.rust)
    for(let i=0;i<count;i++){
      const x=(i+.5)*step-w/2
      b.panel(x,v,.045,step-.18,h*.56,tint(0x466678,(i*7+j)%5?.96:1.13),S.glass)
      b.panel(x,v,.06,.062,h*.56,zinc,S.rust)
    }
    b.box(0,v-.33*h,.102,w,.133,.39,zinc,S.rust)
    b.box(0,base+(j+.92)*h,.085,w,.33,.32,accent,S.stone)
  }
  const n=fins?2*count:count
  for(let i=1;i<n;i++) b.box((i/n-.5)*w,(top+base)/2,fins?.43:.1,.21,top-base,fins?.94:.35,pale,S.stone)
}

function campus(b,site,y){
  b.in(site.x,y,site.z,site.angle,()=>{
    const lip=range(b,0,0,14,1.2).high+.16
    footing(b,0,0,13.96,1.204,lip,pale)
    b.box(0,lip+1.48,0,13.27,2.96,.43,red,S.rust)
    b.box(0,lip+2.96,0,13.35,.055,.49,0xad2633,S.rust)
    // The six-spoke emblem remains in relief. No name or invented text.
    for(let i=0;i<6;i++){
      const a=i*TAU/6,p=r=>[-4.99+Math.sin(a)*r,lip+1.49+Math.cos(a)*r,.252]
      b.beam(p(.336),p(1.12),.189,.093,slate,S.rust)
    }
    for(let i=-2;i<=3;i++) b.box(i*1.72+.57,lip+1.48,.218,.019,2.9,.023,0xad2633,S.rust)
    for(const s of both) b.box(s*6.59,lip+1.48,0,.115,2.95,.49,0xad2633,S.rust)
  })
  const [x,z,a]=site.gate
  b.in(x,b.floor(x,z),z,a,()=>{
    footing(b,-2,0,11,8,3.9,0xe8e4da,S.stucco)
    for(const s of both){
      b.in(-2,0,4*s,s<0?Math.PI:0,()=>metal(b,()=>curtain(b,0,1.44,.08,10.82,1.52,8,1,steel,0x2c3e48)))
      b.in(-2+s*5.5,0,0,-s*Math.PI/2,()=>metal(b,()=>curtain(b,0,1.44,.08,7.8,1.52,6,1,steel,0x2c3e48)))
      for(const t of both) footing(b,8.2*s,4.8*t,.32,.32,4,zinc,S.rust)
    }
    doors(b,-5,4.15,2.3,2.77)
    b.box(0,4.1,0,19,.42,12,0xdcd8ce,S.stone)
    for(const s of both) b.box(0,3.77,s*5.96,19.1,.56,.18,stone,S.stone)
    for(let i=-2;i<=2;i++) b.box(8.17,3.87,i*2,.72,.08,.28,white,S.rust)
  })
  for(const [x,z,a] of [[2230.5,-1019.5,-.41],[2256,-990,.68]]) b.in(x,b.floor(x,z),z,a,()=>{
    footing(b,0,0,.42,.42,1.16,pale,S.rust)
    b.box(0,1.18,0,.35,.21,.35,red,S.rust)
    const p=t=>[3.4*t,1.2+1.9*t,0]
    for(let j=0;j<7;j++) b.beam(p(j/7),p((j+1)/7),.12,.15,j%2?red:white,S.rust)
    block(b,.64,0,1.34,.16)
  })
  for(let i=0;i<3;i++){
    const x=2248.6+i*2.92,z=-1002.7-i*.78
    b.in(x,b.floor(x,z),z,-.26,()=>{
      footing(b,0,0,.34,.34,.22,granite)
      metal(b,()=>b.cyl(0,4,0,.052,.09,7.86,zinc,10))
      const pt=(j,k)=>[j*.25,6.66+k*.67-.014*j,.18*Math.sin(.94*j)]
      for(let j=0;j<8;j++){
        const points=[pt(j,-1),pt(j+1,-1),pt(j+1,1),pt(j,1)]
        b.face(...points,i?white:red,S.stucco)
        b.face(...points.reverse(),i?white:red,S.stucco)
      }
    })
  }
}

function library(b,site,rings,y){
  const rear=site.part==='academic',h=rear?16.531:16.498
  shell(b,rings,y,h,rear?stone:granite,(w,i,base)=>{
    if(!rear&&i<10) return
    bands(b,w,base,h-.36,3,rear?0x9b4332:0xb2a693,2.2)
  },{parts:site.parts,arcade:rear?5.37:3.734})
  if(rear) return
  b.in(site.x,y,site.z,site.angle,()=>{
    doors(b,0,-1.06,4.2,2.84)
    // Close the recesses behind the projecting curtain at the roof and
    // both ends, including the deep notch above the covered passage.
    b.box(0,9.96,-.62,39.21,12.42,1.91,granite,S.stone)
    b.box(0,16.3,-.56,39.35,.32,2.37,stone,S.stone)
    metal(b,()=>curtain(b,0,3.78,.47,39.225,12.41,24,4,steel,0x6792b0))
    for(let i=-6;i<=6;i++) b.box(i*3.269,9.98,.54,.11,12.52,.29,steel,S.rust)
    for(const x of [-19.299,-7.12,4.686,18.749]){
      const w=x===-7.12?2.74:1.726
      footing(b,x,.26,w*.762,1.012,3.23,0x877f75)
      b.box(x,10.257,.788,w,14.394,1.432,granite,S.stone)
    }
    for(const x of [-13.36,12.63]) b.box(x,15.14,.76,10.58,2.53,1.14,0xafa79b,S.stone)
    b.box(0,3.535,.971,40.431,.462,2.617,stone,S.stone)
    for(let i=-9;i<=9;i++) b.box(i*2.037,3.255,1.23,.78,.1,.15,white,S.rust)
    metal(b,()=>roofServices(b,-4,h,-14,0,5))
  })
  // Garden basin uses its own datum so the rim remains level on the bank.
  const [x,z]=site.basin
  b.in(x,b.floor(x,z),z,0,()=>{
    const {low,high}=range(b,0,0,9.4,9.4),lip=high+.35,water=lip-.12
    const r=4.63,inner=4.18,n=64,ring=[]
    const edge=j=>[inner*Math.cos(j*TAU/n),water,inner*Math.sin(j*TAU/n)]
    for(let j=0;j<n;j++){
      ring.push(x+r*Math.cos(j*TAU/n),z+r*Math.sin(j*TAU/n))
      b.tri([0,water,0],edge(j+1),edge(j),0x43838a,S.water)
    }
    b.blocks.push({rings:[ring]})
    // Keep the coping edges sharp and face the inside wall towards the jets.
    turned(b,[[r,r,low-.5,n],[r,r,lip,n]],stone,S.stone)
    turned(b,[[r,r,lip,n],[inner,inner,lip,n]],stone,S.stone)
    turned(b,[[inner,inner,lip,n],[inner,inner,water,n]],stone,S.stone)
    b.cyl(0,water+.19,0,.78,.97,.38,granite,24,S.stone)
    b.cyl(0,water+.69,0,.18,.44,.69,slate,16,S.stone)
    for(let i=0;i<9;i++){
      const p=t=>[1.46*t*Math.sin(i*TAU/9),water+1.03-1.045*t+2.34*t*(1-t),1.46*t*Math.cos(i*TAU/9)]
      for(let j=0;j<8;j++) b.beam(p(j/8),p((j+1)/8),.044,.045,0x9bced2,S.water)
    }
  })
}

function medicine(b,site,rings,y){
  const annex=site.part==='annex',h=annex?13:19.32
  shell(b,rings,y,h,0xd1d2c8,(w,i,base,inner)=>{
    if(!annex&&!inner&&i===4){
      // Split the entrance elevation so no band passes through the doors.
      b.in(12.32,0,0,0,()=>bands(b,w-24.64,base,h-.52,4,0x8f8b82))
      return
    }
    bands(b,w,base,h-.52,annex?3:4,0x8f8b82)
  })
  if(annex) return
  b.in(site.x,y,site.z,site.angle,()=>{
    bands(b,21.85,8.03,18.8,2,0x8f8b82)
    b.box(0,5.232,1.896,21.851,.62,5.628,stone,S.stone)
    b.box(0,6.741,.601,19.656,2.569,.835,pale,S.stone)
    const low=range(b,0,0,17.1).low-.44
    b.box(0,(low+5)/2,.05,17.09,5-low,.51,slate,S.rust)
    metal(b,()=>curtain(b,0,low,.492,17.093,5-low,11,2,slate))
    block(b,0,.21,17.1,.76)
    doors(b,0,.659,5.715,3.54)
    for(const s of both) footing(b,s*9.983,4.274,.362,.46,5.2,stone)
    for(let i=-2;i<=2;i++) b.box(i*3.5,4.9,3.43,1.14,.08,.22,white,S.rust)
    metal(b,()=>roofServices(b,36,h,-5,0,5))
  })
}

// Subdivide the three curved runs from labProfile. The lobby and the long
// bowed laboratory share their interpolated outline with walking and roof.
function labProfile(ring){
  const points=[],edges=[]
  for(let i=0;i<ring.length;i+=2) points.push(ring.slice(i,i+2))
  const smooth=[]
  for(let i=0;i<points.length;i++){
    const run=i<5?[0,5]:i>=17&&i<23?[17,23]:i>=23&&i<28?[23,28]:null
    if(!run){ smooth.push(...points[i]); edges.push([i,0]); continue }
    const a=points[Math.max(run[0],i-1)],p=points[i],q=points[i+1],d=points[Math.min(run[1],i+2)]
    const n=i===22?6:3
    for(let j=0;j<n;j++){
      const t=j/n
      smooth.push(...p.map((v,k)=>v+.5*t*(q[k]-a[k]+t*(2*a[k]-5*v+4*q[k]-d[k]+t*(3*v-a[k]-3*q[k]+d[k])))))
      edges.push([i,j])
    }
  }
  return {smooth,edges,points}
}

function inl(b,site,rings,y){
  const {smooth,edges,points}=labProfile(rings[0]),h=13.766
  shell(b,[smooth],y,h,white,(w,k,high)=>{
    const [i,j]=edges[k],low=range(b,0,0,w).low-.32
    if(i>=17&&i<23){
      const height=3.12-low
      b.panel(0,low+height/2,.034,w+.04,height,0x254556,S.glass)
      b.box(-w/2,low+height/2,.098,j===0?.37:.084,height,.21,zinc,S.rust)
      b.box(0,3.126,.216,w+.18,.197,.613,zinc,S.rust)
      b.box(0,6.884,.098,w+.12,7.408,.624,white,S.stucco)
      if((i+j)%2===0) for(const s of both) b.panel(s*w*.248,7.073,.439,w*.47,2.004,0x487e9e,S.glass)
      b.panel(-w*.493,6.877,.436,.027,7.316,zinc,S.rust)
      b.panel(0,12.075,.07,w+.045,2.867,slate,S.rust)
      for(let l=0;l<12;l++) b.panel(0,10.824+.216*l,.103,w,.031,steel,S.rust)
      b.box(0,13.43,.178,w+.24,.454,.876,steel,S.rust)
      b.box(0,13.728,.189,w+.24,.37,.907,zinc,S.rust)
      if(i===17&&j===0) doors(b,0,.151,w*.82,2.76)
    }else if(i<=4||i===7||i===15||i===16){
      const cols=Math.max(2,Math.round(w/1.76))
      metal(b,()=>curtain(b,0,low,.108,w-.04,10.84-low,cols,4,zinc,0x42657a))
      b.box(0,12.29,.021,w+.082,2.614,.257,white,S.stucco)
      for(let k=0;k<cols;k++) b.panel((k/cols-.5)*w,12.36,.178,.026,2.276,zinc,S.rust)
      if(i===15){
        for(const x of [-12.7,2.94,15]) doors(b,x,.285,5.147,3.06)
        b.box(0,3.756,1.216,w+.09,.159,2.47,zinc,S.rust)
        for(let l=0;l<=11;l++) footing(b,(l/11-.5)*(w-.25),2.214,.157,.157,3.71,pale,S.rust)
      }else if(i!==16){
        for(const v of [4.2,11.66]){
          b.box(0,v,.61,w+.15,.15,1.33,v>5?white:steel,S.rust)
          for(let l=0;l<cols;l++){
            const x=(l/cols-.5)*w
            b.beam([x,v+(v>5?-.79:.79),.11],[x,v,1.21],.06,.07,zinc,S.rust)
          }
        }
      }
    }else{
      b.box(0,12.58,.133,w+.15,1.76,.324,zinc,S.rust)
      b.panel(0,12.28,.311,w,.336,slate,S.rust)
      const n=Math.max(1,Math.round(w/3.96))
      for(let l=0;l<n;l++){
        const x=((l+.5)/n-.5)*w
        b.panel(x-w/n/2,6.29,.033,.036,10.82,zinc,S.rust)
        b.panel(x,8.902,.064,w/n-.25,2.68,0x486b7d,S.glass)
        b.box(x,7.44,.177,w/n-.06,.167,.51,zinc,S.rust)
        if((j+l)%3!==1){
          b.panel(x,high+2.25,.066,w/n-.38,2.07,slate,S.rust)
          for(let m=0;m<5;m++) b.panel(x,high+1.414+m*.404,.087,w/n-.42,.118,zinc,S.rust)
        }
      }
    }
  },{tag:S.stucco})
  // Barrel vault over the rear two thirds of the bowed wing. The connector
  // is a roof enclosure inside the outline, never a second ground collider.
  const vault=(i,t)=>{
    const [x,z]=points[i],[X,Z]=points[28-i],u=.357+.62*t
    return [x+(X-x)*u,y+h+5.068*t*(1-t),z+(Z-z)*u]
  }
  for(let i=0;i<5;i++){
    for(let j=0;j<12;j++){
      const u=j/12,v=(j+1)/12
      b.face(vault(i,u),vault(i,v),vault(i+1,v),vault(i+1,u),white,S.rust)
      if(i===0&&j>0) b.tri(vault(0,0),vault(0,v),vault(0,u),pale,S.rust)
      if(i===4&&j>0) b.tri(vault(5,0),vault(5,u),vault(5,v),pale,S.rust)
    }
    for(const t of [.18,.47,.74]) b.beam(vault(i,t),vault(i+1,t),.12,.12,zinc,S.rust)
  }
  shell(b,site.connector,y+h,2.53,pale,null,{base:-.26})
  metal(b,()=>roofServices(b,2189.9,y+h,-551.5,1.051,8))
}

const hospitalWings={
  clinic:[20.53,5,pale],pavilion:[24.842,4,0x9c948b],ward:[26.24,6,pale],
  spine:[16.465,4,stone],technical:[13.6,3,stone],annex:[5.8,1,stone],pad:[16.25,4,0xb7b9b4]
}
function hospital(b,site,rings,y){
  const part=site.part
  if(part){
    const [h,rows,color]=hospitalWings[part]
    if(['ward','clinic','pavilion'].includes(part)) y=b.floor(...site.datum)
    shell(b,rings,y,h,color,(w,i,base)=>{
      if(part==='clinic'&&i===1) return
      bands(b,w,Math.max(base+.4,part==='pavilion'?9.06:1.75),h-.54,rows,white,3.1,part==='clinic')
    },{tag:part==='pavilion'?S.ashlar:S.stone})
    if(part==='ward') metal(b,()=>roofServices(b,site.x,y+h,site.z,site.angle,4))
    if(part==='pad'){
      shell(b,site.bulkhead,y+h,3.5,pale,w=>b.panel(0,2,.08,w-.6,1,slate,S.glass),{base:-.15})
      b.in(site.x,y+h,site.z,site.angle,()=>{
        for(const [j,r,c] of [[0,14.74,0x526962],[1,12.27,0xfff0ce],[2,11.75,0x526962]])
          b.cyl(0,.044+j*.082,0,r,r,.09,c,64,S.stone)
        for(let j=0;j<18;j++) b.cyl(14.4*Math.sin(j*TAU/18),.21,14.4*Math.cos(j*TAU/18),.13,.19,.32,0x73dd90,8,S.rust)
        b.box(19.51,2.4,11.2,6.06,4.87,38,pale,S.stone)
        b.box(19.51,4.76,11.2,6.43,.4,38.64,stone,S.stone)
        b.in(22.54,.03,11.2,-Math.PI/2,()=>{
          b.box(0,3.73,2.85,33.44,.43,5.76,zinc,S.rust)
          b.box(0,4.25,5.71,24.88,1.12,.24,0xa73536,S.rust)
          for(let i=-1;i<=1;i++) metal(b,()=>slidingDoors(b,i*8.34,0,.15,5.48,3.18,steel,false))
          for(const s of both) b.box(s*15.16,1.87,5.22,.34,3.89,.39,white,S.stone)
        })
      })
    }
    return
  }
  shell(b,rings,y,24.79,0xbbb5a7,(w,i,base)=>{
    if(i===3||i===4) bands(b,w,Math.max(4.32,base+.5),24.68,5,pale,3.1,true)
  })
  b.in(site.x,y,site.z,site.angle,()=>{
    b.box(-11.46,15.97,.196,9.44,18.82,1.175,0xe6e1d5,S.stone)
    b.box(-11.38,15.08,.825,7.67,15.88,.176,white,S.stucco)
    b.box(5.83,15.58,.15,24.94,17.62,.61,steel,S.rust)
    b.box(5.83,24.64,.24,25.15,.42,1.25,pale,S.stone)
    // Original two-tone heart above the Ágora doors.
    const mark=[[.126,.04],[-.562,.726],[-.926,1.396],[-.937,1.996],[-.636,2.214],[-.34,2.034],[-.25,1.564],
      [-.04,2.377],[.324,2.8],[.823,2.819],[1.16,2.547],[1.29,1.987],[1.139,1.569],[.66,.936],[-.354,.447],[-.74,.083]]
    const p=i=>[-11.42+mark[i][0]*1.474,15.98+mark[i][1]*1.474,.99]
    for(let i=1;i<mark.length;i++) b.beam(p(i-1),p(i),.18,.18,i<6?0x65b444:0x2d9a64,S.rust)
    metal(b,()=>curtain(b,5.83,6.773,.615,24.95,17.62,16,6,zinc,0x6e8f99))
    for(let i=0;i<=16;i++) b.box(-6.66+i*1.562,15.59,.758,.082,17.89,.19,zinc,S.rust)
    for(let i=0;i<=3;i++) b.box(5.82,6.774+i*5.849,.78,25.12,.15,.25,pale,S.rust)
    b.box(-.04,6.646,1.659,37.41,.613,4.76,0x716f6b,S.rust)
    const low=range(b,5.74,.85,25.15).low-.46
    b.box(5.74,(low+6.42)/2,.26,25.15,6.42-low,.78,slate,S.rust)
    metal(b,()=>curtain(b,5.74,low,.853,25.146,6.42-low,17,2,zinc,0x374f58))
    block(b,5.74,.46,25.15,1)
    for(const x of [.432,7.14]){
      doors(b,x,1.109,5.63,3.257)
      b.box(x,3.984,1.137,5.83,.641,.182,0x386953,S.rust)
    }
    for(let i=0;i<8;i++) b.box(-14.62+i*4.344,6.29,2.63,1.28,.11,.5,white,S.rust)
    for(const x of [-15.37,-6.47,16.76]) footing(b,x,3.409,.35,.35,6.37,white)
    // Open colonnade under the louvred screen alongside the pavilion.
    b.box(-22.74,11.94,10.42,12.53,10.96,20.27,zinc,S.stone)
    b.box(-22.79,6.85,10.19,13.13,1.02,21.58,steel,S.rust)
    for(let i=0;i<20;i++) b.box(-22.64,7.87+i*.467,20.69,12.46,.26,.34,0xbfc4bf,S.rust)
    for(let i=0;i<8;i++) b.box(-28.95+i*1.76,12.3,20.83,.13,9.77,.46,white,S.rust)
    for(let i=0;i<52;i++) b.box(-16.38,12.36,.315+i*.389,.367,9.98,.11,zinc,S.rust)
    for(let i=0;i<5;i++) footing(b,-15.97,1.38+i*4.54,.47,.47,6.6,pale)
    metal(b,()=>roofServices(b,50,24.79,-21,0,7))
  })
}

const pink=0xd8907d,cream=0xe6e1d3,marble=0xc9c5b7,iron=0x272d32,tile=0xb4553b
function factoryWindow(b,x,sill,w,height,upper){
  const cap=upper?.433:.189,h=height-cap
  b.panel(x,sill+h/2,.045,w,h,iron,S.rust)
  b.panel(x,sill+h/2,.062,w-.078,h-.041,upper?0x395064:0x32424a,S.glass)
  b.disc(x,sill+h,.05,w/2,iron,10,cap,0,Math.PI,S.rust)
  b.disc(x,sill+h,.07,w/2-.044,upper?0x435972:0x323d44,10,cap-.043,0,Math.PI,S.glass)
  const cols=upper?4:8,rows=upper?2:6
  for(let j=1;j<cols;j++){
    const u=j/cols-.5,H=h+cap*Math.sqrt(1-4*u*u)
    b.panel(x+u*w,sill+H/2,.087,.036,H,iron,S.rust)
  }
  for(let j=1;j<=rows;j++) b.panel(x,sill+j*h/rows,.09,w,.035,iron,S.rust)
  b.box(x,sill-.034,.113,w+.29,.111,.21,marble,S.stone)
}
function factoryPortal(b,h){
  // The mapped footway on Rua Nova de Santa Cruz sits 156 mm above
  // the terrain grid. Only the threshold and its arch follow this curb.
  const y=range(b,0,.2,2.7,.45).high+.156+.04,arch=y+2.548
  // Seat every baluster and both end posts in the slab and handrail.
  const deck=5.084,rail=5.994
  const post=(x,z,w,d)=>b.box(x,(deck+rail)/2,z,w,rail-deck,d,cream,S.stone)
  b.box(0,h+.1,.164,7.865,.744,.306,pink,S.stucco)
  const crest=Array.from({length:25},(_,i)=>[2.11*Math.cos(i*Math.PI/24),h+.431+1.21*Math.sin(i*Math.PI/24)])
  b.poly(crest,.17,.28,pink,S.stucco)
  b.arc(0,h+.369,.305,2.057,.211,.262,cream,24,1.231)
  b.arc(0,h+.364,.398,1.916,.065,.144,marble,24,1.116)
  for(const s of both){
    const p=s*3.778
    footing(b,p,.194,.713,.292,h+.34,cream)
    footing(b,p,.221,.785,.343,1.51,marble)
    b.box(p,h+.248,.327,.988,.327,.496,cream,S.stone)
    b.box(p,h+.641,.253,.251,.466,.321,cream,S.stone)
    b.box(p,h+.908,.254,.366,.132,.368,cream,S.stone)
    b.box(s*3.092,h+.451,.335,2.288,.237,.35,cream,S.stone)
    b.box(s*2.886,h-.198,.441,2.797,.139,.53,cream,S.stone)
    b.box(s*2.865,h-.339,.369,2.643,.12,.348,marble,S.stone)
    factoryWindow(b,s*2.364,1.586,.832,2.209,false)
    factoryWindow(b,s*2.364,5.67,.831,1.971,true)
    footing(b,s*1.407,.119,.201,.213,arch,marble)
    b.box(s*.092,y+1.082,.194,.036,.212,.056,0x92745d,S.rust)
    post(s*1.493,1.08,.282,.2)
    b.beam([s*1.052,4.315,.153],[s*1.052,4.98,1.03],.225,.294,marble,S.stone)
    b.box(s*1.531,5.987,.548,.14,.114,1.025,cream,S.stone)
  }
  footing(b,0,.15,2.67,.46,y,marble)
  b.panel(0,(y+arch)/2,.106,2.636,arch-y+.07,iron,S.rust)
  b.disc(0,arch,.123,1.334,0x263937,24,1.372,0,Math.PI,S.glass)
  b.arc(0,arch,.141,1.306,.196,.239,marble,24,1.366)
  b.poly([[-.103,arch+1.438],[.103,arch+1.438],[.172,arch+1.861],[-.172,arch+1.861]],.212,.139,marble,S.stone)
  for(let i=-1.5;i<2;i++) b.panel(i*.637,y+1.24,.146,.575,2.428,0x344653,S.glass)
  b.panel(0,arch+.029,.168,2.622,.133,iron,S.rust)
  b.panel(0,y+.982,.174,2.555,.074,iron,S.rust)
  b.panel(0,6.416,.113,2.271,1.956,0x395064,S.glass)
  b.disc(0,7.383,.114,1.134,0x395064,16,.285,0,Math.PI,S.glass)
  b.panel(0,6.448,.135,.064,1.941,iron,S.rust)
  b.arc(0,7.352,.204,1.197,.153,.177,cream,16,.316)
  b.box(0,deck,.578,3.355,.234,1.21,cream,S.stone)
  b.box(0,rail,1.084,3.39,.129,.228,cream,S.stone)
  for(let i=-8;i<=8;i++) post(i*.153,1.095,.073,.08)
}

function confianca(b,site,rings,y){
  const h=9.081
  shell(b,rings,y,h,pink,(w,i,base)=>{
    const front=i===7,low=range(b,0,0,w).low-.47
    b.panel(0,(low+1.49)/2,.018,w,1.49-low,marble,S.ashlar)
    b.box(0,1.496,.023,w+.03,.098,.103,marble,S.stone)
    b.box(0,4.637,.051,w+.018,.196,.127,cream,S.stone)
    const span=front?(w-8.134)/2:w,n=front?5:Math.max(1,Math.round(w/6.72))
    for(const s of front?both:[0]){
      const mid=s*(w+8.134)/4,step=span/n
      b.box(mid,h-.383,.104,span+.07,.175,.273,cream,S.stone)
      b.box(mid,h-.194,.196,span+.21,.196,.408,cream,S.stone)
      b.box(mid,h-.045,.235,span+.23,.14,.483,tile,S.roof)
      if(w<4) continue
      for(let j=0;j<n;j++){
        const x=mid+(j+.5-n/2)*step
        for(const t of both){
          const u=x+t*step/4
          factoryWindow(b,u,front?1.563:Math.max(1.563,base+.43),step*.285,2.206,false)
          factoryWindow(b,u,5.668,step*.3,2.017,true)
        }
        b.disc(x,4.607,.13,.394,cream,16,.394,0,TAU,S.stone)
        b.disc(x,4.607,.145,.145,granite,12,.145,0,TAU,S.stone)
        b.box(x-step/2,(h+low)/2,.131,.071,h-low,.099,0x76504a,S.rust)
      }
    }
    if(front) factoryPortal(b,h)
  },{tag:S.stucco,roof:0xa28b7e})
  b.in(site.x,y+h,site.z,site.angle,()=>{
    const step=(75.286-8.134)/10
    for(const s of both) for(let j=0;j<5;j++){
      const x=s*(4.067+(j+.5)*step)
      tiledHipRoof(b,x,.012,-13.115,step,26.23,1.157,0x9e8a7a)
      b.box(x-.51,.94,-13.38,1.72,.59,5.16,zinc,S.rust)
      b.box(x-.51,1.26,-13.38,1.64,.06,5.06,0x76868f,S.glass)
      for(let k=-2;k<=2;k++) b.box(x-.51,1.31,-13.38+k*1.13,1.76,.054,.044,stone,S.stone)
    }
    tiledHipRoof(b,0,.012,-13.115,8.134,26.23,1.735,tile)
    for(const x of [-10.656,17.066]){
      b.box(x,1.58,-21.02,3.113,3.207,3.344,pink,S.stucco)
      b.box(x,3.261,-21.02,3.278,.147,3.523,cream,S.stone)
      b.panel(x,2.134,-19.338,1.708,.818,slate,S.glass)
    }
  })
}

export function gualtar(site,source,floor){
  const b=new Exterior(floor),y=floor(site.x,site.z)
  finishPlain(b,S.stone,()=>{
    if(site.id==='campus') campus(b,site,y)
    else ({library,medicine,inl,hospital,confianca})[site.id](b,site,source.rings,y)
  })
  return landmarkMesh(b,b.blocks)
}
