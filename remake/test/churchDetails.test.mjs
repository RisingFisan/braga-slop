import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'three'
import {amarante,convent} from '../sites/amarante.mjs'
import {terceiros} from '../sites/terceiros.mjs'
import world from '../world/manifest.json' with {type:'json'}

test('church glazing and raised panels keep their colours and add no walk solids',()=>{
  const models=[
    [amarante(world.santaCruz,0),7,.64],
    [amarante(world.saoMarcos,0),10,.64],
    [amarante(world.congregados,0),8,.64],
    [amarante(world.populo,0),7,.64],
    [convent(world.convent,0),6,.64],
    [terceiros({x:0,z:0,angle:0},{rings:[]},()=>0),4,.68]
  ]
  for(const [{colors,indices,blocks},count,scale] of models){
    assert.equal(blocks.length,count)
    assert.ok(indices.length/3<22500)
    for(const hex of [0x30414d,0x688394,0xba8058,0xdeaf5b]){
      const {r,g,b}=new Color(hex).multiplyScalar(scale)
      assert.ok(colors.some((v,i)=>i%3===0&&v===r&&colors[i+1]===g&&colors[i+2]===b),hex.toString(16))
    }
  }
})
