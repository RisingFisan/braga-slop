import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {frame} from '../shared/core/math.js'
import {commercial} from '../sites/commercial.mjs'
import {Finish} from '../sites/finishes.mjs'
import {Walls} from '../dist/walk.js'
import {landmarkRay} from './landmark-ray.mjs'
import city from '../world/manifest.json' with {type:'json'}

// Independent anchors: snapshot building 41680182 and the original Minho
// shell's north facet (src/landmarks/minhocenter.js, i===0). The flat floor
// keeps the facade probes in the same frame; commercial.test.mjs covers grade.
const snapshot=loadWorld()
const site=city.commercial.find(q=>q.id==='minho')
const host=snapshot.byId.get(site.building)
const floor=()=>12.4
const mesh=commercial(site,host,floor)
const ring=host.rings[0]
const length=Math.hypot(ring[2]-ring[0],ring[3]-ring[1])
let determinant=0
for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)
  determinant+=ring[j]*ring[i+1]-ring[i]*ring[j+1]
const angle=Math.atan2(ring[3]-ring[1],ring[2]-ring[0])+(determinant>0?Math.PI:0)
const wall={x:(ring[0]+ring[2])/2,z:(ring[1]+ring[3])/2,angle}
const base=floor(site.x,site.z)
const ray=landmarkRay(mesh,wall,base)
const local=(x,z)=>[(x-wall.x)*Math.cos(angle)+(z-wall.z)*Math.sin(angle),
  (z-wall.z)*Math.cos(angle)-(x-wall.x)*Math.sin(angle)]
const groups=Array.from({length:3},(_,j)=>48.22+j*14.216)
const bays=Array.from({length:8},(_,j)=>31.2-j*14.671)

test('Minho north wall keeps the source endpoints and faces Avenida Robert Smith',()=>{
  assert.equal(site.building,41680182)
  assert.deepEqual([site.x,site.z,site.angle],[1972.2,960.2,1.4246])
  assert.ok(Math.abs(length-168.98547274839913)<1e-9)
  const start=local(ring[0],ring[1]),end=local(ring[2],ring[3])
  assert.ok(Math.abs(start[0]-length/2)<1e-9&&Math.abs(start[1])<1e-9)
  assert.ok(Math.abs(end[0]+length/2)<1e-9&&Math.abs(end[1])<1e-9)
  const avenue=snapshot.roads.find(q=>q.index===2633)
  assert.equal(avenue.name,'Avenida Robert Smith')
  const normal=[-Math.sin(angle),Math.cos(angle)]
  const towardAvenue=[avenue.p[0]-wall.x,avenue.p[1]-wall.z]
  assert.ok(normal[0]*towardAvenue[0]+normal[1]*towardAvenue[1]>0)
})

test('Minho north wall retains the three groups, eight bays and two ground doors',()=>{
  assert.equal(groups.length,3)
  assert.equal(bays.length,8)
  for(const x of groups){
    assert.equal(ray(x,1.1625),Finish.glass)
    assert.equal(ray(x,6.93),Finish.glass)
    const pier=ray.hit(x-6.896,7,4)
    assert.ok(pier&&pier.z>.4,'Missing glazed-group pier at '+x)
  }
  const doorBays=[]
  for(const [j,x] of bays.entries()){
    const pier=ray.hit(x,7,4)
    assert.ok(pier&&pier.z>.15,'Missing bay pier at '+j)
    if(!(j%2)){
      const windowX=x-5.966
      assert.equal(ray(windowX,4.48),Finish.glass)
      assert.equal(ray(windowX,5.52),Finish.glass)
      // The source curtain has two rows, with a metal transom between them.
      assert.equal(ray(windowX,5),Finish.metal)
    }
    const door=ray.hit(x-4.852,1.5,4)
    if(door&&door.z>.2) doorBays.push(j)
  }
  assert.deepEqual(doorBays,[3,6])
  // A solid portion of bay one exposes the brown backing and a rib, rather
  // than the bare source wall. Rib pitch is an owner-view inference.
  const backing=ray.hit(11.5,7,4),rib=ray.hit(11.5,4.03,4)
  assert.ok(backing&&backing.z>.01)
  assert.ok(rib&&rib.z>backing.z)
})

test('Minho north wall work preserves both entrance axes in both directions',()=>{
  const at=frame(site.x,site.z,site.angle),walls=new Walls(mesh.blocks)
  for(const [u,v] of [[0,0],[117.46,1.254]]){
    for(const direction of [-1,1]) for(const distance of [3,8,14]){
      const [x,z]=at(u+.5,v+direction*distance)
      assert.ok(walls.clear({x,z}),`Blocked entrance ${u},${v} at ${direction*distance}`)
    }
  }
})
