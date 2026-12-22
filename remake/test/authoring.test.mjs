import test from 'node:test'
import assert from 'node:assert/strict'
import {History,identity,profile,encode,decode,canEdge} from '../dist/authoring.js'
import {project,roadAt} from '../dist/preview.js'
import {Network} from '../dist/lanes.js'
import {Walls} from '../dist/walk.js'
import {bake} from '../dist/buildings.js'
import {locateCafe,point} from '../dist/cafe.js'
import {site} from '../dist/crossing.js'

const road={id:1,kind:2,x:80,z:10,u:116,v:10,width:6,activity:{flags:0,lanes:2,limit:40,info:0,sides:0}}
const edit={kind:'kerb',side:1,inset:.65}
const rings=[[-6,-14,0,-15,6,-14,6,0,-6,0]]
const cafe=locateCafe(rings[0],()=>0)
const building={rings,cafe,id:33,row:2,floors:2,base:0,low:0,roof:false,height:7}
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
  const {block,section}=kerbs.get(identity(road))
  assert.deepEqual(section(16),[[96,12.35],[96,13]])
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
  const other=bake({...building,id:52,row:3,cafe:undefined})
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
