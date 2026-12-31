import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3} from 'three'
import {CARS} from '../shared/vehicles/models.js'
import {importCity} from './compiled-city.mjs'
import {cityRoutes} from '../dist/world/routes.js'
import {returnWalk} from '../tools/station-return.mjs'
import {loadWorld} from '../../tools/snapshot.mjs'
import {world} from '../dist/world.js'
import {outbound} from '../tools/station-drive.mjs'
import {cell,Stream} from '../dist/cells.js'
import {bounds} from '../dist/district.js'
import {Car,start} from '../dist/drive.js'
import {furniture} from '../dist/scenery.js'
import {grade,roadMesh} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'

const {chunks,metadata}=importCity()
const {grid,overview,routing}=metadata
const route=cityRoutes(overview,routing)
const parking={x:-710.4,z:45.7}
const returnDrive=route(parking,start,true).map(({x,z})=>[x,z])

test('station steering targets follow the directed GPS route in order',()=>{
  const path=[start,...route(start,parking,true)]
  let i=1
  // Allow the steering line to round corners. Advance along the GPS path
  // only forwards, so a detour against one-way traffic fails the check.
  for(const [x,z] of outbound){
    for(;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
      if(Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<3) break
    }
    assert.ok(i<path.length,'Station target left directed route at '+[x,z])
  }
})

test('station steering targets connect over street mesh with Ria clearance across streamed seams',
  ()=>checkDrive(start,outbound))

test('GPS return via Rua Andrade Corvo clears walls and streets across streamed seams',
  ()=>checkDrive({...parking,a:0},returnDrive))

async function checkDrive(origin,points){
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
  await stream.move(origin.x,origin.z,load)
  let walls=collision(),previous=origin
  check(walls,origin)
  for(const [u,v] of points){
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
}

test('the station return takes Rua Andrade Corvo and ends at the starting car park',()=>{
  assert.ok(returnDrive.some(([x,z])=>Math.hypot(x+556,z+.2)<1))
  const [x,z]=returnDrive.at(-1)
  assert.ok(Math.hypot(x-start.x,z-start.z)<2)
  assert.ok(Math.hypot(outbound.at(-1)[0]-parking.x,outbound.at(-1)[1]-parking.z)<1)
})

test('alternative return walk connects the GPS destination to Arco da Porta Nova',()=>{
  const [x,z]=world.station.walk.at(-1)
  assert.ok(Math.hypot(returnWalk[0][0]-x,returnWalk[0][1]-z)<1)
  assert.ok(returnWalk.some(([x,z])=>Math.hypot(x+762,z-63.5)<1))
  const city=loadWorld()
  const walls=new Walls(world.station.exteriors.map(({building})=>city.byId.get(building)),.36)
  for(const path of [returnWalk,[...returnWalk].reverse()]){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i]
      const end=walls.move({x,z},u-x,v-z,false)
      assert.ok(walls.clear({x,z})&&walls.clear({x:u,z:v})&&Math.hypot(end.x-u,end.z-v)<.001,
        'Return obstructed near '+[x,z,u,v])
    }
  }
})
