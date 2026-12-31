import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Network,along} from '../dist/lanes.js'
import {Activity} from '../dist/activity.js'
import {Walls,radius} from '../dist/walk.js'
import {bake} from '../dist/buildings.js'
import {History,decode,encode} from '../dist/authoring.js'
import {project} from '../dist/preview.js'
import {placements} from '../dist/placements.js'
import {sampleGrid} from '../dist/terrain.js'

const activity={flags:0,info:0,lanes:2,sides:5,limit:0}
const road={id:1,kind:3,x:0,z:0,u:20,v:0,width:6,activity}
const rectangle=(x,z,u,v)=>({rings:[[x,z,u,z,u,v,x,v]]})
function clear(walls,{start,end}){
  const p=walls.move(start,end.x-start.x,end.z-start.z,false)
  return walls.clear(start)&&walls.clear(end)&&Math.hypot(p.x-end.x,p.z-end.z)<1e-5
}

test('Praça Municipal checks the middle of the pavement past the corner of 108390206',()=>{
  const city=loadWorld(),source=city.roads[19590]
  const [x,z,u,v]=source.p.slice(4,8)
  const segment={x,z,u,v,id:source.index,kind:source.kind,width:source.width,activity:source}
  const tile={roads:[segment]}
  const hall=city.allBuildings.find(b=>b.id===108390206)
  const packet=bake({...hall,base:0,low:0,row:1})
  const [opposite,blocked,car]=new Network([tile]).lanes
  for(const shapes of [[hall],packet.walk??[packet]]){
    const walls=new Walls(shapes)
    assert.ok(walls.clear(blocked.start)&&walls.clear(blocked.end)&&!clear(walls,blocked))
    const checked=new Network([tile,tile],walls)
    assert.deepEqual(checked.lanes,[opposite,car])
    // A turn-back is allowed only on the already clear pavement.
    const back=checked.reverse(opposite)
    assert.deepEqual(back.start,opposite.end)
    assert.deepEqual(back.end,opposite.start)
    assert.ok(clear(walls,back))
    assert.deepEqual(checked.next(opposite,()=>0),back)
  }
})

test('a narrow roadside obstruction moves only the affected walking line within its pavement',()=>{
  const tile={roads:[road]}
  const [original,...others]=new Network([tile]).lanes
  const walls=new Walls([rectangle(8,3.9,12,6)])
  const [shifted,...rest]=new Network([tile],walls).lanes
  assert.ok(!clear(walls,original)&&clear(walls,shifted))
  assert.ok(shifted.start.z>=road.width/2+radius&&shifted.start.z<original.start.z)
  assert.deepEqual({...shifted,start:original.start,end:original.end},original)
  assert.deepEqual(rest,others)
})

test('a terrace across a walking path leaves no blocked fallback or phantom venue link',()=>{
  const walls=new Walls([rectangle(8,-3,12,3)])
  for(const kind of [6,8,9]){
    const tile={roads:[{...road,kind,width:4}]}
    const net=new Network([tile],walls)
    assert.deepEqual(net.lanes,[])
    const door={approach:{x:4,z:1},threshold:{x:4,z:2},inside:{x:4,z:3},service:{x:4,z:4}}
    assert.equal(net.approach(door,walls),undefined)
  }
})

test('a centre obstruction leaves the outer edge of a wide path usable',()=>{
  const tile={roads:[{...road,kind:6,width:4}]}
  const [original,back]=new Network([tile]).lanes
  const walls=new Walls([rectangle(8,-.4,12,1)])
  const [shifted,opposite]=new Network([tile],walls).lanes
  assert.ok(!clear(walls,original)&&clear(walls,shifted))
  assert.ok(shifted.start.z>original.start.z&&shifted.start.z<=2-radius)
  assert.deepEqual(opposite,back)
})

test('activity avoids a corner that clips the curved turn between two clear walking lines',()=>{
  const incoming={...road,kind:6,width:4,x:-10,u:0}
  const corner={...incoming,x:0,v:-10}
  const tiles=[{roads:[incoming,corner]}]
  const walls=new Walls([rectangle(.11,.11,.15,.15)])
  const net=new Network(tiles,walls)
  const [lane,back,turn]=net.lanes
  assert.ok(net.lanes.every(l=>clear(walls,l)))
  assert.ok(clear(walls,{start:lane.end,end:turn.start}))
  assert.deepEqual(new Network(tiles).next(lane,()=>0),turn)

  const sim=new Activity('quiet')
  sim.publish(net)
  const end=along(lane,1-.55/lane.length)
  const walker={...end,x:end.x-.01,lane,path:[end],a:lane.heading,foot:true,
    pace:1,speed:1,slot:0,waited:0,stopped:false}
  sim.agents.push(walker)
  const focus={x:0,z:93,a:0,foot:true,flying:true}
  for(let i=0;i<60;i++){
    sim.update(.05,focus,walls,walls)
    assert.ok(walls.clear(walker))
  }
  assert.equal(walker.lane,back)
  assert.ok(walker.x< -2&&!walker.stopped)
})

test('a waiting walker cannot cut across a divider even when the end turn is clear',()=>{
  const tile={roads:[{...road,kind:6,width:4}]}
  for(const end of [12,20]){
    const walls=new Walls([rectangle(8,-.1,end,.1)])
    const net=new Network([tile],walls)
    assert.equal(net.lanes.length,2)
    assert.equal(net.next(net.lanes[0],()=>0),end===12?net.lanes[1]:undefined)
    assert.equal(net.reverse(net.lanes[0]),undefined)
  }
})

test('edited pavement and furniture at a cell seam recheck clearance on undo and reload',()=>{
  const street={...road,x:76,u:116,z:10,v:10,width:8}
  const grid=sampleGrid(()=>0),tile={roads:[street],packets:[]}
  const both=new Map([['0,0',tile],['1,0',tile]])
  const bench='prop/7bd63771-f678-40a8-97c3-85b59242ac12'
  let lanes
  function publish(edits,resident=both){
    const {network,kerbs}=project([...resident.values()],edits,new Map())
    const props=placements(grid,resident,edits,new Map())
    const walls=new Walls([...[...props.values()].flatMap(p=>p.mesh.blocks),
      ...[...kerbs.values()].flatMap(k=>k.pieces)])
    lanes=new Network(network,walls).lanes
    assert.ok(lanes.filter(l=>l.foot).every(l=>clear(walls,l)))
  }
  const history=new History(new Map(),publish)
  history.set(street,{kind:'kerb',side:1,inset:.45,pavement:2})
  const original=lanes
  history.set(bench,{kind:'prop',model:'bench',x:96,z:13.55,heading:0})
  const shifted=lanes,saved=encode(history.edits)
  assert.equal(shifted.length,4)
  assert.ok(shifted[0].start.z>=12+radius&&shifted[0].start.z<13)
  assert.deepEqual(shifted.slice(1),original.slice(1))
  history.undo()
  assert.deepEqual(lanes,original)
  history.redo()
  assert.deepEqual(lanes,shifted)
  publish(history.edits,new Map([['0,0',tile]]))
  assert.deepEqual(lanes,original)
  publish(decode(saved))
  assert.deepEqual(lanes,shifted)
})
