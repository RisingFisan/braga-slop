import test from 'node:test'
import assert from 'node:assert/strict'
import {nearbyPins,placeFilter} from '../dist/overview.js'

test('category and accent-insensitive search narrow the same numbered places',()=>{
  const places=[
    {name:'Sé de Braga',category:'landmark'},
    {name:'Praça da República',category:'street'},
    {name:'Café',category:'venue'},
    {name:'Estação de Braga',category:'transport'}
  ]
  assert.deepEqual(places.filter(placeFilter('all',' braga ')),[places[0],places[3]])
  assert.deepEqual(places.filter(placeFilter('transport','BRAGA')),[places[3]])
  assert.deepEqual(places.filter(placeFilter('landmark','SE DE')),[places[0]])
  assert.deepEqual(places.filter(placeFilter('street','praca')),[places[1]])
  assert.deepEqual(places.filter(placeFilter('venue','cafe')),[places[2]])
  assert.deepEqual(places.filter(placeFilter('transport','cafe')),[])
  assert.deepEqual(places.filter(placeFilter('all','')),places)
})

test('minimap preserves full map indices while keeping the player, car and GPS clear',()=>{
  const point=x=>({x,z:0})
  const places=[1,12,15,32,55,72,-30].map(x=>({point:point(x)}))
  assert.deepEqual(nearbyPins(places,point(0),3.6,250,point(33),point(53)),[1,6])
  assert.deepEqual(nearbyPins(places,point(0),3.6,250),[1,3,4,6])
})

test('rotating minimap drops clipped numbers before they hide another marker',()=>{
  const places=[{point:{x:59,z:0}},{point:{x:52,z:0}}]
  const visible=angle=>nearbyPins(places,{x:0,z:0},3.6,250,undefined,undefined,{angle,width:440,height:240})
  assert.deepEqual(visible(0),[1])
  assert.deepEqual(visible(Math.PI/2),[])
})
