import test from 'node:test'
import assert from 'node:assert/strict'
import {world,validateWorld} from '../dist/world.js'
import {sights,directions} from '../dist/navigation.js'
import {readSnapshot} from '../../tools/snapshot.mjs'
import {distance,walk} from '../dist/world/itineraries.js'
import {routeStops,parkForArrival} from '../dist/exploration.js'

const places=[...world.centre.stops.map(({at,id})=>({id,point:walk[at]})),...world.destinations,...sights]

test('exploration stop references are unique, known and independent of list order',()=>{
  const [route]=world.explorationRoutes
  for(const stops of [['arco','arco'],['arco'],['se','unknown']])
    assert.throws(()=>validateWorld({...world,explorationRoutes:[{...route,stops}]}),/Invalid exploration route/)
  assert.throws(()=>validateWorld({...world,explorationRoutes:[route,route]}),/Invalid exploration route/)
  const ids=new Set(world.explorationRoutes.flatMap(r=>r.stops))
  for(const id of ['bragashopping','ilha','bragaparque','station','campus','bom','sameiro','minho','nova']) assert.ok(ids.has(id),id)
  for(const route of world.explorationRoutes){
    const outbound=routeStops(route,[...places].reverse(),false)
    const inbound=routeStops(route,places,true)
    assert.deepEqual(outbound.map(p=>p.id),route.stops)
    for(const [i,p] of outbound.entries())assert.equal(p,inbound.at(-i-1))
  }
})

test('all exploration legs connect in both directions through existing walking routes',()=>{
  const missing=[]
  for(const route of world.explorationRoutes){
    for(const reverse of [false,true]){
      const stops=routeStops(route,places,reverse)
      for(const [i,end] of stops.slice(1).entries()){
        const from=stops[i]
        const path=directions(from.point,end.point)
        if(!path)missing.push([from.id,end.id])
        else assert.deepEqual(path.at(-1),end.point)
      }
    }
  }
  assert.deepEqual(missing,[])
})

test('avenue connectors follow mapped paths and avoid doubling back through the centre',()=>{
  const {roads}=readSnapshot().city
  for(const [a,b,limit,anchors] of [
    ['central','bragashopping',76,[[8785,-2],[9691,-2],[8790,2],[33,4],[5363,4]]],
    ['theatro','raio',260,[[8787,6],[8768,0],[8769,2]]]
  ]){
    const stops=[a,b].map(id=>places.find(p=>p.id===id).point)
    for(const [from,to] of [stops,[...stops].reverse()]){
      const path=directions(from,to)
      assert.ok(path.reduce((sum,p,i)=>sum+distance(path[i-1]??from,p),0)<limit,a)
      for(const [road,k] of anchors){
        const line=roads[road][5]
        assert.ok(path.some(p=>p.x===line.at(k)/10&&p.z===line.at(k+1)/10),String(road))
      }
    }
  }
})

test('the walking handoff only appears at the final road approach',()=>{
  const player={x:10,z:5},end={x:12,z:6},pin={x:19,z:14}
  assert.ok(parkForArrival(player,pin,[end]))
  assert.ok(!parkForArrival(player,pin,[player,end]))
  assert.ok(!parkForArrival(player,end,[end]))
  assert.ok(!parkForArrival(player,pin))
  assert.ok(!parkForArrival({x:20,z:25},pin,[end]))
})
