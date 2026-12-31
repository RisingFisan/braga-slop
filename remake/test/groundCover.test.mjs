import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferAttribute,BufferGeometry,MeshStandardMaterial} from 'three'
import {float,vec3} from 'three/tsl'
import {Finish as F} from '../sites/finishes.mjs'
import {cover,unmapped,encodeGround,roadFinish} from '../dist/groundCover.js'
import {grade,roadLayer,sampleGrid} from '../dist/terrain.js'
import {historicPaving} from '../dist/historicPaving.js'

test('unclassified ground has no slab joints and every mapped paint survives worker packing',()=>{
  const palette=[unmapped,...cover],source=new Uint8ClampedArray(palette.length*4)
  for(const [i,[ink]] of palette.entries()){
    const color=parseInt(ink.slice(1),16)
    source.set([color>>16,color>>8&255,color&255,255],i*4)
  }
  const original=source.slice(),encoded=encodeGround(source)
  assert.equal(encoded.buffer,source.buffer)
  for(const [i,[,finish]] of palette.entries()){
    assert.deepEqual([...encoded.slice(i*4,i*4+3)],[...original.slice(i*4,i*4+3)])
    assert.equal(encoded[i*4+3],finish===F.water?0:finish===F.grass?255:96+finish)
  }
  assert.equal(unmapped[1],F.earth)
  assert.equal(cover[5][1],F.earth)
  assert.deepEqual([0,2,9,10,11,12,14,22,23,24,25,26].map(i=>cover[i][1]),
    [F.slabs,F.grass,F.water,F.asphalt,F.calcada,F.gravel,F.slabs,F.concrete,F.board,F.sand,F.rock,F.earth])
})

test('mapped road material takes precedence over path style while stairs and cycleways keep their own surface',()=>{
  const finish=(surface,kind=8,style=0)=>roadFinish({surface,kind,style})
  assert.deepEqual([1,2,3,4,5,7,8,9,10,11,12,13,14,15].map(i=>finish(i)),
    [F.asphalt,F.calcada,undefined,F.concrete,F.calcada,F.board,F.gravel,F.gravel,F.gravel,F.earth,F.earth,F.gravel,F.earth,F.calcada])
  assert.equal(finish(3,4),F.slabs)
  assert.equal(finish(0,8,2),F.gravel)
  assert.equal(finish(1,3),undefined)
  for(const kind of [7,9]) assert.equal(finish(9,kind,2),undefined)
})

// A directed bend at Tenões joins a 4.4 m sett road to a 3.8 m earth
// track. Look through the original overlapping caps at sub-kerb intervals.
const grid=sampleGrid((x,z)=>.16*x+.18*z+.12*Math.sin(z))
const junction=[
  {x:0,z:0,u:-10.04,v:4.61,width:4.4,kind:4,id:396,finish:F.calcada},
  {x:0,z:0,u:11.01,v:-3.53,width:3.8,kind:5,id:18899,finish:F.earth}]
const paint={detail:()=>({tone:vec3(1),height:float(0),rough:float(1)})}
function surfaces(roads,area){
  const {positions,ends}=roadLayer(grid,roads,area)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(Float32Array.from(positions),3))
  const apply=historicPaving(new MeshStandardMaterial(),true,paint)
  apply(geometry,roads,grid,area,ends)
  const flags=geometry.getAttribute('historicPaving')
  assert.equal(ends.at(-1),positions.length)
  for(let i=0;i<positions.length;i+=3)
    assert.ok(Math.abs(positions[i+1]-grade(grid,positions[i],positions[i+2]))<.001)
  return (x,z)=>{
    const seen=new Set()
    for(let i=0;i<positions.length;i+=9){
      const cross=(a,b)=>(positions[b]-positions[a])*(z-positions[a+2])-(positions[b+2]-positions[a+2])*(x-positions[a])
      if(cross(i,i+3)<=1e-8&&cross(i+3,i+6)<=1e-8&&cross(i+6,i)<=1e-8)
        seen.add(-flags.getZ(i/3))
    }
    return [...seen]
  }
}
test('the station crossing has a single visible material, independent of source order and tile seams',()=>{
  const full={left:-96,right:96,top:-96,bottom:96}
  const a=surfaces(junction,full),b=surfaces(junction.slice().reverse(),full)
  const left=surfaces(junction,{...full,right:0}),right=surfaces(junction,{...full,left:0})
  for(let i=-38;i<=38;i++) for(let j=-13;j<=13;j++){
    const x=i*.0833,z=j*.081-x*.35,finish=a(x,z)
    assert.equal(finish.length,1,'coplanar materials at '+[x,z])
    assert.deepEqual(finish,b(x,z))
    assert.deepEqual(finish,(x<0?left:right)(x,z))
    if(i===0) assert.deepEqual(left(x,z),right(x,z))
    if(Math.hypot(x,z)<2.13) assert.equal(finish[0],F.calcada)
    if(x>2.25) assert.equal(finish[0],F.earth)
  }
})
