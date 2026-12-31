import test from 'node:test'
import assert from 'node:assert/strict'
import {AdditiveBlending,FrontSide,Scene} from 'three'
import {uniform} from 'three/tsl'
import {createLampHalos} from '../dist/lampHalos.js'

function texturesOf(node){
  const found=new Set()
  node?.traverse(n=>{if(n.isTextureNode) found.add(n.value)})
  return found
}

test('createLampHalos renders additive fog-free billboards with zero textures and daytime hiding',()=>{
  const scene=new Scene()
  const lampGain=uniform(0)
  const halos=createLampHalos(scene,lampGain)

  assert.equal(halos.count,0)
  assert.equal(scene.children.length,0)

  const lamps=[
    {x:10,y:4,z:20,classic:true},
    {x:30,y:7,z:40,classic:false},
    {x:50,y:7,z:60},
  ]
  halos.update(lamps)
  assert.equal(halos.count,3)
  assert.equal(scene.children.length,1)
  const mesh=scene.children[0]
  assert.equal(mesh.visible,false,'daytime lampGain=0 should hide halo mesh')
  assert.equal(mesh.frustumCulled,false)
  assert.equal(mesh.castShadow,false)
  assert.equal(mesh.receiveShadow,false)
  assert.equal(mesh.renderOrder,50)

  const mat=mesh.material
  assert.equal(mat.transparent,true)
  assert.equal(mat.blending,AdditiveBlending)
  assert.equal(mat.depthWrite,false)
  assert.equal(mat.depthTest,true)
  assert.equal(mat.fog,false)
  assert.equal(mat.side,FrontSide)
  assert.equal(texturesOf(mat.colorNode).size,0)
  assert.equal(texturesOf(mat.vertexNode).size,0)

  const spec=mesh.geometry.getAttribute('haloSpec')
  assert.equal(mesh.geometry.instanceCount,3)
  assert.ok(Math.abs(spec.getW(0)-1.25)<1e-6,'classic lamp packs +1.25 radius')
  assert.ok(Math.abs(spec.getW(1)-(-1.65))<1e-6,'modern lamp packs -1.65 radius')
  assert.ok(Math.abs(spec.getW(2)-(-1.65))<1e-6,'untagged lamp defaults to modern -1.65 radius')
  assert.deepEqual([spec.getX(0),spec.getY(0),spec.getZ(0)],[10,4,20])

  halos.sync(1)
  assert.equal(mesh.visible,true,'night lampGain>0 should show halo mesh')
  halos.sync(0)
  assert.equal(mesh.visible,false,'returning to daytime should hide halo mesh')

  // Growing beyond initial 64 capacity replaces the buffer cleanly.
  const many=Array.from({length:80},(_,i)=>({x:i,y:7,z:0,classic:i%2===0}))
  halos.sync(0.8)
  halos.update(many)
  assert.equal(halos.count,80)
  assert.equal(scene.children.length,1)
  const grown=scene.children[0]
  assert.equal(grown.geometry.instanceCount,80)
  assert.equal(grown.visible,true)
  assert.ok(grown.geometry.getAttribute('haloSpec').count>=128)

  halos.setMaxDistance(240)
  halos.update([])
  assert.equal(halos.count,0)
  assert.equal(scene.children.length,0,'evicting all lamps removes mesh from scene')

  halos.dispose()
  assert.equal(scene.children.length,0)
})
