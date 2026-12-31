import test from 'node:test'
import assert from 'node:assert/strict'
import {decode,encode,identity} from '../dist/authoring.js'
import {Color} from 'three'
import {sampleGrid,grade} from '../dist/terrain.js'
import {bake} from '../dist/buildings.js'
import {locateCafe} from '../dist/cafe.js'
import {project} from '../dist/preview.js'
import {finishes,roofs} from '../dist/architecture.js'

const source={base:0,low:0,id:101,row:5,height:10,floors:3,roof:false,rings:[[-6,-14,6,-14,6,0,-6,0]]}
const edit={kind:'facade',tint:0xe0b75e}
const changes=options=>decode(encode(new Map([[identity(source),{...edit,...options}]])))

test('architectural finishes round-trip, preserve room collision and invalidate only the edited preview',()=>{
  const rings=[[-6,-14,0,-15,6,-14,6,0,-6,0]]
  const base=bake({...source,rings,venue:locateCafe(rings[0],()=>0)})
  const other=bake({...source,id:102,row:6})
  const tiles=[{roads:[],packets:[base,other]},{roads:[],packets:[base]}]
  let previous=new Map(),last
  for(const options of [{},...finishes.map(finish=>({finish})),
    {finish:finishes[2],balconies:'Shared'},{finish:finishes[2],balconies:'None'},
    {finish:finishes[2],balconies:'None',roofFinish:'Red tile'}]){
    const edits=changes(options)
    const {active}=project(tiles,edits,previous)
    const packet=active.get(5)
    assert.equal(active.get(6),other)
    assert.notEqual(packet,last)
    assert.deepEqual(packet.walk,base.walk)
    assert.equal(packet.positions.length,packet.colors.length)
    assert(packet.positions.every(Number.isFinite))
    assert.equal(project(tiles,edits,active).active.get(5),packet)
    if(last) assert.notDeepEqual(packet.colors,last.colors)
    if(options.balconies==='None') assert.equal(packet.positions.some((n,i)=>i%3===2&&n>.5&&packet.positions[i-1]>3.2),false)
    if(options.balconies==='Shared') assert(packet.positions.some((n,i)=>i%3===2&&n>.5&&packet.positions[i-1]>3.2))
    previous=active
    last=packet
  }
  assert.equal(project(tiles,new Map(),previous).active.get(5),base)
  assert.equal(base.source.finish,undefined)
})

test('roof finishes respect the footprint and flat terrace override',()=>{
  const height=packet=>packet.positions.reduce((top,v,i)=>i%3===1?Math.max(top,v):top,-Infinity)
  for(const roofFinish of roofs){
    const packet=bake({...source,roof:true,roofFinish})
    assert.equal(height(packet)>source.height,roofFinish!=='Flat terrace')
    const concave={...source,rings:[[0,0,9,0,2,2,0,9]],roofFinish}
    assert.equal(height(bake(concave))>source.height,roofFinish!=='Flat terrace')
  }
  for(const bad of [{finish:'bad'},{roofFinish:null},{balconies:1}]) assert.throws(()=>changes(bad))
})

test('arched shop windows have solid curved heads without collapsed triangles',()=>{
  for(const finish of ['Arched granite','Arched granite & red iron']){
    const packet=bake({...source,finish,balconies:'Shared'})
    const {positions:p,indices}=packet
    const front=[]
    for(let i=0;i<p.length;i+=3)
      if(p[i+2]>.088&&p[i+2]<.09&&p[i+1]<3) front.push(p[i+1])
    const crown=Math.max(...front)
    assert.ok(front.some(y=>y<crown-.01&&y>crown-.15))
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
      if(p[a+2]<=0||p[a+2]!==p[b+2]||p[a+2]!==p[c+2]) continue
      const area=(p[b]-p[a])*(p[c+1]-p[a+1])-(p[c]-p[a])*(p[b+1]-p[a+1])
      assert.ok(Math.abs(area)>1e-9)
    }
  }
})


test('door leaves and handles follow the pavement across a sloping frontage after edits and undo',()=>{
  const grid=sampleGrid((x,z)=>.7+.05*x+.1*z)
  const building={...source,low:-1}
  const base=bake(building,grid)
  const tiles=[{roads:[],packets:[base]}]
  function check(packet,tint,min,max){
    const color=new Color(tint)
    const {positions:p,colors:c}=packet
    const heights=[]
    for(let i=0;i<p.length;i+=3){
      // Shutters use the same green as the door but sit closer to the wall.
      if(p[i+2]<.064||Math.abs(c[i]-color.r)>1e-6||Math.abs(c[i+1]-color.g)>1e-6) continue
      heights.push(p[i+1]-grade(grid,p[i],p[i+2]))
    }
    assert.ok(heights.length>=4)
    assert.ok(Math.min(...heights)>min&&Math.min(...heights)<max,JSON.stringify([packet.source.finish,tint,Math.min(...heights)]))
  }
  check(base,0x57453b,.05,.18)
  for(const finish of finishes){
    const edits=changes({finish})
    const preview=project(tiles,edits,new Map(),grid).active
    const packet=preview.get(source.row)
    check(packet,finish.startsWith('Arched')?0x532e2b:0x24574c,.05,.18)
    check(packet,finish.startsWith('Arched')?0xc39553:0xe4b665,.94,1.1)
    assert.equal(project(tiles,new Map(),preview,grid).active.get(source.row),base)
    assert.deepEqual(project(tiles,edits,new Map(),grid).active.get(source.row).positions,packet.positions)
  }
})
