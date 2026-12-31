// Inferred exterior of the Seminário Conciliar on Largo de São Paulo.
// The two entrances and detached timber chapel adapt landmarks/museums.js.
// The original church registration dresses the shared host as three storeys.
import {ShapeUtils,Vector2} from 'three'
import {TAU} from '../src/core/math.js'
import {tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,stone,dark,white,iron,gilt,cap,stoneDoor,pillar,pediment} from '../src/scenery/architecture.js'
import {balcony} from '../src/scenery/houses.js'
import {ChapelDetails} from './chapelDetails.mjs'
import {bakeRoof} from './dist/roof.js'
import {turned} from './turned.mjs'
import {landmarkMesh} from './masonry.mjs'

// The original box builder leaves the underside plain. Wood is visible from
// below on the lintel, ties, projecting door mouldings and cross.
class SeminaryDetails extends ChapelDetails {
  box(x,y,z,w,h,d,colour,tag,repeat){
    const start=this.tex.length
    super.box(x,y,z,w,h,d,colour,tag,repeat)
    if(tag===S.door||tag===S.woodDeck) this.tex.fill(tag,start)
  }
}

function footprint(b,blocks,points){
  const ring=[]
  for(const [u,v] of points){
    const [x,,z]=b.xyz(u,0,v)
    ring.push(x,z)
  }
  blocks.push({rings:[ring]})
}

function rectangle(b,blocks,x,z,w,d){
  footprint(b,blocks,[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]])
}

function windows(b,left,right,street){
  const n=Math.floor((right-left)/3.65)
  for(let i=0;i<n;i++){
    const x=left+(i+.5)*(right-left)/n
    for(const y of [2.67,6.21,9.78]){
      const h=y===2.67?1.67:2.08
      b.panel(x,y,.012,1.71,h+.39,dark,S.stone)
      b.panel(x,y,.025,1.36,h,0x354953,S.glass)
      b.panel(x,y,.044,.069,h,white)
      for(const f of both) b.panel(x,y+f*h/6,.046,1.36,.055,white)
      if(street){
        b.box(x,y-h/2-.155,.085,1.91,.145,.32,stone,S.stone)
        if(y===2.67){
          for(let j=-3;j<=3;j++) b.panel(x+j*.19,y,.095,.037,h,iron)
          for(const f of both) b.panel(x,y+f*.42,.098,1.39,.054,iron)
        }
      }
    }
  }
}

function wings(b,site,rings,base){
  const loops=rings.map((ring,index)=>{
    const loop=[]
    for(let i=0;i<ring.length;i+=2) loop.push(new Vector2(ring[i],ring[i+1]))
    // Local +Z faces the street on the outside and into each court inside.
    if(ShapeUtils.isClockWise(loop)!==(index===0)) loop.reverse()
    return loop
  })
  const height=12.11
  const gateCorner=new Vector2(site.x-13*Math.cos(site.angle),site.z-13*Math.sin(site.angle))
  // Use the same roof planes as the neighbouring houses, including the
  // eaves around all three courtyards. Do not span the voids with a lid.
  bakeRoof({id:10537692,height:base+height,roof:true,exterior:{roof:0xbf6747}},loops,
    (color,p,q,r,s)=>b.face(p,q,r,s,color,S.roof))
  for(const loop of loops) for(const [i,p] of loop.entries()){
    const q=loop[(i+1)%loop.length],length=p.distanceTo(q)
    const a=Math.atan2(q.y-p.y,q.x-p.x)
    b.in(p.x,base,p.y,a,()=>{
      b.panel(length/2,(height+1.23)/2,0,length,height-1.23,white,S.stucco)
      b.panel(length/2,-.885,0,length,4.23,0xb6a48e,S.granite)
      b.box(length/2,1.25,0,length,.124,.15,stone,S.stone)
      b.box(length/2,height-.27,0,length,.26,.38,stone,S.stone)
      b.box(length/2,height-.068,0,length,.136,.51,0x914932)
      // Reserve the actual frontage on each street wall. The two entrances
      // face different directions and the ring may start at any corner.
      const street=loop===loops[0]
      if(street) for(const [front,from,to] of [[site,-6.37,6.37],[site.pio,-7.24,6.13]]){
        const dx=front.x-p.x,dz=front.z-p.y
        const u=dx*b.cs+dz*b.sn,v=dz*b.cs-dx*b.sn
        if(u<0||u>length||Math.abs(v)>.5||Math.cos(front.angle-a)<.99) continue
        windows(b,0,u+from,true)
        windows(b,u+to,length,true)
        return
      }
      // The eastern pier of the Santiago arch abuts the last five metres
      // of the west wall. Keep its roof and masonry clear of window bays.
      const end=street&&q.distanceTo(gateCorner)<.25?length-5.35:length
      windows(b,0,end,street)
    })
  }
}

function portal(b,blocks,x,y,z,w,h,trim){
  // Extend the threshold and jambs below the downhill edge of the paving.
  const span=w+.48+.391*1.32
  b.box(x,y-.273,z+.254,w+.582,.4,.792,dark,S.granite)
  b.box(x,y-.245,z+.13,span,.4,.391*.94,trim,S.granite)
  b.box(x,y+h/2,z-.07,w+.22,h,.15,0x39271f)
  b.box(x,y+h+.072,z+.1,w+.57,.178,.33,trim,S.stone)
  stoneDoor(b,x,y,z,w,h,trim)
  rectangle(b,blocks,x,z+.254,w+.582,.792)
  rectangle(b,blocks,x,z+.13,span,.391*.94)
}

function entrance(b,blocks){
  b.box(0,4.719,.041,12.32,12.046,.611,white,S.stucco)
  for(const f of both) b.box(f*3.887,.448,.437,4.683,1.237,.211,stone,S.granite)
  rectangle(b,blocks,0,.139,12.457,.807)
  portal(b,blocks,0,.1,.572,3.091,4.459,dark)
  for(const i of [-1,0,1]){
    const x=i*3.79
    b.box(x,7.815,.418,2.428,3.376,.415,dark,S.ashlar)
    b.panel(x,7.818,.639,2.026,3.047,white,S.window)
    b.in(x,6.169,.683,0,()=>balcony(b,0,0,2.458,.385))
  }
  cap(b,0,10.693,.414,12.69,.591,stone)
}

function museum(b,blocks){
  // Fit the left and right ends to the short return on the snapshot. The
  // original door and pediment are offset to the right of the gallery.
  b.box(-.56,5.16,.011,13.34,11.329,.841,white,S.stucco)
  b.box(-.56,.225,.445,13.34,1.51,.151,stone,S.granite)
  rectangle(b,blocks,-.56,.0555,13.34,.93)
  for(const i of [-1,0,1]){
    const x=-1.342+i*3.221
    b.box(x,7.633,.489,2.247,3.225,.551,dark,S.granite)
    b.panel(x,7.631,.778,1.869,2.88,white,S.window)
    b.in(x,5.996,.78,0,()=>balcony(b,0,0,2.341,.332))
  }
  // The narrow blue tile strip sits between the rails, without lettering.
  b.box(.268,7.142,.53,.74,5.701,.24,iron)
  b.panel(.268,7.142,.656,.65,5.35,0x30568b)
  for(let j=-4;j<=4;j++){
    const y=7.142+j*.573
    b.face([.268,y-.232,.662],[.476,y,.662],[.268,y+.232,.662],[.06,y,.662],0xb8d6dd)
    b.panel(.268,y,.671,.15,.15,0x426391)
  }
  portal(b,blocks,3.498,.087,.601,2.866,3.774,stone)
  pediment(b,3.498,3.976,.591,4.443,1.087,.736,dark,true)
  b.in(-3.572,0,0,0,()=>{
    b.box(0,1.62,.49,2.136,4.26,.19,dark,S.granite)
    b.panel(0,1.782,.596,1.7,3.506,0x35312e,S.door)
    for(const f of both) b.ell(f*.11,1.37,.664,.043,.066,.049,gilt,7,4)
    b.box(0,3.782,.532,2.34,.145,.412,stone,S.stone)
    b.box(0,-.015,.596,2.248,.52,.52,stone,S.granite)
    rectangle(b,blocks,0,.596,2.248,.52)
  })
  cap(b,-.56,10.686,.323,13.58,.585,stone)
  for(const f of both){
    const x=-.56+f*6.32
    b.box(x,-.245,.388,.523*1.32,.4,.523*.94,stone,S.granite)
    pillar(b,x,0,.388,.523,10.658,stone)
    rectangle(b,blocks,x,.388,.523*1.32,.523*.94)
  }
}

function timberChapel(b,blocks,floor){
  const rx=3.18,rz=3.42,H=5.92,ratio=rz/rx,n=28
  // Keep the 28-point footing in lockstep with the collider. Reallocate
  // triangles from enclosed caps to the projecting eave and outer roof.
  function oval(y,top,bottom,h,colour,tag,segments,options={},aspect=ratio){
    turned(b,[[bottom,bottom*aspect,y-h/2,segments],[top,top*aspect,y+h/2,segments]],colour,tag,options)
  }
  oval(-.09,rx+.34,rx+.42,.58,0x9d9587,S.granite,n,{top:true,cap:S.stone})
  footprint(b,blocks,Array.from({length:n},(_,i)=>{
    const a=TAU*i/n
    return [(rx+.42)*Math.cos(a),(rx+.42)*ratio*Math.sin(a)]
  }))
  // The square falls away towards the door approach. Divide the rise from
  // the actual toe to the sill evenly, leaving two full 29 cm treads.
  const toe=rz+.81,back=rz-.35,sill=.425
  const [x,y,z]=b.xyz(0,0,toe),ground=floor(x,z)-y,rise=(sill-ground)/3
  for(let i=0;i<3;i++){
    const front=toe-.29*i,top=ground+(i+1)*rise,bottom=i?top-rise-.03:ground-.25
    b.box(0,(top+bottom)/2,(front+back)/2,2.89-.14*i,top-bottom,front-back,
      i===1?0xb2a999:0xa9a091,S.stone)
  }
  rectangle(b,blocks,0,rz+.42,2.89,.78)
  oval(.295,rx+.1,rx+.15,.19,0x78492b,S.woodDeck,36,{top:true})
  // Recessed timber lining, still deep enough to see through the louvres
  // to the horizontal ties and the shadowed returns of the doorway.
  oval((.34+H)/2,rx-.47,rx-.47,H-.34,0x7d5034,S.door,n,{},(rz-.47)/(rx-.47))
  // Slats follow the normal of the ellipse. Stop the six slats over the
  // entrance at the lintel. Short rails tie adjacent slats.
  for(let i=0;i<56;i++){
    const a=TAU*(i+.5)/56,c=Math.cos(a),s=Math.sin(a)
    const bottom=s>.86&&Math.abs(c)<.34?3.06:.34
    const depth=.26+.07*Math.sin(a*3+.4)
    b.in(rx*c,0,rz*s,Math.atan2(-c/rx,s/rz),()=>{
      const shade=tint(0xb17a48,.9+(i%4)*.057)
      b.box(0,(bottom+H)/2,0,.095,H-bottom,depth,shade,S.door)
      // Narrow eased arrises let the ribs catch a line of light as the
      // player walks round the oval, including along the shaded entrance.
      for(const f of both){
        const l=f*.0475,r=f*.0365,v=depth/2
        const top=[l,H,v-.012],base=[l,bottom,v-.012],inner=[r,bottom,v+.006],cap=[r,H,v+.006]
        b.face(...(f<0?[base,inner,cap,top]:[inner,base,top,cap]),tint(shade,1.14),S.door)
      }
      for(const y of [1.02,H*.54,H-.42]) if(y>bottom) b.box(0,y,-depth*.47,.39,.13,.115,0x70472a,S.woodDeck)
    })
  }
  const dz=rz-.42
  b.box(0,1.55,dz+.06,1.98,2.62,.42,0x603c29,S.door)
  b.panel(0,1.565,dz+.3,1.28,2.34,0x5d3d26,S.door)
  b.box(0,2.85,dz+.18,2.19,.21,.33,0x6d4628,S.woodDeck)
  b.box(0,3.015,dz+.3,2.52,.185,.51,0x905e39,S.woodDeck)
  for(const f of both){
    b.box(f*1.17,1.66,dz+.14,.23,2.94,.5,0x7c512e,S.door)
    b.box(f*1.2,3.02,dz+.14,.3,.17,.62,0x70472a,S.woodDeck)
    b.box(f*.085,1.43,dz+.345,.044,.28,.036,0x412c25)
    b.box(f*.085,1.43,dz+.38,.029,.225,.043,gilt)
  }
  const rim=56
  oval(H+.2,rx+.12,rx+.12,.54,0x795335,S.woodDeck,rim,{bottom:true})
  turned(b,[[rx+.12,(rx+.12)*ratio,H+.47,rim],[rx+.36,rz+.36,H+.59,rim]],0x60432f,S.woodDeck)
  // Smooth the crown, with fewer subdivisions where it narrows. Preserve
  // the crease at the lip and the separate timber soffit below.
  turned(b,[[rx+.36,rz+.36,H+.59,rim],[rx+.03,rz+.03,H+.92,rim],
    [rx*.55,rz*.55,H+1.2,28],[rx*.14,rz*.14,H+1.42,14]],0x676f6b,S.roof)
  oval(H+1.47,.29,.49,.18,0x4f5b55,S.stone,14,{top:true})
  b.box(0,H+1.31,.95,.42,.16,.38,0x4f5b55,S.stone)
  b.box(0,H+2.52,.95,.24,2.64,.2,0x6a4a2e,S.door)
  b.box(0,H+3.14,.95,1.42,.22,.2,0x6a4a2e,S.woodDeck)
}

export function seminary(site,source,floor){
  const b=new SeminaryDetails(),blocks=[{rings:source.rings}],base=floor(site.x,site.z)
  wings(b,site,source.rings,base)
  b.in(site.x,base,site.z,site.angle,()=>{
    entrance(b,blocks)
    // The original 3.5 m offset embeds the plinth in the wall. Move it
    // out by 60 cm and seat it independently on the sloping square.
    const [x,,z]=b.xyz(10.35,0,4.1)
    b.in(10.35,floor(x,z)-base,4.1,0,()=>timberChapel(b,blocks,floor))
  })
  const {x,z,angle}=site.pio
  b.in(x,floor(x,z),z,angle,()=>museum(b,blocks))
  return landmarkMesh(b,blocks)
}
