import {ridge} from '../dist/roof.js'
import {Vector2} from 'three'
import {test} from 'node:test'
import assert from 'node:assert/strict'

test('hip ridge follows long axis in either winding and avoids concave footprints',()=>{
  const corners=[[0,0],[20,0],[20,8],[0,8]].map(p=>new Vector2(...p))
  for(const loop of [corners,[...corners].reverse()]){
    const {left,right,rise}=ridge(loop)
    assert.equal(left.y,4)
    assert.equal(right.y,4)
    assert.ok(left.distanceTo(right)>10 && rise>0)
  }
  assert.equal(ridge([...corners.slice(0,2),new Vector2(1,1),corners[3]]),undefined)
})
