import test from 'node:test'
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3} from 'three'
import {loadWorld} from '../../tools/snapshot.mjs'
import {cellSize,cell,Stream} from '../dist/cells.js'
import {Walls,radius} from '../dist/walk.js'
import {ponteGarden} from '../sites/ponteGarden.mjs'
import {Finish} from '../sites/finishes.mjs'

// Use snapshot heights directly so an old district grid cannot clamp this
// location to the last row of the previous playable area.
const snapshot=loadWorld(),site={x:491.8,z:937.3,angle:-.131}
const floor=(x,z)=>snapshot.height(x,z)
const mesh=ponteGarden(site,snapshot.byId.get(1190012855),floor)
const walls=new Walls(mesh.blocks)
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const at=(u,v)=>({x:site.x+u*c-v*s,z:site.z+u*s+v*c})

function unobstructed(walls,a,b){
  assert.ok(walls.clear(a)&&walls.clear(b))
  const end=walls.move(a,b.x-a.x,b.z-a.z,false)
  assert.ok(Math.hypot(end.x-b.x,end.z-b.z)<1e-6)
}

test('Parque da Ponte has one freestanding coreto and garden in its owner cell',()=>{
  assert.ok(!snapshot.byId.has(1190012855))
  // The original adds a square collision proxy at the centre, independent
  // of imported buildings. Its replacement must avoid every other solid.
  const nearby=snapshot.colliders.query(site.x,site.z,36)
  const original=nearby.find(o=>o.x===site.x&&o.z===site.z)
  assert.ok(original)
  const neighbours=new Walls(nearby.filter(o=>o!==original))
  const [col,row]=cell(site.x,site.z)
  const {positions,colors,masonry,indices,blocks}=mesh
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(masonry.length,positions.length/3)
  assert.deepEqual(new Set(masonry),new Set([Finish.plain,Finish.carved,Finish.ashlar,
    Finish.board,Finish.metal,Finish.foliage,Finish.bark]))
  assert.ok(indices.length>0&&indices.length<24000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<positions.length/3))
  for(let i=0;i<positions.length;i+=3){
    assert.equal(Math.floor(positions[i]/cellSize),col)
    assert.equal(Math.floor(positions[i+2]/cellSize),row)
  }
  for(const {rings:[ring]} of blocks){
    assert.ok(ring.length>=6&&ring.length%2===0&&ring.every(Number.isFinite))
    for(let i=0;i<ring.length;i+=2){
      assert.deepEqual(cell(ring[i],ring[i+1]),[col,row])
      assert.ok(neighbours.clear({x:ring[i],z:ring[i+1]}))
    }
  }
})

test('The garden and walking solids return together after eviction',async ()=>{
  const stream=new Stream(),owner=cell(site.x,site.z).join(',')
  const load=async key=>key===owner?ponteGarden(site,null,floor):null
  await stream.move(site.x,site.z,load)
  assert.ok(isDeepStrictEqual(stream.resident.get(owner),mesh))
  await stream.move(site.x+2*cellSize,site.z,load)
  assert.ok(!stream.resident.has(owner))
  await stream.move(site.x,site.z,load)
  assert.ok(isDeepStrictEqual(stream.resident.get(owner),mesh))
})

test('All eight roof faces cover a level stone stage with three granite treads on the open side',()=>{
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(mesh.positions,3))
  geometry.setIndex(mesh.indices)
  const model=new Mesh(geometry),base=floor(site.x,site.z)
  function down(u,v,h){
    const {x,z}=at(u,v)
    const ray=new Raycaster(new Vector3(x,base+h,z),new Vector3(0,-1,0))
    const [hit]=ray.intersectObject(model)
    assert.ok(hit)
    return {y:hit.point.y-base,stone:mesh.masonry[hit.face.a]}
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+.2,u=2.6*Math.sin(a),v=2.6*Math.cos(a)
    const roof=down(u,v,7),stage=down(u,v,2)
    assert.ok(roof.y>4.2&&roof.y<4.4&&roof.stone===Finish.metal)
    assert.ok(Math.abs(stage.y-1.02)<.001&&stage.stone===1)
  }
  for(let i=0;i<3;i++){
    const tread=down(.2,4.12+i*.42,2)
    assert.ok(Math.abs(tread.y-(3-i)*.255)<.001&&tread.stone===2)
  }
  geometry.dispose()
  model.material.dispose()
})

test('The rocky plinth, front steps and four beds block walking without closing a lap of the stage',()=>{
  assert.ok(!walls.clear(at(0,0)))
  assert.ok(!walls.clear(at(0,5.16)))
  const start=at(0,9),end=walls.move(start,site.x-start.x,site.z-start.z,false)
  assert.ok(Math.abs(Math.hypot(end.x-site.x,end.z-site.z)-5.16-radius)<.001)
  for(const side of [-1,1]){
    assert.ok(!walls.clear(at(side*5.45,4.55)))
    assert.ok(!walls.clear(at(side*5.8,-4.8)))
    unobstructed(walls,at(side*1.6,9),at(side*1.6,5.5))
    unobstructed(walls,at(side*5.75,0),at(side*8.6,0))
  }
  const lap=a=>at(5.72*Math.sin(a),5.72*Math.cos(a))
  for(let i=0;i<96;i++) unobstructed(walls,lap(i*Math.PI/48),lap((i+1)*Math.PI/48))
})

test('The entire width of each imported footpath stays open past the garden and over the cell seams',()=>{
  const paths=snapshot.segments.query(site.x,site.z,36).filter(s=>s.road.kind===8)
  assert.ok(paths.length>10)
  for(const {ax,az,bx,bz,road} of paths){
    const corridor=new Walls(mesh.blocks,radius+road.width/2)
    unobstructed(corridor,{x:ax,z:az},{x:bx,z:bz})
  }
  for(const view of [{x:494.8,z:946.2},{x:489.4,z:951.9}]){
    unobstructed(walls,view,at(0,6))
  }
})

test('The benches, bent-arm lamps and flowering tree trunks have local ground contact and collision',()=>{
  const props=[[-9.4,.15],[9.4,.15],[-7.62,9.67],[-9.26,4.63],[9.26,5.45],[-9,-6.46],
    [6.22,-22.68],[-4.9,-30.2],[13.1,-13.71],[-6.6,-10],[-3.4,-13.7],[7.35,-9.6]]
  const p=mesh.positions
  for(const [u,v] of props){
    const point=at(u,v)
    assert.ok(!walls.clear(point))
    let bottom=Infinity
    for(let i=0;i<p.length;i+=3){
      if(Math.hypot(p[i]-point.x,p[i+2]-point.z)<.95) bottom=Math.min(bottom,p[i+1])
    }
    const depth=floor(point.x,point.z)-bottom
    assert.ok(depth>=0&&depth<.3)
  }
})
