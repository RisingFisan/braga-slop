import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3} from 'three'
import {terrace} from '../sites/terraces.mjs'
import {importCity} from './compiled-city.mjs'
import {world} from '../dist/world.js'
import {Walls} from '../dist/walk.js'
import {Network} from '../dist/lanes.js'
import {Stream,windowAt} from '../dist/cells.js'
import {furniture} from '../dist/scenery.js'
import {grade,sampleGrid} from '../dist/terrain.js'

test('terrace seats, tables and umbrella stands have individual colliders and two-sided shade',()=>{
  const floor=(x,z)=>.085*x+.03*z
  for(const style of ['ivory','linen','sand','taupe','green','folded','bare']){
    const site={x:0,z:0,angle:0,style}
    const {blocks,positions,indices,colors}=terrace(site,floor)
    assert.ok(positions.length===colors.length&&positions.every(Number.isFinite)&&colors.every(Number.isFinite))
    assert.ok(indices.every(i=>i>=0&&i<positions.length/3))
    const walls=new Walls(blocks,.025)
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
    geometry.setIndex(indices)
    const mesh=new Mesh(geometry)
    const probe=(x,z,dy)=>new Raycaster(new Vector3(x,floor(x,z)+1.2,z),new Vector3(0,dy,0))
      .intersectObject(mesh)[0]
    const contact=[]
    for(let i=0;i<positions.length;i+=3){
      const x=positions[i],z=positions[i+2],h=positions[i+1]-floor(x,z)
      if(walls.clear({x,z})) assert.ok(h>2.05,style+' has unsupported or low geometry')
      if(h>=-.025&&h<=.001) contact.push([x,z])
    }
    let chairs=0,tables=0,stands=0,open=0
    for(const {rings:[ring]} of blocks){
      const x=(ring[0]+ring[4])/2,z=(ring[1]+ring[5])/2
      const hit=probe(x,z,-1)
      assert.ok(hit,style+' has an invisible obstacle')
      const height=1.2-hit.distance
      if(height>.7) tables++
      else if(height>.4){
        chairs++
        for(let i=0;i<ring.length;i+=2)
          assert.ok(contact.some(([u,v])=>Math.hypot(u-ring[i],v-ring[i+1])<.11),'Floating chair leg')
      }else{
        stands++
        // A folded umbrella must stand clear of its open neighbour.
        // Its cloth stays inside the four corners of its weighted base.
        let overhead=0
        for(let i=0;i<ring.length;i+=2) if(probe(ring[i],ring[i+1],1)) overhead++
        assert.ok(overhead===0||overhead===4,style+' has overlapping umbrellas')
        if(overhead) open++
      }
    }
    assert.ok(tables>=2&&chairs>=tables*2)
    assert.equal(stands,style==='bare'?0:style==='green'?3:1)
    assert.equal(open,style==='folded'||style==='bare'?0:1)
    if(style==='bare') assert.ok(new Walls(blocks).clear(site))
    geometry.dispose()
    mesh.material.dispose()
  }
})

test('Rua Dom Paio Mendes terraces face their hosts and leave both paved routes open',()=>{
  const {chunks,metadata:{grid}}=importCity()
  const sites=world.terraces
  const [owner]=windowAt(sites[0].x,sites[0].z)
  const {buildings,roads}=chunks.get(owner)
  const shopfronts=new Walls(buildings,1.1)
  const floor=(x,z)=>grade(grid,x,z)
  const blocks=[]
  for(const site of sites){
    const host=buildings.find(b=>b.id===site.building)
    assert.ok(host&&site.inferred)
    const hit=new Walls([host],.001).move(site,6*Math.sin(site.angle),-6*Math.cos(site.angle),false)
    assert.ok(Math.hypot(hit.x-site.x,hit.z-site.z)<5,'Check host orientation '+site.building)
    const result=terrace(site,floor)
    blocks.push(...result.blocks)
    for(const {rings:[ring]} of result.blocks) for(let j=0;j<ring.length;j+=2){
      assert.ok(shopfronts.clear({x:ring[j],z:ring[j+1]}),'Blocked shopfront '+site.building)
    }
  }
  // Include the west crossing and the north and south turns beside Sé.
  const adjoining=[1448,1449,16607,14295,11323,13173]
  const paths=roads.filter(r=>adjoining.includes(r.id))
  assert.deepEqual(new Set(paths.map(r=>r.id)),new Set(adjoining))
  for(const {x,z,u,v,width} of paths){
    const walls=new Walls(blocks,width/2)
    for(const [a,b,c,d] of [[x,z,u,v],[u,v,x,z]]){
      const end=walls.move({x:a,z:b},c-a,d-b,false)
      assert.ok(walls.clear({x:a,z:b})&&Math.hypot(end.x-c,end.z-d)<1e-5)
    }
  }
  const tiles=[{roads:paths}]
  assert.deepEqual(new Network(tiles,new Walls(blocks)).lanes,new Network(tiles).lanes)
})

test('terraces stream once and return grounded after eviction',async()=>{
  const grid=sampleGrid((x,z)=>.084*x+.018*z)
  const sites=world.terraces
  const {x,z}=sites[0],[owner]=windowAt(x,z)
  const stream=new Stream()
  const load=async key=>furniture(grid,[],key)
  const expected=sites.map(site=>terrace(site,(u,v)=>grade(grid,u,v)))
  const blocks=expected.flatMap(m=>m.blocks)
  await stream.move(x,z,load)
  const cell=stream.resident.get(owner)
  assert.equal(cell.blocks.length,blocks.length)
  assert.deepEqual(cell.blocks,blocks)
  assert.deepEqual(cell.positions,new Float32Array(expected.flatMap(m=>m.positions)))
  for(const [key,other] of stream.resident){
    if(key===owner) continue
    const walls=new Walls(other.blocks)
    for(const {rings:[ring]} of blocks) assert.ok(walls.clear({x:ring[0],z:ring[1]}))
  }
  await stream.move(x+400,z,load)
  assert.ok(!stream.resident.has(owner))
  await stream.move(x,z,load)
  assert.deepEqual(stream.resident.get(owner),cell)
})
