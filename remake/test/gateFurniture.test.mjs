import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3} from 'three'
import {gateFurniture} from '../sites/gateFurniture.mjs'
import {importCity} from './compiled-city.mjs'
import {cell,Stream,windowAt} from '../dist/cells.js'
import {Network} from '../dist/lanes.js'
import {furniture} from '../dist/scenery.js'
import {grade,sampleGrid} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'

const sites=world.gateFurniture
const slope=(x,z)=>4+.137*x-.027*z
const owner=({x,z})=>cell(x,z).join(',')

test('gate furniture has supported visible solids and clear overhead shade on sloping flags',()=>{
  const heights={granite:[.44,.45],olive:[2.6,3],hydrant:[.71,.76],hedge:[1.32,1.58],
    table:[.74,.79],parasol:[2.7,3.35]}
  for(const [kind,range] of Object.entries(heights)){
    const site={kind,x:-385.1,z:-15.9,angle:.67}
    const {blocks,positions,indices,colors}=gateFurniture(site,slope)
    assert.equal(blocks.length,kind==='table'?3:1)
    assert.ok(positions.length===colors.length&&positions.every(Number.isFinite)&&colors.every(Number.isFinite))
    assert.ok(indices.length%3===0&&indices.every(i=>Number.isInteger(i)&&i>=0&&i<positions.length/3))
    const walls=new Walls(blocks,.025),contact=[]
    for(let i=0;i<positions.length;i+=3){
      const x=positions[i],z=positions[i+2],h=positions[i+1]-slope(x,z)
      if(walls.clear({x,z})) assert.ok(h>1.9,kind+' projects into a walking line')
      if(h<=0) contact.push({x,z})
    }
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
    geometry.setIndex(indices)
    const mesh=new Mesh(geometry)
    const ray=(x,z,y,dy)=>new Raycaster(new Vector3(x,slope(x,z)+y,z),new Vector3(0,dy,0))
      .intersectObject(mesh)[0]
    for(const [i,block] of blocks.entries()){
      const [r]=block.rings,x=(r[0]+r[4])/2,z=(r[1]+r[5])/2
      const [low,high]=i?[.42,.48]:range
      const height=4-ray(x,z,4,-1)?.distance
      assert.ok(height>low&&height<high,kind+' has an invisible or misplaced obstacle')
      const solid=new Walls([block],.025)
      assert.ok(contact.some(p=>!solid.clear(p)),kind+' floats')
      if(i) for(let j=0;j<r.length;j+=2)
        assert.ok(contact.some(p=>Math.hypot(p.x-r[j],p.z-r[j+1])<.1),'Floating chair leg')
    }
    if(kind==='parasol') for(const s of [-1,1]){
      const x=site.x+s*.88,z=site.z
      assert.ok(walls.clear({x,z})&&ray(x,z,1,1)?.distance>1.05&&ray(x,z,4,-1))
    }
    geometry.dispose()
    mesh.material.dispose()
  }
  assert.throws(()=>gateFurniture({kind:'unknown',x:0,z:0,angle:0},0),/Unknown gate furniture/)
})

test('forecourt keeps the full approach, crossing, station walk and pedestrian lanes open',()=>{
  const {chunks,metadata:{grid}}=importCity()
  const tiles=windowAt(...world.centre.walk[0]).map(k=>chunks.get(k))
  const existing=new Walls([...new Set(tiles.flatMap(t=>t.buildings)),
    ...furniture(grid,tiles.flatMap(t=>t.props)).blocks])
  const meshes=sites.map(s=>gateFurniture(s,(x,z)=>grade(grid,x,z)))
  const blocks=meshes.flatMap(m=>m.blocks)
  assert.ok(sites.every(s=>s.inferred))
  assert.deepEqual(new Set(sites.map(s=>s.kind)),new Set(['granite','olive','hedge','hydrant','table','parasol']))
  for(const block of blocks){
    const others=new Walls(blocks.filter(b=>b!==block),.01)
    const [r]=block.rings
    for(let i=0;i<r.length;i+=2){
      const p={x:r[i],z:r[i+1]}
      assert.ok(existing.clear(p)&&others.clear(p),'Overlapping furniture at '+[p.x,p.z])
    }
  }
  const roads=new Set([1441,1954,2540,13775,14292,14342,17525,17689,21005,21004,6693])
  const paths=[...new Set(tiles.flatMap(t=>t.roads).filter(r=>roads.has(r.id)))]
  assert.deepEqual(new Set(paths.map(r=>r.id)),roads)
  function check([x,z],[u,v],radius){
    const walls=new Walls(blocks,radius)
    for(const [a,b,c,d] of [[x,z,u,v],[u,v,x,z]]){
      const end=walls.move({x:a,z:b},c-a,d-b,false)
      assert.ok(walls.clear({x:a,z:b})&&Math.hypot(end.x-c,end.z-d)<1e-5,'Blocked path '+[a,b,c,d])
    }
  }
  for(const r of paths) check([r.x,r.z],[r.u,r.v],r.width/2)
  for(const {walk} of [world.station,world.centre]) check(walk[0],walk[1],1)
  const walls=new Walls(blocks)
  assert.ok(walls.clear(world.spawn))
  assert.ok(walls.clear({x:-389.4,z:-19.2}),'The crossing view must start on foot')
  assert.deepEqual(new Network(tiles,walls).lanes,new Network(tiles).lanes)
})

test('the two sunshades leave daylight around the olive at the blue house',()=>{
  const trees=sites.filter(s=>s.kind==='olive')
  for(const shade of sites.filter(s=>s.kind==='parasol')){
    // Measure both meshes in the frame of the canopy, including its skirt.
    const bounds=site=>{
      const {positions:p}=gateFurniture(site,0)
      const c=Math.cos(shade.angle),s=Math.sin(shade.angle),box=new Box3()
      for(let i=0;i<p.length;i+=3){
        const x=p[i]-shade.x,z=p[i+2]-shade.z
        box.expandByPoint(new Vector3(x*c+z*s,p[i+1],z*c-x*s))
      }
      return box
    }
    const canopy=bounds(shade).expandByScalar(.05)
    for(const tree of trees) assert.ok(!canopy.intersectsBox(bounds(tree)))
  }
})

test('both sides of the forecourt seam publish furniture and collision once after eviction',async()=>{
  const grid=sampleGrid(slope),stream=new Stream()
  const load=async key=>furniture(grid,[],key)
  const owners=new Set(sites.map(owner))
  assert.equal(owners.size,2)
  const expected=sites.map(site=>gateFurniture(site,(x,z)=>grade(grid,x,z)))
  function verify(){
    const entries=[...stream.resident]
    for(const [i,{positions,blocks}] of expected.entries()){
      const key=owner(sites[i])
      for(const block of blocks){
        const hits=entries.flatMap(([k,t])=>t.blocks.filter(b=>b.rings[0].join()===block.rings[0].join()).map(()=>k))
        assert.deepEqual(hits,[key])
      }
      const actual=stream.resident.get(key).positions,want=new Float32Array(positions)
      const start=actual.findIndex((x,j)=>j%3===0&&x===want[0]&&actual[j+1]===want[1]&&actual[j+2]===want[2])
      assert.ok(start>=0)
      assert.deepEqual(actual.subarray(start,start+want.length),want)
    }
  }
  await stream.move(-384.1,-23.5,load)
  verify()
  await stream.move(-383.9,-23.5,load)
  verify()
  await stream.move(100,300,load)
  for(const key of owners) assert.ok(!stream.resident.has(key))
  await stream.move(-384.1,-23.5,load)
  verify()
})
