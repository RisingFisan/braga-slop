// Inferred exterior of Santuário do Sameiro, adapted from the original
// landmarks/sanctuaries.js. The crossing and front towers share one terrace.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {classicLamp} from '../src/scenery/props.js'
import {balusters,belfry,both,cap,cross,dark,dome,finial,gilt,iron,light,
  orb,pediment,pillar,slate,stone} from '../src/scenery/architecture.js'
import {statue} from './sculpture.mjs'
import {fanlight} from './chapelDetails.mjs'
import {landmarkMesh,tiledHipRoof} from './masonry.mjs'

const tau=Math.PI*2,grey=0xa7a093,pearl=0xfff9f1,ash=0x938a7e,granite=0xbcb4a7
const brass=0xb98d4f,lead=0x837465,glass=[0x263944,0x354956,0x7d99a6,0x657f8e]
const extraStoneColors=[ash,grey,granite,pearl,0x9b9586,tint(ash,.96),
  ...[grey,ash].flatMap(c=>[tint(c,.7),tint(c,.8),tint(c,1.075),tint(c,1.09),
    tint(c,1.08),tint(c,.87),tint(tint(c,1.08),.87),tint(tint(c,.87),.87)])]

// The imported outline extends into the side paths. Use the actual bases
// in the current local frame for both the walk mesh and the map.
class SameiroBatch extends Batch {
  blocks=[]
  cyl(x,y,z,rt,rb,h,colour,...finish){
    // At the tips of the kit's small domes cos(π/2) leaves a microscopic
    // ring. Use the cone path so its triangles survive Float32 packing.
    const start=this.tex.length
    super.cyl(x,y,z,rt<1e-8?0:rt,rb,h,colour,...finish)
    if(colour===slate) this.tex.fill(S.roof,start)
  }
  box(x,y,z,w,h,d,colour,tag,repeat){
    // The original belfry's timber headstock sits between the iron straps.
    const start=this.tex.length
    super.box(x,y,z,w,h,d,colour,tag,repeat)
    if(colour===0x47372d) this.tex.fill(S.woodDeck,start)
  }
  footprint(points){
    const ring=[]
    for(const [u,v] of points){
      const [x,,z]=this.xyz(u,0,v)
      ring.push(x,z)
    }
    this.blocks.push({rings:[ring]})
  }
  base(x,z,w,d,top){
    this.footprint([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w/2,z+j*d/2]))
    this.box(x,(top-.4)/2,z,w,top+.4,d,grey,S.granite)
  }
  roundBase(r,n,angle,top){
    this.footprint(Array.from({length:n},(_,i)=>{
      const a=angle+i*tau/n
      return [r*Math.cos(a),r*Math.sin(a)]
    }))
    this.cyl(0,(top-.4)/2,0,r,r,top+.4,grey,n,S.granite,angle)
  }
}

function steps(b,w,landing,count){
  const d=landing+(count-1)*.36
  b.base(0,d/2,w+(count-1)*.44,d,.136)
  for(let i=1;i<count;i++){
    const depth=d-i*.36
    b.moulding(0,(i+.5)*.136,depth/2,w+(count-1-i)*.44,.136,depth,granite,.018,S.granite)
  }
}

function windowBay(b,x,y,z,w,h,arch=false,trim=.23){
  b.in(x,y,z,0,()=>{
    // The jambs of the drum windows reach back into the curved wall.
    const r=w/2,t=arch?h-r:h,depth=arch?.45:.31
    b.panel(0,t/2,0,w,t,glass,S.glass)
    for(const s of both) b.box(s*(r+trim/2),t/2,.014,trim,t,depth,grey,S.granite)
    if(arch){
      fanlight(b,t,.006,r)
      b.arc(0,t,.014,r,trim,depth,grey,18)
      b.box(0,h+trim*.45,.072,trim*1.1,trim*1.39,depth+.02,granite,S.stone)
    }else b.box(0,t+trim/2,.014,w+2*trim,trim,.31,grey,S.granite)
    for(const s of both) b.box(s*w/4,t/2,.05,.05,t,.069,lead)
    b.box(0,t/2,.073,.078,t,.095,lead)
    const rows=Math.max(3,Math.round(t/.85))
    for(let i=1;i<rows;i++) b.box(0,t*i/rows,.047,w,.05,.067,lead)
    b.moulding(0,-.116,.074,w+trim*3,.232,.49,granite,.032,S.stone)
  })
}

function door(b,y,z,w,h){
  b.in(0,y,z,0,()=>{
    b.panel(0,h/2,0,w,h,0x342119,S.door)
    for(const s of both){
      pillar(b,s*(w/2+.24),0,.1,.391,h+.144,ash)
      const x=s*w/4
      b.box(x,h/2,.03,w*.48,h-.054,.055,0x623924,S.door)
      for(let i=0;i<3;i++){
        const mid=(i+.5)*h/3
        b.box(x,mid,.076,w*.387,h*.271,.054,0x9d6943,S.door)
        b.box(x,mid,.107,w*.353,h*.245,.035,0x39211b,S.door)
        b.box(x,mid,.132,w*.308,h*.219,.047,0x6e402b,S.door)
      }
      b.ell(s*.143,1.3,.185,.075,.102,.056,gilt,8,5)
      b.arc(s*.143,1.211,.245,.076,.022,.03,brass,12,.093,0,tau)
    }
    b.box(0,h+.075,.012,w+.212,.17,.215,ash,S.granite)
    cap(b,0,h+.235,.047,w+1,.51,ash)
  })
}

function tower(b){
  const w=4.434,h=16.762
  b.base(0,0,w+.7,w+.7,1.08)
  b.box(0,h/2,0,w,h,w,stone,S.granite)
  for(const a of [0,Math.PI]) b.in(0,0,0,a,()=>{
    for(const side of both) pillar(b,side*(w/2-.389),.8,w/2+.085,.624,h-.82,ash)
  })
  cap(b,0,h*.49,0,w+.37,w+.37,ash)
  for(let i=0;i<4;i++) b.in(0,0,0,i*tau/4,()=>{
    if(i===2) return
    windowBay(b,0,h*.613,w/2+.038,w*.257,h*.26)
    if(i===0){
      b.base(0,w/2+.475,2.117,.585,.19)
      door(b,.19,w/2+.368,w*.331,3.346)
    }else windowBay(b,0,2.38,w/2+.038,1.028,3.477)
  })
  belfry(b,0,h,0,w-.17,ash,'lantern')
}

function clock(b){
  // Inferred, fixed hands in the pediment. Keep both tower windows.
  b.disc(0,0,0,.91,0xffefcf,36)
  b.arc(0,0,-.021,.91,.174,.262,granite,36,.91,0,tau)
  b.arc(0,0,.012,.858,.057,.091,brass,36,.858,0,tau)
  const point=(a,r)=>[Math.sin(a)*r,Math.cos(a)*r,.042]
  for(let i=0;i<12;i++){
    const a=i*tau/12
    b.beam(point(a,.66),point(a,.79),.045,.04,iron)
  }
  for(const [a,r] of [[-.96,.49],[1.047,.704]]) b.beam(point(a,0),point(a,r),.071,.058,iron)
  b.ell(0,0,.082,.084,.084,.042,gilt,8,4)
}

function nave(b){
  b.base(0,-9.407,20.126,18.878,.814)
  b.box(0,8,-9.407,19.534,16,18.878,pearl,S.stucco)
  tiledHipRoof(b,0,16.028,-9.416,19.775,18.99,2.974)
  for(const s of both){
    b.in(s*7.652,0,.303-4.434/2,0,()=>tower(b))
    b.in(s*9.79,0,-9.179,-s*Math.PI/2,()=>{
      for(const j of both){
        windowBay(b,j*2.79,5.93,.085,1.771,4.31)
        pediment(b,j*2.79,10.42,.165,2.521,.549,.366,ash)
        pillar(b,j*5.426,-.07,0,.71,16.073,ash)
      }
      b.base(0,.481,2.475,.762,.193)
      door(b,.193,.294,1.581,3.82)
      cap(b,0,15.914,0,14.09,.889,ash)
    })
  }
  b.box(0,8.317,-.441,10.889,18.156,1.936,pearl,S.stucco)
  steps(b,11.395,1.71,6)
  door(b,.816,.582,2.888,5.359)
  for(const s of both){
    pillar(b,s*4.821,.816,.512,.886,16.585,ash)
    pillar(b,s*2.298,6.97,.622,.377,6.238,grey)
    pillar(b,s*2.298,.816,1.206,.619,5.965,granite,true)
  }
  cap(b,0,6.854,1.024,5.572,1.393,grey)
  for(let i=-6;i<=6;i++) b.box(i*.405,6.697,1.58,.184,.174,.233,granite,S.stone)
  windowBay(b,0,7.373,.644,2.881,5.236,true,.472)
  pediment(b,0,13.213,.667,5.449,1.521,.783,grey)
  pediment(b,0,17.401,.062,11.524,3.456,2.098,ash)
  b.in(0,18.738,1.202,0,()=>clock(b))
  cross(b,0,20.72,.123,2.526)
}

function crossing(b){
  const radius=20.239,wall=radius*Math.cos(Math.PI/8)
  b.roundBase(20.54,8,Math.PI/8,.794)
  b.cyl(0,8.875,0,radius,radius,17.75,pearl,8,S.stucco,Math.PI/8)
  b.cyl(0,17.924,0,20.793,20.608,.77,dark,8,S.granite,Math.PI/8)
  b.cyl(0,18.425,0,20.972,20.773,.245,light,8,0,Math.PI/8)
  for(let i=0;i<8;i++) b.in(0,0,0,i*tau/8,()=>b.in(0,0,wall,0,()=>{
    if(i!==0){
      for(const s of both){
        // The nave covers the inner edge of the two adjoining bays.
        if(!((i===1&&s===1)||(i===7&&s===-1))){
          pillar(b,s*7.34,.72,.01,.738,17.06,grey)
          windowBay(b,s*5.787,5.36,.06,1.256,5.67)
        }
        windowBay(b,s*2.35,12.346,.06,1.58,3.69,true)
      }
      windowBay(b,0,6.432,.064,2.55,3.74)
      pediment(b,0,10.45,.144,3.3,.791,.366,grey)
    }
    if(i===4){
      steps(b,4.492,1.04,5)
      door(b,.68,.319,2.617,4.34)
      balusters(b,0,6.13,.862,4.912,.94,grey)
      b.box(0,6.014,.482,5.507,.29,1.485,ash,S.granite)
    }
    balusters(b,0,18.558,-.14,15.667,1.045,grey,.697)
    finial(b,7.73,19.584,-.117,1.236)
  }))
  b.cyl(0,20.041,0,12.82,12.945,5.55,0xf7ece1,32,S.stucco)
  for(let i=0;i<16;i++){
    b.in(0,0,0,i*tau/16,()=>pillar(b,0,18.375,12.821,.841,4.671,ash))
    b.in(0,0,0,(i+.5)*tau/16,()=>windowBay(b,0,19.067,12.925,1.532,3.38,true,.258))
  }
  for(let i=0;i<3;i++) b.cyl(0,22.932+i*.311,0,13.429+i*.283,13.284+i*.283,.337,i===1?dark:light,48)
}

function cupola(b){
  const radius=13.246,height=13.966,bands=16,segments=64
  const rib=[]
  // Share each ring across both adjoining bands. The worker recomputes
  // normals from the indices, so separate cylinders would leave stripes.
  for(let i=0;i<bands;i++){
    const a=i*Math.PI/(2*bands),r=radius*Math.cos(a),y=height*Math.sin(a),row=b.tex.length
    for(let j=0;j<segments;j++){
      const t=j*tau/segments,c=Math.cos(t),s=Math.sin(t)
      b.vert(r*c,y,r*s,c*Math.cos(a),Math.sin(a),s*Math.cos(a),pearl,0,0,S.stucco)
      if(i){
        const u=row+j,v=row+(j+1)%segments
        b.index.push(u-segments,u,v,u-segments,v,v-segments)
      }
    }
    rib.push([0,y,r])
  }
  for(let i=0;i<8;i++){
    b.in(0,0,0,i*tau/8,()=>{
      b.tube(rib,.346,ash,8,[0,0,1],.72)
      b.tube(rib.map(([x,y,z])=>[x,y*1.015,z*1.015]),.132,granite,6,[0,0,1])
    })
    // Glazed oculi stand proud of the dome, tilted with its meridian.
    b.in(0,0,0,(i+.5)*tau/8,()=>{
      const [,y,z]=rib[6],a=Math.atan2(y*radius**2,z*height**2)
      const c=Math.cos(a),s=Math.sin(a)
      const point=(u,v,d)=>[u,y+c*v+s*d,z-s*v+c*d]
      const loop=Array.from({length:25},(_,j)=>point(.89*Math.cos(j*tau/24),.89*Math.sin(j*tau/24),.113))
      b.tube(loop,.214,granite,8,null,1,false)
      for(let j=1;j<loop.length;j++) b.tri(point(0,0,.113),loop[j-1],loop[j],0x304656,S.glass)
      b.beam(point(-.71,0,.173),point(.71,0,.173),.063,.052,brass)
      b.beam(point(0,-.71,.173),point(0,.71,.173),.063,.052,brass)
    })
  }
}

function lantern(b){
  b.lathe(0,37.42,0,[[0,2.87],[.43,2.646],[.678,2.337],[.901,2.295]],ash,16)
  for(let i=0;i<8;i++){
    const a=i*tau/8
    b.cyl(Math.sin(a)*1.954,39.414,Math.cos(a)*1.954,.195,.221,2.432,grey,8)
  }
  b.cyl(0,40.715,0,2.594,2.509,.39,ash,16)
  dome(b,0,40.902,0,2.392,2.702,slate,24,6)
  orb(b,0,43.32,0,.828,dark)
  cross(b,0,44.043,0,2.932)
}

function monument(b,side){
  b.roundBase(3,28,0,.176)
  b.cyl(0,.242,0,2.817,2.879,.14,pearl,28,S.stone)
  b.lathe(0,.301,0,[[0,1.294],[.336,1.231],[.877,.871],[1.144,1.038],[1.469,.894]],light,11)
  statue(b,0,1.764,0,2.207,pearl,side<0?
    {pose:'teaching',hair:'beard',mirror:true,turn:.195}:
    {pose:'prayer',hair:'veil',turn:.176})
  const post=i=>[2.656*Math.cos(i*tau/20),1,2.656*Math.sin(i*tau/20)]
  for(let i=0;i<20;i++){
    const [x,,z]=post(i)
    b.cyl(x,.645,z,.036,.036,.723,iron,5)
    b.beam(post(i),post(i+1),.051,.051,iron)
  }
}

export function sameiro({x,z,angle},source,floor){
  const b=new SameiroBatch()
  b.in(x,floor(x,z),z,angle,()=>{
    b.in(0,0,-32.7,0,()=>{
      crossing(b)
      b.in(0,23.638,0,0,()=>cupola(b))
      lantern(b)
    })
    nave(b)
    const place=(u,v,build)=>{
      const [px,y,pz]=b.xyz(u,0,v)
      b.in(u,floor(px,pz)-y,v,0,()=>build(b))
    }
    for(const s of both){
      // Centre the two bases in the lawn beds beyond the transverse drive.
      place(s*7.293-.78,18.2,b=>monument(b,s))
      for(const v of [5.8,20.467,35.3]) place(s*12.911,v,b=>{
        b.roundBase(.32,8,0,.035)
        classicLamp(b)
      })
    }
  })
  return landmarkMesh(b,b.blocks,{stones:extraStoneColors,gain:.64})
}
