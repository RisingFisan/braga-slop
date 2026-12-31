import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {fountain} from '../../src/world/sites/republica.js'
import {Finish} from '../sites/finishes.mjs'
import {republica} from '../sites/republica.mjs'
import {world} from '../dist/world.js'
import {bake} from '../dist/buildings.js'
import {cellBaker} from '../dist/cellBaker.js'
import {windowAt} from '../dist/cells.js'
import {computeNormals,sampleGrid} from '../dist/terrain.js'
import {furniture} from '../dist/scenery.js'
import {stoneCoords} from '../dist/granite.js'
import {tileCoords} from '../dist/azulejos.js'
import {tiles} from '../dist/architecture.js'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

function checkFinishes(packet){
  assert.equal(packet.masonry.length,packet.positions.length/3)
  assert.ok(!packet.masonry.includes(Finish.plain))
  const {edges,maxRepeatsPerMetre}=landmarkUVScale(packet,()=>true)
  assert.ok(edges>0&&maxRepeatsPerMetre<1.01,'texture jumps across a short edge')
}

test('both market gates expose glass, bronze pulls, cut piers and a timber soffit between steel ribs',()=>{
  const site=world.market
  const mesh=bake({id:site.building,base:3,row:1,rings:[]})
  checkFinishes(mesh)
  const ray=landmarkRay(mesh,site,3)
  for(const s of [-1,1]){
    const front=(x,y)=>ray(s*x,y,-35.83+s*40,0,0,-s)
    assert.equal(front(.7,1.4),Finish.glass)
    assert.equal(front(.2,1.4),Finish.metal)
    assert.equal(front(5.096,1.4),Finish.carved)
    assert.equal(front(7.512,1.4),Finish.glass)
    assert.equal(front(7.512+.74,1.4),Finish.metal)
    assert.equal(front(.04,7.2),Finish.carved)
    const under=-35.83+s*37.6
    assert.equal(ray(.5,1.6,under,0,1,0),Finish.board)
    assert.equal(ray(0,1.6,under,0,1,0),Finish.metal)
  }
})

test('A Brasileira keeps both tiled street faces and shopfront finishes across worker transfers',()=>{
  const host=loadWorld().byId.get(world.brasileira.building),base=10
  const build=cellBaker(sampleGrid(()=>base))
  const source={...host,base,row:1}
  const transfer=()=>{
    const p=build(source)
    return structuredClone(p,{transfer:[p.positions,p.normals,p.indices,p.colors,p.masonry].map(a=>a.buffer)})
  }
  const mesh=transfer()
  assert.deepEqual(transfer(),mesh)
  checkFinishes(mesh)
  const uv=new Float32Array(mesh.positions.length)
  assert.ok(stoneCoords(uv,0,mesh))
  tileCoords(uv,0,mesh)
  const ring=host.rings[0]
  for(const i of [0,1]){
    const [x,z,u,v]=ring.slice(2*i,2*i+4)
    const site={x:(x+u)/2,z:(z+v)/2,angle:Math.atan2(z-v,x-u)}
    const ray=landmarkRay(mesh,site,base)
    const width=Math.hypot(u-x,v-z),bay=width/(3+i),door=i*bay/2
    assert.equal(ray(door+.4,1.4),Finish.glass)
    assert.equal(ray(door+.12,1.4),Finish.metal)
    assert.equal(ray(door+bay/2,1.4),Finish.timber)
    assert.equal(ray(door+.4,2.24),Finish.board)
    assert.equal(ray(door+bay/2,4.12),Finish.metal)
    assert.equal(ray(door,1.6,.33,0,1,0),Finish.carved)
    assert.equal(ray(door,5.98),Finish.metal)
    assert.equal(ray(door+.2,10.95),Finish.glass)
    assert.equal(ray(0,18,-1,0,-1,0),Finish.roof)
    const tile=at=>tiles[uv[3*ray.hit(at,9.6).face.a+2]-1]
    assert.equal(tile(door+.91),'Glazed')
    const band=(door-bay/2)*(width-.5)/width
    assert.equal(tile(band+.2),'Cobalt')
  }
})

test('Praça da República streams the stone lip, water, jets and metal nozzles as distinct finishes',()=>{
  const site=world.republica,grid=sampleGrid(()=>0)
  const basin=republica(site,0)
  const positions=Float32Array.from(basin.positions),indices=Uint32Array.from(basin.indices)
  checkFinishes({positions,indices,masonry:basin.masonry,normals:computeNormals(positions,indices)})
  const [owner]=windowAt(site.x,site.z)
  const mesh=furniture(grid,[],owner)
  assert.ok(mesh.outdoors)
  const ray=landmarkRay(mesh,site,0)
  assert.equal(ray(.1,.3,11),Finish.carved)
  assert.equal(ray(.1,1.6,(fountain.inner+fountain.outer)/2,0,-1,0),Finish.carved)
  assert.equal(ray(.1,1.6,8,0,-1,0),Finish.water)
  assert.equal(ray(0,1.6,8),Finish.water)
  assert.equal(ray(0,fountain.water+.1,5.4),Finish.metal)
  assert.equal(ray(.12,1.6,5.75,0,-1,0),Finish.metal)
})
