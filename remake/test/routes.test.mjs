import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cityRoutes} from '../dist/world/routes.js'
import {routeIndex} from '../compiler/routing.mjs'
import {Walls} from '../dist/walk.js'

const point=(x,z=0)=>({x,z})
const road=(x,z,u,v,flags=0)=>({x,z,u,v,width:5,kind:3,activity:{flags,info:0}})
const network=roads=>cityRoutes(roads.map(r=>[r.x,r.z,r.u,r.v,r.width]),routeIndex(roads,()=>0))

test('directions distinguish one-way driving and walking including partial first and last edges',()=>{
  const route=network([road(0,0,100,0,1),road(100,0,100,100),road(100,100,0,100),road(0,100,0,0)])
  const start=point(20),end=point(80)
  assert.deepEqual(route(start,end,true),[end])
  assert.deepEqual(route(end,start,true),[point(100),point(100,100),point(0,100),point(0),start])
  assert.deepEqual(route(end,start,false),[start])
  assert.equal(network([road(0,0,100,0,1)])(end,start,true),undefined)
  assert.equal(network([{...road(0,0,100,0),activity:null}])(start,end),undefined)
})

test('decks and crossing streets stay disconnected until a shared landing',()=>{
  const deck={...road(100,0,100,100),deck:{profile:[[0,5],[100,0]]}}
  const route=network([road(0,0,100,0),deck,road(100,100,200,100)])
  assert.equal(route(point(5),point(100,90)),undefined)
  assert.ok(route(point(100,20),point(190,100)))
  const crossing=network([road(0,0,200,0),road(100,-100,100,100)])
  assert.equal(crossing(point(1),point(100,95)),undefined)
})

test('a live obstruction suppresses the route until undo, including after a fresh graph load',()=>{
  const roads=[road(0,0,100,0),road(100,0,200,0)]
  const blocked=new Walls([{rings:[[120,-1,125,-1,125,1,120,1]]}])
  for(const route of [network(roads),network(roads)]){
    for(const [a,b] of [[point(2),point(198)],[point(198),point(2)]]){
      const path=route(a,b,false,new Walls([]))
      assert.deepEqual(path,[point(100),b])
      assert.equal(route(a,b,false,blocked),undefined)
      assert.deepEqual(route(a,b,false,new Walls([])),path)
    }
  }
})

test('named detours at the station and Avenida Central reach the arch both ways',async()=>{
  const {readFileSync}=await import('node:fs')
  const {walk}=await import('../dist/world/itineraries.js')
  const {directions}=await import('../dist/navigation.js')
  const directory=process.env.BRAGA_TEST_IMPORT??(await (await import('../world-compiler.mjs')).loadImport()).directory
  const {overview,routing,streetNames}=JSON.parse(readFileSync(directory+'/metadata.json','utf8'))
  const route=cityRoutes(overview,routing)
  for(const [name,x,z] of [['Largo da Estação',-727.45,100.6],['Avenida Central',194.1,-197.9]]){
    const p={x,z}
    assert.ok(overview.some(([a,b,c,d,,id])=>streetNames[id]===name&&Math.hypot((a+c)/2-x,(b+d)/2-z)<.01))
    assert.equal(directions(p,walk[0]),undefined)
    for(const [start,end] of [[p,walk[0]],[walk[0],p]]){
      const path=route(start,end)
      assert.ok(path.length>2)
      assert.deepEqual(path.at(-1),end)
    }
  }
})
