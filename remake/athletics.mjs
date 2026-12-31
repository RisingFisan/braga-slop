// Inferred exterior adaptations of stadium.js, radical.js, rodovia.js and
// scenery/crossings.js. The two pitches retain the original local axes.
// Heights are relative to the remake survey, independent of the legacy DEM.
import earcut from 'earcut'
import {Batch,tint} from '../src/render/geometry.js'
import {frame,mix,pointInRing,rect,rng,smoothstep,TAU} from '../src/core/math.js'
import {S} from '../src/render/surfaces.js'
import {banks,bowl,outline,rim,R,U,V} from '../src/world/sites/radical.js'
import {bowlHeight,rodoviaRamps,rampHeight} from '../src/world/sites/rodovia.js'
import {finishPlain,landmarkMesh,loose} from './masonry.mjs'

const both=[-1,1],cement=0xc6c0b5,steel=0x5d696e,slate=0x35444a,white=0xf5f2e7
const local=({x,z,angle},X,Z)=>{
  const c=Math.cos(angle),s=Math.sin(angle)
  return [(X-x)*c+(Z-z)*s,(Z-z)*c-(X-x)*s]
}

// Keep the stand backs embedded in the hillsides, with the old quarry
// rising beyond the screen. The field, running track and entrances are level.
export function fitAthletics(sites,patch){
  for(const site of sites){
    const {id,x,z,level,part}=site
    if(part) continue
    function fit(radius,fade,distance,profile){
      patch(x-radius,z-radius,x+radius,z+radius,fade,
        (a,b)=>distance(...local(site,a,b)),(a,b)=>level+profile(...local(site,a,b)))
    }
    if(id==='stadium') fit(134,20,
      (u,v)=>Math.max(Math.abs(u)-93,-v-73,v-91),
      (u,v)=>Math.max(23*smoothstep(52,97,-u),21*smoothstep(70,98,v))-
        2*smoothstep(55,94,u))
    if(id==='primeiro') fit(138,12,
      (u,v)=>Math.max(Math.hypot(u,Math.max(0,v-57.84))-73,-v-99),
      (u,v)=>Math.max(8*smoothstep(48,76,-u),10*smoothstep(49,75,Math.hypot(u,Math.max(0,v-57.84)))*smoothstep(50,90,v)))
    // The thin slab spans the depression. Allow an extra grid diagonal
    // under the rim so no terrain triangle can cross the concave lining.
    if(id==='cividade') fit(60,5,(u,v)=>rim(u,v)-10,
      (u,v)=>-1.6*(1-smoothstep(5,8,rim(u,v))))
  }
}

// Tag the original kit's otherwise bare end caps and undersides as well.
class Kit extends Batch {
  box(x,y,z,w,h,d,color,tag=S.stone){
    finishPlain(this,tag,()=>super.box(x,y,z,w,h,d,color,tag))
  }
  beam(p,q,w,d,color,tag=S.rust){
    finishPlain(this,tag,()=>super.beam(p,q,w,d,color,tag))
  }
  block(x,z,w,d){
    const [X,,Z]=this.xyz(x,0,z)
    this.blocks.push({rings:[rect(X,Z,w,d,Math.atan2(this.sn,this.cs))]})
  }
  at(x,z){
    const [X,,Z]=this.xyz(x,0,z)
    return this.ground(X,Z)-this.oY
  }
  // Standing structures are seated separately from the roofs above them.
  pier(x,z,w,d,top,color,tag=S.stone,solid=true){
    let bottom=Infinity
    for(const a of both) for(const s of both)
      bottom=Math.min(bottom,this.at(x+a*w/2,z+s*d/2)-.35)
    this.box(x,(top+bottom)/2,z,w,top-bottom,d,color,tag)
    if(solid) this.block(x,z,w,d)
  }
}

export function athletics(site,source,floor){
  const b=new Kit()
  b.ground=floor
  b.blocks=[]
  const draw={stadium:municipal,primeiro:site.part==='curve'?terrace:maio,
    cividade:park,radical:site.part==='skate'?skate:climbing,ecovia:bridge,via:portal}[site.id]
  b.in(site.x,site.level??floor(site.x,site.z),site.z,site.angle,()=>draw(b,site))
  return landmarkMesh(b,b.blocks)
}

export function athleticsFloor(site,x,z,floor){
  if(Math.abs(x-site.x)>110||Math.abs(z-site.z)>110) return
  const [u,v]=local(site,x,z)
  if(site.id==='cividade'||site.part==='skate'){
    const park=site.id==='cividade'
    if(park&&!pointInRing(u,v,outline)) return
    const at=frame(site.x,site.z,site.angle)
    const base=(u,v)=>park?slab(site,u,v,floor(...at(u,v))):floor(...at(u,v))+.075
    const h=gridHeight(park?parkGrids:skateGrids,u,v,base)
    if(h!==undefined) return h
    if(park) return slab(site,u,v,floor(x,z))+bowl(rim(u,v))
  }
  if((site.id==='stadium'||site.id==='primeiro')&&!site.part){
    if(Math.abs(u)<=34&&Math.abs(v)<=52.5) return site.level+.048
    if(site.id==='primeiro'){
      const r=Math.hypot(u,Math.max(0,Math.abs(v)-46.61))
      if(r<=46.89) return site.level+(r>=36.49?.058:.04)
    }else if(Math.abs(u)<=41&&Math.abs(v)<=64) return site.level+.04
  }
}

// The roof and both sides share the same sloping edge. Continue each roof
// strand down the back, leaving the full mouth of the goal open.
function goal(b){
  const half=3.661,depth=1.97,front=2.44,back=1.91
  b.box(0,2.489,0,7.53,.129,.135,white,S.rust)
  // The run-off turf is 8 mm below the pitch. Sink the bottom frame
  // into it so the ends of the vertical strands have a continuous seat.
  b.box(0,0,depth,2*half,.04,.04,steel,S.rust)
  for(const s of both){
    const x=s*half
    b.box(x,1.235,0,.13,2.54,.136,white,S.rust)
    b.box(x,0,depth/2,.044,.044,depth,steel,S.rust)
    b.block(x,1,.14,2.13)
    b.beam([x,front,0],[x,back,depth],.065,.065,white)
    b.box(x,back/2,depth,.071,back,.065,steel,S.rust)
    for(let i=1;i<10;i++) b.beam([x,front*i/10,0],[x,back*i/10,depth],.018,.018,white)
  }
  b.block(0,depth,2*half,.08)
  for(let i=1;i<=10;i++) b.box(0,back*i/10,depth,2*half,.018,.018,white,S.rust)
  for(let j=-15;j<=15;j++){
    const x=half*j/16
    b.box(x,back/2,depth,.016,back,.016,white,S.rust)
    b.beam([x,front,0],[x,back,depth],.016,.016,white)
  }
  for(let i=1;i<9;i++){
    const z=depth*i/9,h=mix(front,back,i/9)
    b.box(0,h,z,2*half,.018,.018,white,S.rust)
    for(const s of both) b.box(s*half,h/2,z,.016,h,.016,white,S.rust)
  }
}

// Pitch stripes, goals and running track from the original ground painter.
// The lane stripes and arcs are thin ribbons, clear of the turf and track.
function pitch(b,track){
  function stripe(x,z,w,d,y=.074,color=white,tag=S.stone){
    const a=x-w/2,c=x+w/2,l=z-d/2,r=z+d/2
    b.face([a,y,l],[a,y,r],[c,y,r],[c,y,l],color,tag)
  }
  function arc(z,r,w,from,to,y,color,tag=S.stone){
    const n=Math.ceil((to-from)*Math.sqrt(r)*3)
    const p=(j,s)=>[Math.cos(from+(to-from)*j/n)*(r+s*w/2),y,z+Math.sin(from+(to-from)*j/n)*(r+s*w/2)]
    for(let i=0;i<n;i++) b.face(p(i,-1),p(i+1,-1),p(i+1,1),p(i,1),color,tag)
  }
  stripe(0,0,track?73:82,track?93.22:128,.04,0x68a258,S.grass)
  for(let i=0;i<16;i++) stripe(0,(i-7.5)*105/16,68,105/16,.048,i%2?0x609b51:0x79af5b,S.grass)
  stripe(0,0,68,.17)
  arc(0,9.15,.16,0,TAU,.074,white)
  for(const s of both){
    if(track){
      const z=46.61*s
      const edge=i=>[s*36.6*Math.cos(i*Math.PI/48),.04,z+s*36.6*Math.sin(i*Math.PI/48)]
      for(let i=0;i<48;i++) b.tri([0,.04,z],edge(i+1),edge(i),0x68a258,S.grass)
    }
    if(track) for(let j=-1;j<=8;j++){
      const y=j<0?.058:.076,r=j<0?41.69:36.49+j*1.299,w=j<0?10.4:.1,c=j<0?0xb15b49:0xf9dfbf
      stripe(s*r,0,w,93.22,y,c)
      const start=s<0?Math.PI:0
      arc(s*46.61,r,w,start,start+Math.PI,y,c)
    }
    stripe(s*34,0,.17,105)
    stripe(0,s*52.5,68,.17)
    for(const [w,d] of [[40.3,16.5],[18.3,5.5]]){
      stripe(0,s*(52.5-d),w,.16)
      for(const k of both) stripe(k*w/2,s*(52.5-d/2),.16,d)
    }
    const start=s>0?Math.PI:0
    arc(s*41.5,9.15,.16,start+.645,start+2.497,.074,white)
    stripe(0,s*41.5,.28,.28)
    b.in(0,.048,s*52.5,s>0?0:Math.PI,()=>goal(b))
  }
}

// Long banks of terraces, with entrances at the stair aisles. The closed
// risers continue into the hillside, including at the short exposed ends.
function rows(b,width,count,front,y,rise,run,upper=false){
  for(let i=0;i<count;i++){
    const z=-front-i*run,h=y+i*rise,low=upper?16.8:-3
    b.box(0,(h+low)/2,z,width,h-low,run,i%2?0xa9a59b:0x9c9488)
    if(count!==31) b.box(0,h+.17,z-.22,width,.34,.15,i%6===5?slate:0x788385,S.rust)
  }
  const span=width>150?14.23:11.83,n=Math.floor(width/2/span)
  for(let j=-n;j<=n;j++){
    const x=j*span
    for(let i=0;i<count;i++){
      const z=-front-i*run,h=y+i*rise
      b.face([x-.51,h+.024,z+run/2],[x+.51,h+.024,z+run/2],
        [x+.51,h+.024+rise,z-run/2],[x-.51,h+.024+rise,z-run/2],0xf5c54a,S.stone)
    }
    if(j%2===0){
      const h=y+rise*9,z=-front-run*10
      b.box(x,h+.99,z,2.7,2.19,2.08,slate,S.rust)
      b.box(x,h+2.12,z,3.04,.26,2.52,cement)
    }
  }
}

const roof=x=>34.102+x*x*.00089
function municipal(b){
  pitch(b,false)
  for(const s of both){
    b.in(0,0,0,-s*Math.PI/2,()=>{
      rows(b,126,26,44.1,1.38,.471,.804)
      rows(b,126,27,60.285,17.53,.535,.804,true)
      b.block(0,-66.8,127,46.25)
      b.box(0,6.56,-70.3,126,19.12,12.6,cement,S.granite)
      b.box(0,15.28,-64,126,3.7,5.5,0x405861,S.glass)
      for(let j=-14;j<=14;j++) b.box(j*4.37,15.36,-61.1,.24,2.98,.36,cement)
      for(const h of [9.44,17.17,26.66,31.15]) b.box(0,h,-82.71,127.71,.56,14.95,cement)
      b.box(0,1.1,-83.3,126,8.2,12.8,slate,S.rust)
      for(let j=-10;j<=10;j++) b.in(j*5.917,0,-89.73,Math.PI,()=>{
        b.panel(0,1.98,0,4.916,4.72,0x486873,S.glass)
        b.box(0,2,.05,.14,4.78,.16,steel,S.rust)
      })
      for(let i=-7;i<=7;i++){
        const x=i*8.985
        b.box(x,15.7,-84.23,1.12,37.4,2.87,cement)
        b.beam([x,4.9,-89.09],[x,32.74,-80.96],.88,1.34,cement,S.stone)
        b.beam([x,1.24,-80.67],[x,16.79,-60.56],.78,1.16,0xa4998b,S.stone)
        b.box(x,35.8,-84.5,.68,9.58,1.29,steel,S.rust)
      }
      b.box(0,.61,-41.3,120,1.26,.19,0xa3292c,S.rust)
      b.block(0,-41.3,120,.19)
    })
    // Separate soffit and upper face on each curved concrete cantilever.
    for(let i=0;i<13;i++){
      const x=s*(17.75+i*5.278),u=x+s*5.278
      const a=Math.min(x,u),d=Math.max(x,u)
      const p=(x,z,h=0)=>[x,roof(x)+h,z]
      b.face(p(a,-65),p(d,-65),p(d,65),p(a,65),0xb8b1a7,S.stone)
      b.face(p(a,65,.4),p(d,65,.4),p(d,-65,.4),p(a,-65,.4),0xe6e1d6,S.stone)
      for(const k of both) b.beam(p(a,k*65,.19),p(d,k*65,.19),.54,.18,steel)
    }
    for(const x of [17.78,86.36]) b.box(s*x,roof(x),0,.49,.95,130.3,steel,S.rust)
    for(let z=-62;z<=62;z+=2) b.box(s*17.78,roof(17.78)-.66,z,.46,.43,1.78,0xffedcd,S.glass)
    for(let i=0;i<4;i++){
      const x=s*(45+i*11.17)
      b.pier(x,-64.77,2.61,.56,5.17,cement)
      b.box(x,4.91,-64.45,2.64,.59,.19,0x972d2d,S.rust)
    }
  }
  for(let j=-24;j<=24;j++) for(let i=-4;i<4;i++){
    const x=i*4.5,u=x+4.5
    b.beam([x,roof(x)+.27,j*2.664],[u,roof(u)+.27,j*2.664],.062,.062,steel)
  }
  // Faceted quarry. Turn the crest back into the bank to close the top.
  const random=rng(6004),colors=[0x766558,0x826f60,0x8d7967,0x998470,0xa5907a]
  let prev
  for(let j=0;j<=9;j++){
    const row=[]
    for(let i=0;i<=36;i++){
      const x=-88+i*4.44+(i&&i<36?(random()-.5)*1.5:0),z=j===9?91:71.6+j*1.35+random()*1.7
      const h=23+4*Math.sin(i*.68)+3.6*Math.cos(i*.11)+random()*3.81
      const y=j===9?b.at(x,z)-1:mix(Math.max(-4,b.at(x,72)-3),Math.max(h,b.at(x,z)+3),j/8)
      row.push([x,y,z])
      if(j&&(i===0||i===36)){
        const toe=[x,-5,91]
        if(i===36) b.tri(toe,prev[i],row[i],colors[2],loose.rock)
        else b.tri(toe,row[i],prev[i],colors[2],loose.rock)
      }
      if(i&&j){
        const color=colors[Math.floor(random()*colors.length)]
        b.tri(prev[i-1],row[i],prev[i],color,loose.rock)
        b.tri(prev[i-1],row[i-1],row[i],colors[(i+j)%5],loose.rock)
      }
    }
    prev=row
  }
  b.block(-8.08,81.3,159.84,19.4)
  for(const s of both) b.pier(s*7.38,69.13,.56,.58,19.77,steel,S.rust)
  b.box(0,15.14,68.34,20.58,11.07,1.32,slate,S.rust)
  b.in(0,15.14,67.65,Math.PI,()=>b.panel(0,0,0,19.61,10.09,0x25363b,S.glass))
}

function maio(b){
  pitch(b,true)
  for(const s of both){
    b.in(0,0,0,-s*Math.PI/2,()=>{
      // Finish the straights at the tangent to the semicircular terrace.
      const centre=17.58*s
      b.in(centre,0,0,0,()=>{
        rows(b,150.84,31,47.47,.831,.4,.717)
        b.box(0,5.2,-69.31,150.84,15.29,2.54,cement,S.granite)
        b.block(0,-59.04,150.84,23.92)
        for(let i=-17;i<=17;i++){
          const x=i*4.21
          b.box(x,5.58,-70.74,.595,14.23,.59,0xac9d8b)
          b.in(x+1.73,0,-70.62,Math.PI,()=>b.panel(0,7.61,0,1.41,4.75,steel,S.glass))
        }
      })
      if(s<0){
        b.box(0,13.67,-68.48,53.62,3.74,5.62,white,S.stucco)
        b.panel(0,14.29,-65.61,52.61,1.92,0x415861,S.glass)
        for(let i=-8;i<=8;i++) b.box(i*3.1,14.29,-65.58,.11,2,.15,steel,S.rust)
        b.box(0,15.79,-68.35,54.32,.46,6.76,cement)
      }
    })
    for(const k of both){
      const x=s*64.096,z=k*76.184
      finishPlain(b,S.stone,()=>b.cyl(x,11.74,z,.47,.84,25.16,cement,16,S.stone))
      b.box(x,25.97,z,7.54,4.84,.62,steel,S.rust)
      for(let i=-4;i<=4;i++) for(let j=-2;j<=2;j++)
        b.box(x+.764*i,25.98+j*.789,z-k*.46,.62,.62,.47,0xffecc8,S.glass)
    }
    b.pier(s*54,-94.33,29.064,4.75,9.91,0xa79f8b,S.granite)
  }
}

function terrace(b){
  const step=Math.PI/36
  const p=(i,r,h)=>[Math.cos(step*i)*r,h,Math.sin(step*i)*r]
  for(let i=0;i<36;i++){
    for(let j=0;j<31;j++){
      const r=47.11+j*.753,y=.831+j*.4
      b.face(p(i,r,y),p(i+1,r,y),p(i+1,r+.753,y),p(i,r+.753,y),j%2?0xb4a998:0xa09283,S.stone)
      const low=j?y-.4:-1
      b.face(p(i,r,low),p(i+1,r,low),p(i+1,r,y),p(i,r,y),0x72695e,S.stone)
    }
    const a=step*(i+.5),r=70.23,w=2*r*Math.tan(step/2)
    b.in(Math.cos(a)*r,0,Math.sin(a)*r,a-Math.PI/2,()=>{
      b.box(0,5.66,0,w+.08,14.75,.79,0xa59986,S.ashlar)
      b.block(0,-11.31,w+.08,23.43)
      for(const h of [2.12,10.42,13.06]) b.box(0,h,.28,w+.12,.32,.66,0xc0b29f)
      b.box(-w/2,6.19,.41,.62,8.19,.62,cement)
      b.box(-w/2,13.55,.18,.07,.87,.07,steel,S.rust)
      for(const h of [13.44,13.93]) b.box(0,h,.18,w+.03,.065,.07,steel,S.rust)
      const y=b.at(0,.65)
      if(i%3===0&&y<6){
        b.box(0,y+1.62,.49,3.55,3.52,.23,slate,S.rust)
        for(let j=-5;j<=5;j++) b.box(j*.29,y+1.62,.65,.054,3.29,.08,steel,S.rust)
        b.box(0,y+3.46,.53,4,.34,.51,cement)
      }else for(const side of both) b.box(side*1.45,9.57,.48,1.13,1.38,.23,slate,S.glass)
    })
  }
}


// Preserve the original Cividade pad and banks. The centre of the dish is
// independent of the undercut ground. Blend to local crossfall at its rim.
function slab(site,u,v,grade){
  return mix(site.level,grade,smoothstep(8,10,rim(u,v)))+.094
}
function bankRise(x,z){
  let y=0
  for(const [a,b,c,d,l,r,n,f,h] of banks){
    if(x<=a||x>=c||z<=b||z>=d) continue
    y=Math.max(y,h*Math.min(1,(x-a)/(l-a),(c-x)/(c-r))*Math.min(1,(z-b)/(n-b),(d-z)/(d-f)))
  }
  return y
}

function park(b,site){
  const at=(u,v,h=0)=>[u,slab(site,u,v,b.at(u,v)+b.oY)-b.oY+h,v]
  const n=64,circle=(i,r)=>[U+Math.cos(i*TAU/n)*r,V+Math.sin(i*TAU/n)*r]
  const disk=(i,r)=>at(...circle(i,r),bowl(r))
  const rings=[0,.8,1.6,2,2.4,2.77,3.04,3.29,3.51,3.73,3.94,4.102,R,R+.096,R+.23]
  const paint=[0x61d4d3,0xf9bd53,0xf68579,0x998de2,0x4a81b4]
  for(let i=0;i<n;i++){
    b.tri(disk(i,0),disk(i+1,.8),disk(i,.8),0xa7b8ac,S.stone)
    for(let j=2;j<rings.length;j++){
      const lo=rings[j-1],hi=rings[j],lip=lo===R
      const color=lip?steel:j===8?paint[Math.floor(i/4)%paint.length]:j>8?0x899f94:0xa7b3a5
      b.face(disk(i,lo),disk(i+1,lo),disk(i+1,hi),disk(i,hi),color,lip?S.rust:S.stone)
    }
  }
  const pad=[...outline,...Array.from({length:n},(_,i)=>circle(i,R+.23)).flat()]
  const indices=earcut(pad,[outline.length/2])
  const p=i=>at(pad[i*2],pad[i*2+1])
  // Split long edges equally on adjoining triangles. Refine short edges
  // crossing a sharp change in crossfall, keeping the flat rim inexpensive.
  function split(a,c){
    for(const t of [.25,.5,.75]){
      const m=at(mix(a[0],c[0],t),mix(a[2],c[2],t))
      if(Math.abs(m[1]-mix(a[1],c[1],t))>.045) return true
    }
    return false
  }
  function fill(a,c,d){
    const len=(p,q)=>(p[0]-q[0])**2+(p[2]-q[2])**2
    let A=len(a,c),B=len(c,d),C=len(d,a)
    if(Math.max(A,B,C)<=1.8**2){
      if(!split(a,c)) A=0
      if(!split(c,d)) B=0
      if(!split(d,a)) C=0
    }
    if(B>A&&B>=C) return fill(c,d,a)
    if(C>A&&C>=B) return fill(d,a,c)
    if(A>0){
      const m=at((a[0]+c[0])/2,(a[2]+c[2])/2)
      fill(a,m,d)
      fill(m,c,d)
    }else b.tri(a,d,c,0xbfc6bf,S.stone)
  }
  for(let i=0;i<indices.length;i+=3) fill(p(indices[i]),p(indices[i+1]),p(indices[i+2]))
  for(const [i,[,,,,l,r,near,far]] of banks.entries()){
    const point=(x,v)=>at(x,v,bankRise(x,v)+.016)
    grid(b,parkGrids[i],at,0x96a499)
    b.beam(point(l,far),point(r,far),.066,.084,steel)
    b.beam(point(r,near),point(r,far),.078,.084,steel)
  }
  // Geometric artwork replaces the original lettering. Section the walls
  // into bays, each with its own downhill footing and granite coping.
  for(const [u,v,U,V,count] of [[0,.37,42.84,.37,10],[-14.97,26.24,.04,.173,7]]){
    const w=Math.hypot(U-u,V-v)/count,a=Math.atan2(V-v,U-u)
    for(let i=0;i<count;i++){
      const t=(i+.5)/count,x=mix(u,U,t),z=mix(v,V,t)
      b.in(x,at(x,z)[1],z,a,()=>{
        b.pier(0,0,w+.01,.33,3.5,0x556064,S.granite)
        b.box(0,3.51,0,w+.02,.18,.45,0x87847a)
        const edge=j=>[Math.cos(j*TAU/10)*(j%2?.54:1.55),1.85+Math.sin(j*TAU/10)*(j%2?.49:1.29),.18]
        for(let j=0;j<10;j++) b.tri([0,1.85,.18],edge(j),edge(j+1),paint[(i+j%3)%5],S.stucco)
      })
    }
  }
  for(const [x,z,d] of [[6.524,3.393,7.199],[17.736,1.399,5.305],[28.641,1.663,6.886],[26.788,10.027,14.585]]){
    const p=z=>at(x,z,bankRise(x,z)+.55)
    for(const v of [z,d]) b.beam(at(x,v),p(v),.068,.068,slate)
    b.beam(p(z),p(d),.085,.085,steel)
    b.block(x,(z+d)/2,.083,d-z)
  }
}

// Use the very same diagonal for contact on the four corners of each
// table. Multiplying the two ramp slopes would give a curved surface.
function gridHeight(grids,u,v,base){
  for(const {us,vs,rise} of grids){
    if(u<us[0]||u>us.at(-1)||v<vs[0]||v>vs.at(-1)) continue
    const i=us.findIndex((x,k)=>k&&x>=u),j=vs.findIndex((z,k)=>k&&z>=v)
    const a=us[i-1],c=us[i],z=vs[j-1],d=vs[j]
    const x=(u-a)/(c-a),y=(v-z)/(d-z)
    const h=(a,z)=>base(a,z)+rise(a,z)
    return h(a,z)*(1-Math.max(x,y))+h(c,d)*Math.min(x,y)+
      Math.abs(x-y)*(x>y?h(c,z):h(a,d))
  }
}
function grid(b,{us,vs,rise},at,color){
  const p=(u,v)=>at(u,v,rise(u,v))
  for(let i=1;i<us.length;i++) for(let j=1;j<vs.length;j++){
    const a=us[i-1],c=us[i],z=vs[j-1],d=vs[j]
    b.face(p(a,z),p(a,d),p(c,d),p(c,z),i%2?color:tint(color,.976),S.stone)
  }
}

function climbing(b){
  // Original asymmetric arch at the Rodovia. Split the ground contact at
  // the passage and keep the overhanging facets clear at head height.
  const random=rng(68291)
  const grip=[0xf1ad37,0x3784a8,0xaff18b,0xc84849,0x9d7bb0,0xeddfac]
  for(const s of both){
    const w=s>0?5.241:5.572
    const levels=[[1.49,w,-.37,2.22],[1.261,6.108,6.88,3.18],[2.108,7.448,12,3.49]]
    const corners=([a,c,y,d])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,k])=>{
      const x=i<0?(s>0?a:-c):(s>0?c:-a)
      return [x,y<0?b.at(x,k*d)+y:y-.27*(i===s),k*d]
    })
    const rows=levels.map(corners)
    b.block(s*(1.49+w)/2,0,w-1.49,4.44)
    for(let j=1;j<3;j++) for(let i=0;i<4;i++){
      const m=(i+1)%4,[p,q,r,t]=[rows[j-1][i],rows[j-1][m],rows[j][m],rows[j][i]]
      const tint=i%2?0x343b42:0x43484d
      b.tri(p,r,q,tint,S.stucco)
      b.tri(p,t,r,j===1&&s>0?0xac602c:slate,S.stucco)
      for(const [a,c] of [[p,r],[p,t],[t,r]]) b.beam(a,c,.105,.105,0xce7237)
      for(let k=0;k<15;k++){
        const along=.09+random()*.82,h=.09+random()*.82
        const xyz=p.map((v,l)=>h<along?mix(v,q[l],along)+h*(r[l]-q[l]):mix(v,t[l],h)+along*(r[l]-t[l]))
        b.box(...xyz,.16,.135,.17,grip[k%6])
      }
    }
  }
  b.box(0,9.42,0,4.28,5.16,6.35,slate,S.stucco)
  for(const s of both){
    b.beam([-2.12,12,3.19*s],[2.12,6.87,3.19*s],.14,.14,0xce7237)
    b.beam([-2.12,6.87,3.19*s],[2.12,12,3.19*s],.14,.14,0xce7237)
    b.beam([s*2,12,0],[s*7.52,11.72,0],.26,7.42,0xcdc8bc,S.stone)
  }
  b.box(0,12,0,4.29,.24,7.42,cement)
}

function samples(a,c,n){
  return Array.from({length:n+1},(_,i)=>mix(a,c,i/n))
}
function breaks(...knots){
  const ticks=[knots[0]]
  for(let i=1;i<knots.length;i++){
    const a=knots[i-1],c=knots[i]
    ticks.push(...samples(a,c,Math.ceil((c-a)/.68)).slice(1))
  }
  return ticks
}
const parkGrids=banks.map(([a,z,c,d,l,r,near,far])=>({
  us:breaks(a,l,r,c),vs:breaks(z,near,far,d),rise:(x,v)=>bankRise(x,v)+.016
}))
const skateGrids=[{
  us:samples(-9.513,11.121,72),vs:samples(-9.578,7.934,62),
  rise:(u,v)=>bowlHeight(u,v)*Math.min(1,u+9.513,11.121-u,v+9.578,7.934-v)
}]
for(const ramp of rodoviaRamps){
  const {u,v,W,D,top}=ramp
  skateGrids.push({us:breaks(u-W/2,u-top/2,u+top/2,u+W/2),
    vs:breaks(v-D/2,v-D/2+.591,v+D/2-.591,v+D/2),rise:(x,z)=>rampHeight(ramp,x,z)})
}
function skate(b){
  const at=(u,v,h)=>[u,b.at(u,v)+.075+h,v]
  for(const [i,shape] of skateGrids.entries()) grid(b,shape,at,i?0xb58668:0xa97056)
  for(const {u,v,D,top,h} of rodoviaRamps){
    for(const x of [u-top/2,u+top/2])
      b.beam(at(x,v-D/2+.591,h),at(x,v+D/2-.591,h),.072,.09,steel)
  }
  for(const [x,z,w] of [[5.47,30.398,7.98],[-2.65,19.22,5.28],[7.63,10.721,7.816]]){
    const p=u=>[u,b.at(u,z)+.561,z]
    for(const s of both){
      const u=x+w*.401*s
      b.beam([u,b.at(u,z)-.1,z],p(u),.082,.096,slate)
    }
    b.beam(p(x-w/2),p(x+w/2),.097,.105,steel)
    b.block(x,z,w,.105)
  }
}

// Only the edge structures belong to this mesh. The bridge importer already
// owns the cycleway slab, its mitres, the two landings and all walking heights.
function bridge(b,site){
  const [[,start],[length,end]]=site.profile
  const p=(x,z,h=0)=>[x,mix(start,end,z/length)+h-b.oY,z]
  for(const s of both){
    const x=1.073*s
    for(const y of [.36,.76,1.14]) b.beam(p(x,0,y),p(x,length,y),.072,.083,steel)
    b.beam(p(x,0,-.09),p(x,length,-.09),.24,.19,slate)
    for(let i=0;i<=12;i++){
      const z=length*i/12
      b.beam(p(x,z,-.19),p(x,z,1.17),.085,.085,slate)
      b.box(...p(x,z,.048),.17,.102,.22,steel,S.rust)
      if(i<12) b.beam(p(x,z,i%2?1.12:.17),p(x,z+length/12,i%2?.17:1.12),.046,.046,steel)
    }
    b.block(x,length/2,.12,length)
  }
  for(const z of [.22,length-.22]) b.pier(0,z,2.4,.48,p(0,z,-.055)[1],cement,S.granite,false)
}

// The underground link is outside the playable surface network. Recess
// a dark end wall behind the original dark concrete frame, with an open
// approach up to it. Leave the footpath behind and parallel street clear.
function portal(b){
  const ceiling=4.62,end=4.15
  for(const s of both){
    const x=s*2.59
    b.pier(x,2,.34,4.55,ceiling,0x596168)
    b.box(x,2.24,0,.42,4.93,.64,slate)
    for(let i=0;i<6;i++){
      const v=-1.24-i*1.89
      const top=mix(3.88,.56,i/5)
      b.pier(x,v,.32,1.91,top,0x989992)
      b.box(x,top,v,.45,.21,1.92,0xbfbdb2)
    }
    for(let i=0;i<4;i++){
      const v=.51+i*.98
      b.box(s*2.36,2.22,v,.135,4.57,.087,steel,S.rust)
      b.box(s*1.59,ceiling-.19,v,.22,.11,.73,0xffe6bc,S.glass)
    }
  }
  b.box(0,ceiling+.24,1.94,5.58,.71,4.65,0x808686)
  b.box(0,ceiling+.24,-.26,5.73,1.02,.52,slate)
  b.pier(0,end,5.1,.22,ceiling,0x18202a,S.stone)
  // Inferred retaining face on the pavement side. Keep the dark recess
  // inside and tuck the backing under the existing roof overhang.
  b.pier(0,end+.17,5.22,.15,ceiling,0xb7b2a5,S.ashlar)
  for(const s of both) b.pier(s*2.56,end+.2,.38,.21,ceiling,0x989992)
  for(const s of both) b.beam([s*2.35,.93,.12],[s*2.35,1.33,end],.09,.075,white)
}
