import test from 'node:test'
import assert from 'node:assert/strict'
import {market} from '../sites/market.mjs'
import {marketXY} from '../shared/world/sites/market.js'
import {bake} from '../dist/buildings.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'

test('both market entrances have raised stonework and clear space below the canopy',()=>{
  const {positions,blocks}=market({x:0,z:0,angle:0},0)
  assert.equal(blocks.length,11)
  for(const s of [-1,1]){
    const ribs=new Set()
    let glazing=false,frame=false
    for(let i=0;i<positions.length;i+=3){
      const x=Math.abs(positions[i]),y=positions[i+1],depth=s*(positions[i+2]+35.83)
      if(y>6.1&&y<8.3&&depth>38.6&&x<7.5) ribs.add(x.toFixed(2))
      if(x<4.4&&y<2.5&&depth>36.5) assert.fail('obstruction in the entry recess')
      if(x<4.4&&y>.2&&y<3){
        if(Math.abs(depth-36.2)<.001) glazing=true
        if(depth>36.3&&x>1) frame=true
      }
    }
    assert.ok(ribs.size>=30)
    assert.ok(glazing&&frame)
  }
})

test('market gates and piers block both approaches while the canopies remain accessible',()=>{
  const site=world.market,mesh=market(site,3)
  const packet=bake({id:site.building,base:3,rings:[],row:1})
  assert.deepEqual(packet.walk,mesh.blocks)
  assert.ok(packet.positions.every(Number.isFinite)&&packet.colors.every(Number.isFinite))
  assert.equal(packet.positions.length,packet.colors.length)
  assert.ok(packet.indices.length>0&&packet.indices.every(i=>i<packet.positions.length/3))
  const walls=new Walls(packet.walk)
  const clear=(u,v)=>{
    const [x,z]=marketXY(u,v)
    return walls.clear({x,z})
  }
  assert.ok(walls.clear({x:-207.5,z:-424.5}))
  for(const s of [-1,1]){
    assert.ok(clear(0,-35.83+s*37.44))
    assert.ok(!clear(0,-35.83+s*35.8))
    assert.ok(!clear(10,-35.83+s*36.5))
    assert.ok(clear(10,-35.83+s*37.1))
    for(const j of [-1,1]) assert.ok(!clear(j*5.096,-35.83+s*37.44))
  }
})
