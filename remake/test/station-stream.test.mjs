import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3} from 'three'
import {importCity} from './compiled-city.mjs'
import {cell,Stream,windowAt} from '../dist/cells.js'
import {bounds} from '../dist/district.js'
import {furniture} from '../dist/scenery.js'
import {grade,groundMesh} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'

test('station walk keeps ground and collision across seams through eviction and return',async()=>{
  const {chunks,metadata:{grid}}=importCity()
  const stream=new Stream()
  const load=async key=>{
    const {buildings,props}=chunks.get(key)
    const {positions,indices}=groundMesh(grid,bounds(key))
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
    geometry.setIndex(indices)
    return {ground:new Mesh(geometry),buildings,blocks:furniture(grid,props,key).blocks}
  }
  function collision(){
    const tiles=[...stream.resident.values()]
    const buildings=new Map(tiles.flatMap(t=>t.buildings).map(b=>[b.row,b]))
    return new Walls([...buildings.values(),...tiles.flatMap(t=>t.blocks)])
  }
  function check(walls,{x,z}){
    const key=cell(x,z).join(',')
    assert.ok(stream.covers(x,z,8),key)
    const tile=stream.resident.get(key)
    assert.ok(tile,key)
    const height=grade(grid,x,z)
    const ray=new Raycaster(new Vector3(x,height+2,z),new Vector3(0,-1,0))
    const [hit]=ray.intersectObject(tile.ground)
    assert.ok(hit&&Math.abs(hit.point.y-height)<.001,'Missing or uneven ground in '+key)
    assert.ok(walls.clear({x,z}),'Blocked walk in '+key)
    // An empty collision set would also pass the clearance check.
    const [u,v]=chunks.get(key).buildings[0].rings[0]
    assert.equal(walls.clear({x:u,z:v}),false,'Missing wall in '+key)
  }

  const {walk}=world.station
  const [x,z]=walk.at(-1)
  await stream.move(x,z,load)
  const station=new Map(stream.resident)
  let walls=collision(),previous={x,z}
  check(walls,previous)
  for(const path of [[...walk].reverse(),walk]){
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[u,v]=path[i]
      const steps=Math.ceil(Math.hypot(u-a,v-b)*2)
      for(let j=1;j<=steps;j++){
        const next={x:a+(u-a)*j/steps,z:b+(v-b)*j/steps}
        const end=walls.move(previous,next.x-previous.x,next.z-previous.z,false)
        assert.ok(Math.hypot(end.x-next.x,end.z-next.z)<.001,'Blocked at '+[next.x,next.z])
        if(String(cell(previous.x,previous.z))!==String(cell(next.x,next.z))){
          const pending=stream.move(next.x,next.z,load)
          check(walls,previous)
          check(walls,next)
          assert.ok(await pending)
          assert.deepEqual([...stream.resident.keys()],windowAt(next.x,next.z))
          walls=collision()
          check(walls,previous)
          check(walls,next)
        }
        previous=next
      }
    }
    if(path!==walk) for(const key of station.keys()) assert.ok(!stream.resident.has(key),key)
  }
  for(const [key,tile] of station){
    assert.ok(stream.resident.has(key))
    assert.notEqual(stream.resident.get(key),tile)
  }
  check(walls,previous)
})
