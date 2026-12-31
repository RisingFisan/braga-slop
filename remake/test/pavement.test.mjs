import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {identity,decode,encode} from '../dist/authoring.js'
import {cityMeshes} from '../dist/cityMeshes.js'
import {project,roadAt} from '../dist/preview.js'
import {Network} from '../dist/lanes.js'
import {Walls} from '../dist/walk.js'
import {sampleGrid,roadMesh} from '../dist/terrain.js'
import {bounds} from '../dist/district.js'
import {distribute,spatialIndex} from '../world-compiler.mjs'
import {reconcile} from '../compiler/reconcile.mjs'

const road={id:3,way:44,x:76,z:10,u:116,v:10,width:7,kind:2,
  activity:{flags:0,lanes:2,limit:40,info:0,sides:0}}
const edit={kind:'kerb',side:1,inset:.45,pavement:1.2,openings:[{kind:'driveway',at:20}]}
const changes=value=>decode(encode(new Map([[identity(road),value]])))
const grid=sampleGrid((x,z)=>.01*x+.02*z)
function tile(key){
  const layers=Array.from({length:7},()=>new Float32Array())
  layers[0]=new Float32Array([0,0,0,0,0,1,1,0,0])
  layers[4]=new Float32Array(roadMesh(grid,[road],0,bounds(key)))
  return {roads:[road],packets:[],buildings:[],layers,indices:[],pixels:new Uint8Array(),scenery:{positions:[],glass:[]}}
}

test('two owner cells share a profile, collision and lane centres through a driveway',()=>{
  const tiles=[tile('0,0'),tile('1,0')]
  const {network,kerbs}=project(tiles,changes(edit),new Map())
  assert.equal(kerbs.size,1)
  const walls=new Walls([...kerbs.values()][0].pieces)
  assert(walls.clear({x:96,z:12}))
  assert(!walls.clear({x:92,z:12}))
  const lanes=new Network(network,walls).lanes
  assert.deepEqual(lanes.filter(l=>l.foot).map(l=>l.start.z),[12.9,7.1])
  assert.equal(lanes.filter(l=>!l.foot).length,2)
  assert.equal(network[0].roads[0].width,4.6)
  assert.equal(road.width,7)
  assert.equal(roadAt(tiles[0].roads,90,13,false),road)
})

test('paving and asphalt agree across seams and retire on undo and eviction',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})}
  t.after(()=>{delete globalThis.document})
  const scene=new Scene()
  const {surfaces,publishSurfaces}=cityMeshes(scene,null,grid)
  const resident=new Map(['0,0','1,0'].map(k=>[k,tile(k)]))
  const publish=edits=>publishSurfaces(resident,project([...resident.values()].reverse(),edits,new Map()).profiles)
  const layer=(key,i)=>surfaces.get(key).find(m=>m.userData.layer===i)
  const seam=(key,i)=>{
    const a=layer(key,i).geometry.attributes.position
    const z=[]
    for(let j=0;j<a.count;j++) if(a.getX(j)===96) z.push(a.getZ(j))
    return [Math.min(...z),Math.max(...z)].map(v=>+v.toFixed(2))
  }
  publish(new Map())
  publish(changes(edit))
  let disposed=0,meshDisposed=0
  for(const key of resident.keys()){
    assert.deepEqual(seam(key,4),[7.7,12.3])
    assert.deepEqual(seam(key,7),[6.5,13.5])
    for(const i of [4,7]){
      layer(key,i).geometry.addEventListener('dispose',()=>disposed++)
      layer(key,i).addEventListener('dispose',()=>meshDisposed++)
    }
  }
  publish(changes({kind:'pavement',pavement:1.2}))
  assert.equal(disposed,0)
  assert.equal(meshDisposed,0)
  publish(new Map())
  assert.equal(disposed,4)
  assert.equal(meshDisposed,4)
  assert.deepEqual(seam('0,0',4),[6.5,13.5])
  assert.equal(layer('1,0',7),undefined)
  publish(changes(edit))
  let evicted=0
  for(const meshes of surfaces.values()) for(const mesh of meshes) mesh.addEventListener('dispose',()=>evicted++)
  const surfaceCount=scene.children.length
  resident.clear()
  publish(new Map())
  assert.equal(scene.children.length,0)
  assert.equal(evicted,surfaceCount)
  // Also verify building and prop meshes batch per cell and emit Object3D dispose for WebGPU RenderObject cleanup.
  const {buildings,publishBuildings,placedMeshes,publishProps}=cityMeshes(scene,null,grid)
  const packetA={row:1,rings:[[0,0,1,0,0,1]],positions:new Float32Array([0,0,0,1,0,0,0,1,0]),colors:new Float32Array([1,1,1,1,1,1,1,1,1]),source:{id:10}}
  const packetB={row:2,rings:[[5,5,6,5,5,6]],positions:new Float32Array([5,0,5,6,0,5,5,1,5]),colors:new Float32Array([1,1,1,1,1,1,1,1,1]),source:{id:20}}
  const packetC={row:3,rings:[[100,0,101,0,100,1]],positions:new Float32Array([100,0,0,101,0,0,100,1,0]),colors:new Float32Array([1,1,1,1,1,1,1,1,1]),source:{id:30}}
  const first=new Map([[1,packetA],[2,packetB],[3,packetC]])
  publishBuildings(first,new Map())
  assert.equal(buildings.size,2)
  const cell0=buildings.get('0,0'),cell1=buildings.get('1,0')
  assert.deepEqual(cell0.userData.buildings.map(r=>[r.end,r.source.id]),[[1,10],[2,20]])
  // Unchanged cell keeps its mesh instance across handover.
  let bDisposed=0
  cell0.addEventListener('dispose',()=>bDisposed++)
  cell1.addEventListener('dispose',()=>bDisposed++)
  const second=new Map([[1,packetA],[2,packetB]])
  publishBuildings(second,first)
  assert.equal(buildings.get('0,0'),cell0)
  assert.equal(bDisposed,1)
  publishBuildings(new Map(),second)
  assert.equal(bDisposed,2)
  const prop={edit:{},mesh:{positions:new Float32Array([0,0,0,1,0,0,0,1,0]),colors:new Float32Array([1,1,1,1,1,1,1,1,1]),glass:new Float32Array(),blocks:[],lamps:[]}}
  const props=new Map([['p/1',prop]])
  publishProps(props,new Map())
  let pDisposed=0
  placedMeshes.get('p/1')[0].addEventListener('dispose',()=>pDisposed++)
  publishProps(new Map(),props)
  assert.equal(pDisposed,1)
  resident.set('0,0',tile('0,0'))
  publish(changes(edit))
  assert.deepEqual(seam('0,0',4),[7.7,12.3])
})

test('reimport preserves pavement widths across reversals and rejects narrower replacements',()=>{
  const reverse={...road,x:116,u:76}
  const index=r=>spatialIndex(new Map([['0,0',{roads:[r],buildings:[]}]]))
  for(const value of [edit,{kind:'pavement',pavement:1.2}]){
    const moved=reconcile(index(reverse),changes(value)).proposal
    assert.equal(moved.get(identity(reverse)).pavement,1.2)
    assert.throws(()=>distribute(index({...road,width:5}),['0,0'],changes(value)),/Incompatible/)
    assert.equal(reconcile(index({...reverse,width:5}),changes(value)).proposal,undefined)
    assert.throws(()=>changes({...value,pavement:-1}))
  }
})

test('prefetched surfaces stay detached until publish and release after edit and compilation',async t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})}
  t.after(()=>{delete globalThis.document})
  const scene=new Scene()
  const city=cityMeshes(scene,null,grid,undefined,undefined,undefined,undefined,undefined,true)
  const resident=new Map([['0,0',tile('0,0')]])
  const empty=new Map()
  let release,mesh,disposed=0
  city.stageMeshes(resident,empty,empty)
  city.warm(batch=>{
    mesh=batch[0]
    assert.equal(mesh.parent,null)
    return new Promise(resolve=>{release=resolve})
  })
  assert.equal(city.surfaces.size,0)
  city.publishSurfaces(resident,empty)
  assert.equal(mesh.parent,scene)
  mesh.addEventListener('dispose',()=>disposed++)
  city.publishSurfaces(empty,empty)
  assert.equal(mesh.parent,null)
  city.publishSurfaces(resident,empty)
  assert.equal(city.surfaces.get('0,0')[0],mesh)
  city.publishSurfaces(empty,empty)
  city.resetStage(true)
  city.flushRetired()
  assert.equal(disposed,0)
  release()
  await new Promise(resolve=>setImmediate(resolve))
  city.flushRetired()
  assert.equal(disposed,1)
  city.publishSurfaces(resident,empty)
  assert.notEqual(city.surfaces.get('0,0')[0],mesh)
})
