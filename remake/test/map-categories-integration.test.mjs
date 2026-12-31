import test from 'node:test'
import assert from 'node:assert/strict'
import {placeFilter} from '../dist/overview.js'
import {effectiveCategory} from '../dist/mapCategories.js'

test('place filter matches both recorded and effective categories',()=>{
  const places=[
    {id:'se',name:'Sé de Braga',category:'landmark'},
    {id:'bragaparque',name:'Braga Parque',category:'landmark'},
    {id:'nova',name:'Nova Arcada',category:'landmark'},
    {id:'ponte',name:'Parque da Ponte',category:'park'},
    {name:'Café',category:'venue',venue:'cafe'},
    {id:'station',name:'Estação de Braga',category:'transport'}
  ]
  // The recorded landmark category still matches shopping centres so the
  // existing HTML select options keep working without a schema change.
  assert.deepEqual(places.filter(placeFilter('landmark','')),[places[0],places[1],places[2]])
  // The derived shopping category also matches them in the shopping filter.
  assert.deepEqual(places.filter(placeFilter('shopping','')),[places[1],places[2]])
  // Venue places match via either their recorded or effective category.
  assert.deepEqual(places.filter(placeFilter('venue','')),[places[4]])
  // Search still narrows within the category.
  assert.deepEqual(places.filter(placeFilter('shopping','braga')),[places[1]])
  assert.deepEqual(places.filter(placeFilter('all','arcada')),[places[2]])
})

test('effective category is stable for every place in the real catalogue',async()=>{
  const {sights}=await import('../dist/navigation.js')
  const {world}=await import('../dist/world.js')
  const all=[...world.destinations,...sights]
  for(const place of all){
    const cat=effectiveCategory(place)
    assert.ok(typeof cat==='string'&&cat.length>0,'category for '+(place.id??place.name))
  }
  // The four shopping centres are present and derive the shopping category.
  const shopping=all.filter(p=>effectiveCategory(p)==='shopping')
  assert.equal(shopping.length,4)
  assert.deepEqual(shopping.map(p=>p.id).sort(),['bragaparque','bragashopping','minho','nova'])
})
