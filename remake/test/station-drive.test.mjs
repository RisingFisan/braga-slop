import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3} from 'three'
import {CARS} from '../../src/vehicles/models.js'
import {importCity} from './compiled-city.mjs'
import {outbound} from '../tools/station-drive.mjs'
import {cell,Stream} from '../dist/cells.js'
import {bounds} from '../dist/district.js'
import {Car,start} from '../dist/drive.js'
import {furniture} from '../dist/scenery.js'
import {grade,roadMesh} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'

test('station steering targets connect over street mesh with Ria clearance across streamed seams',async()=>{
  const {chunks,metadata:{grid}}=importCity()
  const stream=new Stream(),ria=new Car(CARS[1])
  const load=async key=>{
    const {buildings,props,roads}=chunks.get(key)
    return {buildings,roads,blocks:furniture(grid,props,key).blocks}
  }
  function collision(){
    const tiles=[...stream.resident.values()]
    const buildings=new Map(tiles.flatMap(t=>t.buildings).map(b=>[b.row,b]))
    return new Walls([...buildings.values(),...tiles.flatMap(t=>t.blocks)],ria.spec.w/2+.065)
  }
  function check(walls,{x,z,a},seam=false){
    const key=cell(x,z).join(','),where=key+' at '+[x,z]
    assert.ok(stream.covers(x,z,8),where)
    const tile=stream.resident.get(key)
    // The straight chord at one bend clips the street edging. Require the
    // narrower asphalt mesh on both sides of every cell transition.
    const layer=seam?'asphalt':'street'
    if(!tile[layer]){
      const positions=roadMesh(grid,tile.roads.filter(r=>r.kind<6),seam?0:.24,bounds(key))
      const geometry=new BufferGeometry()
      geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
      tile[layer]=new Mesh(geometry)
    }
    const ray=new Raycaster(new Vector3(x,grade(grid,x,z)+2,z),new Vector3(0,-1,0))
    assert.ok(ray.intersectObject(tile[layer]).length,'No street under route centre in '+where)
    assert.ok(ria.fits(walls,x,z,a),'Blocked Ria in '+where)
  }

  // Probe straight links at both incident headings at each turn. The browser
  // steers towards these targets and rounds corners before reaching them.
  await stream.move(start.x,start.z,load)
  let walls=collision(),previous=start
  check(walls,start)
  for(const [u,v] of outbound){
    const {x,z}=previous,dx=u-x,dz=v-z,a=Math.atan2(dx,-dz)
    const steps=Math.ceil(Math.hypot(dx,dz)*4)
    assert.ok(steps>0,'Repeated steering target at '+[u,v])
    for(let i=0;i<=steps;i++){
      const next={x:x+dx*i/steps,z:z+dz*i/steps,a}
      if(String(cell(previous.x,previous.z))!==String(cell(next.x,next.z))){
        const pending=stream.move(next.x,next.z,load)
        check(walls,previous,true)
        check(walls,next,true)
        assert.ok(await pending)
        walls=collision()
        check(walls,previous,true)
        check(walls,next,true)
      }else check(walls,next)
      previous=next
    }
  }
})
