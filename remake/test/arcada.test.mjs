import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3} from 'three'
import {arcada} from '../sites/arcada.mjs'
import {readSnapshot} from '../../tools/snapshot.mjs'
import {World} from '../../src/world/world.js'
import {cellBaker} from '../dist/cellBaker.js'
import {cellSize,Stream,windowAt} from '../dist/cells.js'
import {project} from '../dist/preview.js'
import {grade,sampleGrid} from '../dist/terrain.js'
import {Walls,eyeHeight} from '../dist/walk.js'
import {landmarkIds,world} from '../dist/world.js'

const site=world.arcada
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const point=(u,v)=>({x:site.x+u*c-v*s,z:site.z+u*s+v*c})
const bays=[0]
for(const side of [-1,1]){
  bays.push(side*2.99)
  for(let i=0;i<8;i++) bays.push(side*(5.855+i*2.95))
}

function traverse(walls,a,b){
  assert.ok(walls.clear(a)&&walls.clear(b),JSON.stringify({a,b}))
  const end=walls.move(a,b.x-a.x,b.z-a.z,false)
  assert.ok(Math.hypot(end.x-b.x,end.z-b.z)<.001,JSON.stringify({a,b,end}))
}

test('all nineteen arches open into the gallery beneath the Lapa and its offset bell tower',()=>{
  const floor=10.5
  const {positions,indices,colors,blocks}=arcada(site,floor)
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<positions.length/3))
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  const mesh=new Mesh(geometry),walls=new Walls(blocks)
  function ray(u,h,v,direction){
    const {x,z}=point(u,v)
    return new Raycaster(new Vector3(x,floor+h,z),direction).intersectObject(mesh)[0]?.distance
  }
  const enter=new Vector3(s,0,-c),exit=enter.clone().negate(),up=new Vector3(0,1,0)
  for(const u of bays){
    const outside=point(u,2),inside=point(u,-2.25)
    traverse(walls,outside,inside)
    traverse(walls,inside,outside)
    assert.ok(!walls.clear(point(u,-3.95)))
    assert.equal(ray(u,eyeHeight,-2.25,exit),undefined)
    const wall=ray(u,eyeHeight,2,enter)
    assert.ok(wall>5.6&&wall<5.9,'closed shop or church door at '+u)
    const head=ray(u,0,-.36,up)
    assert.ok(head>4.45&&head<4.85,'missing soffit at '+u)
    assert.ok(ray(u,5.1,2,enter)<2&&ray(u,5.1,-2.25,exit)<2,'open spandrel at '+u)
  }
  for(const side of [-1,1]){
    const piers=[1.6,...Array.from({length:9},(_,i)=>4.38+2.95*i)]
    for(const a of piers){
      const u=side*a
      assert.ok(!walls.clear(point(u,0))&&ray(u,eyeHeight,2,enter)<2.1)
      const p=point(u,2),q=point(u,-2)
      const hit=walls.move(p,q.x-p.x,q.z-p.z,false)
      assert.ok(Math.hypot(hit.x-q.x,hit.z-q.z)>2,'walked through pier at '+u)
    }
  }
  // From the square the bell stage has daylight around the bell. The
  // setback attic and canopy have different rooflines on opposite wings.
  assert.equal(ray(15.8,17.7,2,enter),undefined)
  const jamb=ray(17.1,17.9,2,enter)
  assert.ok(jamb>14&&jamb<16)
  const down=up.clone().negate()
  for(const [u,v,low,high] of [[15.1,-15.3,26,27],[0,.256,16,17.5],
    [-18.51,-9.98,15,16.5],[22.2,-4.89,12,13],[-8,0,10,11],[8,0,10,11]]){
    const height=30-ray(u,30,v,down)
    assert.ok(height>low&&height<high,'unexpected skyline at '+u)
  }
  geometry.dispose()
  mesh.material.dispose()
})

test('the Arcada gallery stays open across the church and leaves the centre route clear',()=>{
  const walls=new Walls(arcada(site,10.5).blocks)
  for(const v of [-2.95,-2.25,-1.7,1.4]){
    const a=point(-26.5,v),b=point(26.5,v)
    traverse(walls,a,b)
    traverse(walls,b,a)
  }
  for(const line of [world.centre.walk,world.centre.fromAvenue]){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i]
      traverse(walls,{x,z},{x:u,z:v})
    }
  }
})

test('one Arcada survives streamed transfers, a cell boundary, preview, undo, eviction and reload',async()=>{
  // Decode the square with the original adapter without building a network
  // for all of Braga. The packed XZ rings are in decimetres. Keep the
  // original row and road IDs as the local fixture has its own indices.
  const {city:data,elevation}=readSnapshot()
  const row=data.buildings.findIndex(([id])=>id===site.building)
  const roadIds=[15191,15189,3702,4678,14501]
  const buildings=data.buildings.filter(([id,,,,[ring]])=>id===site.building||
    ring.some((x,i)=>i%2===0&&x>0&&x<3000&&ring[i+1]<0&&ring[i+1]>-3500))
  const city=new World({bounds:data.bounds,names:data.names,buildings,roads:roadIds.map(i=>data.roads[i]),
    areas:[],points:[],water:[],paving:[]},elevation)
  assert.equal(site.building,167193931)
  assert.ok(landmarkIds.has(site.building))
  const hosts=city.allBuildings.filter(b=>b.id===site.building)
  assert.equal(hosts.length,1)
  const host=hosts[0],{id,rings,height,roof,floors}=host
  for(const [u,i] of [[-28.31,0],[28.31,rings[0].length-2]]){
    const {x,z}=point(u,0)
    assert.ok(Math.hypot(x-rings[0][i],z-rings[0][i+1])<.1,'frontage moved off its source edge')
  }
  const gallery=point(0,-2.25)
  assert.equal(new Walls(hosts).clear(gallery),false)
  const grid=sampleGrid((x,z)=>city.height(x,z)),build=cellBaker(grid)
  const base=grade(grid,site.x,site.z)
  for(const u of bays) for(const v of [-3.6,-2.25,0]){
    const p=point(u,v)
    assert.ok(Math.abs(grade(grid,p.x,p.z)-base)<.01,'gallery paving diverged from walking grade')
  }
  function receive(){
    const packet=build({id,row,rings,height,roof,floors,base,low:base})
    const transfer=[packet.positions,packet.colors,packet.normals,packet.indices].map(a=>a.buffer)
    return structuredClone(packet,{transfer})
  }
  const stream=new Stream(),[owner]=windowAt(site.x,site.z)
  async function visit(x,z){
    assert.ok(await stream.move(x,z,async key=>({packets:key===owner?[receive()]:[],roads:[]})))
    return [...stream.resident.values()]
  }
  const seam=-2*cellSize
  const south=await visit(site.x,seam+.1),first=stream.resident.get(owner).packets[0]
  const original=project(south,new Map(),new Map(),grid).active
  const north=await visit(site.x,seam-.1)
  const overlap=project([...south,...north],new Map(),original,grid).active
  const edits=new Map([['building/'+id,{kind:'facade',tint:0xe9ebde}]])
  const preview=project(north,edits,overlap,grid).active
  assert.equal(preview.get(row).source.tint,0xe9ebde)
  const undo=project(north,new Map(),preview,grid).active
  assert.ok(undo.get(row)===first)
  const away=await visit(site.x+2*cellSize,site.z)
  const empty=project(away,new Map(),undo,grid).active
  assert.equal(empty.size,0)
  const reload=project(await visit(site.x,site.z),new Map(),empty,grid).active
  assert.ok(reload.get(row)!==first)
  for(const state of [original,overlap,preview,undo,reload]){
    assert.equal(state.size,1)
    const packet=state.get(row)
    assert.equal(packet.source.id,id)
    // Keep diagnostics scalar even if a transferred mesh is detached or corrupt.
    for(const key of ['positions','colors','normals','indices']){
      const field=packet[key]
      assert.ok(field.length>0&&field.length===first[key].length,key)
      assert.ok(field.every((value,i)=>Number.isFinite(value)&&value===first[key][i]),key)
    }
    const walls=new Walls(packet.walk)
    traverse(walls,point(-26.5,-2.25),point(26.5,-2.25))
    for(const u of bays) traverse(walls,point(u,2),point(u,-2.25))
    assert.ok(!walls.clear(point(1.6,0))&&!walls.clear(point(0,-3.95)))
  }
  const neighbours=city.allBuildings.filter(b=>b.id!==site.building)
  const walls=new Walls([...neighbours,...reload.get(row).walk])
  traverse(walls,point(-26.5,-2.25),point(26.5,-2.25))
  assert.equal(city.roads.length,roadIds.length)
  for(const [local,{p,kind}] of city.roads.entries()){
    const index=roadIds[local]
    assert.equal(kind,8)
    // Cover the complete loop and frontage. Only the segment abutting the
    // junction at Rua dos Capelistas belongs to this check of each approach.
    const first=index===4678?p.length-2:2
    const last=index===3702||index===14501?2:p.length-2
    for(let i=first;i<=last;i+=2){
      const a={x:p[i-2],z:p[i-1]},b={x:p[i],z:p[i+1]}
      traverse(walls,a,b)
      traverse(walls,b,a)
    }
  }
})
