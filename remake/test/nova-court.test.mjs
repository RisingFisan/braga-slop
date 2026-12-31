import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {frame} from '../../src/core/math.js'
import {commercial} from '../sites/commercial.mjs'
import {novaParking} from '../compiler/scenery.mjs'
import {world} from '../dist/world.js'
import {Finish} from '../sites/finishes.mjs'
import {Walls} from '../dist/walk.js'
import {landmarkRay} from './landmark-ray.mjs'

const site=world.commercial.find(s=>s.id==='nova'),plan=world.malls.find(s=>s.id===site.id)
const [x,z]=frame(site.x,site.z,site.angle)(...plan.origin)
const angle=site.angle+plan.rotation,at=frame(x,z,angle)
function point(u,v){
  const [x,z]=at(u,v)
  return {x,z}
}

test('Nova Arcada roof cuts admit the full lantern and both raised dining bays',()=>{
  const mesh=commercial(site,loadWorld().byId.get(site.building),()=>0)
  const ray=landmarkRay(mesh,{x,z,angle},plan.sill+plan.rise*2)
  for(const [u,v] of [[13,-58],[8,-65]]){
    // Both balcony slabs, interior ceiling and exterior roof must remain open.
    const up=ray.hit(u,-11,v,0,1,0),down=ray.hit(u,20,v,0,-1,0)
    assert.equal(up.finish,Finish.glass)
    assert.equal(down.finish,Finish.glass)
    assert.ok(up.y>12.4&&down.y>up.y&&down.y-up.y<.15)
  }
  for(const u of [-68,-19]){
    const up=ray.hit(u,2,-56,0,1,0),down=ray.hit(u,20,-56,0,-1,0)
    assert.ok(up.y>10&&Math.abs(down.y-up.y-.34)<.005)
    const pane=ray.hit(u+1,9,-56)
    assert.equal(pane.finish,Finish.glass)
    assert.ok(mesh.emission[pane.face.a]>1)
  }
  const walls=new Walls(mesh.mall.floors[2])
  for(const [u,v] of [[13,-78],[-1,-72],[12,-47],[29,-61],[-1.5,-60]]){
    assert.ok(!walls.clear(point(u,v)))
    assert.ok(Math.abs(ray.hit(u,1.4,v,0,-1,0).y-.78)<.02)
  }
  for(let u=-27;u<5;u+=.25) assert.ok(walls.clear(point(u,-56)))
})

test('The Nova Arcada stair nosings follow the hillside between both handrails',()=>{
  const floor=(x,z)=>-.12*((z-site.z)*Math.cos(angle)-(x-site.x)*Math.sin(angle))
  const mesh=commercial(site,loadWorld().byId.get(site.building),floor)
  const ray=landmarkRay(mesh,{x,z,angle},0)
  const walls=new Walls(mesh.blocks)
  for(let i=0;i<18;i++){
    const v=8-(i+.5)*22/18
    const hit=ray.hit(7,4,v,0,-1,0),p=point(7,v)
    assert.ok(Math.abs(hit.y-floor(p.x,p.z))<.16)
    const front=ray.hit(7,4,v+.51,0,-1,0),rear=ray.hit(7,4,v-.51,0,-1,0)
    assert.ok(Math.abs(front.y-rear.y)<.05,'Tread blends into the approach slope')
    for(const u of [1.9,12.1]) assert.ok(!walls.clear(point(u,v)))
    for(const u of [6,7,8.3,9]) assert.ok(walls.clear(point(u,v)))
  }
})

test('Nova Arcada parking leaves access aisles and the path to the portal unobstructed',()=>{
  const props=[],paint=[]
  novaParking(p=>props.push(p),p=>paint.push(p))
  assert.equal(paint.length,56)
  const cars=props.filter(p=>p.kind==='parked')
  assert.ok(cars.length>20)
  const walls=new Walls(cars)
  const approach=world.centre.sights.find(s=>s.id==='nova').walk.slice(-2).map(([x,z])=>({x,z}))
  for(const [start,end] of [approach,[...approach].reverse()]){
    const stop=walls.move(start,end.x-start.x,end.z-start.z,false)
    assert.ok(Math.hypot(stop.x-end.x,stop.z-end.z)<.001)
  }
  for(const p of props) assert.equal(walls.clear(p),p.kind!=='parked')
  for(let v=22;v<85;v+=.5) assert.ok(walls.clear(point(8.3,v)))
  for(const v of [34,55,70]) for(let u=-50;u<14;u+=.5) assert.ok(walls.clear(point(u,v)))
})
