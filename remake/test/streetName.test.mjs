import test from 'node:test'
import assert from 'node:assert/strict'
import {streetAt} from '../dist/streetName.js'

test('street captions follow turns, pavements and streamed segments in either order',()=>{
  const a={name:'Rua A',x:-20,z:0,u:20,v:0,width:4}
  const b={name:'Rua B',x:0,z:-20,u:0,v:20,width:4}
  for(const roads of [[a,b],[b,a,a]]){
    assert.equal(streetAt(roads,10,4),'Rua A')
    assert.equal(streetAt(roads,0,0),'Rua A')
    assert.equal(streetAt(roads,.6,0,'Rua B'),'Rua B')
    assert.equal(streetAt(roads,2,0,'Rua B'),'Rua A')
    assert.equal(streetAt(roads,0,-2,'Rua A'),'Rua B')
    assert.equal(streetAt(roads,26,0,'Rua A'),'')
  }
  assert.equal(streetAt([{...a,name:''},{...b,v:-20}],0,0,'Rua A'),'')
})
