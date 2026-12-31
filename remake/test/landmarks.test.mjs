import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {placesFor} from '../shared/world/places.js'
import {presets} from '../tools/capture-options.mjs'
import {world,landmarkSites,siteKey,landmarkKey,heritageHost} from '../dist/world.js'
import {models} from '../dist/models.js'
import {cellBaker} from '../dist/cellBaker.js'
import {cell,Stream} from '../dist/cells.js'
import {Scene} from 'three'
import {cityMeshes} from '../dist/cityMeshes.js'
import {furniture} from '../dist/scenery.js'
import {largeLandmarks,outdoorMeshes} from '../dist/outdoors.js'
import {grade,columns,rows} from '../dist/terrain.js'
import {Finish} from '../sites/finishes.mjs'
import {importCity} from './compiled-city.mjs'
import {landmarkRay} from './landmark-ray.mjs'
import {footingRange} from './landmark-elevation.mjs'

const snapshot=loadWorld()
test('the original Braga places each resolve to a distinct nearby arrival',()=>{
  const locations=new Map(world.centre.sights.map(s=>[s.id,s.walk.at(-1)]))
  for(const [i,id] of ['arco','se','republica','liberdade'].entries())
    locations.set(id,world.centre.walk[world.centre.stops[i].at])
  locations.set('hortas',world.station.walk[world.station.stops[0].at])
  const alias={stairs:'escadaria',funicular:'elevador',garden:'santa-barbara',municipio:'camara',
    circo:'theatro',keep:'menagem',santa:'santa-cruz',marcos:'sao-marcos',gnr:'gnration',bandstand:'coreto',island:'ilha'}
  const original=placesFor({openAt:(x,z)=>({x,z}),water:()=>false})
  const visited=new Set()
  for(const {id,x,z} of original){
    const point=locations.get(alias[id]??id)
    assert.ok(point&&!visited.has(point.join(',')),id)
    assert.ok(Math.hypot(x-point[0],z-point[1])<135,id)
    visited.add(point.join(','))
  }
  for(const site of world.centre.sights.filter(s=>s.explicitTurns)){
    assert.deepEqual(presets[site.id].slice(0,2),site.walk.at(-1))
    assert.ok(Number.isFinite(presets[site.id][2]))
  }
  assert.doesNotMatch(JSON.stringify(world),/tec\s*maia/i)
})

test('anonymous school hosts and retired lots require both source identity and footprint',()=>{
  const anonymous=new Map(snapshot.allBuildings.filter(h=>!h.id).map(h=>[h.seed,h]))
  function probe(seed,ring,retired){
    const source=anonymous.get(seed)
    assert.deepEqual(source.rings[0],ring)
    const changed={...source,rings:[ring.slice()]}
    changed.rings[0][0]+=.01
    if(retired){
      assert.equal(heritageHost(source),undefined)
      assert.equal(heritageHost(changed),changed)
    }else{
      assert.equal(landmarkKey(source),-seed)
      assert.equal(landmarkKey(changed),undefined)
    }
  }
  for(const s of landmarkSites){
    if(s.seed&&!s.building) probe(s.seed,s.ring,false)
    s.replaceSeeds?.forEach((seed,i)=>probe(seed,s.replaceRings[i],true))
    for(const id of s.replace??[]){
      const hosts=snapshot.allBuildings.filter(h=>h.id===id)
      assert.equal(hosts.length,1,s.id)
      assert.equal(heritageHost(hosts[0]),undefined)
    }
  }
})

test('streamed landmark hosts, outdoor parts, palace finishes and transport surfaces agree',async()=>{
  const {chunks,metadata:{grid}}=importCity(),bake=cellBaker(grid)
  const buildings=new Map(),runway=new Set(snapshot.roads.filter(r=>r.kind===12).map(r=>r.index))
  const airfield=new Set(),crossing=new Set([77740845,1495489343,1495489352,1495489372,1495489377])
  const prado=new Set()
  for(const {buildings:hosts,roads} of chunks.values()){
    for(const source of hosts){
      const id=landmarkKey(source)
      if(id===undefined) continue
      if(buildings.has(id)) assert.equal(source.row,buildings.get(id).row)
      buildings.set(id,source)
    }
    for(const r of roads){
      if(runway.has(r.id)){
        assert.equal(r.finish,Finish.asphalt)
        assert.equal(r.activity,null)
        airfield.add(r.id)
      }
      if(crossing.has(r.way)){
        assert.ok(r.replaced)
        prado.add(r.way)
      }
    }
  }
  assert.deepEqual(airfield,runway)
  assert.deepEqual(prado,crossing)
  const outdoor=new Set()
  for(const [site] of models){
    const key=siteKey(site)
    if(key===undefined){
      outdoor.add(cell(site.x,site.z).join(','))
      continue
    }
    const source=buildings.get(key)
    assert.ok(source,site.id)
    const packet=bake(source),p=packet.positions
    assert.ok(p.length&&p.every(Number.isFinite)&&packet.normals.every(Number.isFinite),site.id)
    const copy=structuredClone(packet,{transfer:[p.buffer]})
    assert.equal(p.byteLength,0)
    const fresh=bake(source)
    assert.deepEqual(fresh.walk,copy.walk)
    assert.deepEqual(fresh.positions,copy.positions)
    if(site.id==='episcopal'){
      const base=grade(grid,site.x,site.z),ray=landmarkRay(fresh,site,base)
      assert.equal(ray(0,1.6),Finish.timber)
      assert.equal(ray(.25,6.3),Finish.glass)
      assert.equal(ray(.25,5.91),Finish.metal)
      assert.equal(ray(0,30,-5,0,-1,0),Finish.roof)
      let bottom=Infinity,eaves=-Infinity
      for(const [i,finish] of fresh.masonry.entries()) if(finish===Finish.plaster){
        bottom=Math.min(bottom,fresh.positions[i*3+1])
        eaves=Math.max(eaves,fresh.positions[i*3+1])
      }
      const fit=footingRange(source.rings[0],(x,z)=>({y:grade(grid,x,z)}),bottom,eaves)
      assert.ok(fit.gap<=0&&fit.reveal>8)
    }
  }
  const stream=new Stream(),load=async key=>outdoorMeshes(grid,key)
  for(const key of outdoor){
    const [x,z]=key.split(',').map(i=>(Number(i)+.5)*world.cellSize)
    await stream.move(x,z,load)
    const first=stream.resident.get(key)
    assert.ok(first.length,key)
    for(const part of first) assert.ok(part.positions.length&&part.positions.every(Number.isFinite),key)
    await stream.move(0,3000,load)
    assert.ok(!stream.resident.has(key))
    await stream.move(x,z,load)
    assert.deepEqual(stream.resident.get(key),first)
  }
})

test('Prado and both stadiums stay drawn once across the owner boundary while their collision streams',async()=>{
  const terrain=new Float32Array(columns*rows)
  const {meshes,blocks}=largeLandmarks(terrain)
  assert.deepEqual(meshes.map(m=>m.id).sort(),['prado','primeiro','primeiro','stadium'])
  const packets=structuredClone(meshes,{transfer:meshes.flatMap(m=>
    [m.positions.buffer,m.colors.buffer,m.indices.buffer,m.normals.buffer,m.masonry.buffer])})
  const scene=new Scene(),city=cityMeshes(scene,null,terrain)
  city.publishLandmarks(packets)
  const permanent=()=>scene.children.filter(m=>m.userData.largeLandmark)
  const initial=permanent().map(m=>m.uuid)
  assert.equal(initial.length,4)
  const stream=new Stream()
  const load=async key=>({
    layers:[new Float32Array(9)],indices:new Uint16Array(),pixels:new Uint8Array(),roads:[],
    scenery:furniture(terrain,[],key,undefined,undefined,undefined,undefined,blocks)
  })
  for(const [id,x,z,dx,dz] of [['prado',-3211.5,-5184.6,.5,1.2],['stadium',-287.3,-1380,-1.4,0],
    ['primeiro',396,1344.8,0,-1.6]]){
    const part=packets.find(m=>m.id===id)
    const model=permanent().find(m=>m.userData.largeLandmark===id)
    const full=furniture(terrain,[],part.key)
    assert.deepEqual(model.geometry.attributes.position.array,full.positions)
    assert.ok(model.geometry.attributes.ceramic.array.every(Number.isFinite))
    assert.ok(full.blocks.length>0)
    for(const step of [0,1,0,1]){
      await stream.move(x+dx*step,z+dz*step,load)
      city.publishSurfaces(stream.resident,new Map())
      const owner=stream.resident.get(part.key)?.scenery
      assert.equal(!!owner,!!step,id)
      if(owner){
        assert.deepEqual(owner.blocks,full.blocks)
        assert.equal(owner.positions.length,0,'duplicate detail in '+id)
      }
      assert.deepEqual(permanent().map(m=>m.uuid),initial)
      assert.ok(model.visible)
    }
  }
})
