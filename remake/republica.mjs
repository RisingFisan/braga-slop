// Adapt the Arcada jets from src/landmarks/squares.js for the static city mesh.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {finishPlain,landmarkMesh} from './masonry.mjs'
import {TAU,mix,rng} from '../src/core/math.js'
import {fountain} from '../src/world/sites/republica.js'

export function republica({x,z,angle},y){
  const {inner,outer,segments:n,rim,water}=fountain
  const b=new Batch(),ring=[],rand=rng(159155)
  b.in(x,y+water,z,angle,()=>{
    const lip=rim-water,edge=outer-.02,granite=0x393e40
    // Keep the shared cylinder rings and cap normals from the plain Batch.
    finishPlain(b,S.stone,()=>{
      b.cyl(0,-.53,0,edge,edge,.94,0xcac1b2,n,0,0,1,false)
      b.cyl(0,lip-.045,0,outer,outer,.09,granite,n,0,0,1,false)
    })
    const point=(a,r,h)=>[r*Math.cos(a),h,r*Math.sin(a)]
    for(let i=0;i<n;i++){
      const a=i*TAU/n,c=(i+1)*TAU/n
      const p=point(a,inner,lip),q=point(c,inner,lip),v=point(a,outer,lip)
      const [px,,pz]=b.xyz(...v)
      ring.push(px,pz)
      b.face(p,q,point(c,outer,lip),v,granite,S.stone)
      b.face(p,point(a,inner,0),point(c,inner,0),q,granite,S.stone)
      b.tri([0,0,0],point(c,inner,0),point(a,inner,0),[0x97d8d9,0x4699ac,0x4699ac],S.water)
      b.in(0,0,0,a,()=>finishPlain(b,S.stone,()=>b.box(0,-.26,edge,.014,.44,.012,0x756f68)))
    }

    // Break the falling streams into highlights in place of animated particles.
    const drops=rng(391)
    function spray(from,to,h,width,steps){
      const at=t=>[0,.026+4*h*t*(1-t),mix(from,to,t)]
      finishPlain(b,S.water,()=>{
        for(let j=0;j<steps;j++){
          const t=j/steps,falling=t>=.5
          const length=falling ? .18+.56*drops() : 1
          const w=falling?width*.78:width
          b.beam(at(t),at((j+length)/steps),w,w,falling?0xd4f3f4:0xa5dfec)
        }
      })
    }
    const nozzle=0x343638
    for(let i=0;i<48;i++)b.in(0,0,0,i*TAU/48,()=>{
      finishPlain(b,S.rust,()=>b.cyl(0,.094,5.1,.024,.052,.15,nozzle,6))
      const h=6.45+.32*rand()
      spray(5.1,.45+rand()*.65,h,.035,16)
      if(i%4===0) finishPlain(b,S.rust,()=>{
        b.cyl(0,.035,5.75,.22,.23,.04,0x575958,10)
        for(let k=-1;k<=1;k++)b.cyl(.116*k,.093,5.75,.023,.039,.096,nozzle,6)
      })
    })
    for(let i=0;i<24;i++)b.in(0,0,0,i*TAU/24,()=>{
      spray(.13,.4+rand()*.86,4.8+rand()*1.25,.056,12)
      spray(1.45,3.45,.42+rand()*.32,.043,8)
      finishPlain(b,S.water,()=>b.ell(0,.033,.85,.23,.065,.66,0xd1e7df,6,3))
    })
  })
  // No swimming in the remake. Block the entire pool up to the visible rim.
  return landmarkMesh(b,[{rings:[ring]}],{gain:.64})
}
