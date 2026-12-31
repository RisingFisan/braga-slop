import test from 'node:test'
import assert from 'node:assert/strict'
import {SHOPPING_IDS,effectiveCategory,categoryColor,CATEGORY_COLORS,categoryLabel,CATEGORY_LABELS} from '../dist/mapCategories.js'

test('shopping centres derive a shopping category from their stable IDs',()=>{
  assert.deepEqual([...SHOPPING_IDS].sort(),['bragaparque','bragashopping','minho','nova'])
  for(const id of SHOPPING_IDS){
    assert.equal(effectiveCategory({id,category:'landmark'}),'shopping',id)
    assert.equal(effectiveCategory({id}),'shopping',id+' without category')
  }
})

test('venues, sights and streets keep their recorded categories',()=>{
  assert.equal(effectiveCategory({venue:'cafe',category:'venue'}),'venue')
  assert.equal(effectiveCategory({id:'se',category:'landmark'}),'landmark')
  assert.equal(effectiveCategory({id:'ponte',category:'park'}),'park')
  assert.equal(effectiveCategory({id:'station',category:'transport'}),'transport')
  assert.equal(effectiveCategory({category:'street'}),'street')
  assert.equal(effectiveCategory({}),'landmark')
  // A shopping ID with a venue override still resolves as a venue.
  assert.equal(effectiveCategory({id:'nova',venue:'nova-shop',category:'landmark'}),'venue')
})

test('every effective category has a distinct pin colour and label',()=>{
  const categories=['landmark','park','street','venue','transport','shopping']
  const colors=categories.map(c=>categoryColor(c))
  assert.equal(new Set(colors).size,categories.length,'all category colours are distinct')
  for(const c of categories){
    assert.ok(CATEGORY_COLORS[c],'missing colour for '+c)
    assert.ok(CATEGORY_LABELS[c],'missing label for '+c)
    assert.ok(categoryLabel(c).length>0)
  }
  // Unknown categories fall back to the landmark colour.
  assert.equal(categoryColor('unknown'),CATEGORY_COLORS.landmark)
  assert.equal(categoryLabel('unknown'),'unknown')
})

test('shopping pin colour matches the original game bag glyph palette',()=>{
  // The original mapicons.js palette uses #ffb994 for the Shopping/bag glyph.
  assert.equal(categoryColor('shopping'),'#ffb994')
  assert.equal(categoryColor('transport'),'#8bd7ff')
  assert.equal(categoryColor('park'),'#95ebb0')
})
