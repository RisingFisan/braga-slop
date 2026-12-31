import test from 'node:test'
import assert from 'node:assert/strict'
import {world} from '../dist/world.js'
import {Walls} from '../dist/walk.js'
import {vinha} from '../sites/vinha.mjs'
import {furniture} from '../dist/scenery.js'
import {cell} from '../dist/cells.js'
import {sampleGrid} from '../dist/terrain.js'

test('Campo da Vinha fountains block both basins on each cell bake',()=>{
  const grid=sampleGrid((x,z)=>x*.03+z*.01)
  for(const site of world.vinhaFountains){
    const {x,z,ring}=site,key=cell(x,z).join(',')
    const mesh=vinha(site,(x,z)=>x*.03+z*.01)
    assert.ok(mesh.positions.every(Number.isFinite))
    assert.equal(mesh.positions.length,mesh.colors.length)
    assert.ok(mesh.indices.every(n=>n>=0&&n<mesh.positions.length/3))
    for(let i=0;i<2;i++){
      const blocks=furniture(grid,[],key).blocks
      assert.equal(blocks.filter(b=>b.rings[0].join()===ring.join()).length,1)
      const walls=new Walls(blocks)
      assert.ok(!walls.clear({x,z}))
      assert.ok(walls.clear({x:x+6,z}))
    }
  }
})

