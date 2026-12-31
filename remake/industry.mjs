// Inferred exteriors from src/landmarks/{factories,ferreiros}.js. The industrial
// estate includes the separate FEHST hall between Aptiv and the Bosch works.
import earcut from 'earcut'
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {inside} from '../src/core/math.js'
import {frontage,curtain,roofServices,slidingDoors} from '../src/scenery/modernkit.js'
import {industrialPoint,industrialAngle} from '../src/scenery/factoryParking.js'
import {platforms} from '../src/world/sites/rail.js'
import {clip,step} from './dist/terrain.js'
import {finishPlain,landmarkMesh} from './masonry.mjs'

const steel=0xa9b0b4,black=0x222a31,glass=0x233d4a,blue=0x536d7a,white=0xeeeef0
const sides=[-1,1]

function block(b,blocks,x,z,w,d){
  const ring=[]
  for(const [a,c] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const [X,,Z]=b.xyz(x+a*w/2,0,z+c*d/2)
    ring.push(X,Z)
  }
  blocks.push({rings:[ring]})
}

function local(b,floor,u,d=0){
  const [x,y,z]=b.xyz(u,0,d)
  return floor(x,z)-y
}

// Keep the level lintel, but extend each threshold down through the entire
// crossfall, including the outer edge of the automatic door track.
function entrance(b,blocks,floor,x,width,height,depth=.18){
  const levels=[]
  for(let i=0;i<=12;i++) for(const z of [0,depth+.5])
    levels.push(local(b,floor,x+(i/12-.5)*(width+.2),z))
  const low=Math.min(...levels)-.22,y=Math.max(...levels)+.025
  finishPlain(b,S.stone,()=>b.box(x,(low+y)/2,depth+.19,width+.1,y-low,.6,0xa9a8a2,S.stone))
  slidingDoors(b,x,y,depth,width,height,black,false)
  block(b,blocks,x,(depth+.49)/2,width+.18,depth+.49)
  return y
}

function aptiv(b,blocks,floor,L,H,i){
  const end=i===3,n=Math.round(L/2.884),w=L/n
  const heads=[]
  b.box(0,H-.764,.071,L,1.428,.264,0x939999)
  b.box(0,H-5.17,.064,L,.224,.269,0xd7d8d6)
  for(let k=.2;k<L;k+=.413) b.panel(k-L/2,H-.74,.211,.054,1.287,0x687278)
  for(let j=0;j<n;j++){
    const x=(j+.5-n/2)*w,d=(end?j+.5:n-j-.5)*w,y=local(b,floor,x)
    if(d>6.04&&(end||Math.abs(x+6.641)>5.281)){
      b.box(x,H-3.314,.048,1.923,2.214,.118,0x92979a)
      b.panel(x,H-3.25,.12,1.64,1.974,0x45535b,S.glass)
      b.panel(x,H-2.471,.132,1.631,.208,j%5===1?0x7e898c:0xc2c5bd)
      b.box(x,H-3.65,.134,1.617,.072,.054,steel)
      b.box(x,H-4.374,.094,1.925,.087,.221,steel)
    }
    if(d<3.19){
      // Include the projecting motor housing above the sliding leaves.
      heads[j]=entrance(b,blocks,floor,x,w-.22,3.376,.103)+3.376+.053+.241/2
    }else if(d<6.116||end&&j===4){
      curtain(b,x,y+.099,.08,w,3.42,2,1,black,glass)
      heads[j]=y+.099+3.42
    }else if(j%7!==3){
      curtain(b,x,y+1.15,.08,w-.883,1.825,2,1,steel,glass)
      b.box(x,y+1.13,.089,w-.74,.09,.22,steel)
      heads[j]=y+1.15+1.825
    }else{
      b.panel(x,y+1.303,.035,1.19,2.628,0x505c60)
      b.panel(x,y+1.751,.054,.913,1.032,black,S.glass)
      heads[j]=y+1.303+2.628/2
    }
  }
  // Step the outer bays on the uphill return, keeping the cantilever
  // above the doors clear of the second-storey windows.
  for(const [offset,count] of end?[[0,6]]:[[0,6],[6,9]]){
    const span=count*w,x=(end?-1:1)*((L-span)/2-offset*w)
    const high=Math.max(...Array.from({length:count+1},(_,k)=>local(b,floor,x+k*w-span/2)))
    const first=end?offset:n-offset-count
    const top=Math.max(...heads.slice(first,first+count).map(h=>h+.36),
      high+3.12,offset?high+3.48:local(b,floor,(end?-1:1)*(L-w)/2)+3.99)
    finishPlain(b,S.stone,()=>b.box(x,top,1.35,span,.17,2.76,0xbbc5c6,S.stone))
    b.box(x,top,2.74,span,.237,.094,blue)
    for(let j=0;j<count;j++){
      const u=x+(j+.5)*w-span/2
      const anchor=Math.max(top-.75,heads[first+j]+.12)
      b.beam([u,anchor,-.015],[u,top-.072,2.46],.091,.081,steel)
    }
  }
  if(end) return
  for(let j=-14;j<=14;j++) b.box(-6.66+j*.337,H-3.422,.069,.069,3.282,.163,0xb7b9ba)
}

function reception(b,blocks,floor,L,H,i){
  const front=i===0,y=H-4.392
  curtain(b,0,y,.09,L-.342,2.322,Math.ceil(L/1.647),1,black,glass)
  b.box(0,y+.031,.122,L-.138,.115,.296,black)
  b.box(0,y+2.322,.12,L-.085,.137,.251,steel)
  for(let k=.2;k<L;k+=.398) b.panel(k-L/2,H-1.049,.021,.036,1.824,0xc3c7c7)
  for(let j=0;j<L-3.148;j+=3.208) if((j*7|0)%5<2)
    for(let k=0;k<10;k++) b.box(j+1.604-L/2,y+.185+k*.216,.18,3.047,.098,.114,0x60696e)
  const x=front?L/2-19.471:0
  curtain(b,x,local(b,floor,x)+.331,.081,front?38.722:L-.318,3.071,front?23:14,1,black,glass)
  if(!front) return
  const u=L/2-15.282,low=entrance(b,blocks,floor,u,5.633,3.39,.235)
  b.box(u,low+3.823,1.49,18.462,.32,3.082,blue)
  b.box(u,low+3.94,3.032,18.53,.083,.086,steel)
  for(let j=-3;j<=3;j++) b.box(u+j*2.88,low+3.65,1.57,.087,.13,2.84,black)
  for(let j=0;j<6;j++){
    const U=-L/2+4.068+7.61*j,base=local(b,floor,U)
    curtain(b,U,base+1.744,.04,6.984,1.474,4,1,black,glass)
    b.box(U,base+3.207,.134,7.211,.119,.486,steel)
  }
}

function service(b,blocks,floor,L,H,i,store){
  if(L<4) return
  const n=Math.max(1,Math.floor(L/9.937)),w=L/n
  for(let k=0;k<n;k++){
    const u=(k+.5-n/2)*w,base=local(b,floor,u-w/2)-.35
    b.box(u-w/2,(H+base)/2,.038,.135,H-base,.181,steel)
    b.panel(u,H-1.446,.042,w-.67,.814,glass,S.glass)
    const dock=store&&(i===2||i===3)
    if(w<5.9||!dock&&(k+i)%4!==2) continue
    const y=local(b,floor,u)
    if(y+4.8>H-2) continue
    b.box(u,y+1.91,.053,5.299,4.91,.253,black)
    b.panel(u,y+2.171,.194,4.643,4.025,0xb7babe)
    for(let j=0;j<10;j++) b.panel(u,y+.317+j*.379,.21,4.683,.045,0x758087)
    for(let j=-1;j<2;j++) b.panel(u+j*1.38,y+2.569,.234,1.083,.372,glass,S.glass)
    b.box(u,y+4.498,.539,5.824,.164,1.346,blue)
    block(b,blocks,u,.114,5.299,.24)
    if(dock) for(const s of sides){
      const x=u+s*2.347
      b.box(x,local(b,floor,x,.29)+.38,.29,.327,1.1,.429,0xd7b039)
      block(b,blocks,x,.29,.327,.429)
    }
  }
}

function facade(b,blocks,floor,role,L,H,i){
  if(role==='aptiv'&&(i===0||i===3)) return aptiv(b,blocks,floor,L,H,i)
  if(role==='reception'&&(i===0||i===3)) return reception(b,blocks,floor,L,H,i)
  if(role==='design'){
    for(let j=.6;j<L;j+=1.19) b.panel(j-L/2,H*.529,.028,.027,H-.58,0x36393d)
    if(i===4||i===0){
      const s=i===4?1:-1,x=s*(L/2-6.137),u=-s*(L/2-10.882)
      b.box(x,H-2.799,.082,5.734,4.23,.181,0x383c3e)
      for(let k=0;k<8;k++) b.box(x,H-4.524+k*.501,.193,5.582,.052,.109,black)
      curtain(b,u,local(b,floor,u)+.15,.036,17.712,3.363,11,1,black,0x41494b)
      const y=entrance(b,blocks,floor,u+s*5.228,3.95,3.286)
      b.box(u,y+3.606,.544,18.273,.156,1.206,0x5e5f61)
    }else curtain(b,0,local(b,floor,0)+1.4,.07,L-.7,2.175,Math.ceil(L/2.4),1)
  }else if(role==='research'&&L>22){
    for(let k=1;k<L;k+=2.431) b.panel(-L/2+k,H*.52,.015,.029,H-.544,0xb3bcbe)
    for(let j=0;j<3;j++){
      const y=H-14.477+4.552*j
      curtain(b,0,y,.095,L-.294,2.537,Math.ceil(L/1.761),1,black,glass)
      b.box(0,y+2.521,.133,L,.183,.431,black)
      if(j===1) for(let k=0;k<8;k++) b.box(0,y+.158+k*.301,.208,L-.776,.096,.104,0x25292e)
    }
    if(i===0){
      const y=entrance(b,blocks,floor,3.352,6.061,3.828,.312)+4.244
      b.box(3.352,y,1.941,11.336,.29,3.898,white)
      for(const s of sides){
        const x=3.352+s*5.489,low=local(b,floor,x,3.586)-.27
        b.box(x,(y+low)/2,3.586,.139,y-low,.177,steel)
        block(b,blocks,x,3.586,.139,.177)
      }
    }
  }else if(role==='works'&&i===3||role==='fehst'&&i===10){
    const works=role==='works'
    curtain(b,0,H-5.55,.09,L-.304,2.289,works?29:21,1,black,glass)
    const y=entrance(b,blocks,floor,9.611,4.692,3.216)
    b.box(9.611,y+3.879,1.219,9.324,.243,2.584,blue)
    for(const x of works?[-16.3,-8.15,0]:[-35,23.71,33.78]){
      const low=local(b,floor,x)
      if(works) curtain(b,x,low+1.15,.06,7.161,1.934,4,1)
      else{
        b.box(x,low+1.95,.054,5.538,4.33,.211,0x788897)
        for(let j=0;j<16;j++) b.panel(x,low+.171+j*.241,.175,5.352,.04,0x495864)
      }
    }
  }else service(b,blocks,floor,L,H,i,role==='store')
}

// Original arrays in the estate's shared frame, with individual banks
// trimmed back wherever the surveyed roof has a notch or a chamfer.
const arrays=[
  [533483954,31.72,-9.6,55.132,103.654,15],
  [533483939,213.72,-74.636,49.459,73.317,9],
  [533483940,211.151,17.392,45.643,101.112,13],
  [1482157345,144.12,137.461,47.416,57.22,7],
  [533483960,211.532,146.412,72.614,91.534,10],
  [1482157358,433.31,346.7,51.561,232.621,22],
  [1482157358,391.18,343.83,31.31,182.662,18],
  [1482157358,357.26,237.42,61.161,46.733,5]
]
function rooftop(b,{id,rings},y){
  const ring=rings[0],faces=earcut(ring),v=i=>[ring[2*i],y,ring[2*i+1]]
  for(let i=0;i<faces.length;i+=3) b.tri(v(faces[i]),v(faces[i+2]),v(faces[i+1]),0xc0c1ba,S.stone)
  for(const [host,u,v,width,depth,n] of arrays){
    if(host!==id) continue
    const [x,z]=industrialPoint(u,v)
    b.in(x,y,z,industrialAngle,()=>{
      const split=id===1482157358?1:2,w=width/split
      for(let j=0;j<n;j++) for(let k=0;k<split;k++){
        const d=(j+.5-n/2)*depth/n,left=k*w-width/2+.63,right=left+w-1.26
        let lo=left,hi=right
        const fits=t=>sides.every(s=>inside(...industrialPoint(u+t,v+d+s*2.15),rings))
        while(lo<hi&&!fits(lo)) lo+=1
        while(hi>lo&&!fits(hi)) hi-=1
        if(hi-lo<2) continue
        const mid=(lo+hi)/2
        b.box(mid,.096,d,hi-lo,.193,3.8,0x495969)
        const top=(x,z)=>[x,.368-z*.149,d+z*1.9]
        b.face(top(lo,-1),top(lo,1),top(hi,1),top(hi,-1),0x293d53,S.glass)
        for(const s of sides){
          const x=s<0?lo:hi
          b.face([x,.18,d-s*1.9],top(x,-s),top(x,s),[x,.18,d+s*1.9],blue)
        }
        const count=Math.ceil((hi-lo)/2.149)
        for(let l=1;l<count;l++){
          const a=lo+(hi-lo)*l/count
          b.face([a-.03,.531,d-1.9],[a-.03,.233,d+1.9],[a+.03,.233,d+1.9],[a+.03,.531,d-1.9],steel)
        }
        b.box(mid,.36,d-1.9,hi-lo,.36,.078,steel)
        b.box(mid,.221,d+1.9,hi-lo,.088,.097,steel)
      }
    })
  }
  const equipment={1482157362:[380.981,1],533483955:[328.77,-22.087],533483962:[328.77,104.116],533483942:[164.099,-1]}[id]
  if(equipment) for(let j=0;j<4;j++){
    const [x,z]=industrialPoint(equipment[0],equipment[1]+j*15.551)
    roofServices(b,x,y,z,industrialAngle,3)
    if(j<3) b.in(x,y,z,industrialAngle,()=>b.box(0,.237,7.919,1.721,.432,14.982,0xb3b6b4))
  }
}

function factory(b,blocks,site,source,floor){
  const {rings}=source,{role}=site
  blocks.push({rings})
  const color=role==='design'?0x515254:role==='fehst'?0xadb4b7:0xe9ebeb
  // Several centre samples are on elevated parts of the survey, up to 10 m
  // above the perimeter. Use the median wall grade for the nominal height,
  // retaining clearance for the highest loading doors and clerestories.
  const levels=[]
  frontage(b,rings,0,L=>{
    for(let i=0,n=Math.ceil(L);i<n;i++) levels.push(local(b,floor,(i/n-.5)*L))
  })
  levels.sort((a,b)=>a-b)
  const y=levels[Math.floor(levels.length/2)],H=Math.max(site.height,levels.at(-1)+5.9-y),bottom=levels[0]-y-1
  frontage(b,rings,y,(L,i)=>{
    b.panel(0,(H+bottom)/2,0,L,H-bottom,color,S.stucco)
    const n=Math.ceil(L/2),p=j=>(j/n-.5)*L
    for(let k=0;k<n;k++){
      const x=p(k),u=p(k+1)
      b.face([x,bottom,.014],[u,bottom,.014],[u,local(b,floor,u)+.67,.014],
        [x,local(b,floor,x)+.67,.014],0x93999a,S.stone)
    }
    b.box(0,H-.042,.009,L+.047,.206,.246,steel)
    facade(b,blocks,floor,role,L,H,i)
  })
  rooftop(b,{id:site.building,rings},y+H)
}

const axes=[(x,z)=>x,(x,z)=>z,(x,z)=>x-z]
const rise=.058

// Partition each ribbon at every edge of the terrain triangles. A long
// straight chord would either float above the bank or cut into the ballast.
function paving(b,floor,quad,color,tag){
  let parts=[quad]
  for(const axis of axes){
    const a=quad.map(p=>axis(...p)),end=Math.max(...a)
    for(let k=step*(1+Math.floor(Math.min(...a)/step));k<end;k+=step){
      parts=parts.flatMap(p=>{
        const d=p.map(q=>axis(...q)-k)
        if(Math.min(...d)>=0||Math.max(...d)<=0) return [p]
        return [clip(p,(x,z)=>axis(x,z)-k),clip(p,(x,z)=>k-axis(x,z))]
      })
    }
  }
  const point=([x,z])=>[x,floor(x,z)+rise,z]
  for(const poly of parts) for(let i=2;i<poly.length;i++){
    const a=point(poly[0]),c=point(poly[i-1]),d=point(poly[i])
    const cross=(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2])
    if(Math.abs(cross)>1e-7) b.tri(a,cross>0?c:d,cross>0?d:c,color,tag)
  }
}

function skirt(b,floor,a,c){
  const cuts=[0,1]
  for(const axis of axes){
    const u=axis(...a),v=axis(...c)
    for(let k=step*(1+Math.floor(Math.min(u,v)/step));k<Math.max(u,v);k+=step)
      cuts.push((k-u)/(v-u))
  }
  const pt=(t,h)=> {
    const x=a[0]+t*(c[0]-a[0]),z=a[1]+t*(c[1]-a[1])
    return [x,floor(x,z)+h,z]
  }
  cuts.sort((x,y)=>x-y)
  for(let i=1;i<cuts.length;i++){
    const p=cuts[i-1],q=cuts[i]
    if(q-p>.0001) b.face(pt(p,-.12),pt(q,-.12),pt(q,rise),pt(p,rise),0x9c9b95,S.stone)
  }
}

function edge(list){
  const path=[]
  let length=0
  for(let i=0;i<list.length;i+=2){
    if(i) length+=Math.hypot(list[i]-list[i-2],list[i+1]-list[i-1])
    path.push({x:list[i],z:list[i+1],length})
  }
  return t=>{
    const d=t*length
    let j=1
    while(j<path.length-1&&path[j].length<d) j++
    const a=path[j-1],c=path[j],f=(d-a.length)/(c.length-a.length)
    return [a.x+f*(c.x-a.x),a.z+f*(c.z-a.z)]
  }
}

function platform(b,blocks,site,floor){
  const first=site.platform===1,list=platforms[site.platform-1],split=first?28:30
  const out=edge(list.slice(0,split)),rail=edge(list.slice(split))
  const column=t=>{
    const [x,z]=rail(t),[X,Z]=out(1-t),w=Math.hypot(X-x,Z-z)
    return d=>d===null?[X,Z]:[x+d*(X-x)/w,z+d*(Z-z)/w]
  }
  // Each half streams with its own shelter. The remake keeps these as
  // flush platform finishes over the walkable grade, without a raised deck.
  const start=(site.half==='south')===first?0:24
  for(let i=start;i<start+24;i++){
    const a=column(i/48),c=column((i+1)/48)
    for(const [u,v,col] of [[0,.42,0xcac1b2],[.42,.728,0xe6a423],[.728,.837,white],[.837,null,0xe1d6c1]])
      paving(b,floor,[a(u),a(v),c(v),c(u)],col,v===null?S.slabs:S.stone)
    skirt(b,floor,a(0),c(0))
    skirt(b,floor,c(null),a(null))
    if(i===0) skirt(b,floor,a(null),a(0))
    if(i===47) skirt(b,floor,c(0),c(null))
    if(i%6===2){
      const [x,z]=a(1.48),[X,Z]=a(0),y=floor(x,z)
      if(Math.hypot(x-site.x,z-site.z)<8) continue
      b.in(x,y,z,Math.atan2(x-X,Z-z),()=>{
        b.cyl(0,2.78,0,.061,.099,5.91,blue,10)
        b.box(0,5.704,.286,.247,.168,.994,blue)
        b.box(0,5.612,.441,.241,.077,.636,white)
        block(b,blocks,0,0,.2,.2)
      })
    }
  }
}

function shelter(b,blocks,site,floor){
  platform(b,blocks,site,floor)
  b.in(site.x,0,site.z,site.angle,()=>{
    const posts=[-5.819,-2.974,0,2.974,5.819],level=(x,d)=>local(b,floor,x,d)+rise
    const top=Math.max(...posts.flatMap(x=>[-1.3,0,1.3].map(d=>level(x,d))))+3.1
    b.box(0,top+.087,0,12.37,.199,3.127,steel)
    b.box(0,top-.051,0,12.29,.116,3.174,blue)
    for(let j=-10;j<=10;j++) b.box(j*.568,top+.202,0,.062,.047,3.083,0xd9d3c3)
    for(const u of posts){
      const y=level(u,-1.059)
      b.box(u,(top+y)/2,-1.059,.137,top-y+.13,.128,blue)
      finishPlain(b,S.stone,()=>b.box(u,y+.065,-1.059,.277,.56,.34,0xb2b1ab,S.stone))
      b.beam([u,top-.53,-1.027],[u,top-.067,1.308],.126,.117,blue)
      b.box(u,top-.119,.083,.176,.117,2.74,steel)
      block(b,blocks,u,-1.059,.277,.34)
    }
    for(let i=0;i<4;i++){
      const x=(posts[i]+posts[i+1])/2,w=posts[i+1]-posts[i],y=level(x,-.66)
      const bottom=Math.max(level(posts[i],-1.09),level(posts[i+1],-1.09))+.3
      b.box(x,(bottom+top-.55)/2,-1.095,w-.11,top-.55-bottom,.044,0x7d969e,S.glass)
      b.box(x,bottom,-1.075,w-.09,.086,.091,steel)
      for(const d of [1.209,1.304]) b.box(x,y+d,-1.046,w-.1,.045,.014,0xdee2da)
      b.box(x,top-.109-.123/2,.61,1.847,.123,.23,0xf9f4d0)
      if(i===1){
        b.box(x,y+1.44,-.996,1.157,1.54,.086,blue)
        b.panel(x,y+1.44,-.942,1.041,1.454,white)
        for(let j=0;j<11;j++) b.panel(x,y+.859+.095*j,-.918,j%4===0?.97:.804,.024,j%4===0?0xc58533:0x688198)
      }else{
        for(const s of sides){
          const u=x+s*.857,base=level(u,-.661)-.22
          b.box(u,(base+y+.506)/2,-.661,.092,y+.506-base,.227,blue)
        }
        b.box(x,y+.444,-.66,2.45,.089,.129,black)
        for(let j=-2;j<=2;j++){
          b.box(x+.501*j,y+.506,-.664,.477,.076,.458,blue)
          b.box(x+.501*j,y+.744,-.892,.477,.413,.068,0x708796)
        }
        block(b,blocks,x,-.671,2.49,.47)
      }
    }
    block(b,blocks,0,-1.058,11.64,.237)
  })
}

export function industry(site,source,floor){
  const b=new Batch(),blocks=[]
  // The untagged parts of the original kit here are aluminium frames,
  // enamelled steel and flashings. Keep explicit glass and masonry tags.
  finishPlain(b,S.rust,()=>{
    if(site.id==='ferreiros') shelter(b,blocks,site,floor)
    else factory(b,blocks,site,source,floor)
  })
  return landmarkMesh(b,blocks)
}
