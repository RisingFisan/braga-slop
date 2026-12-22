import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {decode,encode,identity,History} from '../dist/authoring.js'
import {segmentKey} from '../dist/kerbs.js'
import {project,previewKerbs} from '../dist/preview.js'
import {Network} from '../dist/lanes.js'
import {Walls} from '../dist/walk.js'

const activity={flags:0,lanes:2,limit:40,info:0,sides:0}
const west={id:1,way:42,kind:2,x:76,z:10,u:96,v:10,width:6,activity}
const east={...west,x:96,u:116}
const south={...west,id:2,way:43,x:96,v:30}
const right={kind:'kerb',side:1,inset:.65}
const left={...right,side:-1}
const changes=(...entries)=>new Map(entries.map(([r,e])=>[identity(r),e]))
const build=(roads,edits)=>project([{roads,packets:[]}],edits,new Map())
const pieces=(layout,r)=>layout.kerbs.get(segmentKey(r)).pieces
const walls=(layout,radius)=>new Walls([...layout.kerbs.values()].flatMap(k=>k.pieces),radius)

test('a T junction pairs adjacent edges, leaves the branch clear and handles reversed source direction',()=>{
  const roads=[west,south,east]
  const straight=build(roads,changes([west,left],[east,left]))
  assert.deepEqual(pieces(straight,west)[0].to,pieces(straight,east)[0].from)
  const open=build(roads,changes([west,right],[east,right]))
  assert.equal(pieces(open,west)[0].to[0][0],93)
  assert.equal(pieces(open,east)[0].from[0][0],99)
  assert.deepEqual(walls(open,1).move({x:96,z:10},0,7),{x:96,z:17})
  const turn=build(roads,changes([west,right],[south,right]))
  const seam=pieces(turn,west)[0].to
  assert.deepEqual(seam,[[93.65,12.35],[93,13]])
  assert.deepEqual(seam,pieces(turn,south)[0].from)
  const reversed={...south,z:30,v:10}
  const back=build([reversed,west,east],changes([west,right],[reversed,left]))
  const reversedSeam=pieces(back,reversed)[0].to.flat()
  seam.flat().forEach((value,i)=>assert.ok(Math.abs(value-reversedSeam[i])<1e-8))
  for(const radius of [.36,.96]){
    const collision=walls(back,radius)
    assert.ok(!collision.clear({x:93.4,z:12.6}))
    assert.deepEqual(collision.move({x:96,z:10},0,8),{x:96,z:18})
  }
  const graph=new Network(turn.network)
  assert.equal(graph.lanes.length,6)
  assert.equal(graph.lanes[0].to,graph.lanes[2].from)
  for(const lane of graph.lanes){
    const arrived=walls(turn,.96).move(lane.start,lane.end.x-lane.start.x,lane.end.z-lane.start.z,false)
    assert.deepEqual(arrived,lane.end)
  }
})

test('crossings interrupt both approaches and manual overlapping openings cut one continuous gap',()=>{
  const crossings=[{x:96,z:10,dir:Math.PI/2,length:5}]
  const a={...west,crossings},b={...east,crossings}
  const edit={...right,openings:[{kind:'driveway',at:10},{kind:'crossing',at:8}]}
  const saved=encode(changes([a,edit],[b,right]))
  const layout=build([a,b],decode(saved))
  assert.equal(pieces(layout,a).length,2)
  assert.equal(pieces(layout,a)[0].to[0][0],82.8)
  assert.equal(pieces(layout,a)[1].from[0][0],88)
  assert.equal(pieces(layout,a)[1].to[0][0],93.35)
  assert.equal(pieces(layout,b)[0].from[0][0],98.65)
  for(const radius of [.36,.96]){
    const collision=walls(layout,radius)
    for(const x of [84,86,95,96,97]) assert.equal(collision.move({x,z:10},0,7).z,17)
    for(const x of [80,91,100]) assert.ok(collision.move({x,z:10},0,7).z<13)
  }
  assert.deepEqual(decode(saved).get(identity({...a,id:900})),edit)
  for(const invalid of [-1,21,null,'10']) assert.throws(()=>decode(saved.replace('"at": 10','"at": '+JSON.stringify(invalid))))
  assert.throws(()=>decode(saved.replace('driveway','unknown')))
  assert.throws(()=>decode(saved.replace('"openings": [','"openings": false,"oops": [')))
  const all={...west,u:80}
  const empty=build([all],changes([all,{...right,openings:[{kind:'driveway',at:2}]}]))
  assert.equal(empty.kerbs.size,0)
  assert.deepEqual(new Network(empty.network).lanes,new Network([{roads:[all]}]).lanes)
})

test('a shallow unpaired bend cannot erase a kerb, and an oblique crossing clears its full width',()=>{
  const bend={...east,v:10.01}
  const crossing={x:86,z:10,dir:Math.PI/3,length:3}
  const r={...west,crossings:[crossing]}
  const layout=build([r,bend],changes([r,right]))
  assert.equal(pieces(layout,r).length,2)
  assert.equal(pieces(layout,r)[1].to[0][0],94)
  for(const z of [12.35,13]) for(const distance of [-1.5,1.5]){
    const x=86+(distance+(z-10)*Math.cos(crossing.dir))/Math.sin(crossing.dir)
    assert.ok(walls(layout,.1).clear({x,z}))
  }
})

test('a corner at a streaming boundary reopens and rejoins as the adjacent source leaves and returns',()=>{
  const across={...east,id:7,v:17}
  const edits=changes([west,right],[across,right])
  const before=build([west,across],edits)
  const end=pieces(before,west)[0].to
  const start=pieces(before,across)[0].from.flat()
  end.flat().forEach((value,i)=>assert.ok(Math.abs(value-start[i])<1e-8))
  const mid={x:(end[0][0]+end[1][0])/2,z:(end[0][1]+end[1][1])/2}
  assert.ok(!walls(before).clear(mid))
  for(const only of [west,across]){
    const partial=build([only],edits)
    assert.ok(walls(partial).clear(mid))
    assert.equal(new Network(partial.network).lanes.length,2)
  }
  const revised={...across,id:72}
  const after=build([revised,west],decode(encode(edits)))
  assert.deepEqual(pieces(after,west),pieces(before,west))
  assert.deepEqual(pieces(after,revised),pieces(before,across))
  assert.ok(!walls(after).clear(mid))
  assert.equal(new Network(after.network).lanes.length,4)
})

test('joining, opening, undo, eviction and reloading replace only changed meshes and collision',()=>{
  const scene=new Scene(),show=previewKerbs(scene,()=>0)
  const tiles=[{roads:[west,east],packets:[]},{roads:[{...east},{...west}],packets:[]}]
  let result
  const display=(edits,resident=tiles)=>{
    result=project(resident,edits,new Map())
    show(result.kerbs)
    assert.equal(scene.children.length,result.kerbs.size)
  }
  const history=new History(new Map(),display)
  const seam={x:96,z:12.6}
  history.set(west,right)
  const original=scene.children[0]
  let disposed=0,meshDisposed=0
  original.geometry.addEventListener('dispose',()=>disposed++)
  original.addEventListener('dispose',()=>meshDisposed++)
  assert.ok(walls(result).clear(seam))
  history.set(east,right)
  assert.equal(disposed,1)
  assert.equal(meshDisposed,1)
  assert.ok(!walls(result).clear(seam))
  assert.equal(new Network(result.network).lanes.length,4)
  const joined=[...scene.children]
  display(history.edits,[tiles[0]])
  assert.deepEqual(scene.children,joined)
  history.set(east,{...right,openings:[{kind:'crossing',at:0}]})
  assert.ok(walls(result).clear(seam))
  assert.ok(!scene.children.includes(joined[0]))
  history.undo()
  assert.ok(!walls(result).clear(seam))
  history.redo()
  assert.ok(walls(result).clear(seam))
  const saved=encode(history.edits),routes=new Network(result.network).lanes
  const geometry=scene.children.map(m=>m.geometry.attributes.position.array)
  display(history.edits,[])
  assert.equal(scene.children.length,0)
  display(decode(saved),[tiles[0]])
  assert.deepEqual(new Network(result.network).lanes,routes)
  assert.deepEqual(scene.children.map(m=>m.geometry.attributes.position.array),geometry)
  assert.ok(walls(result).clear(seam))
})

test('pedestrian clearance is tested at the shifted walking line',()=>{
  const path={...west,kind:6}
  const result=build([path],changes([path,right]))
  const wall=new Walls([{rings:[[82,8.35,88,8.35,88,8,82,8]]}])
  const [,reverse]=new Network(result.network,wall).lanes
  assert.ok(reverse.start.z>8.71)
  assert.deepEqual(wall.move(reverse.start,-20,0,false),reverse.end)
})
