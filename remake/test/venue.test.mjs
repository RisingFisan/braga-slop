import test from 'node:test'
import assert from 'node:assert/strict'
import {world,validateWorld} from '../dist/world.js'
import {access,frontageEdge,inVenue,locateVenue,point} from '../dist/cafe.js'
import {bake} from '../dist/buildings.js'
import {entrance} from '../dist/shopfront.js'
import {Walls} from '../dist/walk.js'
import {loadWorld} from '../../tools/snapshot.mjs'

const shop=world.venues.find(v=>v.id==='bookshop')
const host=loadWorld().allBuildings.find(b=>b.id===shop.building)

test('each venue has a unique host, identity and usable counter position',()=>{
  for(const patch of [{id:world.cafe.id},{building:world.cafe.building},{service:shop.depth},{front:[]},{layout:'unknown'}])
    assert.throws(()=>validateWorld({...world,venues:[{...shop,...patch}]}))
})

test('reindexing a footprint preserves the frontage and a moved frontage stops import',()=>{
  const ring=host.rings[0],start=(shop.edge+1)*2
  const rotated=ring.slice(start).concat(ring.slice(0,start))
  const edge=frontageEdge(shop,rotated)
  assert.equal(edge,ring.length/2-1)
  assert.deepEqual(access(locateVenue({...shop,edge},rotated,()=>0)),access(locateVenue(shop,ring,()=>0)))
  rotated[0]+=.1
  assert.throws(()=>frontageEdge(shop,rotated),/changed frontage/)
})

test('bookshop doors admit walkers from either offset, keep vehicles out and block shelves',()=>{
  const base=locateVenue(shop,host.rings[0],()=>0)
  for(const offset of [-.6,.6]){
    const venue=entrance(base,{offset,door:1.2,steps:2})
    const packet=bake({...host,row:1,base:0,low:0,venue})
    const feet=new Walls(packet.walk)
    const {approach,inside,service}=access(venue)
    assert(inVenue(venue,inside.x,inside.z))
    assert(!new Walls([packet]).clear(inside))
    assert(!feet.clear(point(venue,0,0)))
    assert(!feet.clear(point(venue,1.85,1.7)))
    assert(!feet.clear(point(venue,-3,2)))
    assert(!feet.clear(point(venue,0,venue.service+.85)))
    for(const [a,b] of [[approach,inside],[inside,service]]){
      const p=feet.move(a,b.x-a.x,b.z-a.z,false)
      assert(Math.hypot(p.x-b.x,p.z-b.z)<1e-6)
    }
  }
})
