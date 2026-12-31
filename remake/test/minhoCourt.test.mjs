import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {frame} from '../shared/core/math.js'
import {commercial} from '../sites/commercial.mjs'
import {Finish} from '../sites/finishes.mjs'
import {bakeStore,units} from '../dist/malls.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'
import {landmarkRay} from './landmark-ray.mjs'

const site=world.commercial.find(s=>s.id==='minho')
const mesh=commercial(site,loadWorld().byId.get(site.building),()=>0)
const base=mesh.mall.base,ray=landmarkRay(mesh,site,base)
const at=frame(site.x,site.z,site.angle)
function point(u,v){
  const [x,z]=at(u,v)
  return {x,z}
}

test('Minho Center lights both canopies and keeps parked door leaves outside the walk',()=>{
  for(const [x,z] of [[0,0],[117.46,1.254]]){
    const lamp=ray.hit(x,1.7,z+7.9,0,1,0)
    assert.equal(lamp.finish,Finish.glass)
    assert.ok(mesh.emission[lamp.face.a]>1)
    for(const side of [-1,1]){
      const leaf=ray.hit(x+side*3.94,1.6,z+3)
      assert.equal(leaf.finish,Finish.glass)
      assert.ok(Math.abs(leaf.z-z-.595)<.002)
      assert.ok(ray.hit(x+side*2.6,1.6,z+3)?.distance>3||!ray.hit(x+side*2.6,1.6,z+3))
    }
  }
})

test('Minho Center reveals the lit roof, fascia and stone inlay around the food court',()=>{
  const glass=ray.hit(58.53,1.7,-5,0,1,0)
  assert.equal(glass.finish,Finish.glass)
  assert.ok(mesh.emission[glass.face.a]>1)
  const soffit=ray.hit(57.53,1.7,5,0,1,0)
  assert.equal(soffit.finish,Finish.plaster)
  assert.ok(soffit.y>4.1&&soffit.y<glass.y-1)
  assert.equal(ray(57.53,1.7,4.7,0,-1,0),Finish.carved)
})

test('Minho Center keeps both entrances, crossing aisles and dining paths clear with all kiosks leased',()=>{
  const shops=[...units.values()].filter(q=>q.mall==='minho')
  const full=shops.flatMap(q=>bakeStore(q,base,q.tenant??{name:'Flor',category:'Gifts',tint:0x23575a}).walk)
  const walls=new Walls([...mesh.blocks,...full])
  // Keep the remake's eight existing bench footprints. Two integrated
  // lamps adapt the original's three freestanding east gallery lights.
  for(const [z,seats] of [[-16,[13.93,30.93,89.93,106.93]],[-46,[17.93,40.93,77.93,102.93]]]){
    for(const x of seats){
      assert.ok(!walls.clear(point(x,z)))
      assert.ok(Math.abs(ray.hit(x-.36,1.7,z,0,-1,0).y-.474)<.002)
      const shade=ray.hit(x+.865,1.43,z+.6)
      if(z===-16&&x>80){
        assert.ok(shade.distance<.5&&mesh.emission[shade.face.a]>1)
      }else assert.ok(!shade||shade.distance>.6)
    }
  }
  for(const x of [49.1,65.9]){
    assert.equal(ray(x,1.3,-12.8),Finish.clearPane)
    assert.ok(!walls.clear(point(x,-13.85)))
  }
  for(const [x,z] of [[59.53,-7.4],[59.53,-6.69],[59.53,-12.39],[13.93,-16]]){
    assert.ok(ray.hit(x,1.7,z,0,-1,0).y>.4)
    assert.ok(!walls.clear(point(x,z)))
  }
  assert.ok(Math.abs(ray.hit(67.53,1.7,-15,0,0,1).z+14.3)<.001)
  assert.ok(!walls.clear(point(67.53,-13.85)))
  for(const [u,v,x,z] of [[0,2,0,-49],[117.46,3,117.46,-49],[0,-17.8,117.46,-17.8],
    [0,-43,117.46,-43],[57.53,-51,57.53,5],[42,-9.434,73,-9.434]]){
    const start=point(u,v),end=point(x,z)
    const stop=walls.move(start,end.x-start.x,end.z-start.z)
    assert.ok(Math.hypot(stop.x-end.x,stop.z-end.z)<.001,'Blocked aisle at '+[u,v,x,z])
  }
})
