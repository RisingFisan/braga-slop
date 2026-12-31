import test from 'node:test'
import assert from 'node:assert/strict'
import {models,decode,encode} from '../dist/authoring.js'
import {placements} from '../dist/placements.js'
import {sampleGrid} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {distribute} from '../world-compiler.mjs'
import {reconcile} from '../compiler/reconcile.mjs'

const grid=sampleGrid(()=>2)
const id='prop/7bd63771-f678-40a8-97c3-85b59242ac12'
const bench={kind:'prop',model:'bench',x:95.9,z:5,heading:0}
const edits=p=>decode(encode(new Map([[id,p]])))
const cells=['-1,0','0,0','1,0','2,0']

test('placements validate and keep their own identity on reimport',()=>{
  for(const model of models){
    const value={...bench,model}
    const data=edits({...value,photo:'local-only'})
    assert.deepEqual(data.get(id),value)
    assert.deepEqual(reconcile({},data).proposal,data)
    const {mesh}=placements(grid,new Map([['0,0',{}]]),data,new Map()).get(id)
    assert.equal(mesh.positions.length,mesh.colors.length)
    assert(mesh.positions.length>0&&mesh.positions.every(Number.isFinite))
    assert.equal(mesh.lamps.length,Number(model==='lamp'||model==='classicLamp'))
    assert.equal(mesh.glass.length>0,mesh.lamps.length>0)
    assert(!new Walls(mesh.blocks).clear(bench))
  }
  for(const patch of [{heading:360},{heading:-1},{x:1e6},{z:null},{model:'parked'}])
    assert.throws(()=>edits({...bench,...patch}))
  assert.throws(()=>decode(encode(new Map([['prop/no-id',bench]]))))
})

test('placement crossing the cell seam retires old collision and publishes once',()=>{
  const original=edits(bench)
  const copies=distribute({},cells,original)
  assert.deepEqual(copies.get('2,0'),{})
  const resident=new Map(cells.map(key=>[key,{}]))
  const merged=new Map([...copies.values()].flatMap(Object.entries))
  const first=placements(grid,resident,merged,new Map())
  assert.equal(first.size,1)
  assert.equal(placements(grid,resident,original,first).get(id),first.get(id))
  const wall=map=>new Walls(map.get(id).mesh.blocks)
  assert(!wall(first).clear({x:96.7,z:5}))
  const turned=placements(grid,resident,edits({...bench,heading:90}),first)
  assert(wall(turned).clear({x:96.7,z:5}))
  const moved=edits({...bench,x:99})
  assert.deepEqual(distribute({},cells,moved).get('-1,0'),{})
  const next=placements(grid,resident,moved,turned)
  assert(wall(next).clear(bench))
  assert(!wall(next).clear({x:99,z:5}))
  resident.delete('1,0')
  assert.equal(placements(grid,resident,moved,next).size,0)
})
