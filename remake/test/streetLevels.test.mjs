import test from 'node:test'
import assert from 'node:assert/strict'
import {site,span,half,below} from '../dist/crossing.js'
import {streetAt} from '../dist/streetName.js'

test('bridge pavements and the underpass have distinct captions at the same position',()=>{
  const bridge={name:'Avenida 31 de Janeiro',x:802,z:116.9,u:793.9,v:101.4,width:9.9}
  const slip={name:'Avenida João XXI',x:793.9,z:101.4,u:781.2,v:108.5,width:3.6}
  for(const roads of [[bridge,slip],[slip,bridge,slip]]){
    for(const {x,z} of [site(0,0),site(-5,-half+.1),site(6,half-.1)]){
      assert.equal(streetAt(roads,x,z,slip.name,below(x,z,false)),bridge.name)
      assert.equal(streetAt(roads,x,z,bridge.name,below(x,z,true)),slip.name)
      assert.equal(streetAt([],x,z,bridge.name,false),'')
    }
    for(const sign of [-1,1]){
      const {x,z}=site(sign*(span+2),0)
      assert.equal(streetAt(roads,x,z,bridge.name,below(x,z,false)),slip.name)
    }
    assert.equal(streetAt(roads,781.2,108.5,bridge.name),slip.name)
  }
})

test('a T junction favours the through street on arrival and respects a turn',()=>{
  const through={name:'Rua Z',x:-10,z:0,u:10,v:0,width:4}
  const side={name:'Rua A',x:0,z:0,u:0,v:10,width:4}
  for(const roads of [[through,side],[side,through]]){
    assert.equal(streetAt(roads,0,0),through.name)
    assert.equal(streetAt(roads,0,0,side.name),side.name)
    assert.equal(streetAt(roads,0,2,through.name),side.name)
  }
})
