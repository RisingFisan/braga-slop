import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {frame,pointInRing} from '../../src/core/math.js'
import {units,unitRing} from '../dist/malls.js'
import {commercial} from '../sites/commercial.mjs'
import {world} from '../dist/world.js'
import {Walls} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const site=world.commercial.find(s=>s.id==='nova')
const plan=world.malls.find(p=>p.id===site.id)
const [x,z]=frame(site.x,site.z,site.angle)(...plan.origin)
const angle=site.angle+plan.rotation,at=frame(x,z,angle)
const mesh=commercial(site,loadWorld().byId.get(site.building),()=>0)
const ray=landmarkRay(mesh,{x,z,angle},mesh.mall.base)
const walls=mesh.mall.floors.map(f=>new Walls(f))
const point=(u,v)=>{const [x,z]=at(u,v);return {x,z}}

test('Nova Arcada terrace ends outside the dining gallery and above its ceiling',()=>{
  const y=2*plan.rise
  for(const height of [1.65,4.2]){
    const across=ray.hit(-38,y+height,-53,-11,0,-7)
    assert.ok(across.distance>14,'A terrace wall bisects the food court')
  }
  const ceiling=ray.hit(-38,y+1.65,-53,0,1,0)
  assert.equal(ceiling.finish,Finish.plaster)
  assert.ok(Math.abs(ceiling.y-y-5.85)<.01)
})

test('Nova Arcada lantern is visible through both balconies with a guarded perimeter',()=>{
  const light=ray.hit(16.4,1.6,-61.8,0,1,0)
  assert.equal(light.finish,Finish.glass)
  assert.ok(light.y>2*plan.rise+5.7&&mesh.emission[light.face.a]>1)
  const centre=point(13.5,-62.6)
  for(const [h,r] of [[5.35,.698],[2*plan.rise+3.6,.847]]){
    const tie=ray.hit(13.5,h,-62.6,1,0,0)
    assert.equal(tie.finish,Finish.metal)
    assert.ok(Math.abs(tie.distance-9*r+.126)<.025)
  }
  assert.ok(walls[0].clear(centre))
  for(const upper of walls.slice(1)){
    assert.ok(!upper.clear(centre))
    assert.ok(upper.clear(point(2.5,-62.6)))
  }
})

test('Nova Arcada café and booth tables block only their own floor and leave open cross-aisles',()=>{
  const y=2*plan.rise
  for(const [u,v] of [[-48,-56],[-31,-67],[-46,-70],[-80,-68],[-48,-41]]){
    const table=ray.hit(u,y+1.6,v,0,-1,0)
    assert.equal(table.finish,Finish.carved)
    assert.ok(Math.abs(table.y-y-.78)<.02)
    assert.ok(!walls[2].clear(point(u,v)))
    assert.ok(walls[1].clear(point(u,v)))
  }
  const pendant=ray.hit(-48,y+1.6,-56,0,1,0)
  assert.ok(mesh.emission[pendant.face.a]>1)
  const roof=ray.hit(-48,y+3.5,-55.5,0,-1,0)
  assert.equal(roof.finish,Finish.grass)
  assert.ok(roof.y-y>2.5&&roof.y-y<2.6)
  assert.equal(ray(-46.48,y+1.6,-56,0,-1,0),Finish.grass)
  for(let u=-88;u<0;u+=.25) assert.ok(walls[2].clear(point(u,-53)),String(u))
})

test('Lower gallery cove rims stay outside the shops on their own floor',()=>{
  for(const level of [0,1]){
    const shops=[...units.values()].filter(q=>q.mall==='nova'&&q.level===level&&!q.kiosk)
      .map(q=>[q.key,unitRing(q)])
    const height=mesh.mall.base+level*plan.rise+5.45
    let vertices=0
    for(let i=0;i<mesh.positions.length;i+=3){
      if(Math.abs(mesh.positions[i+1]-height)>.001||mesh.masonry[i/3]!==Finish.plaster) continue
      vertices++
      for(const [key,ring] of shops)
        assert.ok(!pointInRing(mesh.positions[i],mesh.positions[i+2],ring),key)
    }
    assert.ok(vertices>0)
  }
})

test('Nova Arcada ceiling coves have lobed outlines and a lit recessed panel',()=>{
  const base=2*plan.rise,cx=-53,cz=-36,rx=7.3,rz=2.8
  const centre=ray.hit(cx,base+2,cz,0,1,0)
  assert.ok(centre)
  assert.equal(centre.finish,Finish.plaster)
  assert.ok(Math.abs(centre.y-base-5.815)<.01)
  assert.ok(mesh.emission[centre.face.a]>1)
  const hits=[]
  for(let i=0;i<32;i++){
    const t=i*2*Math.PI/32
    const hit=ray.hit(cx+rx*.84*Math.cos(t),base+2,cz+rz*.84*Math.sin(t),0,1,0)
    assert.ok(hit)
    assert.equal(hit.finish,Finish.plaster)
    assert.ok(hit.y-base>5.4&&hit.y-base<5.86)
    hits.push(hit)
  }
  const lit=hits.filter(hit=>mesh.emission[hit.face.a]>1)
  assert.ok(lit.length>0&&lit.length<hits.length,'Cove boundary is not a constant-width ellipse')
  const low=Math.min(...hits.map(hit=>hit.y)),high=Math.max(...hits.map(hit=>hit.y))
  assert.ok(high-low>.2,'Inward lobes step off the lit recess onto the dropped trim')
})
