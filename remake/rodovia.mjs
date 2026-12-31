// Parque Desportivo da Rodovia, east bank. Inferred outdoor adaptation of
// playingFields in src/landmarks/rodovia.js, split across four groups of
// courts and the mapped changing pavilion. All offsets are site-local metres.
import earcut from 'earcut'
import {rect,rng,TAU} from '../src/core/math.js'
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {stem,LEAF_PALETTE} from '../src/scenery/foliage.js'
import {clump} from './shrub.mjs'
import {landmarkMesh,loose} from './masonry.mjs'

const both=[-1,1],white=0xf9f6ec,pearl=0xe7e8e4,concrete=0xbebbb4,steel=0x5d686e,
  slate=0x37434e,glass=0x486b7d,green=0x295a4c,blue=0x2077a8,sand=0xe5cc9d

// The outdoor pass renders front faces. Open nets must show from both
// touchlines without making the whole mesh double-sided or transparent.
function wire(b,p,q,r,s,color){
  b.face(p,q,r,s,color)
  b.face(s,r,q,p,color)
}

// Sample the crossfall of the playing surface and the paint independently.
// The courts rise a few centimetres above the imported ground texture.
function surface({b,f},length,width,material,color,lift=.032){
  const n=Math.ceil(length/4.3),m=Math.ceil(width/4.3),du=length/n,dv=width/m
  for(let i=0;i<n;i++) for(let j=0;j<m;j++){
    const u=i*du-length/2,v=j*dv-width/2
    const c=color??(i%4<2?0x497e51:0x568b5d)
    const shade=(x,z)=>tint(c,1+.019*Math.sin(x*2.7+z*1.6))
    b.face(f(u,v,lift),f(u,v+dv,lift),f(u+du,v+dv,lift),f(u+du,v,lift),
      [shade(i,j),shade(i,j+1),shade(i+1,j+1),shade(i+1,j)],material)
  }
}

function paint({b,f},color=white,width=.13,lift=.058){
  function line(x,z,X,Z,w=width){
    const dx=X-x,dz=Z-z,length=Math.hypot(dx,dz),n=Math.ceil(length/3)
    const u=dz*w/(2*length),v=-dx*w/(2*length)
    for(let i=0;i<n;i++){
      const a=x+i*dx/n,k=z+i*dz/n,r=a+dx/n,t=k+dz/n
      b.face(f(a-u,k-v,lift),f(r-u,t-v,lift),f(r+u,t+v,lift),f(a+u,k+v,lift),color)
    }
  }
  function arc(x,r,from=0,to=TAU){
    const n=Math.max(14,Math.ceil((to-from)*Math.sqrt(r)*3))
    const p=(i,s)=>{
      const a=from+(to-from)*i/n,d=r+s*width/2
      return f(x+d*Math.cos(a),d*Math.sin(a),lift)
    }
    for(let i=0;i<n;i++) b.face(p(i,-1),p(i+1,-1),p(i+1,1),p(i,1),color)
  }
  function boundary(u,v){
    for(const s of both){
      line(-u,v*s,u,v*s)
      line(u*s,-v,u*s,v)
    }
  }
  return {line,arc,boundary}
}

function goal({b,f,solid},x,width,h,beach){
  const depth=Math.sign(x)*(width>4.83?1.09:.76),back=x+depth
  const color=beach?0xf9a629:white
  solid(x+depth/2,0,Math.abs(depth)+.13,width+.13)
  b.beam(f(x,-width/2,h),f(x,width/2,h),.135,.135,color)
  for(const s of both){
    const v=s*width/2
    b.box(...f(x,v,h/2),.13,h,.13,color)
    b.beam(f(x,v,h),f(back,v,.11),.072,.072,color)
    b.beam(f(x,v,.11),f(back,v,.11),.072,.072,color)
  }
  const n=Math.ceil(width/.33)
  for(let i=1;i<n;i++){
    const v=width*(i/n-.5)
    wire(b,f(x,v,h),f(x,v+.023,h),f(back,v+.023,.11),f(back,v,.11),pearl)
  }
  for(let i=1;i<=8;i++){
    const u=x+depth*i/8,y=h+(.11-h)*i/8
    wire(b,f(u,-width/2,y),f(u,width/2,y),f(u,width/2,y+.026),f(u,-width/2,y+.026),pearl)
    for(const s of both){
      const v=s*width/2
      wire(b,f(x,v,y),f(u,v,y),f(u,v,y+.022),f(x,v,y+.022),pearl)
    }
  }
}

function ballStops({b,f,solid},length,width,{shared=false,cut=0,side}={}){
  const u=length/2-.133,v=width/2-.136
  for(const s of both) for(const end of [true,false]){
    if(shared&&end&&s<0) continue
    const extent=end?v:u,gate=extent*(end?.59:.538)
    const height=end?(length>60?6.6:4.7):(length>90?4.7:3.58)
    const at=(k,y)=>end?f(u*s,k,y):f(k,v*s,y)
    const [low,high]=!end&&s>0&&side?side:[-extent,extent-(end?cut:0)]
    for(const [a,d] of [[-extent,-gate-1.42],[-gate+1.42,gate-1.42],[gate+1.42,extent]]){
      const start=Math.max(low,a),finish=Math.min(high,d),span=finish-start
      if(span<=0) continue
      // Exactly the same runs define collision, posts, wires and the gates.
      const [x,,z]=at((start+finish)/2,0),n=Math.ceil(span/4.44)
      solid(x,z,end?.11:span+.09,end?span+.09:.11)
      for(let i=0;i<=n;i++){
        const k=start+i*span/n,r=k+span/n
        b.box(...at(k,height/2),.094,height+.1,.094,green)
        if(i===n) continue
        for(const y of [.19,1.02,1.88,height-.06])
          wire(b,at(k,y),at(r,y),at(r,y+.037),at(k,y+.037),green)
        for(let j=1;j<5;j++){
          const t=k+span*j/(5*n)
          wire(b,at(t,.19),at(t+.022,.19),at(t+.022,height),at(t,height),green)
        }
      }
    }
  }
}

function football(plot,length,width,options={}){
  const {beach}=options
  const u=length/2-(length>90?1.52:1.43),v=width/2-1.44
  const scale=Math.min(u/51,v/32),r=9.15*scale
  surface(plot,length,width,beach?loose.sand:S.grass,beach?sand:undefined)
  const {line,arc,boundary}=paint(plot,beach?blue:white)
  boundary(u,v)
  for(const s of both){
    goal(plot,s*u,length>90?7.32:length>55?5.03:beach?5.47:3.42,length>90?2.45:2.04,beach)
    if(beach) continue
    for(const [depth,span] of [[16.5,20.15],[5.5,9.16]]){
      const half=span*scale,edge=s*(u-depth*scale)
      line(edge,-half,edge,half)
      for(const t of both) line(edge,t*half,s*u,t*half)
    }
    const spot=s*(u-11*scale),angle=Math.acos(5.5/9.15),start=s===1?Math.PI:0
    line(spot,-.15,spot,.15,.3)
    arc(spot,r,start-angle,start+angle)
  }
  if(beach) return
  line(0,-v,0,v)
  line(0,-.17,0,.17,.34)
  arc(0,r)
  ballStops(plot,length,width,options)
}

function hoop({b,f,solid},s){
  const x=s*15.36,y=f(x,0)[1]
  solid(x,0,.39,.39)
  b.box(x,y+1.8,0,.2,3.6,.2,slate)
  b.box(x,y+.98,0,.39,1.93,.39,blue)
  b.beam([x,y+2.38,0],[s*13.38,y+3.53,0],.16,.13,slate)
  b.box(s*14.37,y+3.58,0,2.02,.15,.17,slate)
  b.in(s*13.29,y,0,s*Math.PI/2,()=>{
    b.box(0,3.56,0,1.84,1.23,.12,pearl)
    b.panel(0,3.36,.08,.68,.54,slate)
    b.panel(0,3.36,.09,.59,.46,pearl)
    b.box(0,3.12,.15,.29,.086,.3,0xe25632)
    const p=(i,h,r)=>[r*Math.sin(i*TAU/12),h,.37+r*Math.cos(i*TAU/12)]
    for(let i=0;i<12;i++){
      wire(b,p(i,3.11,.23),p(i+1,3.11,.23),p(i+1,3.17,.23),p(i,3.17,.23),0xdb411b)
      for(const t of both)
        wire(b,p(i,3.11,.22),p(i+.16,3.11,.22),p(i+t+.16,2.75,.14),p(i+t,2.75,.14),white)
    }
  })
}

function basketball(plot){
  surface(plot,36.375,18.614,S.plain,0xe0ce84)
  surface(plot,28.18,15.148,S.plain,0x679bc3,.05)
  const {line,arc,boundary}=paint(plot,white,.108,.068)
  boundary(14,7.5)
  line(0,-7.5,0,7.5)
  arc(0,1.82)
  for(const s of both){
    hoop(plot,s)
    line(8.21*s,-2.45,8.21*s,2.45)
    for(const v of both){
      line(8.21*s,v*2.45,14*s,v*2.45)
      line(11.25*s,v*6.57,14*s,v*6.57)
    }
    arc(8.21*s,1.78)
    const start=s===1?Math.PI:0
    arc(12.36*s,6.65,start-1.408,start+1.408)
  }
}

function volley(plot){
  const {b,f,solid}=plot,span=4.93
  surface(plot,26.43,17.92,loose.sand,sand)
  paint(plot,blue).boundary(8,4)
  solid(0,0,.26,span*2+.26)
  for(const s of both){
    b.box(...f(0,s*span,1.28),.11,2.56,.11,blue)
    b.box(...f(0,s*span,1.04),.26,1.96,.26,0x3394ba)
  }
  const n=32,top=i=>2.48-.055*Math.sin(Math.PI*i/n)
  for(let i=0;i<n;i++){
    const z=span*(2*i/n-1),Z=span*(2*(i+1)/n-1)
    wire(b,f(0,z,top(i)),f(0,Z,top(i+1)),f(0,Z,top(i+1)+.08),f(0,z,top(i)+.08),white)
    wire(b,f(0,z,1.51),f(0,z+.023,1.51),f(0,z+.023,top(i)),f(0,z,top(i)),slate)
  }
  for(let i=0;i<5;i++){
    const y=1.51+.18*i
    wire(b,f(0,-span,y),f(0,span,y),f(0,span,y+.024),f(0,-span,y+.024),slate)
  }
}

function stands({b,f,solid},length,rows){
  const n=Math.ceil(length/4.83),step=length/n,back=rows*.366,top=rows*.311
  solid(0,0,length,rows*.723)
  for(let i=0;i<rows;i++){
    const z=.723*(i-(rows-1)/2),h=(i+1)*.311
    for(let j=0;j<n;j++){
      const x=(j+.5)*step-length/2
      b.box(...f(x,z,h/2-.13),step,h+.26,.723,concrete)
      b.box(...f(x,z-.012,h+.009),step,.063,.758,pearl)
    }
  }
  for(let i=0;i<=n;i++){
    const x=i*step-length/2
    b.box(...f(x,back,top+.46),.08,1.06,.08,steel)
    if(i) for(const h of [.49,.98]) b.beam(f(x-step,back,top+h),f(x,back,top+h),.08,.08,steel)
  }
}

function lighting({b,f,solid},lights){
  for(const [x,z,a,h,n] of lights){
    solid(x,z,.66,.66)
    b.in(...f(x,z),a,()=>{
      b.cyl(0,h/2,0,.098,.208,h+.24,steel,8,0,0,1,false)
      b.cyl(0,.41,0,.296,.341,1.017,concrete,8)
      b.box(0,h-.32,0,n*.98,.137,.134,slate)
      for(let k=0;k<n;k++){
        const u=(k-(n-1)/2)*.926
        b.box(u,h,.04,.858,.673,.367,slate)
        const l=[u-.38,h-.29,.22],r=[u+.38,h-.29,.22]
        const p=[u-.38,h+.25,.53],q=[u+.38,h+.25,.53]
        const a=[u-.38,h+.25,.22],d=[u+.38,h+.25,.22]
        b.face(l,r,q,p,0xfffce6)
        b.face(p,q,d,a,steel)
        b.tri(l,p,a,slate)
        b.tri(r,d,q,slate)
      }
    })
  }
}

// Use the original park's stem and shaded leaf envelopes. Small offset
// crowns replace the alpha-textured sprays in the opaque building batch.
function planting({b,f,solid},trees,seed,poplar=true){
  const random=rng(seed)
  for(const [x,z] of trees){
    const color=tint(LEAF_PALETTE.greens[Math.floor(random()*LEAF_PALETTE.greens.length)],.92+random()*.18)
    solid(x,z,poplar?.34:.52,poplar?.34:.52)
    b.in(...f(x,z),random()*TAU,()=>{
      if(poplar){
        const h=9.8+random()*5.6
        stem(b,[0,-.2,0],[0,h*.76,0],.17,.07,0x645343,6)
        clump(b,0,h*.41,0,1.52,h*.27,1.46,tint(color,.9),seed++,7,4)
        clump(b,0,h*.61,0,1.72,h*.28,1.65,color,seed++,7,4)
        clump(b,0,h*.79,0,1.18,h*.18,1.12,tint(color,1.08),seed++,6,4)
      }else{
        stem(b,[0,-.2,0],[0,2.65,0],.26,.14,LEAF_PALETTE.wood,7)
        for(let i=0;i<5;i++){
          const a=i*TAU/5,u=1.72*Math.cos(a),v=1.72*Math.sin(a),h=4.2+random()
          stem(b,[0,2.26,0],[u,h,v],.136,.045,LEAF_PALETTE.wood)
          clump(b,u,h,v,1.7,1.85,1.66,tint(color,.9+random()*.2),seed++,6,4)
        }
        clump(b,0,5.81,0,2.31,1.93,2.21,tint(color,1.1),seed++,7,4)
      }
    })
  }
}

function solar(b,x,y,z,a,n){
  b.in(x,y,z,a,()=>{
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*5.013
      b.box(u,.085,0,3.892,.182,2.104,steel)
      const p=[u-1.91,.83,-1.03],q=[u-1.91,.2,1.015],r=[u+1.91,.2,1.015],s=[u+1.91,.83,-1.03]
      b.face(p,q,r,s,0x364c63,S.glass)
      b.face(s,r,q,p,slate)
      b.beam(p,s,.065,.065,steel)
      b.beam(q,r,.065,.065,steel)
      for(const side of both) b.box(u+side*1.72,.47,-.91,.076,.67,.072,steel)
      for(let k=-2;k<=2;k++){
        const x=u+k*.96
        b.beam([x,.85,-1.04],[x,.22,1.04],.036,.058,pearl)
      }
    }
  })
}

function door(b,x,y,lintel){
  const h=Math.min(2.49,lintel-y)
  b.panel(x,y+h/2,.084,1.64,h,slate)
  b.panel(x,y+h/2,.093,.05,h,pearl)
  b.box(x,y+h+.044,.071,1.82,.088,.126,steel)
  for(const s of both){
    b.box(x+s*.865,y+h/2,.071,.09,h,.126,steel)
    b.panel(x+s*.42,y+.17,.093,.74,.15,steel)
    b.box(x+s*.115,y+1.16,.124,.038,.34,.072,pearl)
  }
}

function changing({b,f,solid}){
  const y=f(0,0)[1]
  const plinth=(left,right)=>b.face(f(left,.022,-.1),f(right,.022,-.1),f(right,.022,.27),f(left,.022,.27),concrete)
  solid(0,0,35.64,4.68)
  b.box(0,y+1.31,0,35.64,4.56,4.24,concrete,S.stucco)
  b.box(0,y+3.6,0,35.93,.212,4.68,pearl)
  for(const s of both) b.in(17.82*s,0,0,-s*Math.PI/2,()=>plinth(-2.12,2.12))
  for(const s of both) b.in(0,0,2.12*s,s===1?0:Math.PI,()=>{
    for(let i=-3;i<=3;i++){
      const u=i*5.063
      b.panel(u,y+2.99,.05,4.815,.551,glass,S.glass)
      for(const d of [-1.2,0,1.2]) b.panel(u+d,y+2.99,.06,.044,.55,steel)
      const x=u+.79
      plinth(u-2.53,u+2.53)
      b.face(f(x-.94,0,.03),f(x-.94,.56,.03),f(x+.94,.56,.03),f(x+.94,0,.03),concrete)
      door(b,x,f(x,0)[1],y+2.61)
      b.box(u-2.52,y+1.27,.04,.172,4.54,.36,white)
    }
  })
  for(const k of [-12.64,-2.026,9.37]) solar(b,k,y+3.71,0,-.734,1)
}

function pavilion(b,site,source,floor){
  const r=source.rings[0],y=floor(site.x,site.z),roof=earcut(r)
  const vertex=i=>[r[i*2],y+3.713,r[i*2+1]]
  for(let i=0;i<roof.length;i+=3) b.tri(vertex(roof[i]),vertex(roof[i+2]),vertex(roof[i+1]),pearl)
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    const dx=r[j]-r[i],dz=r[j+1]-r[i+1],length=Math.hypot(dx,dz)
    const x=r[i]+dx/2,z=r[i+1]+dz/2
    b.in(x,0,z,Math.atan2(dz,dx),()=>{
      b.panel(0,y+1.4,0,length,4.6,0x9d8e82,S.stucco)
      b.panel(0,floor(x,z)+.08,.025,length-.025,.39,concrete)
      b.panel(0,y+2.94,.035,length-.04,.526,glass,S.glass)
      b.box(0,y+3.64,.18,length+.24,.267,.64,white)
      if(length>2.5) door(b,0,floor(x,z),y+2.57)
    })
  }
  b.in(site.x,y,site.z,site.angle,()=>{
    for(const x of [-5.24,4.92]) solar(b,x,3.713,-.54,.895,2)
  })
}

export function rodovia(site,source,floor){
  const b=new Batch(),blocks=[]
  const plot={b,
    f(u,v,h=0){
      const [x,,z]=b.xyz(u,0,v)
      return [u,floor(x,z)+h,v]
    },
    solid(u,v,w,d){
      const [x,,z]=b.xyz(u,0,v)
      blocks.push({rings:[rect(x,z,w,d,Math.atan2(b.sn,b.cs))]})
    }
  }
  if(site.part==='pavilion'){
    blocks.push({rings:source.rings})
    pavilion(b,site,source,floor)
  }else b.in(site.x,0,site.z,site.angle,()=>{
    switch(site.part){
      case 'main':
        football(plot,104.74,67.18)
        b.in(-6.03,0,36.9,-.046,()=>stands(plot,39.07,5))
        lighting(plot,[[-53.34,-33.31,-.789,15,3],[3.82,-35.43,0,18,4],[26.79,34.12,3.142,16,3]])
        planting(plot,[[-45.78,-42.85],[-34.91,-42.54],[-19.27,-42.1],[-2.48,-41.94],[12.87,-42.46]],721)
        planting(plot,[[-50.08,39.33],[-27.58,39.66]],838,false)
        break
      case 'training':
        b.in(-20.38,0,4.23,1.567,()=>football(plot,54.46,32.62))
        // The small pitches share a ball-stop. Shorten the south sides
        // where the surveyed path runs close to their touchlines.
        b.in(22.73,0,-11.39,0,()=>football(plot,44.31,22.94,{side:[-21.55,-14.49],cut:.47}))
        // A 30 cm setback leaves room to turn out of the west gate.
        b.in(6.31,0,21.54,1.563,()=>changing(plot))
        lighting(plot,[[-42.26,-17.6,.552,16,3],[-.44,-.24,.946,13,2]])
        planting(plot,[[-49.09,-28.7]],731)
        planting(plot,[[-25.52,54.17],[-14.45,53.13]],842,false)
        break
      case 'east':
        b.in(21.27,0,-39.09,0,()=>football(plot,44.86,22.94,{side:[18.59,22.3],shared:true}))
        football(plot,73.28,48.87,{side:[-36.51,31.41],cut:.54})
        lighting(plot,[[-.4,-24.95,3.143,14,3],[37.22,-22.76,.725,12,2],[-35.02,25.91,2.741,15,3],[34.97,27.39,3.365,15,3]])
        planting(plot,[[24.6,-56.32]],872)
        break
      case 'courts':
        b.in(-15.22,0,-22.1,0,()=>basketball(plot))
        b.in(21.35,0,-22.14,0,()=>basketball(plot))
        b.in(12.19,0,8.55,-.007,()=>football(plot,40.59,31.76,{beach:true}))
        b.in(-17.19,0,11.08,1.558,()=>volley(plot))
        b.in(-35.15,0,11.34,1.558,()=>volley(plot))
        b.in(3.95,0,31.19,-.009,()=>stands(plot,45.21,4))
        b.in(37.09,0,7.83,-1.579,()=>stands(plot,28.98,4))
        lighting(plot,[[-33.93,-24.42,-.593,12,2],[5.64,-12.3,.004,13,3],[36.2,-31.99,.717,11,2],
          [-29.21,25,3.474,13,2],[35.16,21.67,3.452,13,3]])
        planting(plot,[[-46.81,-37.32],[-32.37,-37.38],[-18.61,-37.46],[-5.78,-37.49],
          [6.42,-37.42],[18.35,-37.27],[28.64,-37.11],[35.82,-37]],881)
        break
      default: throw Error('Unknown Rodovia site '+site.part)
    }
  })
  return landmarkMesh(b,blocks,{stones:[concrete]})
}
