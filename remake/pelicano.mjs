// Inferred Largo do Pelicano and Adro. The Confraria describes paired
// half-spiral stairs and 34 risers between the gardens and the church.
// https://bomjesus.pt/bom-jesus/escadorio/
// https://bomjesus.pt/bom-jesus/largo-do-pelicano-e-cascata/
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {clamp,frame,rng,TAU,pointInRing} from '../src/core/math.js'
import {finishPlain,landmarkMesh} from './masonry.mjs'
import {clump,flowerHead} from './shrub.mjs'
import {sanctuaryChapel} from './sanctuaryChapel.mjs'
import {INCLINE,railLocal,railXY,stationFloor} from './elevador.mjs'
import {longuinhos} from './longuinhos.mjs'
import {capelaes} from './capelaes.mjs'
import {courtGardens} from './courtGardens.mjs'
import {solid,barrier,platform,straight,post,urn,wall,white,shadow,coping,granite} from './sanctuaryStone.mjs'

const sides=[-1,1],steps=34,turn=Math.PI/2,offset=7,radius=7,inner=5.1,outer=8.9,centre=29.3
const lip=centre-outer,edge=offset+outer,portico=53.255,threshold=52.895,entry=51.635
const upperWidth=31.8,southEdge=39.6,sideCentre=38.2,sideWidth=3.22,paving=0xe6d7be
const stop=INCLINE.length+2.5,high=stationFloor(...railXY(stop,4.12))
const platformEdge=4.12,foot=6.07,stairHalf=2.08,overlook=24.6
const runs=[[edge,19.5,11],[20.7,24.3,11],[25.5,29.4,12]]
// The upper station and garden lie on different bearings, 4.29 m apart
// vertically. Carry the upper path down a separate stair along the north
// edge of the platform rather than folding a sheet of paving over the cut.
const spur=35.6,half=1.27,head=39.57,toe=47.57,west=37.23,returnWall=33.98

function local(site,x,z){
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  return [(x-site.x)*c+(z-site.z)*s,(z-site.z)*c-(x-site.x)*s]
}
function sideHeight(a){
  let h=0
  for(const [start,end,n] of runs) h+=n*clamp((a-start)/(end-start),0,1)
  return h/steps
}

export function pelicanoFloor(site,x,z){
  const [u,v]=local(site,x,z),a=Math.abs(u)
  const {lower}=site.court,upper=site.court.upper+.024
  if(u<=-35&&pointInRing(u,v,site.court.lookout)) return upper
  if(u>=29.4&&u<=southEdge&&v>=centre&&v<=41.66) return upper
  if(v<0||v>60.4||a>west) return
  if(u< -24.6&&v>=centre){
    if(v<=head&&a>upperWidth||v<=41.66&&a>upperWidth&&a<=returnWall) return upper
    if(v>=head&&v<=toe&&Math.abs(a-spur)<=half+.18)
      return upper+(high-upper)*(v-head)/(toe-head)
    if(v>=toe&&v<=49.8&&a>=returnWall) return high
    if(v>41.66&&v<=50.4&&a<=returnWall){
      const {u:s,v:t}=railLocal(x,z)
      if(s>=INCLINE.length&&t<=platformEdge&&v<=49.8 || s>=INCLINE.length&&Math.abs(t)<=platformEdge) return high
    }
  }
  if(a>upperWidth) return
  if(u< -21&&v>44&&v<52){
    const p=railLocal(x,z)
    if(Math.abs(p.u-stop)<=stairHalf+.16&&p.v>=platformEdge&&p.v<=foot)
      return lower+(high-lower)*(foot-p.v)/(foot-platformEdge)
  }
  if(v>=41.66&&u<=-edge&&u>=-overlook) return lower
  if(v>portico) return
  if(v>entry) return a<3.12?lower-.42*clamp((v-entry)/(threshold-entry),0,1):undefined
  if(v>=centre){
    if(a<=edge) return lower
    if(Math.abs(v-sideCentre)<=sideWidth+.12) return lower+(upper-lower)*sideHeight(a)
    if(a>=29.4&&v<sideCentre+sideWidth+.25) return upper
    return
  }
  if(a<offset||v<=lip||a>edge) return upper
  const r=Math.hypot(a-offset,centre-v)
  return r<inner-.18||r>outer+.18?upper:lower+(upper-lower)*Math.atan2(centre-v,a-offset)/turn
}

// The left route is retained in the manifest. Build its counterpart on
// the same radius as the stone treads, sharing the two central landings.
export function gardenPath(site,s){
  const at=frame(site.x,site.z,site.angle)
  const points=[at(0,51.25),at(s*5.9,47.41),at(s*8.45,42),at(s*7.6,38),
    at(s*10,35.9),at(s*14,33.15)]
  for(let i=0;i<=7;i++){
    const t=i*turn/7
    points.push(at(s*(offset+radius*Math.cos(t)),centre-radius*Math.sin(t)))
  }
  points.push(at(s*2.4,22.3),at(0,17.7))
  return points
}

// Floor, nosings, parapets and collision all follow one polar coordinate
// system. Only the exposed risers, caps and returns are tessellated.
function curved(b,blocks,s,low,top){
  const high=top-low,delta=high/steps,d=turn/steps
  const p=(r,t,y)=>[s*(offset+r*Math.cos(t)),y,centre-r*Math.sin(t)]
  const q=(a,c,e,f,color,material=S.stone)=>{
    if(s>0) b.face(a,c,e,f,color,material)
    else b.face(f,e,c,a,color,material)
  }
  const plan=(r,t)=>{const [x,,z]=p(r,t,0);return [x,z]}
  const stone=rng(646)
  for(let i=0;i<steps;i++){
    const a=i*d,k=a+d,h=low+(i+1)*delta,color=tint(granite,.93+.113*stone())
    const band=(l,r,y,v,c,tag)=>q(p(inner,l,y),p(outer,l,y),p(outer,r,v),p(inner,r,v),c,tag)
    band(a,a,h-delta,h-.036,tint(color,.73))
    band(a,a-.0018,h-.036,h,coping)
    band(a-.0018,a+.008,h,h,coping,S.graniteFloor)
    band(a+.008,k,h,h,color,S.graniteFloor)
    // The wedge inside the curve meets the terrace. Close the other
    // side up to the square corner, so no high dirt pokes through a tread.
    const inset=p(inner,a,top),next=p(inner,k,top)
    const outside=p(outer,a,top),far=p(outer,k,top)
    const fill=(u,v,w)=>s>0?b.tri(u,v,w,paving,S.slabs):b.tri(w,v,u,paving,S.slabs)
    fill([s*offset,top,centre],inset,next)
    fill([s*edge,top,lip],far,outside)
  }
  for(const r of [inner,outer]){
    const path=[],rev=[]
    for(let i=0;i<=steps;i+=2){
      const a=i*d,y=low+i*delta
      path.push(plan(r-.18,a));rev.push(plan(r+.18,a))
      if(i<steps){
        const k=a+d*2,e=y+2*delta
        // Smooth rising coping above the inside of the flight. Its far
        // face meets the full-height retaining wall of the upper court.
        const parapet=(l,t,h,f,color,tag)=>{
          const lo=h===null?low-.19:y+h,hi=h===null?low-.19:e+h
          q(p(t,a,lo),p(t,k,hi),p(t,k,e+f),p(t,a,y+f),color,tag)
          q(p(l,k,hi),p(l,a,lo),p(l,a,y+f),p(l,k,e+f),color,tag)
          q(p(l,a,y+f),p(t,a,y+f),p(t,k,e+f),p(l,k,e+f),color,tag)
          if(h!==null) q(p(l,a,lo),p(l,k,hi),p(t,k,hi),p(t,a,lo),color,tag)
          if(!i) q(p(l,a,lo),p(t,a,lo),p(t,a,y+f),p(l,a,y+f),color,tag)
          if(i===steps-2) q(p(t,k,hi),p(l,k,hi),p(l,k,e+f),p(t,k,e+f),color,tag)
        }
        parapet(r-.162,r+.162,null,.668,white,S.stucco)
        parapet(r-.188,r+.188,.668,.741,shadow,S.stone)
        parapet(r-.24,r+.24,.741,.859,coping,S.stone)
        const h=top-.025,cr=r===outer?r+.17:r-.17
        // The tall inner return supports the high stone walkway and
        // continues as a parapet for visitors looking down on the stairs.
        const highWall=r===outer?1:-1
        const base=(t,v)=>p(cr,t,Math.min(v+.82,h))
        if(y+.82<h){
          const f=base(a,y),g=base(k,e)
          const u=p(cr,k,h),v=p(cr,a,h)
          if(highWall>0) q(g,f,v,u,wall,S.ashlar)
          else q(f,g,u,v,wall,S.ashlar)
        }
        if(y+.88<top){
          const x=cr+highWall*.11
          const slab=(lo,hi,w,col,tag)=>{
            const l=x-w/2,t=x+w/2
            q(p(t,a,lo),p(t,k,lo),p(t,k,hi),p(t,a,hi),col,tag)
            q(p(l,k,lo),p(l,a,lo),p(l,a,hi),p(l,k,hi),col,tag)
            q(p(l,a,hi),p(t,a,hi),p(t,k,hi),p(l,k,hi),col,tag)
            if(lo>top) q(p(l,a,lo),p(l,k,lo),p(t,k,lo),p(t,a,lo),col,tag)
            if(!i) q(p(l,a,lo),p(t,a,lo),p(t,a,hi),p(l,a,hi),col,tag)
            if(e+.88>=top) q(p(t,k,lo),p(l,k,lo),p(l,k,hi),p(t,k,hi),col,tag)
          }
          slab(top-.078,top+.73,.282,white,S.stucco)
          slab(top+.73,top+.861,.401,granite,S.stone)
        }
      }
    }
    solid(b,blocks,path.concat(rev.reverse()))
    for(const i of [0,12,24,34]){
      const [x,z]=plan(r,i*d),y=low+i*delta
      post(b,x,y-.02,z,.978)
      barrier(b,blocks,x,z,.59,.59)
    }
  }
}

function sideStairs(b,blocks,s,low,top){
  const h=(top-low)/steps
  b.in(0,0,sideCentre,s*Math.PI/2,()=>{
    let y=low
    for(const [a,d,n] of runs){
      if(a>edge){
        b.box(0,y-3.1,-a+.6,sideWidth*2,6.2,1.2,paving,S.slabs)
        for(const k of sides){
          b.box(k*(sideWidth+.167),y-2.4,-a+.6,.362,6.2,1.215,white,S.stucco)
          b.box(k*(sideWidth+.167),y+.776,-a+.6,.437,.152,1.215,granite,S.stone)
        }
      }
      straight(b,{z:-a,end:-d,y,top:y+n*h,width:sideWidth,count:n,skirt:6.48})
      y+=n*h
    }
    for(const k of sides) barrier(b,blocks,k*(sideWidth+.17),-(edge+29.4)/2,.387,29.4-edge)
  })
}

// A clipped box border with red centre, white ring and a chain of paired
// yellow scrolls. A thin green skirt is enough behind the flowers, avoiding
// a separate shrub and branch cluster for every bloom in the embroidery.
function parterre(b,blocks,x,y,z,small=false){
  const radius=small?2.135:5.68,segments=small?24:56
  const rand=rng(Math.round(z*275)+Math.floor(x))
  const polar=(r,a,h)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)]
  const ring=[]
  const color=small?0x416322:0x4a6923
  const border=(r,k,h)=>{
    for(let i=0;i<segments;i++){
      const a=i*TAU/segments,e=(i+1)*TAU/segments
      const pt=polar
      const c=tint(color,.896+rand()*.227)
      b.face(pt(r,a,-.024),pt(r,a,h),pt(r,e,h),pt(r,e,-.024),c,S.leaves)
      b.face(pt(r,a,h),pt(r-k,a,h+.052),pt(r-k,e,h+.052),pt(r,e,h),tint(c,1.22),S.leaves)
      b.face(pt(r-k,a,h+.052),pt(r-k,a,h-.19),pt(r-k,e,h-.19),pt(r-k,e,h+.052),c,S.leaves)
    }
  }
  for(let i=0;i<segments;i++){
    const [u,,v]=polar(radius,i*TAU/segments,0)
    ring.push([u,v])
  }
  solid(b,blocks,ring)
  const carpet=(r,h,c)=>{
    const start=b.tex.length
    b.cyl(x,y+h/2,z,r,r,h,c,segments)
    b.tex.fill(S.grass,start)
  }
  carpet(radius-.11,.168,0x749343)
  border(radius,.217,.289)
  if(!small){
    carpet(3.71,.416,0x53882c)
    border(3.806,.214,.48)
    carpet(2.799,.624,0xa32e2e)
    border(2.923,.18,.653)
    const n=15
    for(let i=0;i<n;i++) for(const s of sides){
      const sprig=[]
      for(let j=0;j<=12;j++){
        const a=j*.412-1.08,r=.742-j*.044
        const u=.51+r*Math.cos(a),d=4.602+r*Math.sin(a)
        const point=polar(d,TAU*(i+.5)/n+s*u/4.64,.282+.022*rand())
        sprig.push(point)
        flowerHead(b,point[0],point[1]+.119,point[2],.159,
          tint(0xffcf19,.89+rand()*.19),a+s)
      }
      finishPlain(b,S.leaves,()=>b.tube(sprig,.123,0x879739,5))
    }
    for(let i=0;i<104;i++){
      const a=i*TAU/104,r=3.294+.133*Math.sin(a*41)
      flowerHead(b,...polar(r,a,.544+rand()*.063),.226,0xfffcde,a-.61)
    }
    for(let i=0;i<154;i++){
      const a=i*2.39996,r=.686+Math.sqrt(i/154)*1.84
      flowerHead(b,...polar(r,a,.694+rand()*.081),.237,tint(0xee3340,.77+rand()*.37),a)
    }
    clump(b,x,y+.988,z,.89,.649,.89,0xe5cc35,19,10,5)
  }else{
    for(let i=0;i<41;i++){
      const a=i*TAU/41
      flowerHead(b,...polar(1.43+.088*rand(),a,.308),.254,i%10<4?0xdb3549:0xfff9d1,a)
    }
    b.cyl(x,y+.928,z,.081,.109,1.667,0x765030,9,S.door)
    clump(b,x,y+.466,z,.7,.395,.696,0x4b6a2f,43,9,5)
    clump(b,x,y+1.744,z,.814,.881,.814,0x416123,49,10,6)
  }
}

function obelisk(b,x,y,z){
  post(b,x,y,z,1.236,false)
  b.box(x,y+1.476,z,.693,.407,.693,wall,S.stone)
  b.box(x,y+1.738,z,.83,.117,.83,granite,S.stone)
  b.cyl(x,y+3.09,z,.106,.484,2.65,coping,4,S.stone,Math.PI/4)
  b.cyl(x,y+4.41,z,.026,.173,.322,granite,4,S.stone,Math.PI/4)
}

// Carved pelican bending towards three chicks in the nest. The crest,
// open pinions, long bill and scalloped shell read from the lower square.
function pelican(b,y){
  const stone=0xbcb2a2
  b.in(0,y,centre+.61,0,()=>{
    b.lathe(0,0,0,[[0,.818],[.144,.82],[.216,.654],[.37,.551],[.582,.766],[.68,.806]],granite,16,.784)
    b.ell(0,.878,-.131,.52,.65,.49,stone,12,7)
    for(const s of sides){
      b.tube([[s*.263,.822,0],[s*.616,1.373,-.113],[s*1.028,1.715,-.264],
        [s*1.617,1.979,-.425]],[.218,.277,.189,.048],stone,8,null,.736)
      for(let i=0;i<8;i++){
        const t=i/7,u=.521+.917*t
        b.tube([[s*u,1.25+.646*t,-.12],[s*(u+.241),1.177+.61*t,.035],
          [s*(u+.18+t*.246),.656+.673*t,.067]],[.143,.127,.013],i%2?stone:0xab9f90,6,null,.615)
      }
    }
    b.tube([[0,1.085,.087],[.185,1.51,.067],[.119,1.921,.207],[-.153,1.968,.386],[-.218,1.799,.494]],
      [.285,.214,.162,.178,.166],coping,9)
    b.ell(-.223,1.754,.51,.22,.196,.223,stone,9,6)
    b.tube([[-.215,1.728,.613],[-.19,1.589,.723],[.021,1.223,.495]],[.131,.129,.019],granite,7,null,.665)
    for(const s of sides) b.ell(-.217+s*.185,1.795,.592,.038,.038,.043,shadow,6,3)
    for(const x of [-.336,0,.336]){
      const h=x===0?.978:.865
      b.tube([[x,.493,.561],[x,h,.594],[x*.808,h+.174,.426]],[.163,.118,.053],granite,7)
      b.ell(x,h,.592,.152,.168,.132,stone,8,5)
    }
  })
}

function cascade(b,blocks,low,top){
  const rim=centre+.178
  b.box(0,(low+top)/2,rim,7.413,top-low+.073,1.121,0x8e887e,S.ashlar)
  b.box(0,top+.128,rim,7.763,.331,1.393,coping,S.stone)
  b.box(0,top-.137,rim,7.644,.211,1.273,shadow,S.stone)
  for(const s of sides){
    const u=s*3.512
    b.box(u,(low+top)/2,rim+.334,.79,top-low,1.041,granite,S.granite)
    b.box(u,top-.235,rim+.398,1.048,.292,1.101,coping,S.stone)
    b.box(u,low+.472,rim+.398,1.044,1.046,1.169,wall,S.ashlar)
    obelisk(b,u,top+.29,rim+.293)
    for(let i=0;i<3;i++){
      const x=s*(2.71-.561*i),z=rim+.69+i*.022
      b.ell(x,low+1.794+i*.447,z,.59,1.691,.468,0x878376,9,6)
      b.ell(x,low+.931+i*.4,z+.279,.697,.932,.541,granite,8,5)
    }
  }
  b.ell(0,low+2.67,rim+.589,1.986,2.293,.543,shadow,16,8)
  for(let i=0;i<15;i++){
    const a=TAU*i/15
    b.ell(2.097*Math.sin(a),low+2.526+2.207*Math.cos(a),rim+.815,.448,.392,.412,
      tint(wall,.832+(i%3)*.113),8,4)
  }
  pelican(b,top+.272)
  const basin=(z,y,r,h)=>{
    // Open oval rim and recessed water, never a disc painted on the floor.
    const n=32,point=(i,a,v)=>[a*Math.cos(i*TAU/n),y+v,z+.538*a*Math.sin(i*TAU/n)]
    const ring=[]
    for(let i=0;i<n;i++){
      const a=point(i,r,h),d=point(i+1,r,h),c=point(i,r-.167,h),e=point(i+1,r-.167,h)
      b.face(point(i,r*.848,0),a,d,point(i+1,r*.848,0),granite,S.stone)
      b.face(a,c,e,d,coping,S.stone)
      const k=point(i,r-.167,h-.089),l=point(i+1,r-.167,h-.089)
      b.face(c,k,l,e,wall,S.stone)
      b.tri([0,k[1],z],l,k,[0x98d2cc,0x589795,0x589795],S.water)
      ring.push([a[0],a[2]])
    }
    return ring
  }
  const bowl=rim+1.526
  solid(b,blocks,basin(bowl,low,3.8,.644))
  for(let i=0;i<3;i++){
    const z=bowl-.174*i,y=low+1.173+1.057*i,r=1.863-.295*i
    b.lathe(0,y-.633,z,[[0,.579],[.513,.494],[.706,.891]],shadow,13,.629)
    basin(z,y,r,.411)
    for(let k=0;k<5;k++){
      const a=(k-2)*.379
      const x=(r-.138)*Math.sin(a),front=z+.538*(r-.138)*Math.cos(a)
      const fall=i===0?low+.536:y-1.057+.305
      finishPlain(b,S.water,()=>b.tube([[x,y+.312,front],[x,y+.445,front+.13],[x,y+.408,front+.192],
        [x,y+.175,front+.231],[x,fall,front+.267]],[.021,.038,.033,.031,.023],0x96d5d4,5))
    }
  }
  finishPlain(b,S.water,()=>b.tube([[0,low+4.921,rim+.465],[0,low+4.865,rim+1.017],
    [0,low+4.52,rim+1.235],[0,low+3.537,rim+1.483]],[.059,.063,.071,.047],0x8bc4c8,6))
}

function rail(b,blocks,x,z,u,v,y,wallHeight=.791){
  const w=Math.hypot(u-x,v-z)
  b.in((x+u)/2,y,(z+v)/2,Math.atan2(v-z,u-x),()=>finishPlain(b,S.stone,()=>{
    b.box(0,wallHeight/2-.117,0,w+.022,wallHeight+.235,.322,white,S.stucco)
    b.box(0,.111,0,w+.04,.222,.385,wall,S.granite)
    b.box(0,wallHeight+.056,0,w+.081,.129,.421,coping,S.stone)
    barrier(b,blocks,0,0,w,.366)
  }))
}

function sideGarden(b,blocks,s,low,top){
  // The cut bank beside the lateral flight carries a formal grass panel.
  const a=edge+.17,d=29.4,left=centre+.11,right=sideCentre-sideWidth-.29
  const p=(u,v,h=0)=>[s*u,low+(top-low)*sideHeight(u)+h,v]
  const quad=(i,j,k,l,col,tag)=>s>0?b.face(i,j,k,l,col,tag):b.face(l,k,j,i,col,tag)
  const points=[a,19.5,20.7,24.3,25.5,d]
  for(let i=1;i<points.length;i++){
    const u=points[i-1],v=points[i]
    quad(p(u,right),p(v,right),p(v,left),p(u,left),0x92ac54,S.grass)
    quad(p(u,left),p(v,left),[s*v,top,left],[s*u,top,left],white,S.stucco)
    for(const z of [left+.186,right-.186])
      b.beam(p(u,z,.09),p(v,z,.09),.196,.244,coping,S.stone)
  }
  barrier(b,blocks,s*(a+d)*.5,(left+right)*.5,d-a,right-left+.116)
  for(const z of [left+1.38,right-1.38]) for(let i=0;i<26;i++){
    const u=a+1.26+i*.436
    const [x,y,v]=p(u,z+.503*Math.sin(i*.48),.17)
    flowerHead(b,x,y,v,.29,i%7?0xf9d03e:0xe94339,i*.051)
  }
  rail(b,blocks,s*edge,centre,s*29.31,centre,top)
  post(b,s*19.4,top,centre,1.08)
  // Keep the paving on top. The exposed vertical return is dressed stone
  // that continues around the landing and carries the final coping.
  const end=s>0?southEdge:returnWall
  const l=s<0?-end:29.4,r=s<0?-29.4:end
  platform(b,[[l,centre],[r,centre],[r,41.66],[l,41.66]],top,low-2.6,paving,S.slabs)
  b.box(s*(29.4+end)/2,top-.199,41.688,end-29.4,.396,.193,wall,S.ashlar)
  rail(b,blocks,s*29.4,41.59,s*end,41.59,top,.69)
  for(const a of [29.47,end-.12]){
    b.box(s*a,top-3.2,41.705,.486,6.42,.372,granite,S.stone)
    b.box(s*a,top-.212,41.74,.599,.314,.392,coping,S.stone)
    post(b,s*a,top,41.58,.891)
  }
  // The two flanks of the lower court have clipped, layered topiary.
  for(const x of [19.42,24.3,28.27]){
    const z=24.939,h=1.09
    b.cyl(s*x,top+h,z,.097,.167,h*2,0x6d5037,10,S.door)
    for(let i=0;i<2;i++){
      const r=1.28-.37*i
      const k=b.tex.length
      b.cyl(s*x,top+1.85+1.002*i,z,r*.969,r,.841,0x405829+i*0x102100,14)
      b.tex.fill(S.leaves,k)
    }
    barrier(b,blocks,s*x,z,.432,.432)
  }
}

function stationLink(b,blocks,site,top){
  const lower=high-2.13
  platform(b,[[-west,centre],[-returnWall,centre],[-returnWall,head],[-west,head]],top,lower,paving,S.slabs)
  const [x0,z0]=local(site,...railXY(INCLINE.length,-platformEdge))
  const [x1,z1]=local(site,...railXY(INCLINE.length+5,-platformEdge))
  const [x2,z2]=local(site,...railXY(INCLINE.length+5,platformEdge))
  // Join three trapezoids edge to edge, with no overlapping top faces.
  platform(b,[[-returnWall,41.66],[x2,41.66],[x2,z2],[x1,z1],[-returnWall,z1]],high,lower,paving,S.slabs)
  platform(b,[[-returnWall,z1],[x1,z1],[x0,z0],[-returnWall,49.8]],high,lower,paving,S.slabs)
  platform(b,[[-west,toe],[-returnWall,toe],[-returnWall,49.8],[-west,49.8]],high,lower,paving,S.slabs)
  b.in(-spur,0,0,0,()=>{
    straight(b,{z:toe,end:head,y:high,top,width:half,count:26,skirt:6})
    for(const s of sides){
      const x=s*(half+.169)
      barrier(b,blocks,x,(head+toe)/2,.379,toe-head)
      post(b,x,top,head,.841)
      post(b,x,high,toe,.757)
      barrier(b,blocks,x,head,.544,.544)
      barrier(b,blocks,x,toe,.49,.49)
    }
  })
  rail(b,blocks,-west+.15,toe,-west+.15,49.64,high)
  rail(b,blocks,-west+.15,49.64,x0,49.64,high)
  rail(b,blocks,x2,41.83,x2,z2,high,.728)
  // Small planting beds break up the long station-facing granite return.
  for(const x of [-32.95,-29.97,-26.64]){
    const z=42.756
    b.box(x,high+.224,z,1.305,.448,1.197,wall,S.ashlar)
    b.moulding(x,high+.442,z,1.421,.158,1.316,coping,.036,S.granite)
    b.box(x,high+.528,z,1.212,.028,1.109,0x826b4b,S.earth)
    clump(b,x,high+1.116,z,.725,.833,.703,0x465929,Math.round(-x*39),10,6)
    barrier(b,blocks,x,z,1.423,1.318)
  }
}

function terrace(b,blocks,low){
  // The horseback figure has a separate overlook rather than standing
  // among the stairs. Allow a full circuit around the oval plinth.
  const pts=[[-overlook,41.66],[-edge,41.66],[-edge,60.4],[-overlook,60.4]]
  platform(b,pts,low,203,paving,S.slabs)
  const x=.21-overlook
  for(const [a,c,d,e] of [[x,41.86,x,45.46],[x,50.09,x,60.19],[x,60.19,-16.1,60.19],
    [-16.1,60.19,-16.1,53.01],[x,41.86,-16.1,41.86]]){
    rail(b,blocks,a,c,d,e,low,.628)
  }
  for(const x of [-24.24,-16.25]) post(b,x,low,60.09,1.164)
  // The overlook faces towards the city. Two hedges frame its entrance.
  for(const v of [45.42,50.57]){
    const u=-20.42
    b.cyl(u,low+.237,v,.683,.434,.483,granite,12,S.granite)
    clump(b,u,low+1.431,v,.826,1.145,.83,0x506323,Math.round(v*10),10,6)
    barrier(b,blocks,u,v,1.3,1.3)
  }
}

export function pelicano(site){
  const b=new Batch(),blocks=[],low=site.court.lower,top=site.court.upper+.024
  const at=frame(site.x,site.z,site.angle)
  b.in(site.x,0,site.z,site.angle,()=>{
    // Cover the last turn and three central steps between the obelisks.
    const delta=portico-threshold
    b.box(0,low-.42-1.65,threshold+delta/2,6.24,3.3,delta,granite,S.graniteFloor)
    straight(b,{z:threshold,end:entry,y:low-.42,top:low,width:3.12,count:3,rail:false})
    b.box(0,low-1.61,(entry+centre)/2,edge*2,3.22,entry-centre,paving,S.slabs)
    // The upper plate ends at the arc tangent. Its centre tongue and
    // flanking shoulders meet infill triangles traced with the same angles.
    b.box(0,top-.518,lip/2,2*upperWidth,1.036,lip,paving,S.slabs)
    platform(b,[[-offset,lip],[offset,lip],[offset,centre],[-offset,centre]],top,low-1.6,paving,S.slabs,white,S.stucco)
    for(const s of sides){
      b.box(s*(upperWidth+edge)/2,(low+top)/2-.8,(centre+lip)/2,
        upperWidth-edge,top-low+1.6,centre-lip,paving,S.slabs)
      curved(b,blocks,s,low,top)
      // Close the sides of the cascade between its central retaining
      // wall and the first risers at the foot of the quarter turns.
      b.box(s*(offset+inner/2),top-(top-low+.68)/2,centre-.122,inner,top-low+.68,.244,white,S.stucco)
      b.box(s*(offset+inner/2),top-.152,centre-.066,inner,.304,.334,granite,S.stone)
      rail(b,blocks,0,centre,s*(inner+offset-.16),centre,top)
      // The garden and the top of the cascade share a wall in plan.
      barrier(b,blocks,s*(offset+inner-.18)/2,centre+.057,offset+inner-.18,.48)
      for(const u of [6.45,10.87]) post(b,s*u,top,centre,1.139)
      sideStairs(b,blocks,s,low,top)
      sideGarden(b,blocks,s,low,top)
      // Urns and masonry define the boundary beside the opening onto
      // the zigzag stairs. Both halves of the central lane remain free.
      rail(b,blocks,s*3.13,entry-.212,s*edge,entry-.212,low,.735)
      rail(b,blocks,s*3.13,entry-.212,s*3.13,portico-.297,low-.28,.683)
      for(const u of [7.6,15.46]) post(b,s*u,low,entry-.212,1.095)
      obelisk(b,s*3.151,low,entry-.199)
      barrier(b,blocks,s*3.151,entry-.199,.821,.865)
      parterre(b,blocks,s*11.74,low,46.94,true)
    }
    rail(b,blocks,edge-.181,41.795,edge-.181,entry-.188,low,.913)
    parterre(b,blocks,0,low,41.11)
    terrace(b,blocks,low)
    courtGardens(b,blocks,low)
    stationLink(b,blocks,site,top)
    capelaes(b,blocks,site.court.lookout,top)
    finishPlain(b,S.stone,()=>cascade(b,blocks,low,top))
  })
  // The rail and the sanctuary have different bearings. The short flight
  // is square to the station and opens between the two terrace planters.
  b.in(INCLINE.x,0,INCLINE.z,INCLINE.a,()=>{
    b.in(stop,0,0,0,()=>{
      straight(b,{z:foot,end:platformEdge,y:low,top:high,width:stairHalf,count:5,skirt:1.75})
      b.box(0,low-.8,(platformEdge+foot)/2,2*stairHalf,1.6,foot-platformEdge,wall,S.ashlar)
      for(const s of sides) barrier(b,blocks,s*(stairHalf+.17),(platformEdge+foot)/2,.364,foot-platformEdge)
    })
  })
  // Tag the unassigned turned urns, finials and exposed soffits while
  // retaining the plain petals, which have their own small colour gradients.
  const [u,v]=site.court.rider,[a,d]=at(u,v)
  longuinhos(b,blocks,{x:a,z:d,angle:site.angle+.12,base:low})
  for(const [u,v] of site.court.centres){
    const [x,z]=at(u,v)
    sanctuaryChapel(b,blocks,{x,z,base:top,angle:site.angle+Math.sign(u)*1.23,radius:4.988})
  }
  return landmarkMesh(b,blocks,{stones:[granite,wall,coping,shadow]})
}
