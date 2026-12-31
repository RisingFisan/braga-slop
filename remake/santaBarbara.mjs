// Jardim de Santa Bárbara. Adapted from garden() in src/landmarks/squares.js.
// Local bed outlines follow the snapshot paths. See world/santa-barbara.md.
import {tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {clump} from './shrub.mjs'
import {GardenBatch} from './sculpture.mjs'
import {landmarkMesh} from './masonry.mjs'
import {fountain} from '../src/landmarks/squares.js'
import {stone,pillar,dark} from '../src/scenery/architecture.js'
import {rng,TAU} from '../src/core/math.js'

const beds=[
  [[-9.51,-8.25],[-3.64,-3.98],[-2.59,-4.88],[-1.32,-5.17],[-0.83,-16.52],[-1.38,-16.95],[-9.53,-11.3],[-8.99,-9.86]],
  [[-4.94,-2.15],[-10.84,-6.45],[-12.05,-5.61],[-14.81,-5.66],[-15.98,-6.52],[-22.2,-1.46],[-21.46,-0.47],[-5.29,-1.27]],
  [[-23.4,4.81],[-23.45,16.89],[-22.36,17.56],[-17.76,13.34],[-18.33,11.69],[-17.81,10.09]],
  [[-22.23,2.84],[-16.41,8.33],[-15.33,7.58],[-12.8,7.44],[-11.67,8.14],[-4.97,2.27],[-5.34,0.97],[-21.43,1.77]],
  [[-19.98,18.41],[-8.04,17.71],[-11.44,15.11],[-12.71,15.86],[-15.3,15.84],[-16.36,15.1]],
  [[-12.46,10.28],[-13.38,9.71],[-14.58,9.78],[-15.58,10.47],[-15.97,11.67],[-15.52,12.96],[-14.59,13.6],[-13.31,13.61],[-12.3,13.02],[-11.88,11.71]],
  [[-10.22,9.84],[-9.5,11.61],[-10.05,13.35],[-4.62,17.5],[-2.56,17.34],[-1.61,5.29],[-2.9,4.86],[-3.71,4.14]],
  [[-12.13,-14.03],[-10.87,-13.1],[-3.7,-18.07],[-22.24,-18.2],[-22.42,-18.05],[-15.97,-13.11],[-14.81,-13.92]],
  [[-11.82,-11.02],[-12.82,-11.76],[-14.06,-11.71],[-15.06,-11.02],[-15.45,-9.81],[-15.06,-8.63],[-14.05,-7.88],[-12.73,-7.86],[-11.77,-8.52],[-11.36,-9.8]],
  [[-24.22,-16.6],[-23.73,-3.59],[-23.51,-3.28],[-17.32,-8.32],[-17.81,-9.81],[-17.32,-11.32]],
  [[14.75,6.78],[22.95,1.26],[5.11,1.23],[4.64,2.5],[9.79,6.75],[10.95,5.95],[13.48,5.94]],
  [[23.5,3.59],[16.09,8.58],[16.63,10.14],[16.05,11.71],[22.37,15.34]],
  [[3.94,-18.03],[10.24,-12.63],[11.41,-13.5],[13.96,-13.51],[15.21,-12.68],[22.55,-17.89]],
  [[24.79,-16.73],[16.58,-10.9],[17.13,-9.45],[16.63,-7.89],[24.07,-3.15]],
  [[1.93,-16.8],[1.41,-16.44],[0.93,-5.21],[2.21,-4.99],[3.35,-4.08],[8.88,-7.95],[8.41,-9.39],[8.89,-10.84]],
  [[23.3,-0.98],[15.32,-6.07],[14.1,-5.22],[11.39,-5.11],[10.15,-6.11],[4.65,-2.25],[5.11,-1.01]],
  [[5.43,16.88],[19.43,16.23],[14.71,13.52],[13.45,14.32],[10.82,14.3],[9.64,13.43]],
  [[-0.3,17.18],[1.68,17.06],[8.31,11.62],[7.83,10],[8.4,8.51],[3.31,4.3],[2.18,5.2],[0.63,5.46]],
  [[13.82,8.85],[12.81,8.18],[11.65,8.19],[10.66,8.88],[10.19,10.09],[10.57,11.34],[11.56,12.07],[12.81,12.08],[13.76,11.47],[14.25,10.11]],
  [[14.31,-10.59],[13.29,-11.27],[12.15,-11.26],[11.14,-10.51],[10.77,-9.38],[11.16,-8.17],[12.14,-7.38],[13.36,-7.43],[14.35,-8.12],[14.76,-9.39]]
]
const flowers=[0xe63d36,0xf28321,0xffeed9,0xa666d0]

export function santaBarbara({x,z,angle},y){
  const b=new GardenBatch(),blocks=[]
  function block(points){
    const ring=[]
    for(const [u,v] of points){
      const [px,,pz]=b.xyz(u,0,v)
      ring.push(px,pz)
    }
    blocks.push({rings:[ring]})
  }
  b.in(x,y,z,angle,()=>{
    for(let i=0;i<3;i++) b.cyl(0,.067+.12*i,0,3.1-i*.372,3.121-i*.357,.134,stone,8,0,Math.PI/8)
    block(Array.from({length:8},(_,i)=>[3.121*Math.cos((i+.5)*TAU/8),3.121*Math.sin((i+.5)*TAU/8)]))
    fountain(b,0,.331,0,1.864,'garden')
    // The original freestanding Gothic arcade, west of the perimeter path.
    b.in(-27.324,0,.397,-Math.PI/2,()=>{
      for(let i=-2;i<=2;i++){
        const x=i*5.422
        pillar(b,x,-.412,0,.491,3.209,dark)
        b.box(x,.359,0,.813,.772,.847,stone)
        block([[x-.407,-.424],[x+.407,-.424],[x+.407,.424],[x-.407,.424]])
        if(i===2) break
        for(const side of [-1,1]){
          let previous
          for(let k=0;k<=9;k++){
            const a=1.148*k/9,u=2.711-4.58*(1-Math.cos(a))
            const point=[x+2.711+side*u,2.729+3.839*Math.sin(a),0]
            if(previous) b.beam(previous,point,.329,.568,k%2?0xa89884:0x867969)
            previous=point
          }
        }
      }
    })
    for(const [index,points] of beds.entries()){
      block(points)
      const seed=rng(115+index*417),colour=flowers[index%4]
      const u=points.reduce((s,p)=>s+p[0],0)/points.length
      const v=points.reduce((s,p)=>s+p[1],0)/points.length
      // Lattice lanterns in the round beds, clipped crowns in the long beds.
      if(points.length===10){
        for(const s of [-1,1]) for(let i=0;i<8;i++){
          const x=s*(i%2?-.11:.11)
          b.beam([u+x,.24+i*.41,v],[u-x,.65+i*.41,v],.04,.05,0x788279)
        }
        b.cyl(u,3.87,v,.24,.14,.7,0xf2e5cf,10)
        b.cyl(u,4.27,v,.04,.45,.12,0x434844,12)
      }else{
        const [p,q]=points[0],x=u+.62*(p-u),z=v+.62*(q-v)
        b.cyl(x,.73,z,.42,.46,1.09,0x456629,10,S.leaves)
        clump(b,x,1.62,z,.41,.42,.41,0x638231,Math.round(x*391+z*257),8,5)
      }
      for(const [i,[a,c]] of points.entries()){
        const [d,e]=points[(i+1)%points.length]
        const length=Math.hypot(d-a,e-c)
        b.in((a+d)/2,0,(c+e)/2,Math.atan2(e-c,d-a),()=>{
          b.box(0,.16,0,length+.1,.36,.28,0x3c662b,S.leaves)
          b.box(0,.35,0,length+.07,.06,.24,0x567d32,S.leaves)
        })
        b.tri([u,.21,v],[a,.21,c],[d,.21,e],0x759442,S.grass)
        b.tri([u,.23,v],[u+.66*(a-u),.23,v+.66*(c-v)],[u+.66*(d-u),.23,v+.66*(e-v)],colour)
        // Low-poly clusters in concentric bands, replacing the original
        // per-petal meshes so the entire garden can stream in a single cell.
        const area=Math.abs((a-u)*(e-v)-(d-u)*(c-v))/2
        for(let j=0;j<Math.round(area*2.7);j++){
          const t=Math.sqrt(seed())*.91,f=seed()
          const px=u+t*(a+f*(d-a)-u),pz=v+t*(c+f*(e-c)-v)
          const r=.14+seed()*.13,h=.29+seed()*.17
          const petal=seed()<.09?0xfff3d9:t<.68?colour:0xffcc34
          const phase=f*TAU
          let previous=[px+r*Math.cos(phase),.215,pz+r*Math.sin(phase)]
          for(let k=1;k<=6;k++){
            const angle=phase-k*TAU/6
            const next=[px+r*Math.cos(angle),.215,pz+r*Math.sin(angle)]
            b.tri([px,h,pz],previous,next,tint(petal,.83+seed()*.35))
            previous=next
          }
        }
      }
    }
  })
  return landmarkMesh(b,blocks,{gain:.7})
}
