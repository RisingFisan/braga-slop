import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {convertidas} from '../sites/convertidas.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const city=loadWorld(),host=city.byId.get(17305242)
const site={x:383.1,z:-209.51,angle:-.092},base=city.height(site.x,site.z)
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const point=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})
const data=convertidas(site,host,(x,z)=>city.height(x,z))
const ray=landmarkRay(data,site,base)

test('Convertidas retains the open cloister in both the pitched roof and walking footprint',()=>{
  assert.deepEqual(data.blocks[0].rings,host.rings)
  assert.equal(data.positions.length,data.colors.length)
  assert.equal(data.masonry.length,data.positions.length/3)
  assert.ok(data.masonry.includes(Finish.carved)&&data.masonry.includes(Finish.ashlar))
  assert.ok(data.positions.every(Number.isFinite)&&data.colors.every(Number.isFinite))
  assert.ok(data.indices.length<12000*3)
  assert.ok(data.indices.every(i=>Number.isInteger(i)&&i>=0&&i<data.masonry.length))
  const walls=new Walls(data.blocks,.36)
  for(const [u,d,isOpen] of [[0,-19,true],[-6,-19,false],[8,-19,false],[0,-30,false],[0,-6,false]]){
    const p=point(u,d)
    assert.equal(walls.clear(p),isOpen)
    const roof=ray.hit(u,30,d,0,-1,0)
    if(isOpen) assert.equal(roof,undefined)
    else{
      assert.ok(roof.y>13.12)
      assert.equal(roof.finish,Finish.roof)
    }
  }
})

test('Convertidas separates the lattice, timber leaves, stone frame and glazed grilles',()=>{
  assert.equal(ray(-5.72,2.22),Finish.timber)
  assert.equal(ray(-5.01,2.22),Finish.carved)
  assert.equal(ray(1.66,6.45),Finish.plaster)
  for(let i=-3;i<=3;i++){
    const x=i*3.121
    assert.equal(ray(x,7.75),Finish.timber)
    assert.equal(ray(x+.37,8.419),Finish.board)
    assert.equal(ray(x+.33,8.089),Finish.board)
    if(i===-2) continue
    assert.equal(ray(x+.1,2.2),Finish.glass)
    assert.equal(ray(x,2.2),Finish.plain)
  }
})

test('Convertidas blocks the granite base and raised portal while leaving the promenade clear',()=>{
  const walls=new Walls(data.blocks,.36)
  for(const i of [-3,-1,0,1,2,3]){
    assert.ok(!walls.clear(point(i*3.121,1)))
    assert.ok(walls.clear(point(i*3.121,1.1)))
  }
  assert.ok(!walls.clear(point(-6.226,1.74)))
  assert.ok(walls.clear(point(-6.226,1.78)))
  assert.ok(walls.clear({x:386,z:-193}))
})
