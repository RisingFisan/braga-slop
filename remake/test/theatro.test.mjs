import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {world,landmarkKey} from '../dist/world.js'
import {cell} from '../dist/cells.js'
import {Walls} from '../dist/walk.js'
import {grade,sampleGrid} from '../dist/terrain.js'
import {bake} from '../dist/buildings.js'
import {theatro,theatroBeds} from '../sites/theatro.mjs'

test('Theatro Circo keeps the two outlines and leaves both approaches clear',()=>{
  const snapshot=loadWorld(),site=world.theatro
  const main=snapshot.byId.get(site.building)
  const wing=snapshot.buildings.query(216.85,50.4,1).find(h=>!h.id&&h.seed===site.wingSeed)
  assert.equal(landmarkKey(wing),-site.wingSeed)
  assert.equal(landmarkKey({...wing,seed:1}),undefined)
  assert.equal(landmarkKey({...wing,rings:main.rings}),undefined)
  const grid=sampleGrid((x,z)=>snapshot.height(x,z)),floor=(x,z)=>grade(grid,x,z)
  const blocks=[]
  for(const host of [main,wing]){
    const mesh=theatro(site,host,floor,host===wing)
    assert.equal(mesh.blocks.length,host===wing?5:2)
    assert.deepEqual(mesh.blocks[0].rings,host.rings)
    assert.equal(mesh.positions.length,mesh.colors.length)
    assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
    assert.ok(mesh.indices.every(n=>n>=0&&n<mesh.positions.length/3))
    assert.ok(mesh.indices.length<(host===wing?7500:15000)*3)
    const packet=bake({...host,base:host.ground,low:host.ground-1,row:1},grid)
    assert.deepEqual(packet.walk,mesh.blocks)
    assert.deepEqual(packet.positions,new Float32Array(mesh.positions))
    blocks.push(...mesh.blocks)
  }
  const beds=theatroBeds(site,floor),owner=cell(site.x,site.z)
  assert.equal(beds.blocks.length,8)
  assert.ok(beds.indices.length<7500*3)
  assert.equal(beds.positions.length,beds.colors.length)
  assert.ok(beds.positions.every(Number.isFinite)&&beds.colors.every(Number.isFinite))
  assert.deepEqual(beds,theatroBeds(site,floor))
  for(const {rings:[r]} of beds.blocks){
    const area=snapshot.areas.query(r[0],r[1],1).find(a=>a.kind===3&&a.rings[0].join()===r.join())
    assert.ok(area)
    for(let i=0;i<r.length;i+=2)
      assert.ok(cell(r[i],r[i+1]).every((c,j)=>Math.abs(c-owner[j])<=1))
  }
  blocks.push(...beds.blocks)
  const walls=new Walls(blocks,.8)
  for(const {rings:[r]} of blocks){
    const x=r.filter((_,i)=>!(i%2)).reduce((a,b)=>a+b)*2/r.length
    const z=r.filter((_,i)=>i%2).reduce((a,b)=>a+b)*2/r.length
    assert.ok(!walls.clear({x,z}))
  }
  const roads=snapshot.roads.filter(r=>[8764,8765,8766,8767,8769,8770,8787,8788].includes(r.index))
  assert.equal(roads.length,8)
  for(const {p,index} of roads) for(let i=2;i<p.length;i+=2){
    const [x,z,u,v]=p.slice(i-2,i+2)
    for(const [a,b,c,d] of [[x,z,u,v],[u,v,x,z]]){
      const end=walls.move({x:a,z:b},c-a,d-b,false)
      assert.ok(walls.clear({x:a,z:b})&&Math.hypot(end.x-c,end.z-d)<.001,'Blocked road '+index)
    }
  }
})
