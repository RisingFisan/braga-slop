import test from 'node:test'
import assert from 'node:assert/strict'
import {sampleGrid,grade} from '../dist/terrain.js'
import {world} from '../dist/world.js'
import {cellBaker} from '../dist/cellBaker.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {compileScenery} from '../compiler/scenery.mjs'
import {windowAt} from '../dist/cells.js'
import {edgeSamples,elevationProbe,footingRange} from './landmark-elevation.mjs'
import {stoneCoords} from '../dist/granite.js'
import {Finish} from '../sites/finishes.mjs'

test('contact checks catch downhill gaps and buried uphill lips between corners and across owner cells',()=>{
  const grid=sampleGrid((x,z)=>3+.04*(x-96)+.08*z)
  const flags=[[[93,0,99,0,99,6,93,6]]]
  const sidewalk={flags,kerbs:[],cycleTracks:[],ramps:[]}
  const tiles=new Map([['0,0',{sidewalk}],['1,0',{sidewalk}]])
  const support=elevationProbe(grid,tiles)
  const centre=support(96,3)
  assert.ok(centre.paving>centre.terrain+.15)
  assert.deepEqual(support(96,3,'0,0'),support(96,3,'1,0'))
  const contact=[94,2,98,2,98,4,94,4]
  const bad=footingRange(contact,support,centre.y,centre.y+.04)
  assert.ok(bad.gap>.1&&bad.reveal<0)
  const good=footingRange(contact,support,(x,z)=>grade(grid,x,z)-.1,(x,z)=>grade(grid,x,z)+.3)
  assert.ok(good.gap<-.25&&good.reveal>.14)
  const segment=edgeSamples([94,2.1],[99.8,4.2],10)
  assert.ok(segment.some(([x,z])=>Math.abs(x-z-93)<1e-8))
  assert.ok(segment.some(([x,z])=>x===96)&&segment.some(([x,z])=>z===3))
})

test('the chapel seats on the final paving, and the smooth oval keeps its normals, grain and mesh budget after reload',()=>{
  const original=loadWorld(),site=world.seminary
  const grid=sampleGrid((x,z)=>original.height(x,z))
  const host=original.byId.get(site.building)
  const chunks=new Map(windowAt(site.x,site.z).map(key=>[key,{}]))
  compileScenery(original,chunks)
  const support=elevationProbe(grid,chunks)
  const source={...host,row:1,base:grade(grid,site.x,site.z)}
  const bake=cellBaker(grid),m=bake(source)
  const oval=m.walk.slice(1).find(b=>b.rings[0].length>8).rings[0]
  const [foot,lip]=m.turns
  assert.ok(foot.n===oval.length/2)
  const fit=footingRange(oval,support,m.positions[foot.start*3+1],m.positions[lip.start*3+1],.035)
  assert.ok(fit.gap<=0&&fit.reveal>.04,JSON.stringify(fit))
  const uv=new Float32Array(m.positions.length)
  stoneCoords(uv,0,m)
  // 28 faceted sides previously used 46,098 vertices and 23,235 faces,
  // including several hidden caps. Keep a tighter curve in that budget.
  assert.ok(m.positions.length/3<=46098&&m.indices.length/3<=23235)
  assert.ok(m.turns.some(t=>t.n>=56&&m.masonry[t.start]===Finish.board))
  for(const {start,n,turns} of m.turns){
    const first=start*3,last=(start+n)*3
    for(const a of [m.positions,m.normals]) for(let i=0;i<3;i++) assert.ok(Math.abs(a[first+i]-a[last+i])<1e-5)
    assert.ok(Math.abs(Math.hypot(uv[last]-uv[first],uv[last+1]-uv[first+1])-turns)<.0001)
    for(let i=0;i<n;i++){
      const a=first+i*3,b=a+3
      const dot=m.normals[a]*m.normals[b]+m.normals[a+1]*m.normals[b+1]+m.normals[a+2]*m.normals[b+2]
      assert.ok(dot>.84)
    }
  }
  const packed=structuredClone(m,{transfer:[m.positions.buffer,m.normals.buffer,m.indices.buffer,m.masonry.buffer]})
  for(const next of [bake(source),cellBaker(grid)(source)]){
    assert.deepEqual(next.turns,packed.turns)
    assert.deepEqual(next.normals,packed.normals)
    const again=new Float32Array(next.positions.length)
    stoneCoords(again,0,next)
    assert.deepEqual(again,uv)
  }
})
