import test from 'node:test'
import assert from 'node:assert/strict'
import {world} from '../dist/world.js'
import {outdoorFloor} from '../dist/outdoors.js'
import {Scene} from 'three'
import {character} from '../src/actor.js'
import {hatch} from '../src/hatch.js'
import {parking,streetActors} from '../src/streetActors.js'

function setup(t){
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
  })})}
  t.after(()=>{delete globalThis.document})
  return new Scene()
}

test('contact shadows cannot brighten dark paving under walkers or vehicles',t=>{
  const scene=setup(t),floor=()=>0
  scene.add(character(floor).root,hatch(floor).root)
  parking(scene,floor)([{model:1,paint:0,x:0,z:0,a:0}])
  streetActors(scene,floor)([true,false].map(foot=>({foot,slot:0,x:0,z:0,a:0,speed:0})),.016)
  assert.equal(scene.children.length,5)
  for(const root of scene.children){
    const shadow=root.children.find(c=>c.material?.map&&c.material.transparent)
    assert.equal(shadow.material.color.getHex(),0)
    assert.equal(shadow.material.fog,false)
  }
})

test('pedestrians stand on Prado, Picoto and paving while retaining bridge and venue levels',t=>{
  const scene=setup(t),floor=()=>0
  const actors=streetActors(scene,floor,()=>3,(x,z)=>outdoorFloor(x,z,floor)??.156,
    (x,z,lane)=>lane===123?4:undefined)
  function check({x,z},expected,extra={}){
    actors([{x,z,slot:0,foot:true,a:0,speed:0,...extra}],.016)
    assert.ok(Math.abs(scene.children[0].position.y-expected-.024)<1e-5)
  }
  const bridge=world.cavado.find(s=>s.part==='bridge')
  check(bridge,8.562)
  check(world.picoto,outdoorFloor(world.picoto.x,world.picoto.z,floor))
  check(bridge,4,{lane:{road:123}})
  check(bridge,3,{visit:true})
  check({x:0,z:0},.156)
})
