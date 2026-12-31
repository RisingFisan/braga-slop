import test from 'node:test'
import assert from 'node:assert/strict'
import {frame} from '../../src/core/math.js'
import {Finish} from '../sites/finishes.mjs'
import {bakeStore,shopDisplays,shopFinishes,units} from '../dist/malls.js'
import {Walls} from '../dist/walk.js'
import {landmarkRay} from './landmark-ray.mjs'

const key='store/bragashopping/1-anchor'
const point=([x,z])=>({x,z})

// Pingo Doce occupies the owner-corrected level-0 BragaShopping anchor in
// world/malls.json: u=-23, v=-132, w=24, d=60, a=0, with the narrower rear
// extension in its local plan. The 2025 press photographs in
// .cache/refs/malls/bragashopping/press/ inform appearance only; placement
// follows the lease frame. Original sources checked: src/landmarks/central.js
// `shopping` (edge 23, two Avenida Central door pairs, no interior);
// src/scenery/supermarket.js `produceBay`/`aisle`/`register` (stocked produce
// bays, aisles and tills); src/interiors/interiorShop.js `marketFixtures`
// (aisle/fridge/checkout stock and service layouts); src/world/sites/
// minhoRetail.js `units`/`marketAisles`/`checkouts` (deep market anchors and
// clear passages). Remake counterparts checked: world/malls.json `1-anchor`,
// mallGeometry.mjs `storeMesh`, malls.ts `unitRing`/`bakeStore`, and
// shopDetails.mjs `gates`/`featureTables`. Owner floor-pass bs0.png/bs1.png
// labels are unreliable; Calendário de Letras is the large Pingo Doce store.

test('Pingo Doce fits the corrected level-0 lease, front anchors and rear counters',()=>{
  const q=units.get(key)
  assert.equal(q.level,0)
  assert.deepEqual([q.u,q.v,q.w,q.d,q.a],[-23,-132,24,60,0])
  assert.deepEqual(q.plan,[-12,0,12,0,12,-40,6,-40,6,-60,-6,-60,-6,-40,-12,-40])
  const p=bakeStore(q,0,q.tenant),ray=landmarkRay(p,q,0)
  // Five self-checkout screens keep their front bank near z=-2.70.
  for(let i=0;i<5;i++){
    const x=1.65+i*1.04-.16
    const hit=ray.hit(x,1.53,-1.5,0,0,-1)
    assert.ok(hit&&hit.z>-2.85&&hit.z<-2.65,'checkout screen '+i)
    assert.ok(p.emission[hit.face.a]>2,'lit checkout screen '+i)
  }
  // The low timber display table keeps its front-left packs.
  for(const sign of [-1,1]){
    const pack=ray.hit(-5.84,1.6,-2.25+sign*.36,0,-1,0)
    assert.ok(pack&&pack.y>1.3,'stable pack on the display table')
  }
  // Fresh-food counter moved back to the left rear wing, glass near z=-38.77.
  const glass=ray.hit(-8.23,1.235,-37,0,0,-1)
  assert.ok(glass&&Math.abs(glass.z-(-38.77))<.02)
  assert.equal(glass.finish,Finish.glass)
  const goods=ray.hit(-8.23,1.3,-37,0,0,-1)
  assert.equal(goods.finish,Finish.plaster)
  assert.ok(goods.z<glass.z&&goods.z>-39.2)
  // Timber service counter on the right rear wing, front face near z=-38.96.
  const counter=ray.hit(8.8,.45,-37,0,0,-1)
  assert.ok(counter&&Math.abs(counter.z-(-38.96))<.02)
  assert.equal(counter.finish,Finish.board)
  // Lit white wellbeing shelving behind it, first shelf near z=-39.56.
  const shelf=ray.hit(10.8,1.32,-38,0,0,-1)
  assert.ok(shelf&&Math.abs(shelf.z-(-39.56))<.02)
  assert.equal(shelf.finish,Finish.carved)
  // Main-hall grocery gondola stock, rear chilled case and back-wall rack.
  const stock=ray.hit(1,.55,-9,1,0,0)
  assert.ok(stock&&stock.x>1.8&&stock.x<2.5)
  assert.equal(stock.finish,Finish.plaster)
  const chiller=ray.hit(4,1.97,-48.8,1,0,0)
  assert.ok(chiller&&Math.abs(chiller.x-5.005)<.05)
  assert.ok(p.emission[chiller.face.a]>2,'lit chilled case')
  const back=ray.hit(3.45,1,-57,0,0,-1)
  assert.ok(back&&back.z>-59.4&&back.z<-59.1)
  assert.equal(back.finish,Finish.plaster)
  for(const [x,z] of [[4.05,-9],[0,-52.7]]){
    const tube=ray.hit(x,4,z,0,1,0)
    assert.ok(tube&&tube.y>5.5&&p.emission[tube.face.a]>2,'lit ceiling '+[x,z])
  }
})

test('Pingo Doce keeps central, cross, grocery and rear fresh-hall routes open both ways',()=>{
  const q=units.get(key),p=bakeStore(q,0,q.tenant),walls=new Walls(p.walk),at=frame(q.x,q.z,q.angle)
  const pt=(u,v)=>point(at(u,v))
  const route=path=>{
    for(const points of [path,[...path].reverse()]){
      let current=pt(...points[0])
      for(const next of points.slice(1)){
        const target=pt(...next)
        current=walls.move(current,target.x-current.x,target.z-current.z)
        assert.ok(Math.hypot(current.x-target.x,current.z-target.z)<.001,'blocked at '+next)
      }
    }
  }
  route([[0,.6],[0,-4.6],[0,-13.8],[0,-23.4],[0,-34.5],[0,-37.5],[0,-42],[0,-49.5],[0,-57],[0,-59.1]])
  for(const z of [-4.6,-13.8,-23.4,-34.5]) route([[-10.5,z],[10.5,z]])
  for(const x of [-10.7,-7.35,-4.05,4.05,7.35,10.7])
    route([[0,.6],[0,-4.6],[x,-4.6],[x,-34.5],[0,-34.5]])
  route([[0,.6],[0,-37.5],[-8.85,-37.5]])
  route([[0,.6],[0,-37.5],[8.85,-37.5]])
  route([[0,.6],[0,-2],[10.5,-2]])
  route([[0,.6],[0,-2],[-4,-2],[-4,-3.3],[-5.3,-3.3]])
  route([[-4.5,-41.8],[4.5,-41.8]])
  route([[-3.95,-49.5],[3.95,-49.5]])
  route([[0,-42],[3.95,-42],[3.95,-58],[0,-58]])
  route([[0,-42],[-3.95,-42],[-3.95,-58],[0,-58]])

  for(const [u,v] of [[-8.85,-39.25],[8.85,-39.25],[1.49,-2.75],[-5.3,-2.25],
    [2.4,-9],[-9,-28.2],[5.445,-45.1],[-5.445,-54.3],[2.35,-46.3],[-2.35,-52.7],
    [3.45,-59.57],[-3.45,-59.57]])
    assert.ok(!walls.clear(pt(u,v)),'missing fitting obstacle '+[u,v])
  for(const [u,v] of [[0,-30],[-8.85,-37.5],[8.85,-37.5],[4.05,-13.8],[-7.35,-23.4],
    [3.95,-49.5],[-3.95,-49.5],[0,-59.1]])
    assert.ok(walls.clear(pt(u,v)),'blocked clear point '+[u,v])
})

test('Pingo Doce fit-out follows the corrected market lease and stays safe under edits',()=>{
  const q=units.get(key),base=bakeStore(q,0,q.tenant)
  const generic=bakeStore({...q,key:'store/other/1-anchor'},0,q.tenant)
  assert.notDeepEqual(generic.positions,base.positions)
  const replacement=bakeStore(q,0,{...q.tenant,name:'Mercado'})
  assert.deepEqual(replacement.walk,generic.walk)
  assert.deepEqual(replacement.positions,generic.positions)
  const gifts=bakeStore(q,0,{...q.tenant,category:'Gifts'})
  assert.notDeepEqual(gifts.positions,base.positions)
  assert.ok(!gifts.masonry.includes(0))
  const at=frame(q.x,q.z,q.angle),pt=(u,v)=>point(at(u,v))
  const route=(walls,path)=>{
    for(const points of [path,[...path].reverse()]){
      let current=pt(...points[0])
      for(const next of points.slice(1)){
        const target=pt(...next)
        current=walls.move(current,target.x-current.x,target.z-current.z)
        assert.ok(Math.hypot(current.x-target.x,current.z-target.z)<.001,'blocked at '+next)
      }
    }
  }
  for(const frontage of ['Flush','Recessed','Window','Corner']){
    for(const stock of ['Sparse','Standard','Full']){
      const p=bakeStore(q,0,{...q.tenant,frontage,stock})
      assert.ok(!p.masonry.includes(0)&&p.normals.every(Number.isFinite))
      assert.equal(p.positions.length,3*p.emission.length)
      const ray=landmarkRay(p,q,0)
      const outer={Sparse:0,Standard:.24,Full:.36}[stock]
      for(const sign of [-1,1]){
        const pack=ray.hit(-5.84,1.6,-2.25+sign*outer,0,-1,0)
        assert.ok(pack&&pack.y>1.3,stock+' packs centred on the display table')
      }
      const walls=new Walls(p.walk)
      route(walls,[[0,.6],[0,-59.1]])
      route(walls,[[0,.6],[0,-2],[10.5,-2]])
      route(walls,[[0,.6],[0,-2],[-4,-2],[-4,-3.3],[-5.3,-3.3]])
    }
  }
  for(const finish of shopFinishes){
    for(const display of shopDisplays){
      const p=bakeStore(q,0,{...q.tenant,finish,display})
      assert.ok(!p.masonry.includes(0)&&p.normals.every(Number.isFinite))
      assert.equal(p.positions.length,3*p.emission.length)
    }
  }
  assert.ok(bakeStore(q,0,null).walk.length)
})
