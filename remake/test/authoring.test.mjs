import {BufferAttribute,BufferGeometry,DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import {History,identity,profile,encode,decode,canEdge} from '../dist/authoring.js'
import {project,roadAt} from '../dist/preview.js'
import {Network} from '../dist/lanes.js'
import {Walls} from '../dist/walk.js'
import {bake} from '../dist/buildings.js'
import {locateCafe,point,access,walkingHeight} from '../dist/cafe.js'
import {frontage} from '../dist/shopfront.js'
import {site} from '../dist/crossing.js'

const road={id:1,kind:2,x:80,z:10,u:116,v:10,width:6,activity:{flags:0,lanes:2,limit:40,info:0,sides:0}}
const edit={kind:'kerb',side:1,inset:.65}
const rings=[[-6,-14,0,-15,6,-14,6,0,-6,0]]
const cafe=locateCafe(rings[0],()=>0)
const building={rings,venue:cafe,id:33,row:2,floors:2,base:0,low:0,roof:false,height:7}
const facade={kind:'facade',tint:0xd9c215,door:1.2}
test('saved edits survive a reindex and reject invalid units, versions, widths and colours',()=>{
  const text=encode(new Map([[identity(road),edit],[identity(building),facade]]))
  const changes=decode(text)
  assert.deepEqual(changes.get(identity({...road,id:4432})),edit)
  assert.deepEqual(changes.get(identity({...building,row:4})),facade)
  assert.equal(changes.get(identity({...road,x:81})),undefined)
  for(const [a,b] of [['metres','feet'],['"version": 1','"version": 2'],['0.65','-1'],['1.2','10'],[String(facade.tint),'999999999']])
    assert.throws(()=>decode(text.replace(a,b)))
})
test('failed edits leave undo history and published overrides untouched',()=>{
  let blocked=false
  const history=new History(new Map(),()=>{if(blocked) throw Error('occupied')})
  history.set(road,edit)
  blocked=true
  assert.throws(()=>history.undo())
  assert.throws(()=>history.set(building,facade))
  assert.equal(history.edits.size,1)
  assert.ok(history.canUndo&&!history.canRedo)
  blocked=false
  history.undo()
  assert.equal(history.edits.size,0)
  history.redo()
  assert.deepEqual(history.edits.get(identity(road)),edit)
})
test('one kerb spanning two cells drives picked segment, geometry, collision and lane positions',()=>{
  const tiles=[0,1].map(()=>({roads:[road],packets:[]}))
  assert.equal(roadAt([road],97,11,false),road)
  assert.ok(!roadAt([road],97,14,false))
  const {network,kerbs}=project(tiles,new Map([[identity(road),edit]]),new Map())
  assert.equal(kerbs.size,1)
  const [{pieces:[block]}]=kerbs.values()
  assert.deepEqual(block.from,[[82,12.35],[82,13]])
  assert.deepEqual(block.to,[[114,12.35],[114,13]])
  for(const radius of [.36,1]){
    const walls=new Walls([block],radius)
    const p=walls.move({x:96,z:10},0,6)
    assert.ok(Math.abs(p.z-12.35+radius)<.001)
  }
  const old=new Network(tiles).lanes,lanes=new Network(network).lanes
  assert.equal(lanes.length,2)
  lanes.forEach((lane,i)=>{
    assert.equal(lane.from,old[i].from)
    assert.ok(lane.start.z<old[i].start.z)
  })
  assert.equal(road.edge,undefined)
  assert.ok(!canEdge({...road,width:2}))
  const a=site(-32,0),b=site(-24,0)
  assert.ok(!profile({...road,...a,u:b.x,v:b.z},edit))
})
test('door edits rebake one shared host, preserve neighbouring packets and undo cleanly',()=>{
  const original=bake(building)
  const other=bake({...building,id:52,row:3,venue:undefined})
  const tiles=[{roads:[],packets:[original,other]},{roads:[],packets:[original]}]
  const edits=new Map([[identity(building),facade]])
  const {active}=project(tiles,edits,new Map())
  const changed=active.get(2)
  assert.equal(active.size,2)
  assert.equal(active.get(3),other)
  assert.notDeepEqual(changed.colors,original.colors)
  const near=point(cafe,.5,0)
  assert.ok(new Walls(original.walk).clear(near))
  assert.ok(!new Walls(changed.walk).clear(near))
  assert.ok(new Walls(changed.walk).clear(point(cafe,0,0)))
  assert.equal(project(tiles,edits,active).active.get(2),changed)
  assert.equal(project(tiles,new Map(),active).active.get(2),original)
})

test('entrance layout, walk surface and counter route agree for both sides and all stair counts',()=>{
  const base=bake(building)
  let previous=new Map()
  for(const steps of [0,1,2]) for(const offset of [-.6,.6]){
    const edits=decode(encode(new Map([[identity(building),{...facade,steps,offset}]])))
    const {active}=project([{packets:[base],roads:[]}],edits,previous)
    const packet=active.get(building.row),c=packet.source.venue
    const walls=new Walls(packet.walk)
    assert.equal(c.offset,offset)
    assert.equal(c.steps,steps)
    assert.equal(frontage(c,4).right-frontage(c,4).left,1.2)
    assert(!walls.clear(point(c,0,0)))
    const path=access(c)
    const street={...road,x:-5,u:5,z:3,v:3,kind:6,width:3}
    const network=new Network([{roads:[street]}])
    assert.deepEqual(network.approach(path,walls).slice(1),Object.values(path))
    assert.equal(network.approach(path,new Walls([building])),undefined)
    for(let i=0;i<steps;i++){
      const p=point(c,offset,-(i+.5)*.34)
      assert.equal(walkingHeight(c,p.x,p.z,0),c.y-i*.14)
    }
    assert.equal(walkingHeight(c,path.inside.x,path.inside.z,0),c.y)
    previous=active
  }
  for(const invalid of [{steps:3},{steps:.5},{offset:-.7},{offset:null}]){
    assert.throws(()=>decode(encode(new Map([[identity(building),{...facade,...invalid}]]))))
  }
})

test('one offset edit moves visible jambs, collision and the entry path together',()=>{
  const base=bake(building)
  const tiles=[{packets:[base],roads:[]}]
  const shifted={...facade,offset:.6}
  const move=value=>new Map([[identity(building),value]])
  const street={...road,x:-5,u:5,z:3,v:3,kind:6,width:3}
  const network=new Network([{roads:[street]}])
  const history=new History(move(facade),refresh)
  let previous=new Map()
  function refresh(edits){
    previous=project(tiles,edits,previous).active
    const packet=previous.get(building.row),c=packet.source.venue
    const walls=new Walls(packet.walk)
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new BufferAttribute(packet.positions,3))
    const material=new MeshBasicMaterial({side:DoubleSide})
    const mesh=new Mesh(geometry,material)
    const path=network.approach(access(c),walls)
    const expected=edits.get(identity(building)).offset??0
    assert.deepEqual(path[2],point(cafe,expected,0))
    for(const u of [-.09,.69]){
      const p=point(cafe,u,-1)
      const ray=new Raycaster(new Vector3(p.x,cafe.y+1.7,p.z),new Vector3(cafe.sin,0,-cafe.cos),0,1.3)
      assert.equal(ray.intersectObject(mesh).length===0,Math.abs(u-expected)<.2)
      assert.equal(walls.clear(point(cafe,u,0)),Math.abs(u-expected)<.2)
    }
    geometry.dispose()
    material.dispose()
  }
  refresh(history.edits)
  history.set(building,shifted)
  history.undo()
  history.redo()
  previous.clear()
  refresh(decode(encode(history.edits)))
})
