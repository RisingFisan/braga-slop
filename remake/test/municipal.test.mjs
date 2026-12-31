import assert from 'node:assert/strict'
import test from 'node:test'
import {BufferAttribute,BufferGeometry,Mesh,Raycaster,Vector3} from 'three'
import {CARS} from '../shared/vehicles/models.js'
import {importCity} from './compiled-city.mjs'
import {identity} from '../dist/authoring.js'
import {cellBaker} from '../dist/cellBaker.js'
import {cell,windowAt} from '../dist/cells.js'
import {Car} from '../dist/drive.js'
import {Network} from '../dist/lanes.js'
import {project} from '../dist/preview.js'
import {furniture} from '../dist/scenery.js'
import {grade} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'

const {municipal:hall,municipalFountain:pool}=world
const {chunks,metadata:{grid}}=importCity()
const owners=[...chunks.values()].flatMap(t=>t.buildings.filter(b=>b.id===hall.building))
const bake=cellBaker(grid),building=bake(owners[0])
const owner=cell(pool.x,pool.z).join(','),fountain=furniture(grid,[],owner)

function mesh({positions,colors,indices}){
  assert.ok(positions.length>0&&positions.length===colors.length&&positions.length%3===0)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(indices.length>0&&indices.length%3===0&&indices.every(i=>i<positions.length/3))
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(positions,3))
  geometry.setIndex(new BufferAttribute(indices,1))
  return new Mesh(geometry)
}

// Keep a mismatched vertex buffer out of the assertion formatter.
function sameMesh(packet,expected){
  for(const key of ['positions','colors','indices']){
    const a=packet[key],b=expected[key]
    assert.equal(a.length,b.length,key+' length')
    assert.ok(a.every((value,i)=>value===b[i]),'unexpected change to '+key)
  }
}

test('Paços do Concelho replaces one way across both seams, with a solid portal after undo and reload',()=>{
  assert.equal(identity(owners[0]),'building/108390206')
  assert.equal(owners.length,4)
  assert.equal(new Set(owners.map(b=>b.row)).size,1)
  const tiles=owners.map(source=>({roads:[],packets:[bake(source)]}))
  let active=new Map()
  function publish(subset,edits=new Map()){
    active=project(subset,edits,active,grid).active
    assert.equal(active.size,subset.length?1:0)
    if(!active.size) return
    const [packet]=active.values()
    sameMesh(packet,building)
    assert.deepEqual(packet.walk,building.walk)
    return packet
  }
  const edit=new Map([[identity(owners[0]),{kind:'facade',tint:0xd9bf82}]])
  const {x,z,angle}=hall,c=Math.cos(angle),s=Math.sin(angle)
  const at=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v})
  const y=grade(grid,x,z)
  for(const subset of [tiles,tiles.slice(-1),[{roads:[],packets:[bake(owners[0])]}]]){
    publish(subset,edit)
    const packet=publish(subset)
    assert.ok(packet.normals.every(Number.isFinite))
    const solid=new Walls(packet.walk)
    for(let i=0;i<packet.rings[0].length;i+=2){
      const [x,z]=packet.rings[0].slice(i,i+2)
      assert.ok(!solid.clear({x,z}))
    }
    assert.ok(!solid.clear(at(0,.935))&&solid.clear(at(0,1.5)))
    assert.ok(!solid.clear(at(0,-8))&&solid.clear(at(0,-17.5)))
    const door=at(0,3)
    const ray=new Raycaster(new Vector3(door.x,y+1.7,door.z),new Vector3(s,0,-c))
    const hit=ray.intersectObject(mesh(packet))[0]
    assert.ok(hit?.distance>2.37&&hit.distance<2.7,'closed recessed green door')
    publish([])
  }
})

test('Rua Dom Frei Caetano Brandão sees the stepped basement and the outer balconies',()=>{
  const {x,z,angle}=hall,c=Math.cos(angle),s=Math.sin(angle)
  const y=grade(grid,x,z),object=mesh(building)
  // Look east from the downhill side. Positive u runs south on this elevation.
  function hit(u,h){
    const origin=new Vector3(x-c*u+s*20,y+h,z-s*u-c*20)
    const [intersection]=new Raycaster(origin,new Vector3(-s,0,c)).intersectObject(object)
    assert.ok(intersection,'missing rear surface at '+[u,h])
    return intersection
  }
  for(const u of [-15.578,-9.477,-3.069,3.069,9.477,15.578]){
    const base=hit(u,-.81)
    assert.ok(base.distance>3.2&&base.distance<3.35)
    const [r,g]=building.colors.subarray(base.face.a*3,base.face.a*3+2)
    assert.ok(u<-6?r>g:r<g,'basement finish at '+u)
    const upper=hit(u,5.62)
    assert.ok(Math.abs(u)<6?upper.distance>3.3:upper.distance<2.8,'balcony placement at '+u)
  }
})

test('Fonte do Pelicano has four mapped lobes, one taller crown and a solid stepped plinth in one cell',()=>{
  const {x,z}=pool,y=grade(grid,x,z),object=mesh(fountain)
  const height=(u,v)=>new Raycaster(new Vector3(x+u,y+10,z+v),
    new Vector3(0,-1,0)).intersectObject(object)[0]?.point.y-y
  const solid=new Walls(fountain.blocks)
  assert.ok(!solid.clear(pool)&&height(0,0)>4.12)
  // Four outer control points from the kind 9 snapshot area. Sample just
  // inside the lip, then the smaller sculpted bowls on the same radii.
  for(const [a,b] of [[-242.5,-121],[-237.7,-128],[-230.7,-123.2],[-235.5,-116.2]]){
    const u=a-x,v=b-z
    const lip=height(u*.965,v*.965),figure=height(u*.732,v*.732)
    assert.ok(lip>.78&&lip<.96,'missing rim at '+[a,b])
    assert.ok(figure>2.1&&figure<2.8,'missing outer sculpture at '+[a,b])
  }
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+.6,c=Math.cos(a),s=Math.sin(a)
    const at=r=>({x:x+r*c,z:z+r*s})
    assert.ok(Math.abs(height(3*c,3*s)-.734)<.005,'open water')
    assert.ok(Math.abs(height(5.5*c,5.5*s)-.242)<.01,'top step between lobes')
    assert.ok(Math.abs(height(7*c,7*s)-.121)<.005,'bottom step')
    assert.ok(!solid.clear(at(7.16))&&solid.clear(at(7.64)))
  }
  for(const key of windowAt(x,z)) if(key!==owner)
    assert.ok(new Walls(furniture(grid,[],key).blocks).clear(pool))
  const reloaded=furniture(grid,[],owner)
  sameMesh(reloaded,fountain)
  assert.deepEqual(reloaded.blocks,fountain.blocks)
})

test('Praça Municipal keeps both pickup approaches, the Ria loop and local lanes clear',()=>{
  const blocks=[...building.walk,...fountain.blocks]
  const foot=new Walls(blocks),traffic=new Walls(blocks,.95)
  const car=new Car(CARS[1]),driver=new Walls(blocks,car.spec.w/2+.065)
  function sweep(walls,x,z,u,v){
    const end=walls.move({x,z},u-x,v-z,false)
    assert.ok(walls.clear({x,z})&&Math.hypot(u-end.x,v-end.z)<1e-5,'blocked '+[x,z,u,v])
  }
  const {walk,fromCafe,fromAvenue,loop}=world.centre
  for(const line of [walk,fromCafe,fromAvenue,loop]) for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i]
    sweep(line===loop?driver:foot,x,z,u,v)
    if(line!==loop) continue
    const n=Math.ceil(Math.hypot(u-x,v-z)*2)
    for(let j=0;j<=n;j++)
      assert.ok(car.fits(driver,x+(u-x)*j/n,z+(v-z)*j/n,Math.atan2(u-x,z-v)))
  }
  const roads=[474,475,19590,19591,9973,326]
  const paths=[14392,14393,14394,14395,14396,14397,14398,14399]
  const tiles=windowAt(hall.x,hall.z).map(key=>chunks.get(key))
  const {lanes}=new Network(tiles,foot)
  assert.ok(lanes.some(l=>l.foot&&l.road===19590&&l.from==='p-271.6,-139.2'&&l.to==='p-311.2,-125.1'),
    'keep the opposite pavement around the north-west corner')
  const cars=new Set(),walkers=new Set()
  for(const {road,foot:walking,start:a,end:b,heading} of lanes){
    if(!roads.includes(road)&&!paths.includes(road)) continue
    if(walking){
      walkers.add(road)
      sweep(foot,a.x,a.z,b.x,b.z)
    }else{
      cars.add(road)
      const dx=1.38*Math.sin(heading),dz=-1.38*Math.cos(heading)
      sweep(traffic,a.x-dx,a.z+dz,b.x+dx,b.z-dz)
    }
  }
  assert.deepEqual(cars,new Set(roads))
  for(const id of paths) assert.ok(walkers.has(id),'missing walk on '+id)
})
