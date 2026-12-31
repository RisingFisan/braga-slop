import assert from 'node:assert/strict'
import test from 'node:test'
import {loadWorld} from '../../tools/snapshot.mjs'
import {hillPoint,localHill} from '../shared/world/sites/hills.js'
import {stairGrade} from '../sites/escadaria.mjs'
import {Finish} from '../sites/finishes.mjs'
import {cell,Stream} from '../dist/cells.js'
import {movePlayer} from '../dist/movement.js'
import {outdoorFloor,outdoorMeshes} from '../dist/outdoors.js'
import {grade} from '../dist/terrain.js'
import {eyeHeight,Walls} from '../dist/walk.js'
import {districtTerrain} from '../compiler/districtTerrain.mjs'
import {world} from '../dist/world.js'
import {landmarkRay} from './landmark-ray.mjs'

const site=world.escadaria,key=cell(site.x,site.z).join(',')
const base=179.12,riser=2.1/15
const at=(u,v)=>{
  const [x,z]=hillPoint(u,v)
  return {x,z}
}
const walk={forward:1,right:0,turn:0,fast:false,rise:0}
const allow=()=>true

test('holding forward walks both Bom Jesus lanes up and down all 16 flights, including after reload',async()=>{
  const {grid}=districtTerrain(loadWorld()),ground=(x,z)=>grade(grid,x,z)
  const stream=new Stream()
  const load=async k=>outdoorMeshes(grid,k)
  for(const fast of [false,true]){
    await stream.move(site.x,site.z,load)
    // The funicular shares this cell. Collide with every packet and check
    // the first visible surface underfoot regardless of their load order.
    const meshes=stream.resident.get(key)
    const walls=new Walls(meshes.flatMap(m=>m.blocks)),rays=meshes.map(m=>landmarkRay(m,site,base))
    for(const side of [-1,1]) for(const dir of [-1,1]){
      const p=at(side*.72,dir===1?-1:75),yaw=site.angle+(dir===1?0:Math.PI)
      const dt=fast ? .05 : 1/60,stepLength=dt*(fast?5.4:1.75)
      const treads=new Set(),input={...walk,fast}
      let previous=outdoorFloor(p.x,p.z,ground)??ground(p.x,p.z),onStairs=false,finished=false
      for(let i=0;i<210/stepLength;i++){
        const {x,z}=p
        const height=movePlayer(p,true,eyeHeight,yaw,dt,input,stream.covers(x,z,8),walls,allow)
        const {u,v}=localHill(p.x,p.z)
        const floor=outdoorFloor(p.x,p.z,ground)
        const y=floor??ground(p.x,p.z)
        assert.equal(height,eyeHeight)
        assert.ok(walls.clear(p)&&Math.hypot(p.x-x,p.z-z)<=stepLength+1e-8)
        assert.ok(Math.abs(y-previous)<=riser,'jump larger than a riser')
        if(onStairs&&floor!==undefined) assert.ok((y-previous)*dir>=-1e-8,'reversed on a flight')
        previous=y
        onStairs=floor!==undefined
        if(v>=0&&v<=74){
          assert.ok(floor>ground(p.x,p.z))
          if(Math.abs(u)>1.6&&Math.abs(u)<8.3){
            assert.equal(Math.sign(u),side)
            const tread=Math.floor((y-base)/riser)
            // Sample the visible stone halfway up every flight. Its 2 cm
            // projecting nose can add a little over 6 mm to the rise.
            if(tread%15===7&&!treads.has(tread)){
              const hit=rays.map(ray=>ray.hit(u,y+height-base,-v,0,-1,0)).filter(Boolean)
                .sort((a,b)=>a.distance-b.distance)[0]
              assert.equal(hit?.finish,Finish.carved)
              const gap=height-hit.distance
              assert.ok(gap>=-.001&&gap<=riser+.02*2.1/6.7+.001)
            }
            treads.add(tread)
          }
        }
        if(dir===1?v>=75:v<=-1){finished=true;break}
      }
      assert.ok(finished,JSON.stringify({side,dir,fast,...localHill(p.x,p.z)}))
      assert.deepEqual([...treads],Array.from({length:240},(_,i)=>dir===1?i:239-i))
    }
    // From the edge of a tread the turn around the plinth can be closer
    // than the middle of the flight. Resuming must not take a step back.
    for(const side of [-1,1]) for(const [u,v,dir] of [[7.8,2.7,-1],[8.1,4.5,1]]){
      const p=at(side*u,v),yaw=site.angle+(dir===1?0:Math.PI)
      const before=outdoorFloor(p.x,p.z,ground)
      movePlayer(p,true,eyeHeight,yaw,.05,{...walk,fast},true,walls,allow)
      assert.ok((outdoorFloor(p.x,p.z,ground)-before)*dir>0)
    }
    await stream.move(0,0,async()=>[])
    assert.ok(!stream.resident.has(key))
  }
})

test('manual input, flight, other locations and movement vetoes keep their normal behaviour',()=>{
  const empty=new Walls([]),yaw=site.angle
  const tread=at(4,1.5)
  for(const [keys,angle=yaw,start=tread,walking=true] of [
    [{forward:0}],[{forward:-1}],[{right:1}],[{right:-.1}],[{turn:1}],
    [{},yaw+.6],[{},yaw-Math.PI/2],[{},yaw,at(5,42)],[{},yaw,at(.72,-1)],[{},yaw,tread,false]
  ]){
    const input={...walk,...keys}
    const p={...start},control={x:0,z:0}
    for(const q of [p,control]) movePlayer(q,walking,eyeHeight,angle,.05,input,true,empty,allow)
    assert.ok(Math.hypot(p.x-start.x-control.x,p.z-start.z-control.z)<1e-9)
  }
  for(const covered of [false,true]){
    const p={...tread}
    movePlayer(p,true,eyeHeight,yaw,.05,walk,covered,empty,()=>!covered)
    assert.deepEqual(p,tread)
  }
  const blocker=[...hillPoint(5,.5),...hillPoint(5.1,.5),...hillPoint(5.1,2.5),...hillPoint(5,2.5)]
  const walls=empty.withObstacle({rings:[blocker]})
  const p={...tread}
  for(let i=0;i<20;i++) movePlayer(p,true,eyeHeight,yaw,.05,walk,true,walls,allow)
  const {u}=localHill(p.x,p.z)
  assert.ok(walls.clear(p)&&u>4.5&&u<5)
})
