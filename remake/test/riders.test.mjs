import test from 'node:test'
import assert from 'node:assert/strict'
import {Activity,levels,overlaps} from '../dist/activity.js'
import {Network} from '../dist/lanes.js'
import {Walls} from '../dist/walk.js'
import {trackAt} from '../dist/movement.js'
import {sidewalkPlan} from '../compiler/sidewalk-plan.mjs'
import {sidewalkMesh,sidewalkHeight} from '../dist/sidewalk.js'
import {sampleGrid} from '../dist/terrain.js'

const walls=new Walls([])
const tracks=[-85,0,0,0,2.2,0,0,85,0,2.2]
const focus={x:0,z:5,a:0,foot:true,flying:false}
test('ambient riders move on separate track directions and survive network republishing',()=>{
  const sim=new Activity('standard',tracks)
  sim.update(.02,focus,walls,walls)
  assert.equal(sim.agents.length,levels.standard.riders)
  assert.deepEqual(new Set(sim.agents.map(a=>a.rider)),new Set(['bicycle','scooter']))
  const initial=sim.agents.map(a=>a.x)
  sim.publish(new Network([]))
  for(let i=0;i<80;i++){
    sim.update(.04,focus,walls,walls)
    for(const a of sim.agents){
      assert.ok(a.lane.cycle&&trackAt(tracks,a))
      assert.ok(sim.agents.every(b=>a===b||!overlaps(a,b)))
    }
  }
  assert.ok(sim.agents.every((a,i)=>Math.abs(a.x-initial[i])>1))
  sim.reset('off')
  sim.update(.1,focus,walls,walls)
  assert.equal(sim.agents.length,0)
})
test('walkers keep transverse crossings and avoid parallel bike lanes',()=>{
  const path={kind:8,width:1.8,activity:{flags:0,info:0}}
  const roads=[{...path,id:1,x:-50,z:0,u:-10,v:0},{...path,id:2,x:-20,z:-10,u:-20,v:10}]
  const network=new Network([{roads}],walls,tracks)
  assert.deepEqual(network.lanes.map(l=>l.road),[2,2])
})
test('old asphalt, setts, steps and gutter do not split the raised track at the realigned avenue edge',()=>{
  const strip=(a,b)=>[[5,a,85,a,85,b,5,b]]
  const cycles=[{x:5,z:10,u:85,v:10,width:2.2}]
  const plan=sidewalkPlan({ground:[[13,strip(6,14)],[20,strip(9.8,10.2)],[17,strip(9.5,10.4)],[11,strip(10.4,11.1)],[10,strip(7,9.8)]],cycles},[])
  const mesh=sidewalkMesh(sampleGrid(()=>0),'0,0',plan)
  for(const z of [9,9.9,10,10.1,11]) assert.ok(Math.abs(sidewalkHeight([mesh[2]],40,z)-.156)<1e-6)
})
