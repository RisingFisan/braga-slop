import test from 'node:test'
import assert from 'node:assert/strict'
import {importCity} from './compiled-city.mjs'
import {misericordia} from '../sites/misericordia.mjs'
import {Walls} from '../dist/walk.js'
import {bake} from '../dist/buildings.js'
import {world} from '../dist/world.js'
import {seAnnex,seChapel,seTower} from '../sites/seChapel.mjs'
import {furniture} from '../dist/scenery.js'
import {grade} from '../dist/terrain.js'
import {mercyHouse} from '../dist/mercyHouse.js'

const {chunks,metadata}=importCity()
test('Misericórdia keeps its street-facing steps and the full Rua Dom Diogo de Sousa passage',()=>{
  const source=chunks.get('-2,-1').buildings.find(b=>b.id===world.misericordia.building)
  assert.equal(source.id,160362963)
  const {positions,colors,indices,blocks}=misericordia(source)
  const packet=bake(source,metadata.grid)
  assert.deepEqual(packet.walk,blocks)
  assert.equal(packet.positions.length,positions.length)
  assert.ok(packet.positions.every((v,i)=>v===Math.fround(positions[i])))
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(indices.length%3===0&&indices.every(i=>i>=0&&i<positions.length/3))
  const ring=source.rings[0]
  const reordered=misericordia({...source,rings:[[...ring.slice(4),...ring.slice(0,4)]]})
  assert.equal(reordered.positions.length,positions.length)
  assert.ok(reordered.positions.every((v,i)=>v===positions[i]))
  const walls=new Walls(blocks)
  assert.ok(!walls.clear({x:-169,z:-33}),'rear nave')
  assert.ok(!walls.clear({x:-169,z:-50.7}),'central stairs')
  assert.ok(!walls.clear({x:-172.5,z:-49.1}),'west base')
  assert.ok(!walls.clear({x:-166,z:-49.8}),'east base')
  const a={x:-173.2,z:-52.5},b={x:-154,z:-54.5}
  for(const [from,to] of [[a,b],[b,a]]){
    const p=walls.move(from,to.x-from.x,to.z-from.z,false)
    assert.ok(Math.hypot(p.x-to.x,p.z-to.z)<.001)
  }
  // A sweep from the pedestrian axis stops on the projecting bottom tread.
  const stop=walls.move({x:-169,z:-53},0,6,false)
  assert.ok(stop.z< -51.25&&stop.z> -51.42)
})

test('north chapel, tower and the adjacent tree leave both approach paths clear',()=>{
  const tile=chunks.get('-2,-1'),site=world.seChapel
  const y=grade(metadata.grid,site.x,site.z)
  const chapel=seChapel(site,y)
  const scenery=furniture(metadata.grid,tile.props,'-2,-1')
  const shapes=[...scenery.blocks]
  for(const [id,build] of [[953084305,seAnnex],[953084310,seTower]]){
    const source=tile.buildings.find(b=>b.id===id)
    const packet=bake(source,metadata.grid)
    assert.equal(packet.positions.length,build(source).positions.length)
    assert.ok(packet.positions.every(Number.isFinite))
    assert.equal(packet.walk[0].rings[0].length,8)
    shapes.push(...packet.walk)
  }
  assert.ok(chapel.positions.every(Number.isFinite)&&chapel.colors.every(Number.isFinite))
  assert.ok(chapel.indices.every(i=>i>=0&&i<chapel.positions.length/3))
  // The horizontal bands must not bridge the central portal or lancet.
  // Check each front-facing band triangle in local wall coordinates.
  const cs=Math.cos(site.angle),sn=Math.sin(site.angle)
  for(let i=0;i<chapel.indices.length;i+=3){
    const points=chapel.indices.slice(i,i+3).map(index=>{
      const j=index*3,x=chapel.positions[j]-site.x,z=chapel.positions[j+2]-site.z
      return {u:x*cs+z*sn,h:chapel.positions[j+1]-y,d:z*cs-x*sn}
    })
    if(!points.every(p=>p.d>.3))continue
    for(const level of [3.41,6.91]){
      if(points.every(p=>p.h<level)||points.every(p=>p.h>level))continue
      assert.ok(points.every(p=>p.u<-.5)||points.every(p=>p.u>.5),'stonework crosses opening')
    }
  }
  const walls=new Walls(shapes)
  assert.ok(!walls.clear({x:-152.65,z:-45.95}),'bottom tread')
  assert.ok(!walls.clear({x:-152,z:-40}),'chapel')
  assert.ok(!walls.clear({x:-139,z:-45}),'tower')
  assert.ok(!walls.clear({x:-143,z:-37}),'adjoining wall')
  assert.ok(new Walls(chapel.blocks).clear({x:-144.2,z:-43.1}),'tree')
  for(const points of [
    [[-173.2,-52.5],[-154,-54.5],[-134.3,-57.2]],
    [[-154,-54.5],[-153.3,-50.2],[-153.1,-48.9],[-152.8,-47.2]],
    [[-134.3,-57.2],[-131.6,-35.7]]
  ]){
    for(const line of [points,[...points].reverse()])for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i]
      const end=walls.move({x,z},u-x,v-z,false)
      assert.ok(walls.clear({x,z})&&Math.hypot(end.x-u,end.z-v)<.001,'Blocked at '+[x,z,u,v])
    }
  }
})

test('ashlar frontage has two ground-following doors and four upper balcony decks',()=>{
  const site=world.mercyHouse
  const [x,z,u,v]=site.front
  const length=Math.hypot(u-x,v-z),sills=[]
  let decks=0
  mercyHouse(length,11.4,s=>{sills.push(s);return .1},(s,y,d)=>[s,y,d],(_,a,b,c,d)=>{
    assert.ok([a,b,c,d].flat().every(Number.isFinite))
    if([a,b,c,d].every(p=>p[2]===.54))decks++
  })
  assert.equal(sills.length,2)
  assert.equal(decks,4)
  assert.ok(sills[0]<length*.2&&Math.abs(sills[1]-length*.5)<1)
})
