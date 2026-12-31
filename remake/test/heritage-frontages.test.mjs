import test from 'node:test'
import assert from 'node:assert/strict'
import {frame,inside} from '../../src/core/math.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {world,heritageHost,landmarkKey} from '../dist/world.js'
import {grade,step} from '../dist/terrain.js'
import {facade} from '../dist/authoring.js'
import {cellBaker} from '../dist/cellBaker.js'
import {Stream} from '../dist/cells.js'
import {Walls} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import reviewed from '../world/authored/city.json' with {type:'json'}
import {importCity} from './compiled-city.mjs'
import {landmarkRay} from './landmark-ray.mjs'
import {elevationProbe,footingRange} from './landmark-elevation.mjs'

const wing=world.promenade.find(s=>s.id==='episcopal'),{paco,coimbras,soutoChurch}=world
const snapshot=loadWorld()
const {chunks,metadata:{grid,skyline,footprints,landcover}}=importCity()
const local=s=>frame(s.x,s.z,s.angle)
const point=([x,z])=>({x,z})
const source=id=>snapshot.allBuildings.find(b=>b.id===id)
const far=Object.values(skyline).flatMap(tile=>tile.blocks)
const roofs=([x,z])=>far.filter(b=>inside(x,z,[b.slice(0,8)]))

// Count independent owners in the two packed map layers. A union alone
// conceals the duplicated Paço footprint, just as a single walk test does.
function coverage(packed,[x,z]){
  let count=0
  for(let i=0;i<packed.length;){
    const n=packed[i++],end=i+Math.abs(n)
    if(inside(x*10,z*10,[packed.slice(i,end)])) count+=Math.sign(n)
    i=end
  }
  return count
}

async function revisit(site,ids,check){
  const stream=new Stream(),bake=cellBaker(grid)
  const load=async key=>chunks.get(key)?.buildings.filter(b=>ids.includes(b.id))??[]
  for(let visit=0;visit<2;visit++){
    await stream.move(site.x,site.z,load)
    const rows=new Map([...stream.resident.values()].flat().map(b=>[b.row,b]))
    const packets=[...rows.values()].map(b=>bake(b.id===paco.building?facade(b,reviewed.edits['building/'+b.id]):b))
    const walls=new Walls(packets.flatMap(p=>p.walk??[p]))
    const rays=packets.map(p=>({id:p.source.id,ray:landmarkRay(p,site,grade(grid,site.x,site.z))}))
    const first=(...args)=>rays.flatMap(({id,ray})=>{
      const hit=ray.hit(...args)
      return hit?[{id,...hit}]:[]
    }).sort((a,b)=>a.distance-b.distance)[0]
    check(walls,first,packets)
    await stream.move(0,3000,load)
    assert.equal([...stream.resident.values()].flat().length,0)
  }
}

test('only the shared Braganças perimeter is cut from Paço, retaining the court and garden',async()=>{
  const palace=source(paco.building),outer=palace.rings[0],cut=heritageHost(palace)
  assert.deepEqual(source(wing.building).rings,[wing.ring])
  assert.deepEqual(cut.rings,[outer.slice(10,56)])
  assert.equal(cut.minX,-159.7)
  const changed=structuredClone(palace)
  changed.rings[0][0]+=.1
  assert.equal(heritageHost(changed),changed)
  assert.equal(landmarkKey({...changed,id:wing.building}),undefined)
  let low=Infinity,high=-Infinity
  for(let x=Math.floor(palace.minX/step)*step;x<=palace.maxX+step;x+=step)
    for(let z=Math.floor(palace.minZ/step)*step;z<=palace.maxZ+step;z+=step){
      low=Math.min(low,grade(grid,x,z))
      high=Math.max(high,grade(grid,x,z))
    }
  const bay=local(wing)(-10,1)
  assert.equal(coverage(footprints,bay),0)
  assert.equal(coverage(landcover.landmarks,bay),1)
  assert.deepEqual(roofs(bay).map(b=>b[11]),[wing.building])
  assert.equal(roofs([paco.x,paco.z]).length,0)
  for(const p of [[-121,-105],[-133,-146]]){
    assert.equal(coverage(footprints,p),1)
    assert.ok(roofs(p).length)
  }
  await revisit(wing,[wing.building,paco.building],(walls,first,packets)=>{
    const court=packets.find(p=>p.source.id===paco.building).source
    assert.deepEqual(court.rings,cut.rings)
    assert.equal(court.base,(low+high)/2)
    assert.ok(court.hiddenEdges.includes(22))
    assert.ok(packets.find(p=>p.source.id===wing.building).source.hiddenEdges.includes(0))
    assert.ok(walls.clear(paco)&&!walls.clear(point(bay)))
    assert.ok(walls.clear(point(local(wing)(0,2))))
    for(const [args,finish] of [[[0,1.6,10],Finish.timber],[[-10,1.6,10],Finish.timber],
      [[-10,3.8,10],Finish.carved],[[-10,30,1,0,-1,0],Finish.roof]]){
      const hit=first(...args)
      assert.equal(hit.id,wing.building)
      assert.equal(hit.finish,finish)
    }
  })
})

test('the open Coimbras apron reaches the timber leaves and stops at the chapel',async()=>{
  const apron=source(coimbras.apron.building),at=local(coimbras)
  assert.equal(heritageHost(apron),undefined)
  const changed=structuredClone(apron)
  changed.rings[0][0]+=.1
  assert.equal(heritageHost(changed),changed)
  const approach=at(-5,0)
  assert.equal(coverage(footprints,approach)+coverage(landcover.landmarks,approach),0)
  assert.equal(roofs(approach).length,0)
  assert.deepEqual(roofs(at(-3,0)).map(b=>b[11]),[coimbras.building])
  const base=grade(grid,coimbras.x,coimbras.z)
  const pad=[...at(-4.233,-.955),...at(-4.233,.955),...at(-3.473,.955),...at(-3.473,-.955)]
  const fit=footingRange(pad,elevationProbe(grid,chunks),base-.25,base+.141)
  assert.ok(fit.gap<=0&&fit.reveal>.1)
  await revisit(coimbras,[coimbras.building,apron.id,soutoChurch.building],(walls,first,packets)=>{
    assert.equal(packets.length,2)
    const from=point(at(-9,0)),to=point(at(-4.35,0))
    for(const [a,b] of [[from,to],[to,from]]){
      const p=walls.move(a,b.x-a.x,b.z-a.z,false)
      assert.ok(Math.hypot(p.x-b.x,p.z-b.z)<.001)
    }
    assert.ok(!walls.clear(point(at(-3.6,0))))
    // Sample between the spokes of the fanlight, then through the step
    // and its backing at the low end of the churchyard.
    for(const [h,v,finish,depth] of [[1.6,.2,Finish.timber,3.64],[2.4,.15,Finish.glass,3.656],
      [.11,.2,Finish.carved,4.249],[-.015,.9,Finish.carved,4.233]]){
      const hit=first(-9,h,v,1,0,0)
      assert.equal(hit.id,coimbras.building)
      assert.equal(hit.finish,finish)
      assert.ok(Math.abs(hit.x+depth)<.002)
    }
  })
})
