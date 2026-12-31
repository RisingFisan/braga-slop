import test from 'node:test'
import assert from 'node:assert/strict'
import catalogue from '../world/house-kit.json' with {type:'json'}
import {archetypes,houseFieldIssue,houseKit,homesFor,validateHouseKit} from '../dist/houseCatalog.js'

const clone=()=>structuredClone(catalogue)
const ids=['modern-flat','classic-pitched','terrace-bold','brick-pier','brick-tower','corner-villa','garden-shed']

test('house kit catalogue loads validated with seven archetypes and a consistent treatment map',()=>{
  assert.equal(houseKit.version,1)
  assert.equal(houseKit.units,'metres')
  assert.deepEqual([...archetypes.keys()],ids)
  for(const id of ids){
    const a=archetypes.get(id)
    for(const treatment of a.treatments) assert.equal(houseKit.treatmentToArchetype[treatment],id)
  }
  assert.equal(houseKit.treatmentToArchetype.ribbon,'bespoke')
  assert.equal(houseKit.bespokeExcluded.length,1)
  assert.equal(houseKit.bespokeExcluded[0].treatment,'ribbon')
  // Every schema enum used by the archetype defaults is honoured.
  for(const a of houseKit.archetypes)
    for(const [group,fields] of Object.entries(a.defaults))
      for(const [field,value] of Object.entries(fields))
        assert.equal(houseFieldIssue(group,field,value),undefined,a.id+' '+group+'.'+field)
})

test('house kit validator rejects broken headers, schemas, archetypes and treatment maps',()=>{
  const broken=[
    [k=>k.version=2,/header/],
    [k=>k.units='feet',/header/],
    [k=>k.axes='y-up',/header/],
    [k=>k.surprise=1,/Unknown house kit field/],
    [k=>k.parameterSchema.massing.homes.type='string',/parameter massing.homes/],
    [k=>k.parameterSchema.roof.type.values=[],/enum roof.type/],
    [k=>k.parameterSchema.massing.eaves.min=20,/range massing.eaves/],
    [k=>k.parameterSchema.massing.eaves.default=20,/default massing.eaves/],
    [k=>k.parameterSchema.roof.type.default='pitched',/default roof.type/],
    [k=>k.parameterSchema.facade.tint.default=-1,/default facade.tint/],
    [k=>k.archetypes=[],/archetypes/],
    [k=>k.archetypes[1].id='modern-flat',/duplicate/],
    [k=>k.archetypes[0].id='Modern',/archetype Modern/],
    [k=>k.archetypes[0].surprise=1,/Unknown house archetype field/],
    [k=>k.archetypes[0].defaults.surprise={},/Unknown house parameter group/],
    [k=>k.archetypes[0].defaults.massing.surprise=1,/Unknown house parameter massing.surprise/],
    [k=>k.archetypes[0].defaults.massing.homes=9,/parameter massing.homes/],
    [k=>k.archetypes[0].defaults.roof.type='pitched',/parameter roof.type/],
    [k=>k.archetypes[0].variants.quarry.surprise=1,/Unknown house parameter group surprise/],
    [k=>k.archetypes[0].variants.quarry.facade={tint:0x1000000},/parameter facade.tint/],
    [k=>k.treatmentToArchetype.quarry='ribbon',/mapping quarry/],
    [k=>k.treatmentToArchetype.quarry='classic-pitched',/does not map/],
    [k=>delete k.treatmentToArchetype.shed,/does not map/],
    [k=>k.bespokeExcluded=[{treatment:'quarry',reason:'x'}],/bespoke exclusion/],
    [k=>k.bespokeExcluded='none',/bespoke exclusions/],
  ]
  for(const [mutate,expected] of broken){
    const kit=clone()
    mutate(kit)
    assert.throws(()=>validateHouseKit(kit),expected)
  }
})

test('house field checks enforce catalogue enums, ranges, colours and booleans',()=>{
  for(const [group,field,value] of [
    ['massing','homes',1],['massing','homes',8],['massing','floors',4],['massing','eaves',2.4],['massing','eaves',12],
    ['massing','footprint','snapshot-ring'],['roof','type','mono-pitch'],['roof','rise',0],['roof','rise',2.5],
    ['roof','overhangFront',1.6],['roof','overhangSide',0.8],['roof','colour',0xffffff],['roof','parapet',true],
    ['roof','solar','pv-thermal'],['facade','finish','ashlar'],['facade','tint',0],['facade','trim','metal'],
    ['facade','base',2.5],['openings','windowStyle','porthole'],['openings','windowSpacing',1.8],
    ['openings','door','centre'],['openings','garage',false],['openings','balcony','solid-parapet'],
    ['garden','wallHeight',0.8],['garden','wallColour',0xe4dac3],['garden','wallType','vine'],
    ['garden','gateAlignment',-7.189],['garden','gateType','portal'],['garden','driveway',true],['garden','planting','hedge'],
  ]){
    assert.equal(houseFieldIssue(group,field,value),undefined,group+'.'+field)
  }
  for(const [group,field,value] of [
    ['massing','homes',0],['massing','homes',9],['massing','homes',1.5],['massing','floors',0],['massing','floors',5],
    ['massing','eaves',2.3],['massing','eaves',12.1],['massing','eaves','7.5'],['massing','footprint','infill'],
    ['roof','type','pitched'],['roof','rise',-0.1],['roof','rise',2.6],['roof','overhangFront',1.7],
    ['roof','overhangSide',0.9],['roof','colour',0x1000000],['roof','colour',-1],['roof','colour',1.5],
    ['roof','parapet',1],['roof','solar','thermal'],['facade','finish','wood'],['facade','tint',-1],
    ['facade','trim','gold'],['facade','base',2.6],['openings','windowStyle','round'],['openings','windowSpacing',1.7],
    ['openings','windowSpacing',4.6],['openings','door','middle'],['openings','garage','yes'],
    ['openings','balcony','open'],['garden','wallHeight',0.7],['garden','wallHeight',2.3],['garden','wallColour',0x1000000],
    ['garden','wallType','stone'],['garden','gateAlignment',null],['garden','gateAlignment',NaN],
    ['garden','gateType','swing'],['garden','driveway',1],['garden','planting','cactus'],
  ]){
    assert.ok(houseFieldIssue(group,field,value),group+'.'+field+' should reject '+JSON.stringify(value))
  }
  assert.match(houseFieldIssue('surprise','homes',1),/unknown house group/)
  assert.match(houseFieldIssue('massing','surprise',1),/unknown house field/)
})

test('effective homes resolve override, then archetype default, then schema default',()=>{
  const modern=archetypes.get('modern-flat')
  assert.equal(homesFor(modern,undefined),1)
  assert.equal(homesFor(modern,{homes:4}),4)
  assert.equal(homesFor(archetypes.get('brick-pier'),undefined),5)
  assert.equal(homesFor(archetypes.get('terrace-bold'),{homes:2}),2)
})
