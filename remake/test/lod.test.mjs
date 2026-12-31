import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshBasicMaterial,Scene,Vector3} from 'three'
import {bake} from '../dist/buildings.js'
import {facade,identity} from '../dist/authoring.js'
import {project} from '../dist/preview.js'
import {cellSize,windowAt} from '../dist/cells.js'
import {backdrop} from '../dist/backdrop.js'
import {createTreeImpostors} from '../dist/treeImpostors.js'
import {instancedScenery} from '../dist/instancedScenery.js'
import {treeSprigSites} from '../dist/sprigs.js'
import {treeVariant} from '../dist/tree.js'
import {outdoorCoverage} from '../dist/outdoors.js'
import {parking,streetActors} from '../src/streetActors.js'
import {sampleGrid} from '../dist/terrain.js'
import {world} from '../dist/world.js'
import {skyline} from '../compiler/skyline.mjs'

const grid=sampleGrid(()=>0)
const resident=(ci,cj)=>new Map(windowAt(ci*cellSize+10,cj*cellSize+10).map(k=>[k,true]))

test('project reuses worker-baked reviewed facade packets and reverts cleanly on undo',()=>{
  const orig={id:9001,row:7,base:0,low:0,height:9,floors:3,roof:true,rings:[[0,0,10,0,10,10,0,10]]}
  const edit={kind:'facade',tint:0x88aacc,finish:'Blue azulejo',roofFinish:'Flat terrace',balconies:'None'}
  const baked=bake(facade(orig,edit),grid)
  baked.original=orig
  const tiles=[{roads:[],packets:[baked]}]
  const edits=new Map([[identity(orig),edit]])
  const same=project(tiles,edits,new Map(),grid).active.get(7)
  assert.equal(same,baked,'should reuse worker-baked reviewed packet without re-baking')
  const changed=new Map([[identity(orig),{...edit,tint:0xcc8866}]])
  const rebaked=project(tiles,changed,new Map([[7,same]]),grid).active.get(7)
  assert.notEqual(rebaked,baked)
  assert.equal(rebaked.source.tint,0xcc8866)
  const undone=project(tiles,new Map(),new Map([[7,rebaked]]),grid).active.get(7)
  assert.notEqual(undone,baked)
  assert.equal(undone.source.tint,undefined)
})

test('skyline packs distant roads and enhanced backdrop builds LOD1, LOD2 super-tiles, impostors and dithered fades',()=>{
  const tiles={}
  for(let i=-16;i<=16;i++) for(let j=-16;j<=16;j++){
    tiles[i+','+j]={
      cover:'2'.repeat(81),
      crowns:[2400,2400,90,40,0x5a7f46,6400,6400,-120,35,0x45684b],
      roads:[0,480,960,480,80,1],
      blocks:[[10+i*96,10+j*96,26+i*96,10+j*96,26+i*96,26+j*96,10+i*96,26+j*96,12,-5,1]],
      styles:[0xe8dcc4,0xc46b49,(4<<12)|120]
    }
  }
  const chunkRoads=[
    {x:0,z:20,u:96,v:20,width:8,kind:2},
    {x:96,z:20,u:0,v:20,width:8,kind:2}, // duplicate reversed segment
    {x:0,z:50,u:96,v:50,width:2.2,kind:7}, // narrow footpath omitted
  ]
  const packed=skyline({areas:{query:()=>[]},height:()=>0,allBuildings:[]},new Map([['0,0',{props:[],roads:chunkRoads}]]),grid)
  assert.equal(packed['0,0'].roads.length,6,'should keep one deduplicated arterial road ribbon')

  const scene=new Scene()
  const publish=backdrop(scene,tiles,grid,{enhanced:true})
  publish(resident(0,0),new Set())
  assert.ok(scene.children.some(m=>m.userData.skyline==='3,0'),'cheb<=3 LOD1 tiles should build synchronously on initial load')
  assert.equal(scene.children.find(m=>m.userData.skyline==='5,0'),undefined,'cheb=5 LOD1 tile should queue initially while covered by LOD2')
  assert.ok(scene.children.some(m=>m.userData.superTile),'LOD2 3x3 super-tiles should build synchronously on initial load')
  assert.ok(scene.children.some(m=>m.isInstancedMesh),'tree impostor pool should populate')
  for(let k=0;k<80;k++) publish.tick(0.016)
  assert.ok(scene.children.some(m=>m.userData.skyline==='5,0'),'cheb=5 tile should upgrade from LOD2 to LOD1 via tick')
  const enteringKey='2,0'
  const beforeMesh=scene.children.find(m=>m.userData.skyline===enteringKey)
  assert.ok(beforeMesh&&beforeMesh.visible)
  publish(resident(1,0),new Set())
  assert.ok(beforeMesh.visible,'smooth 1-cell move should keep outgoing LOD1 tile briefly visible during dither fade')
  assert.equal(scene.children.find(m=>m.userData.skyline==='6,0'),undefined,'smooth 1-cell move should queue outer LOD1 tiles')
  publish.tick(0.25)
  assert.equal(beforeMesh.visible,false,'fade-out should hide outgoing LOD1 tile after 0.2s')
  for(let k=0;k<80;k++) publish.tick(0.016)
  assert.ok(scene.children.some(m=>m.userData.skyline==='6,0'),'tick queue should drain queued outer LOD1 tiles')
  assert.ok(scene.children.some(m=>m.userData.superTile),'LOD2 3x3 super-tiles should remain present past radius 5')
  // Verify clean eviction on distant teleport.
  publish(new Map(),new Set())
  assert.equal(scene.children.filter(m=>m.userData.skyline).length,0)
  assert.equal(scene.children.filter(m=>m.userData.superTile).length,0)
  assert.equal(scene.children.filter(m=>m.isInstancedMesh).length,0)

  const imp=createTreeImpostors(scene)
  imp.setTile('a',[{x:0,y:0,z:0,height:10,radius:4,tint:0x557744,pine:false},{x:5,y:0,z:0,height:12,radius:3,tint:0x446644,pine:true}],true)
  imp.flush()
  assert.deepEqual(imp.counts,{broad:1,pine:1})
  imp.removeTile('a')
  imp.flush()
  assert.deepEqual(imp.counts,{broad:0,pine:0})
  imp.dispose()
})

test('instancedScenery enforces Tree LOD0/LOD1 hysteresis, prop distance culling and caches treeSprigSites',()=>{
  const scene=new Scene(),mat=new MeshBasicMaterial(),glass=new MeshBasicMaterial()
  const sc=instancedScenery(scene,mat,glass)
  const vBroad=treeVariant(1,false,false,'oak')
  const vPine=treeVariant(2,false,true,'pine')
  const trees=new Float32Array([
    98,0,0,0,1,vBroad,
    10,0,0,0,1,vPine,
  ])
  const props=new Float32Array([
    60,0,0,0,1,0,  // bench (max 110m)
    85,0,0,0,1,1,  // bin (max 75m -> culled at 0)
    150,0,0,0,1,3, // lamp (max 190m -> visible)
    210,0,0,0,1,4, // classicLamp (max 190m -> culled)
  ])
  sc.reset([{scenery:{treeInstances:trees,propInstances:props}}])
  sc.update(new Vector3(0,0,0))
  const totalInstances=()=>scene.children.filter(m=>m.isInstancedMesh).reduce((s,m)=>s+m.count,0)
  // Expect 2 trees + bench + lamp pole + lamp glass = 5 instances.
  assert.equal(totalInstances(),5)
  const lod0Count=()=>scene.children.filter(m=>m.isInstancedMesh&&m.castShadow&&m.geometry.attributes.ceramic).length
  // Move camera to -10 (broad tree at 108m -> LOD1) then back to 0 (98m -> stays LOD1 due to hysteresis).
  sc.update(new Vector3(-10,0,0))
  const at108=lod0Count()
  sc.update(new Vector3(0,0,0))
  assert.equal(lod0Count(),at108,'tree between 90..105m should hold its LOD1 state')
  // Move closer to +15 (broad tree at 83m -> enters LOD0).
  sc.update(new Vector3(15,0,0))
  assert.ok(lod0Count()>at108,'tree inside 90m should upgrade to LOD0')
  sc.reset([])
  assert.equal(scene.children.length,0,'evicting all tiles must remove all instanced meshes')
  const sprigsA=treeSprigSites(trees)
  const sprigsB=treeSprigSites(trees)
  assert.ok(sprigsA&&sprigsA.length>0&&sprigsA.length%10===0)
  assert.deepEqual(sprigsA,sprigsB)
  sc.dispose()
})

test('outdoorCoverage only blocks unloaded neighbour site cells within 80 m',()=>{
  const picoto=world.picoto
  const [pi,pj]=[Math.floor(picoto.x/cellSize),Math.floor(picoto.z/cellSize)]
  const owner=pi+','+pj
  const neighbour=new Map(windowAt(picoto.x-cellSize,picoto.z).map(k=>[k,true]))
  neighbour.delete(owner)
  assert.equal(outdoorCoverage(neighbour,picoto.x-95,picoto.z),true,'farther than 80m from site anchor should not freeze car')
  assert.equal(outdoorCoverage(neighbour,picoto.x-40,picoto.z),false,'within 80m of unloaded site anchor must wait')
})

test('streetActors and parking switch between full rigs and instanced hulls with hysteresis',t=>{
  const prevDoc=globalThis.document
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},createRadialGradient:()=>({addColorStop(){}})})})}
  t.after(()=>{if(prevDoc===undefined) delete globalThis.document; else globalThis.document=prevDoc})
  const scene=new Scene(),floor=()=>0
  const setParked=parking(scene,floor)
  setParked([
    {model:0,paint:0,x:20,z:0,a:0},
    {model:1,paint:2,x:90,z:0,a:0},
  ],new Vector3(0,0,0))
  const instCount=()=>scene.children.filter(m=>m.isInstancedMesh).reduce((s,m)=>s+m.count,0)
  assert.equal(instCount(),1,'far parked car at 90m should use instanced hull')
  setParked.update(new Vector3(30,0,0)) // 90m car now at 60m -> stays instanced (hysteresis 55/65m)
  assert.equal(instCount(),1)
  setParked.update(new Vector3(40,0,0)) // 90m car now at 50m -> enters full model
  assert.equal(instCount(),0)
  setParked([],new Vector3(0,0,0))
  assert.equal(instCount(),0)

  const actorScene=new Scene()
  const draw=streetActors(actorScene,floor)
  const agents=[
    {foot:true,slot:0,x:10,z:0,a:0,speed:1},
    {foot:true,slot:1,x:55,z:0,a:0,speed:1},
    {foot:false,slot:0,x:80,z:0,a:0,speed:5},
  ]
  const actorInst=()=>actorScene.children.filter(m=>m.isInstancedMesh).reduce((s,m)=>s+m.count,0)
  draw(agents,.016,new Vector3(0,0,0))
  assert.equal(actorInst(),2,'walker at 55m and car at 80m should use instanced meshes')
  draw(agents,.016,new Vector3(13,0,0)) // walker at 42m stays silhouette; car at 67m stays hull
  assert.equal(actorInst(),2)
  draw(agents,.016,new Vector3(28,0,0)) // walker at 27m and car at 52m enter full models
  assert.equal(actorInst(),0)
  draw([],.016,new Vector3(0,0,0))
  assert.equal(actorInst(),0)
})
