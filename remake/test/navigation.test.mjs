import test from 'node:test'
import assert from 'node:assert/strict'
import {directions,northMarker,sights} from '../dist/navigation.js'
import {importCity} from './compiled-city.mjs'
import {landmarkKey} from '../dist/world.js'
import {bake} from '../dist/buildings.js'
import {furniture} from '../dist/scenery.js'
import {chase,reach} from '../dist/chase.js'
import {bridgeFloor,onBridge} from '../dist/bridges.js'
import {sameiroFloor} from '../sites/sameiroSteps.mjs'
import {grade} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {windowAt} from '../dist/cells.js'
import {walk,pickup,distance} from '../dist/delivery.js'
import {world,validateWorld} from '../dist/world.js'

test('outdoor arrivals face their landmark or entrance instead of the previous heading',()=>{
  for(const id of ['picoto','sademiranda']){
    const sight=sights.find(s=>s.id===id)
    assert.ok(sight.arrivalPitch>0)
    const invalid=structuredClone(world)
    invalid.centre.sights.find(s=>s.id===id).arrivalPitch=NaN
    assert.throws(()=>validateWorld(invalid),/Invalid centre landmark/)
  }
  const targets={'santa-barbara':world.santaBarbara,camara:world.municipal,paco:world.paco,arcada:world.arcada,
    misericordia:{x:-169,z:-48.6},theatro:world.theatro,menagem:world.keep,
    'santa-cruz':world.santaCruz,'sao-marcos':world.saoMarcos,raio:world.raio,congregados:world.congregados,
    populo:world.populo,gnration:world.gnration,market:world.market}
  for(const [id,target] of Object.entries(targets)){
    const {point,facing}=sights.find(s=>s.id===id)
    assert.ok(Math.abs(facing-Math.atan2(target.x-point.x,point.z-target.z))<1e-6,id)
  }
})

test('outdoor sights connect to the centre and each other in both directions with GPS and collision',()=>{
  const {chunks,metadata:{grid}}=importCity()
  // Crossing the side of the upper stairs used to trap the return walk
  // from Sameiro. Check the support change separately from wall clearance.
  const approach=world.centre.sights.find(s=>s.id==='sameiro').walk.slice(-6)
  const height=(x,z)=>sameiroFloor(x,z)??grade(grid,x,z)
  // The old cut measured just 0.51 m with a 20 cm stride. Resolve the
  // narrow lip on the last riser, including the downhill approach.
  function worstStep(points){
    let worst=0
    for(const [i,[x,z]] of points.slice(1).entries()){
      const [u,v]=points[i]
      const count=Math.ceil(Math.hypot(x-u,z-v)/.05)
      let previous=height(u,v)
      for(let n=1;n<=count;n++){
        const y=height(u+(x-u)*n/count,v+(z-v)*n/count)
        worst=Math.max(worst,Math.abs(y-previous))
        previous=y
      }
    }
    return worst
  }
  assert.ok(worstStep([[4582,887],[4574,899],[4566,925]])>.55,'Probe misses the former Sameiro stair cut')
  for(const path of [approach,approach.slice().reverse()])
    assert.ok(worstStep(path)<=.55,'Sameiro landing exceeds the viewer step limit')
  // Stay on the mapped footbridge, including both short landing links.
  const approachEast=world.centre.sights.find(s=>s.id==='cegid').walk
  const crossing=approachEast.slice(approachEast.findIndex(([x])=>x===1699),approachEast.findIndex(([x])=>x===1819)+1)
  const {roads}=chunks.get('18,9')
  assert.equal(crossing.length,6)
  for(const path of [crossing,crossing.slice().reverse()]){
    let previous
    for(const [i,[x,z]] of path.slice(1).entries()){
      const [u,v]=path[i]
      const count=Math.ceil(Math.hypot(x-u,z-v)/.1)
      for(let n=0;n<=count;n++){
        const a=u+(x-u)*n/count,b=v+(z-v)*n/count
        const base=grade(grid,a,b)
        const y=onBridge(bridgeFloor(roads,a,b,previous),base,previous)??base
        if(previous!==undefined) assert.ok(Math.abs(y-previous)<=.55,'Unsafe bridge landing at '+[a,b])
        if(a>1760&&a<1810) assert.ok(y>base,'Route fell below the bridge')
        previous=y
      }
    }
  }
  const keys=new Set([...world.picoto.boardwalk,...world.centre.links.flat(),...world.centre.sights.flatMap(s=>s.walk),...world.centre.walk,...world.centre.fromCafe,
    ...world.centre.fromAvenue].flatMap(([x,z])=>windowAt(x,z)))
  const buildings=new Map([...keys].flatMap(k=>chunks.get(k).buildings.map(b=>[b.row,b])))
  const walls=new Walls([...[...buildings.values()].flatMap(b=>landmarkKey(b)!==undefined?bake(b,grid).walk:[b]),
    ...[...keys].flatMap(k=>furniture(grid,chunks.get(k).props,k).blocks)],.36)
  // A clear arrival alone can still trap the camera against the opposite
  // facade. Use the complete streamed collision set along the passage.
  const school=sights.find(s=>s.id==='domdiogo')
  const view=chase(walls,(x,z)=>grade(grid,x,z),school.point,school.facing,-.11,reach,1)
  assert.ok(view.visible&&walls.clear(view)&&view.distance>reach-.001)
  for(const {point,name} of sights){
    assert.ok(walls.clear(point),name)
    for(const other of [walk[0],walk[4],walk[17],pickup,...sights.map(s=>s.point)]){
      if(other===point) continue
      for(const [from,to] of [[point,other],[other,point]]){
        const path=directions(from,to,walls)
        assert.deepEqual(path?.at(-1),to,name)
        let p=from
        for(const q of path){
          const end=walls.move(p,q.x-p.x,q.z-p.z,false)
          assert.ok(distance(end,q)<.001,name+' blocked at '+[p.x,p.z,q.x,q.z])
          p=q
        }
      }
    }
  }
})

test('station directions rejoin the centre from either direction and along every leg',()=>{
  const station=world.station.walk.map(([x,z])=>({x,z}))
  const terminus=station.at(-1)
  assert.deepEqual(world.destinations.at(-1).point,terminus)
  for(const [i,p] of station.slice(1).entries()){
    const q=station[i],mid={x:(p.x+q.x)/2,z:(p.z+q.z)/2}
    for(const end of [walk[1],pickup,terminus]){
      const path=directions(mid,end)
      assert.deepEqual(path.at(-1),end)
      assert.ok(distance(mid,path[0])>=2)
    }
  }
  for(const {point} of world.destinations){
    for(const [from,to] of [[point,walk[17]],[walk[17],point]]){
      const path=directions(from,to)
      assert.ok(path.some(p=>distance(p,walk[0])<.01))
      assert.deepEqual(path.at(-1),to)
    }
  }
})

test('station stops need distinct identities, known categories and a continuous route',()=>{
  const {station}=world
  for(const patch of [{id:world.cafe.id},{at:999},{category:'typo'}]){
    const stops=station.stops.map((s,i)=>i?s:{...s,...patch})
    assert.throws(()=>validateWorld({...world,station:{...station,stops}}))
  }
  const walk=[[0,0],...station.walk.slice(1)]
  assert.throws(()=>validateWorld({...world,station:{...station,walk}}))
})

test('centre waypoints connect in both directions and distant destinations use a bearing',()=>{
  const stops=[...world.centre.stops.map(({at})=>walk[at]),pickup]
  for(const start of stops) for(const end of stops){
    if(start===end) continue
    const path=directions(start,end)
    assert.deepEqual(path.at(-1),end)
    assert.ok(distance(start,path[0])>=2)
    assert.ok(path.reduce((length,p,i)=>length+distance(path[i-1]??start,p),0)<900)
  }
  assert.equal(directions(pickup,{x:pickup.x,z:pickup.z+1000}),undefined)
})

test('north stays on the minimap border for all camera headings',()=>{
  for(const [i,[x,y]] of [[220,0],[0,120],[220,240],[440,120]].entries()){
    const n=northMarker(i*Math.PI/2,440,240)
    assert.ok(Math.hypot(n.x-x,n.y-y)<1e-6)
  }
  for(let i=-180;i<=180;i++){
    const {x,y}=northMarker(i*Math.PI/180,440,240)
    assert.ok(Math.abs(Math.max(Math.abs(x-220)/220,Math.abs(y-120)/120)-1)<1e-6)
  }
})
