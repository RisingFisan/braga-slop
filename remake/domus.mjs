// Domus da Escola Velha da Sé. Inferred exterior adapted from domus() in
// src/landmarks/heritage.js. The street door is closed. No lettering.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,stone,light,deep,iron,gilt} from '../src/scenery/architecture.js'
import {Vector2,ShapeUtils} from 'three'
import {bakeRoof} from './dist/roof.js'
import {landmarkMesh} from './masonry.mjs'

const pitch=3.764,eaves=6.112,plaster=0xf6e6c6,granite=0xb6a997
const radius=1.673/2,sill=1.04,spring=sill+2.792-radius,trim=.267
const paint=0xf1e3c9,glass=0x577888

// Only low projections add solids beyond the snapshot outline.
function projection(b,blocks,width,depth){
  const ring=[]
  for(const [u,d] of [[-width/2,0],[width/2,0],[width/2,depth],[-width/2,depth]]){
    const [x,,z]=b.xyz(u,0,d)
    ring.push(x,z)
  }
  blocks.push({rings:[ring]})
}

function windowBay(b,blocks){
  const r=radius,h=spring-sill,mid=sill+h/2,n=15
  b.panel(0,(sill-2)/2,0,2*r,sill+2,plaster,S.stucco)
  // The wall ends at the curve. The soffit and the jambs return all the
  // way to the recessed sash, including when seen along the pavement.
  b.arc(0,spring,-.075,r,trim,.43,deep,n)
  const at=(i,rad)=>[rad*Math.cos(i*Math.PI/n),spring+rad*Math.sin(i*Math.PI/n)]
  for(let i=0;i<n;i++){
    const a=at(i,r),q=at(i+1,r)
    b.face([...q,0],[...a,0],[a[0],eaves,0],[q[0],eaves,0],plaster,S.stucco)
    const key=i===(n-1)/2,outer=r+trim+(key ? .096 : 0)
    const left=i+.033,right=i+1-.033
    const wedge=[at(left,r),at(left,outer),at(right,outer),at(right,r)]
    b.poly(wedge,key ? .174 : .15,key ? .092 : .044,key?light:[granite,stone,0xbfb09c,0xc6b69e][i%4],S.stone)
  }
  for(const s of both){
    const x=s*(r+trim/2)
    b.box(x,mid,-.075,trim,h,.43,deep,S.stone)
    for(let i=0;i<4;i++) b.box(x,sill+(i+.5)*h/4,.15,trim,h/4-.014,.044,i%2?granite:stone,S.stone)
    b.moulding(x,spring-.045,.044,trim+.122,.12,.362,light,.019,S.stone)
  }
  const width=2*r+.742
  b.moulding(0,sill-.08,0,width,.16,.58,stone,.026,S.stone)
  b.box(0,sill-.19,.071,width-.192,.074,.272,granite,S.stone)
  projection(b,blocks,width,.29)

  b.panel(0,mid,-.267,2*r,h,[0x263e48,0x304959,glass,glass],S.glass)
  b.disc(0,spring,-.267,r,glass,n,r,0,Math.PI,S.glass)
  const arch=b.tex.length
  b.arc(0,spring,-.234,r-.081,.081,.076,paint,n)
  b.tex.fill(S.door,arch)
  for(let j=1;j<6;j++){
    const a=j*Math.PI/6
    b.beam([0,spring,-.229],[(r-.063)*Math.cos(a),spring+(r-.063)*Math.sin(a),-.229],.035,.046,paint,
      Math.abs(Math.cos(a))>Math.sin(a)?S.woodDeck:S.door)
  }
  for(const s of both){
    b.box(s*(r-.04),mid,-.23,.08,h,.083,paint,S.door)
    b.panel(s*r/2,mid,-.211,.035,h,paint,S.door)
  }
  for(let i=0;i<=4;i++){
    const y=sill+i*h/4
    if(i%2) b.panel(0,y,-.208,2*r-.15,.035,paint,S.woodDeck)
    else b.box(0,y,-.217,2*r,.084,.093,paint,S.woodDeck)
  }
  b.box(0,mid,-.206,.073,h,.092,paint,S.door)
  b.box(.017,mid,-.142,.129,.034,.046,iron)
}

function doorway(b,blocks,step){
  const half=1.847/2,head=step+3.291,wood=0x714832
  b.panel(0,(eaves+head)/2,0,half*2,eaves-head,plaster,S.stucco)
  b.panel(0,(head+step)/2,-.26,half*2,head-step,0x30231f,S.door)
  for(const s of both){
    const post=s*(half+.195),u=s*half/2
    b.box(post,(head+step)/2,-.035,.39,head-step,.49,granite,S.stone)
    b.box(post,step+.202,.013,.501,.404,.564,stone,S.stone)
    b.moulding(post,step+.426,.05,.535,.096,.536,light,.018,S.stone)
    b.moulding(post,head-.099,.035,.525,.198,.562,stone,.028,S.stone)

    b.box(u,(head+step)/2,-.226,half-.016,head-step,.073,wood,S.door)
    for(const [y,h] of [[.493,.71],[1.407,.813],[2.537,1.217]]){
      b.panel(u,step+y,-.183,.703,h,0x402a22,S.door)
      b.moulding(u,step+y,-.156,.632,h-.077,.063,0x95613d,.021,S.door)
      b.panel(u,step+y,-.12,.54,h-.166,wood,S.door)
    }
    for(const y of [.329,1.64,2.935]) b.box(s*.871,step+y,-.166,.097,.119,.068,iron)
    const x=s*.112,y=step+1.168
    b.box(x,y-.054,-.154,.109,.276,.076,iron)
    b.ell(x,y,-.083,.057,.071,.064,gilt,8,4)
    b.arc(x,y-.094,-.054,.064,.022,.028,0xc29151,12,.079,0,2*Math.PI)
  }
  b.box(0,head+.103,-.026,2.697,.235,.528,stone,S.stone)
  b.moulding(0,head+.251,.04,2.889,.113,.568,light,.018,S.stone)
  b.moulding(0,head+.364,.053,3.012,.133,.672,granite,.022,S.stone)
  b.box(0,step-.39,.205,2.831,.64,.986,granite,S.ashlar)
  b.moulding(0,step-.074,.23,2.886,.148,1.04,light,.018,S.stone)
  projection(b,blocks,2.886,.75)
}

// Bake the colours of the original flag into a folded strip. The remake
// does not carry the original atlas or its wind shader.
function flag(b){
  b.box(0,4.334,.059,.169,.261,.125,iron)
  b.beam([0,4.334,.092],[0,5.64,1.773],.048,.048,iron)
  b.ell(0,5.64,1.773,.059,.059,.059,gilt,7,4)
  // Keep the centre fold planar so the badge follows the cloth on both sides.
  const at=(u,v,d)=>{
    const fold=u<.2 ? .4*u : u<.6 ? .14-.3*u : -.04-.068*Math.sin(11*(u-.6))
    return [1.32*u,4.974+.614*v-.59*u,.916+.79*v+fold+d]
  }
  for(const s of both){
    for(let i=0;i<10;i++){
      const a=i/10,q=(i+1)/10,d=s*.002
      const side=[at(a,0,d),at(q,0,d),at(q,1,d),at(a,1,d)]
      if(s<0) side.reverse()
      b.face(...side,i<4?0x087550:0xd5222d)
    }
    const disc=(u,v,r,d,color,n=12)=>{
      const point=a=>at(.4+(u+r*Math.cos(a))/1.5,.5+v+r*Math.sin(a),s*d)
      const center=at(.4+u/1.5,.5+v,s*d)
      for(let i=0;i<n;i++) b.tri(center,point(s*i*2*Math.PI/n),point(s*(i+1)*2*Math.PI/n),color)
    }
    disc(0,0,.224,.007,gilt)
    disc(0,0,.191,.012,0xb53a2a)
    disc(0,0,.146,.017,0xfff5d5)
    for(const [u,v] of [[0,0],[.086,0],[-.086,0],[0,.086],[0,-.086]]) disc(u,v,.027,.022,0x17436f,6)
  }
}

function cornice(b,width){
  b.panel(0,5.472,.006,width,.542,[plaster,plaster,0xd7bd97,0xd7bd97],S.stucco)
  b.box(0,5.754,.053,width,.103,.293,granite,S.stone)
  b.moulding(0,5.86,.079,width+.097,.149,.448,stone,.025,S.stone)
  b.moulding(0,5.971,.083,width+.176,.095,.604,light,.016,S.stone)
  b.box(0,6.037,.15,width+.207,.057,.568,0x924c36,S.roof)
  b.box(0,5.981,.415,width+.201,.092,.098,0x4c5551)
  // Terracotta rolls disappear into the slope. Model the dark mouth of
  // each tile separately so the edge also reads from below the gutter.
  const half=width/2,tiles=Math.round(width/.224)
  b.face([-half,6.057,.438],[half,6.057,.438],[half,eaves,0],[-half,eaves,0],0x9e4b38,S.roof)
  for(let i=0;i<tiles;i++){
    const x=(i+.5-tiles/2)*width/tiles,color=i%3?0xc76544:0xd77a53
    const edge=j=>[x+.098*Math.cos(j*Math.PI/5),6.057+.068*Math.sin(j*Math.PI/5),.438]
    const back=([x,y])=>[x,y+.137,-.407]
    for(let j=0;j<5;j++){
      const a=edge(j),q=edge(j+1)
      b.face(a,back(a),back(q),q,color,S.roof)
    }
    b.disc(x,6.057,.438,.098,color,5,.068,0,Math.PI,S.roof)
    b.disc(x,6.057,.442,.071,0x693d31,4,.044,0,Math.PI)
  }
}

function streetWall(b,blocks,width,front,step){
  const half=width/2
  if(front){
    let left=-half
    for(let i=-3;i<=3;i++){
      const x=i*pitch,r=i===-1?1.847/2:radius
      b.panel((left+x-r)/2,(eaves-2)/2,0,x-r-left,eaves+2,plaster,S.stucco)
      b.in(x,0,0,0,()=>i===-1?doorway(b,blocks,step):windowBay(b,blocks))
      left=x+r
    }
    b.panel((left+half)/2,(eaves-2)/2,0,half-left,eaves+2,plaster,S.stucco)
    flag(b)
  }else b.panel(0,(eaves-2)/2,0,width,eaves+2,plaster,S.stucco)

  const base=(l,r)=>{
    b.box((l+r)/2,-.64,.01,r-l,2.6,.184,granite,S.ashlar)
    b.moulding((l+r)/2,.682,.018,r-l,.111,.254,stone,.017,S.stone)
  }
  if(front){base(-half,-pitch-1.312);base(-pitch+1.312,half)}
  else base(-half,half)
  projection(b,blocks,width,.145)
  for(const s of both){
    for(let i=0;i<10;i++){
      const w=i%2 ? .435 : .61
      b.box(s*(half-w/2),.989+i*.501,.023,w,.49,.136,i%3?granite:stone,S.stone)
    }
    const x=s*(half-.823)
    b.cyl(x,2.515,.087,.047,.047,6.45,0x4c5551,8)
    for(const y of [.93,3.22,5.48]) b.cyl(x,y,.087,.058,.058,.068,iron,8)
    b.beam([x,5.7,.087],[x,6.04,.399],.098,.097,0x4c5551)
  }
  cornice(b,width)
}

export function domus(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(site.x,site.z)
  const ring=source.rings[0],loop=[]
  for(let i=0;i<ring.length;i+=2) loop.push(new Vector2(ring[i],ring[i+1]))
  if(ShapeUtils.isClockWise(loop)) loop.reverse()
  // Snap the original frontage to the imported edge. Its angled east wall
  // faces Rua Dom Frei Caetano Brandão. The rear steps around a courtyard.
  const edges=loop.map((q,i)=>{
    const a=loop[(i+1)%loop.length]
    return {x:(q.x+a.x)/2,z:(q.y+a.y)/2,width:a.distanceTo(q),angle:Math.atan2(q.y-a.y,q.x-a.x)}
  })
  const distance=e=>Math.hypot(e.x-site.x,e.z-site.z)
  const front=edges.reduce((a,q)=>distance(a)<distance(q)?a:q)
  for(const edge of edges){
    const {x,z,angle,width}=edge
    b.in(x,y,z,angle,()=>{
      if(edge===front){
        const [u,,v]=b.xyz(-pitch,0,.75)
        streetWall(b,blocks,width,true,floor(u,v)-y+.31)
      }else if(Math.sin(angle-site.angle)<-.85) streetWall(b,blocks,width,false)
      else b.panel(0,(eaves-2)/2,0,width,eaves+2,tint(plaster,.94),S.stucco)
    })
  }
  bakeRoof({id:source.id,height:y+eaves,roof:true,exterior:{roof:0xbf5f40}},[loop],
    (color,a,q,r,s)=>b.face(a,q,r,s,color,S.roof))
  return landmarkMesh(b,blocks)
}
