import test from 'node:test'
import assert from 'node:assert/strict'
import {streetLabels} from '../dist/mapLabels.js'

const names=['Rua da Sé','Avenida da Liberdade']
const layout=(roads,pins=[],scale=2)=>streetLabels(roads,names,0,0,scale,600,400,pins,()=>120)

test('street names require zoom and a valid imported name index',()=>{
  assert.deepEqual(layout([[0,40,180,40,5,0]],[],1.5),[])
  assert.deepEqual(layout([[0,40,180,40,5],[0,40,180,40,5,9]]),[])
})

test('short connected segments share one upright label, without spanning a corner',()=>{
  const [label]=layout([[160,80,120,80,5,0],[120,80,80,80,5,0]])
  assert.equal(label.name,names[0])
  assert.equal(Math.abs(label.angle),0)
  assert.deepEqual(layout([[160,80,120,80,5,0],[120,80,120,40,5,0]]),[])
})

test('larger roads win collisions, duplicate names and pin conflicts are suppressed',()=>{
  const roads=[[80,100,160,100,4,0],[120,60,120,140,8,1],[120,150,120,240,8,1]]
  assert.deepEqual(layout(roads).map(l=>l.name),[names[1]])
  assert.deepEqual(layout(roads.slice(0,2),[{x:240,y:200}]),[])
})

test('panning a long street keeps the label on screen and clear of central pins',()=>{
  const [label]=layout([[-900,70,400,70,6,0]],[{x:300,y:140}])
  assert.ok(label.x>=label.rx&&label.x<=600-label.rx)
  assert.ok(Math.abs(label.x-300)>label.rx+22)
})
