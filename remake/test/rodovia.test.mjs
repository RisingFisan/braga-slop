import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {frame} from '../shared/core/math.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {cell} from '../dist/cells.js'
import {columns,rows} from '../dist/terrain.js'
import {furniture} from '../dist/scenery.js'
import {Finish} from '../sites/finishes.mjs'
import {rodovia} from '../sites/rodovia.mjs'

const sites=JSON.parse(readFileSync(new URL('../world/manifest.json',import.meta.url),'utf8')).rodovia

test('Rodovia keeps its playing surfaces, gates and public footpaths together',()=>{
  const world=loadWorld(),floor=(x,z)=>world.height(x,z)
  const blocks=[],surfaces=[]
  assert.deepEqual(sites.map(s=>s.part).sort(),['courts','east','main','pavilion','training'])
  for(const site of sites){
    const source=site.building?world.byId.get(site.building):{rings:[]}
    const mesh=rodovia(site,source,floor)
    const {positions:p,colors,masonry,indices}=mesh
    assert.ok(site.inferred)
    assert.ok(p.length===colors.length&&p.every(Number.isFinite)&&colors.every(Number.isFinite))
    assert.ok(masonry instanceof Uint8Array&&masonry.length===p.length/3&&masonry.some(Boolean))
    if(site.part==='training'||site.part==='pavilion')
      assert.ok(masonry.includes(Finish.plaster)&&masonry.includes(Finish.glass))
    if(!site.building) assert.ok(masonry.includes(site.part==='courts'?Finish.sand:Finish.grass))
    assert.ok(indices.length>0&&indices.length<10000*3,site.part)
    assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<p.length/3))
    for(let i=0;i<p.length;i+=3){
      const x=p[i],z=p[i+2]
      assert.ok(Math.hypot(x-site.x,z-site.z)<75,site.part)
      const lift=p[i+1]-floor(x,z)
      if(lift>.03&&lift<.07) surfaces.push([x,z])
    }
    if(site.building) assert.deepEqual(mesh.blocks,[{rings:source.rings}])
    blocks.push(...mesh.blocks)
  }
  const courts=world.allAreas.filter(o=>o.kind===7&&o.x>=1700&&o.x<2000&&o.z<-305&&o.z>=-520)
  assert.equal(courts.length,10)
  for(const {x,z} of courts) assert.ok(surfaces.some(([u,v])=>Math.hypot(x-u,z-v)<3.1))

  const walls=new Walls(blocks)
  const clear=([x,z])=>walls.clear({x,z})
  const through=([x,z],[u,v])=>{
    assert.ok(clear([x,z])&&clear([u,v]))
    const end=walls.move({x,z},u-x,v-z,false)
    assert.ok(Math.hypot(end.x-u,end.z-v)<.001,`Blocked between ${x},${z} and ${u},${v}`)
  }
  // Surveyed paths along the avenue, through the small pitches and back
  // past the southern stand. Also check the return walk across owner cells.
  for(const {kind,underground,p} of world.roads){
    if(underground||kind<7||kind>9) continue
    for(let i=2;i<p.length;i+=2){
      const [x,z,u,v]=p.slice(i-2,i+2)
      if(x<1695||x>2020||z< -548||z> -298) continue
      through([x,z],[u,v])
      through([u,v],[x,z])
    }
  }
  // Check all forty football gates, including the shared end net and the
  // narrow passage beside the changing rooms. Posts and goal nets are solid.
  for(const [x,z,a,length,width] of [
    [1773.8,-364.65,-.505,104.74,67.18],[1832.2,-410.95,1.063,54.46,32.62],
    [1862.4,-445.45,-.504,44.31,22.94],[1901.65,-467.1,-.504,44.86,22.94],
    [1901.9,-422.6,-.504,73.28,48.87]
  ]){
    const at=frame(x,z,a),u=length/2-.133,v=width/2-.136
    assert.ok(clear(at(0,0)))
    for(const s of [-1,1]){
      assert.ok(!clear(at(s*(u-1.3),0)))
      assert.ok(!clear(at(0,-v)))
      for(const t of [-1,1]){
        through(at(s*(u-1),t*.59*v),at(s*(u+.72),t*.59*v))
        through(at(t*.538*u,s*(v-1)),at(t*.538*u,s*(v+.72)))
      }
    }
  }
  for(const [x,z] of [[1944.5,-493],[1976.5,-510.7]]){
    const at=frame(x,z,-.504)
    through(at(-14,0),at(14,0))
    for(const s of [-1,1]) assert.ok(!clear(at(s*15.36,0)))
  }
  for(const [x,z] of [[1958.8,-463],[1943.2,-454.1]]){
    const at=frame(x,z,1.054)
    assert.ok(!clear(at(0,0)))
    for(const s of [-1,1]) through(at(-8,s*5.6),at(8,s*5.6))
  }
})

test('Rodovia keeps both sets of pitches and surface tags when their shared cell reloads',()=>{
  const grouped=sites.filter(s=>s.part==='training'||s.part==='east')
  const keys=new Set(grouped.map(s=>cell(s.x,s.z).join(',')))
  assert.equal(keys.size,1)
  const standalone=grouped.map(site=>rodovia(site,{rings:[]},()=>0))
  const expected=standalone.flatMap(mesh=>Array.from(mesh.masonry))
  const grid=new Float32Array(columns*rows),[key]=keys
  for(let pass=0;pass<2;pass++){
    const tile=furniture(grid,[],key)
    assert.deepEqual(tile.blocks,standalone.flatMap(mesh=>mesh.blocks))
    assert.equal(tile.positions.length/3,expected.length)
    assert.equal(tile.masonry.length,expected.length)
    assert.ok(tile.masonry.every((tag,i)=>tag===expected[i]))
    structuredClone(tile,{transfer:[tile.positions.buffer,tile.colors.buffer,tile.indices.buffer,tile.masonry.buffer]})
  }
})
