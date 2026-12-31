import test from 'node:test'
import assert from 'node:assert/strict'
import {canEdge,decode,encode,identity} from '../dist/authoring.js'
import {segmentKey} from '../dist/kerbs.js'
import {project} from '../dist/preview.js'
import {Network} from '../dist/lanes.js'
import {Walls} from '../dist/walk.js'
import {spatialIndex} from '../world-compiler.mjs'

const activity={flags:0,lanes:2,limit:40,info:0,sides:0}
const west={id:1,way:42,kind:2,x:76,z:10,u:96,v:10,width:6,activity}
const east={...west,x:96,u:116}
const south={...west,id:2,way:43,x:96,v:30}
const right={kind:'kerb',side:1,inset:.65}
const both={kind:'kerb',side:0,inset:.65}
const changes=(...entries)=>new Map(entries.map(([r,e])=>[identity(r),e]))
const build=(roads,edits)=>project([{roads,packets:[]}],edits,new Map())
const pieces=(layout,r)=>layout.kerbs.get(segmentKey(r)).pieces
const walls=(layout,radius)=>new Walls([...layout.kerbs.values()].flatMap(k=>k.pieces),radius)

test('a both-sides kerb edges both sides of one segment and survives the draft round-trip',()=>{
  const path={...west,kind:6}
  const layout=build([path],changes([path,both]))
  assert.equal(layout.kerbs.size,1)
  const blocks=pieces(layout,path)
  assert.equal(blocks.length,2)
  assert.deepEqual(blocks[0].from,[[78,12.35],[78,13]])
  assert.deepEqual(blocks[0].to,[[94,12.35],[94,13]])
  assert.deepEqual(blocks[1].from,[[78,7.65],[78,7]])
  assert.deepEqual(blocks[1].to,[[94,7.65],[94,7]])
  for(const radius of [.36,.96]){
    const collision=walls(layout,radius)
    assert.ok(Math.abs(collision.move({x:86,z:10},0,7).z-(12.35-radius))<.001)
    assert.ok(Math.abs(collision.move({x:86,z:10},0,-7).z-(7.65+radius))<.001)
  }
  // Both edges cancel in the lane record, so traffic keeps the centre line.
  const lanes=new Network(layout.network).lanes
  assert.equal(lanes.length,2)
  assert.ok(Math.abs(lanes[0].start.z-11.034)<1e-9)
  assert.ok(Math.abs(lanes[1].start.z-8.966)<1e-9)
  const saved=encode(changes([path,both]))
  assert.deepEqual(decode(saved).get(identity({...path,id:900})),both)
  for(const invalid of ['2','0.5','"1"']){
    assert.throws(()=>decode(saved.replace('"side": 0','"side": '+invalid)))
  }
})

test('both-sides edges mitre through a node and leave the branch mouth open',()=>{
  const layout=build([west,south,east],changes([west,both],[east,both]))
  const w=pieces(layout,west),e=pieces(layout,east)
  assert.equal(w.length,2)
  assert.equal(e.length,2)
  // The side facing the branch is trimmed back to leave its mouth open.
  assert.deepEqual(w[0].from,[[78,12.35],[78,13]])
  assert.deepEqual(w[0].to,[[93,12.35],[93,13]])
  assert.deepEqual(e[0].from,[[99,12.35],[99,13]])
  assert.deepEqual(e[0].to,[[114,12.35],[114,13]])
  // The far side mitres straight through the shared node.
  assert.deepEqual(w[1].from,[[78,7.65],[78,7]])
  assert.deepEqual(w[1].to,[[96,7.65],[96,7]])
  assert.deepEqual(w[1].to,e[1].from)
  assert.deepEqual(e[1].to,[[114,7.65],[114,7]])
  for(const radius of [.36,.96]){
    const collision=walls(layout,radius)
    assert.deepEqual(collision.move({x:96,z:10},0,7),{x:96,z:17})
    assert.ok(Math.abs(collision.move({x:95,z:10},0,-7).z-(7.65+radius))<.001)
    assert.ok(Math.abs(collision.move({x:97,z:10},0,-7).z-(7.65+radius))<.001)
    assert.ok(collision.move({x:86,z:10},0,7).z<12.35)
    assert.ok(collision.move({x:86,z:10},0,-7).z>7.65)
  }
  const graph=new Network(layout.network)
  assert.equal(graph.lanes.length,6)
  assert.ok(Math.abs(graph.lanes[0].start.z-11.175)<1e-9)
})

test('a crossing mouth opens both sides of a both-sides kerb at the same station',()=>{
  const crossings=[{x:96,z:10,dir:Math.PI/2,length:5}]
  const a={...west,crossings},b={...east,crossings}
  const edit={...both,openings:[{kind:'driveway',at:10},{kind:'crossing',at:8}]}
  const saved=encode(changes([a,edit],[b,both]))
  const layout=build([a,b],decode(saved))
  const pa=pieces(layout,a),pb=pieces(layout,b)
  assert.equal(pa.length,4)
  assert.equal(pb.length,2)
  // Each side keeps the same cut stations as a single-side edit would.
  for(const side of [0,2]){
    assert.equal(pa[side].to[0][0],82.8)
    assert.equal(pa[side+1].from[0][0],88)
    assert.equal(pa[side+1].to[0][0],93.35)
    assert.equal(pb[side/2].from[0][0],98.65)
  }
  assert.equal(pa[0].from[0][1],12.35)
  assert.equal(pa[2].from[0][1],7.65)
  for(const radius of [.36,.96]){
    const collision=walls(layout,radius)
    for(const x of [84,86,95,96,97]){
      assert.equal(collision.move({x,z:10},0,7).z,17)
      assert.equal(collision.move({x,z:10},0,-7).z,3)
    }
    for(const x of [80,91,100]){
      assert.ok(collision.move({x,z:10},0,7).z<13)
      assert.ok(collision.move({x,z:10},0,-7).z>7)
    }
  }
  assert.deepEqual(decode(saved).get(identity({...a,id:900})),edit)
})

test('short pedestrian walks accept kerb edits and lay finite strips',()=>{
  // The Liberdade kink: 2.19 m of kind 6 walk between two long runs.
  const kink={id:0,way:0,kind:6,x:255.79061148000002,z:62.07045591999999,u:256.5,v:60,width:5.8,activity}
  assert.ok(canEdge(kink))
  assert.ok(!canEdge({...kink,kind:2}))
  assert.ok(!canEdge({...kink,u:256.2,v:61.2}))
  assert.ok(!canEdge({...kink,width:3}))
  const index=spatialIndex(new Map([['0,0',{buildings:[],roads:[kink,{...kink,kind:2}]}]]))
  assert.equal(index[identity(kink)].editable,true)
  assert.equal(index[identity({...kink,kind:2})].editable,false)
  // An isolated kink edges both sides between its end caps.
  const edit={...both,inset:.25}
  const iso=build([kink],changes([kink,edit]))
  const blocks=pieces(iso,kink)
  assert.equal(blocks.length,2)
  const len=Math.hypot(kink.u-kink.x,kink.v-kink.z)
  const mx=(kink.x+kink.u)/2,mz=(kink.z+kink.v)/2
  const px=-(kink.v-kink.z)/len,pz=(kink.u-kink.x)/len
  const collision=walls(iso,.36)
  const out=collision.move({x:mx,z:mz},px*6,pz*6)
  assert.ok(Math.abs(Math.hypot(out.x-mx,out.z-mz)-2.29)<.01)
  const back=collision.move({x:mx,z:mz},-px*6,-pz*6)
  assert.ok(Math.abs(Math.hypot(back.x-mx,back.z-mz)-2.29)<.01)
  // The real junction: the kink meets a four-arm crossing of walks, whose
  // sharp mouth trims must not consume the short segment whole.
  const walk=(id,x,z,u,v)=>({id,way:0,kind:6,x,z,u,v,width:5.8,activity})
  const prev=walk(8787,264.17790252000003,80.92965736,kink.x,kink.z)
  const next=walk(8787,kink.u,kink.v,247.5,39.8)
  const arm1=walk(8767,246.5,63.7,kink.u,kink.v)
  const arm2=walk(8767,kink.u,kink.v,263.7,56.8)
  const roads=[prev,kink,next,arm1,arm2]
  const single=build(roads,changes([prev,{...right,inset:.25}],[kink,{...right,inset:.25}],[next,{...right,inset:.25}]))
  assert.ok(pieces(single,kink).length>=1)
  const chain=build(roads,changes([prev,{...right,inset:.25}],[kink,edit],[next,{...right,inset:.25}]))
  assert.equal(pieces(chain,kink).length,2)
  for(const kerb of chain.kerbs.values()) for(const piece of kerb.pieces)
    for(const point of [...piece.from,...piece.to]) for(const value of point)
      assert.ok(Number.isFinite(value))
})
