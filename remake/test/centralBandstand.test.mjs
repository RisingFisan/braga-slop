import test from 'node:test'
import assert from 'node:assert/strict'
import {centralBandstand} from '../sites/centralBandstand.mjs'
import {world} from '../dist/world.js'
import {grade} from '../dist/terrain.js'
import {furniture} from '../dist/scenery.js'
import {Walls} from '../dist/walk.js'
import {cell} from '../dist/cells.js'
import {importCity} from './compiled-city.mjs'

test('Avenida Central bandstand fits the apron and returns with its plinth after eviction',()=>{
  const {metadata:{grid}}=importCity()
  const site=world.centralBandstand,{x,z}=site,key=cell(x,z).join(',')
  const ground=grade(grid,x,z),mesh=centralBandstand(site,ground)
  assert.ok(mesh.positions.every(Number.isFinite))
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.equal(mesh.masonry.length,mesh.positions.length/3)
  assert.ok(mesh.indices.every(i=>i>=0&&i<mesh.positions.length/3))
  const ring=mesh.blocks[0].rings[0]
  assert.equal(ring.length,16)
  for(let i=0;i<ring.length;i+=2){
    const y=grade(grid,ring[i],ring[i+1])
    assert.ok(y>ground-.18&&y<ground+.15)
  }
  const load=()=>furniture(grid,[],key)
  const first=load()
  assert.deepEqual(first,load())
  assert.equal(first.blocks.filter(b=>JSON.stringify(b.rings[0])===JSON.stringify(ring)).length,1)
  const walls=new Walls(first.blocks,.36)
  assert.ok(!walls.clear({x,z}))
  for(const [x,z] of [[240.8,-159.7],[239.5,-180.9],[247.9,-190.1],[256.3,-182.7],[257.7,-160.9]])
    assert.ok(walls.clear({x,z}))
  assert.ok(new Walls(furniture(grid,[],'1,-2').blocks,.36).clear({x,z}))
})
