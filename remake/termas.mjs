import {finishPlain,masonry} from './masonry.mjs'
// Termas Romanas do Alto da Cividade. Inferred exterior adapted from
// src/landmarks/heritage.js. The neighbouring theatre has a separate footprint.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {rng,choose} from '../src/core/math.js'
import {both,stone,dark} from '../src/scenery/architecture.js'

function remains(b,seed,W,D,range){
  const r=rng(seed)
  const c=[0xc0ad92,0xb7a58d,0xa79172,0x927c64,0xa59585]
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const X=W/4*(i-1.5),Z=D/4*(j-1.5)
    // Inferred level excavation beds. A single level through the centre
    // buried the eastern rooms and left the western foundation in the air.
    const {low,high}=range(X-W/8,Z-D/8,X+W/8,Z+D/8)
    const bed=high+.09
    b.box(X,(low+bed)/2,Z,W/4,bed-low,D/4,0x9e7b5d,S.earth)
    b.box(X,bed+.011,Z,W/4-.846,.121,D/4-.842,choose(r,c))
    b.in(X,bed+.064,Z,0,()=>{
      for(let q=0;q<2;q++){
        b.in(0,0,0,q*Math.PI/2,()=>{
          const L=q?D/4:W/4,z=q?-W/8:-D/8
          // Broken courses. Erode the ends together so each upper stone
          // still rests on the wider course below it.
          let left=-L/2,right=L/2
          const rows=2+Math.floor(r()*3)
          for(let row=0;row<rows;row++){
            let a=left
            while(a<right){
              let end=a+.52+r()*.49
              if(end>right-.32)end=right
              const h=.186+r()*.024
              // Inset the end stones without changing the seeded layout.
              const start=Math.max(a,-L/2+.04),stop=Math.min(end,L/2-.04)
              b.in((start+stop)/2,row*.186-.064,z+.34+r()*.064,r()*.12-.06,()=>{
                b.box(0,h/2,0,stop-start-.016,h,.48+r()*.12,choose(r,c))
              })
              a=end
            }
            left+=r()*.62
            right-=r()*.51
          }
        })
      }
      if(r()>.568)for(let k=0;k<4;k++){
        const xx=(k%2-.5)*W*.104,zz=((k>>1)-.5)*D*.101
        // Inferred hypocaust pilae with broad foot tiles and broken caps.
        b.box(xx,.074,zz,.73,.15,.73,0x874934)
        const layers=4+Math.floor(r()*6)
        for(let l=0;l<layers;l++){
          const size=l===8?.69:.47+r()*.06
          b.in(xx,.201+l*.106,zz,r()*.15-.075,()=>{
            b.box(0,0,0,size,.107,size,choose(r,[0xab5738,0xc97950,0x98482f,0xb86a43]))
          })
        }
      }
    })
  }
}

export function termas(site,_source,floor){
  const b=new Batch(),blocks=[]
  function range(left,back,right,front){
    const nx=Math.ceil((right-left)/.4),nz=Math.ceil((front-back)/.4)
    let low=Infinity,high=-Infinity
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const [x,y,z]=b.xyz(left+(right-left)*i/nx,0,back+(front-back)*j/nz)
      const h=floor(x,z)-y
      low=Math.min(low,h)
      high=Math.max(high,h)
    }
    return {low:low-.2,high}
  }
  // The railing encloses the whole excavation. Match the raised base and
  // projecting stair instead of retaining the generic building's west annex.
  function solid(z,width,depth){
    const ring=[]
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [x,,pz]=b.xyz(i*width/2,0,z+j*depth/2)
      ring.push(x,pz)
    }
    blocks.push({rings:[ring]})
  }
  b.in(site.x,floor(site.x,site.z),site.z,site.angle,()=>{
    solid(0,25.532,31.154)
    solid(15.926,21.853,.898)
    remains(b,617,21.6,26.224,range)
    const frame=0x545450,trim=0x948875
    // The street landing stays level. Along the other three sides use the
    // higher of the two adjoining bays at each post, including the full
    // width of the coping. Mitred corners share both vertices and heights.
    const stair=range(-10.9265,15.577,10.9265,16.375),rise=.14
    let landing=stair.high+.21+2*rise
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]],rim=[]
    for(const [i,[u,v]] of corners.entries()){
      const [x,z]=corners[(i+1)%4]
      for(let j=0;j<12;j++){
        const a=u+(x-u)*j/12,d=v+(z-v)*j/12
        rim.push({x:a*11.87,z:d*14.772,inner:[a*10.8,d*13.112],outer:[a*12.766,d*15.577],
          column:Math.abs(a)===1&&j%2===0,y:-Infinity})
      }
    }
    const next=i=>rim[(i+1)%rim.length]
    for(const [i,p] of rim.entries()){
      const q=next(i),ends=[p.inner,p.outer,q.inner,q.outer]
      const xs=ends.map(a=>a[0]),zs=ends.map(a=>a[1])
      const {low,high}=range(Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs))
      // Include the raised paving along the western edge.
      const h=high+.21
      p.y=Math.max(p.y,h)
      q.y=Math.max(q.y,h)
      if(p.z===14.772||q.z===14.772) landing=Math.max(landing,h)
      p.bottom=low
    }
    for(const p of rim) if(p.z===14.772) p.y=landing
    for(const [i,p] of rim.entries()){
      const q=next(i)
      const at=(point,edge,y=point.y)=>[point[edge][0],y,point[edge][1]]
      const a=at(p,'outer'),d=at(q,'outer'),e=at(p,'inner'),f=at(q,'inner')
      b.face(a,e,f,d,dark,S.stone)
      b.face(a,d,at(q,'outer',p.bottom),at(p,'outer',p.bottom),dark,S.granite)
      b.face(f,e,at(p,'inner',p.bottom),at(q,'inner',p.bottom),dark,S.granite)
      if(p.column){
        b.box(p.x,(p.y+5.65)/2,p.z,.201,5.65-p.y,.234,frame,S.rust)
        b.box(p.x,p.y+.125,p.z,.42,.55,.46,trim,S.stone)
      }else b.box(p.x,p.y+.47,p.z,.061,1.15,.061,frame,S.rust)
      const dx=q.x-p.x,dz=q.z-p.z
      b.in(p.x,p.y,p.z,Math.atan2(dz,dx),()=>{
        for(const h of [.46,1.035]) finishPlain(b,S.rust,()=>{
          b.beam([0,h,0],[Math.hypot(dx,dz),q.y-p.y+h,0],.055,.055,frame,S.rust)
        })
      })
    }
    for(let i=0;i<3;i++){
      const top=landing-i*rise
      b.box(0,(top+stair.low)/2,15.577+(i+.5)*.266,21.853,top-stair.low,.266,stone,S.stone)
    }
    for(let i=-3;i<=3;i++){
      const z=i*4.924
      for(const s of both){
        b.beam([s*12.911,5.51,z],[0,7.043,z],.308,.178,frame)
        b.beam([s*11.862,3.535,z],[s*9.322,5.941,z],.097,.152,frame)
        for(let j=0;j<4;j++){
          const x=j*2.7
          b.beam([s*x,5.36,z],[s*(x+1.35),6.98-(x+1.35)*.119,z],.092,.106,trim)
          b.beam([s*(x+2.7),5.36,z],[s*(x+1.35),6.98-(x+1.35)*.119,z],.092,.106,trim)
          if(j||s>0)b.box(s*x,5.36,z,.25,.23,.2,frame)
        }
      }
      b.box(0,6.16,z,.126,1.63,.148,frame)
      b.box(0,5.359,z,24.066,.118,.089,frame)
    }
    for(const s of both){
      // Give both roof slopes a visible underside from the street.
      b.beam([s*13.002,5.65,0],[0,7.184,0],.14,31.502,0x84614c)
      for(let j=1;j<=7;j++){
        const x=j*1.78
        b.box(s*x,7.04-x*.118,0,.115,.18,31.42,0x735843)
      }
      b.box(s*12.97,5.55,0,.164,.25,31.56,frame)
      for(let j=0;j<4;j++){
        b.box(s*11.894,5.27-j*.193,0,.179,.116,30.366,frame)
        b.box(0,5.19-j*.193,s*14.877,23.882,.116,.15,frame)
      }
    }
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks}
}
