import test from 'node:test'
import assert from 'node:assert/strict'
import {roadTier,CASING_EXTRA,CASING_COLOR,DISTRICT_LABELS,DISTRICT_LABEL_MAX_SCALE,districtLabels} from '../dist/mapCartography.js'

test('road tiers classify the overview width spectrum into six bands',()=>{
  assert.equal(roadTier(20),'motorway')
  assert.equal(roadTier(14),'motorway')
  assert.equal(roadTier(13.9),'arterial')
  assert.equal(roadTier(9),'arterial')
  assert.equal(roadTier(8.9),'main')
  assert.equal(roadTier(6),'main')
  assert.equal(roadTier(5.9),'residential')
  assert.equal(roadTier(3.5),'residential')
  assert.equal(roadTier(3.4),'lane')
  assert.equal(roadTier(1.8),'lane')
  assert.equal(roadTier(1.7),'footway')
  assert.equal(roadTier(0.5),'footway')
})

test('casing extra width decreases monotonically with road tier',()=>{
  const order=['motorway','arterial','main','residential','lane','footway']
  for(let i=1;i<order.length;i++)
    assert.ok(CASING_EXTRA[order[i-1]]>CASING_EXTRA[order[i]],order[i]+' casing should be narrower than '+order[i-1])
  assert.equal(CASING_COLOR,'#24262a')
})

test('district labels stay hidden at street-label zoom and appear when zoomed out',()=>{
  const measure=()=>120
  // At or above the threshold, no district labels are returned.
  assert.deepEqual(districtLabels(-5000,-5000,5000,7000,DISTRICT_LABEL_MAX_SCALE,measure),[])
  assert.deepEqual(districtLabels(-5000,-5000,5000,7000,1.5,measure),[])
  // Zoomed out, the historic centre label appears inside the viewport.
  const labels=districtLabels(-5000,-5000,5000,7000,0.1,measure)
  assert.ok(labels.length>0)
  assert.ok(labels.some(l=>l.name==='CENTRO HISTÓRICO'))
  // Every returned label anchor falls inside the viewport.
  for(const {x,y} of labels){
    assert.ok(x>=-200&&x<=10000+200,'label x in viewport')
    assert.ok(y>=-200&&y<=12000+200,'label y in viewport')
  }
})

test('district labels outside the viewport are culled and collisions are suppressed',()=>{
  const measure=()=>120
  // A tiny viewport over empty ocean returns nothing.
  assert.deepEqual(districtLabels(99999,99999,100009,100009,0.1,measure),[])
  // Two labels at the same point: only the first survives collision checks.
  const nearby=districtLabels(-500,-300,-300,0,0.5,measure)
  const names=nearby.map(l=>l.name)
  assert.equal(names.length,new Set(names).size,'no duplicate names')
})

test('district label catalogue covers sixteen areas',()=>{
  assert.equal(DISTRICT_LABELS.length,16)
  const names=DISTRICT_LABELS.map(d=>d.name)
  for(const expected of ['CENTRO HISTÓRICO','GUALTAR','BOM JESUS','SAMEIRO','TIBÃES','DUME',
    'SÃO LÁZARO','MAXIMINOS','REAL','PRISCOS','FALPERRA','PALMEIRA','FERREIROS','LAMAÇÃES','SÃO VÍTOR','LAMAS'])
    assert.ok(names.includes(expected),'missing '+expected)
})

test('district label anchors resolve inside the corresponding original neighbourhood',async()=>{
  const {loadWorld}=await import('../../tools/snapshot.mjs')
  const {district}=await import('../shared/world/places.js')
  const source=loadWorld()
  const short={'SÃO LÁZARO':'São José de São Lázaro','TIBÃES':'Mire de Tibães','FERREIROS':'Ferreiros e Gondizalves'}
  for(const {name,point:{x,z}} of DISTRICT_LABELS){
    assert.equal(district(x,z,source).toUpperCase(),(short[name]??name).toUpperCase(),name)
  }
})
