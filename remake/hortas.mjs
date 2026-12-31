// Campo das Hortas, adapted from src/landmarks/parks.js. Only the fountain
// and its crown are baked here. The original jets become static geometry.
import {Batch} from '../src/render/geometry.js'
import {fountain} from '../src/landmarks/squares.js'
import {dark,finial,stone} from '../src/scenery/architecture.js'
import {TAU} from '../src/core/math.js'

export function hortas({x,z,angle},y){
  const b=new Batch(),ring=[]
  const radius=2.978,base=radius+.482,sides=8
  b.in(x,y,z,angle,()=>{
    // Match the octagonal bottom course in basin(). Extend it into the
    // terrain so the downhill edge of the level plinth stays grounded.
    b.cyl(0,-.25,0,base,base,.4,stone,sides,0,Math.PI/sides)
    for(let i=0;i<sides;i++){
      const a=(i+.5)*TAU/sides
      const [px,,pz]=b.xyz(base*Math.cos(a),0,base*Math.sin(a))
      ring.push(px,pz)
    }
    fountain(b,0,0,0,radius,'hortas')
    b.in(0,0,0,-.361,()=>{
      b.lathe(0,4.265,0,[
        [0,.326],[.314,.476],[.433,.811],[.576,.869],[.677,.334],
        [.928,.253],[1.079,.407],[1.448,.354],[1.671,.151]
      ],dark,16)
      finial(b,0,5.928,0,.718,dark)
    })
  })
  return {positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks:[{rings:[ring]}]}
}
