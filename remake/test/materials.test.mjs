import test from 'node:test'
import assert from 'node:assert/strict'
import {DataTexture,DirectionalLight,HemisphereLight,MeshStandardNodeMaterial} from 'three/webgpu'
import {lights,uniform,vec3} from 'three/tsl'
import {cityFinishes} from '../dist/materials.js'
import {paving} from '../dist/paving.js'
import {createSkyAO} from '../dist/skyOcclusion.js'
import {createLampGrid,lampLightNode} from '../dist/lampGrid.js'
import {bakeSkyAO} from '../compiler/sky-ao.mjs'

// Inspect the TSL nodes before a backend expands triplanar projections.
// The critical gradient is the sampled scalar height. Differentiating
// just the view position can leave a perfectly coloured but flat wall.
function maps(node){
  const found=new Set()
  node?.traverse(n=>{if(n.isTextureNode) found.add(n.value)})
  return found
}

test('stone, paving and vegetation differentiate the sampled height and reuse their texture sets',()=>{
  const finishes=cityFinishes(paving(),paving(true)),base=new MeshStandardNodeMaterial()
  const surfaces=['building','street','all'].map(scope=>finishes.surface(base,scope))
  const [building,street,all]=surfaces.map(m=>maps(m.colorNode))
  assert.equal(building.size,4)
  assert.equal(street.size,3)
  for(const map of [...building,...street]) assert.ok(all.has(map))
  assert.equal([...building].filter(t=>street.has(t)).length,2)
  assert.deepEqual(maps(finishes.surface(base,'building').colorNode),building)
  for(const material of [finishes.kerb,finishes.ground(new DataTexture()),...surfaces]){
    const derivatives=new Map()
    material.normalNode.traverse(n=>{
      if((n.method==='dFdx'||n.method==='dFdy')&&maps(n.aNode).size)
        derivatives.set(n.method,n.aNode)
    })
    assert.equal(derivatives.size,2)
    assert.equal(derivatives.get('dFdx'),derivatives.get('dFdy'))
  }
})

test('skyAO and lampGrid attach only to outdoor finishes and stay within texture limits',()=>{
  const spec=bakeSkyAO({allBuildings:[],height:()=>0},null,{width:8,height:8})
  const skyAO=createSkyAO(spec)
  const lamps=createLampGrid()
  const lampGain=uniform(0)
  const lampLight=lampLightNode(lamps,lampGain)
  const outdoorLights=lights([new DirectionalLight(),new HemisphereLight()])
  const finishes=cityFinishes(paving(),paving(true),undefined,{skyAO,lampGain,lampLight,lampGrid:lamps,outdoorLights})
  const base=new MeshStandardNodeMaterial()
  const furnishedBase=new MeshStandardNodeMaterial()
  furnishedBase.emissiveNode=vec3(0)
  const building=finishes.surface(base,'building',true)
  const furnished=finishes.surface(furnishedBase,'building',true)
  const street=finishes.surface(base,'street',true)
  const interior=finishes.surface(base,'all',false)
  const ground=finishes.ground(new DataTexture())
  assert.ok(finishes.kerb.aoNode)
  assert.ok(ground.aoNode)
  assert.ok(building.aoNode)
  assert.ok(street.aoNode)
  assert.equal(interior.aoNode,null)
  assert.equal(finishes.kerb.lightsNode,outdoorLights)
  assert.equal(ground.lightsNode,outdoorLights)
  assert.equal(building.lightsNode,outdoorLights)
  assert.equal(street.lightsNode,outdoorLights)
  assert.equal(interior.lightsNode,null)
  assert.equal(furnished.lightsNode,null)
  assert.ok(building.emissiveNode)
  assert.ok(street.emissiveNode)
  assert.equal(interior.emissiveNode,null)
  const outdoorAll=finishes.surface(base,'all',true)
  const bound=new Set([
    ...maps(outdoorAll.colorNode),
    ...maps(outdoorAll.normalNode),
    ...maps(outdoorAll.roughnessNode),
    ...maps(outdoorAll.aoNode),
    ...maps(outdoorAll.emissiveNode)
  ])
  assert.ok(bound.size<=11,`expected <= 11 textures on outdoor 'all' finish (room for 3 CSM + PMREM), got ${bound.size}`)
  const indoorBound=new Set([
    ...maps(interior.colorNode),
    ...maps(interior.normalNode),
    ...maps(interior.roughnessNode),
    ...maps(interior.aoNode),
    ...maps(interior.emissiveNode)
  ])
  assert.ok(indoorBound.size<=9,`expected <= 9 textures on indoor 'all' finish (room for 3 CSM + PMREM + 2 hero shadows), got ${indoorBound.size}`)
  const litFacadeBound=new Set([
    ...maps(furnished.colorNode),
    ...maps(furnished.normalNode),
    ...maps(furnished.roughnessNode),
    ...maps(furnished.aoNode),
    ...maps(furnished.emissiveNode)
  ])
  assert.ok(litFacadeBound.size<=6,`expected <= 6 textures on litFacade finish (room for 3 CSM + PMREM + 2 hero shadows), got ${litFacadeBound.size}`)
  lamps.dispose()
  skyAO.texture.dispose()
})
