import test from 'node:test'
import assert from 'node:assert/strict'
import {frame} from '../../src/core/math.js'
import {commercial} from '../sites/commercial.mjs'
import {Finish} from '../sites/finishes.mjs'
import {bridgeFloor,deckSurface,onBridge} from '../dist/bridges.js'
import {bounds} from '../dist/district.js'
import {sidewalkHeight} from '../dist/sidewalk.js'
import {grade} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'
import {importCity} from './compiled-city.mjs'
import {edgeSamples,elevationProbe} from './landmark-elevation.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const {metadata:{grid},chunks}=importCity()
const floor=(x,z)=>grade(grid,x,z),support=elevationProbe(grid,chunks)
function exterior(id,key){
  const site=world.commercial.find(s=>s.id===id)
  const host=chunks.get(key).buildings.find(b=>b.id===site.building)
  const mesh=commercial(site,host,floor)
  return {site,mesh,walls:new Walls(mesh.blocks)}
}

test('IPCA keeps both trees clear of the canopy and its supports across the cell boundary',()=>{
  const {site,mesh,walls}=exterior('ipca','3,9')
  const ray=landmarkRay(mesh,{x:0,z:0,angle:0},0)
  for(const [key,x,z] of [['3,9',331.66,871.24],['3,8',327.76,857.44]]){
    const tree=chunks.get(key).props.find(p=>p.kind==='tree'&&p.x===x&&p.z===z)
    assert.ok(tree)
    const y=support(x,z).y+1
    // Include trunk taper and lean at the soffit, not just the centreline.
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,r=.4*tree.scale
      assert.equal(ray(x+r*Math.cos(a),y,z+r*Math.sin(a),0,1,0),undefined)
    }
    assert.ok(walls.clear({x,z}))
  }
  const at=frame(site.x,site.z,site.angle)
  const [x,z]=at(-2.083,2.818)
  assert.equal(ray(x,floor(x,z)+1,z,0,1,0),Finish.carved)
  assert.ok(walls.clear({x,z}))
  const [u,v]=at(6.95,2.818)
  assert.ok(!walls.clear({x:u,z:v}))
  assert.equal(ray(u,floor(u,v)+1,v+2),Finish.carved)
})

test('Braga Parque footbridge turns above the lower walk and descends beside the glazing',()=>{
  const key='15,-9',roads=chunks.get(key).roads.filter(r=>r.deck)
  const {site,mesh,walls}=exterior('bragaparque',key)
  const span=roads.find(r=>r.way===146497014)
  const landing=[span.u,span.v],foot=[1514.3,-851]
  const top=bridgeFloor(roads,...landing)
  assert.ok(Math.abs(top-5.38)<.001)
  const ray=landmarkRay(mesh,site,floor(site.x,site.z))
  const sill=ray.hit(-38.88,0,.24,0,1,0)
  assert.equal(sill.finish,Finish.metal)
  assert.ok(sill.y+floor(site.x,site.z)>top+2)
  assert.equal(ray(-38.88,sill.y+.8,2),Finish.glass)

  const path=[...edgeSamples([span.x,span.z],landing),...edgeSamples(landing,foot),
    ...edgeSamples(foot,[1511.8,-850.8])]
  for(const [run,points] of [[roads,path],[structuredClone(roads),path.toReversed()]]){
    const drawn=run.flatMap(r=>deckSurface(r,bounds(key)))
    let previous
    for(const [x,z] of points){
      const {terrain,y:ground}=support(x,z)
      const y=onBridge(bridgeFloor(run,x,z,previous),terrain,previous)??ground
      assert.ok(walls.clear({x,z}))
      const visible=sidewalkHeight([drawn],x,z)??ground
      assert.ok(Math.abs(visible-y)<.001&&y>=ground-.001)
      if(previous!==undefined) assert.ok(Math.abs(y-previous)<.2)
      previous=y
    }
  }
  assert.ok(Math.abs(bridgeFloor(roads,...foot)-support(...foot).y)<.01)
  // The mapped footway and both carriageways must still pass beneath it.
  for(const x of [1472.4,1484.2,1512.84]){
    const z=span.z+(span.v-span.z)*(x-span.x)/(span.u-span.x)
    const high=bridgeFloor(roads,x,z),low=support(x,z).y
    assert.ok(high-low>5)
    assert.equal(onBridge(high,floor(x,z),low),undefined)
  }
})
