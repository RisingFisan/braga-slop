import test from 'node:test'
import assert from 'node:assert/strict'
import {west,east,north,south,bounds,inside,districtKeys} from '../dist/district.js'
import {cellSize,windowAt} from '../dist/cells.js'
import {sampleGrid,groundMesh,roadMesh} from '../dist/terrain.js'

test('all playable cells have a full scenery ring, including corners',()=>{
  const keys=new Set(districtKeys())
  const width=(east-west)/cellSize,depth=(south-north)/cellSize
  assert.equal(keys.size,(width+2)*(depth+2))
  let count=0
  for(let x=west;x<east;x+=cellSize) for(let z=north;z<south;z+=cellSize){
    assert.ok(inside(x,z))
    for(const key of windowAt(x,z)) assert.ok(keys.has(key))
    count++
  }
  assert.equal(count,width*depth)
  for(const [x,z] of [[-912,-706],[1920,-2262],[4601,905],[899,1349]]) assert.ok(inside(x,z,2*cellSize))
  assert.ok(!inside(east,0)&&!inside(0,south)&&!inside(west-.01,0)&&!inside(0,north-.01))
})

test('adjacent tiles meet with equal road and terrain heights at the Caires seam',()=>{
  const grid=sampleGrid((x,z)=>Math.sin(x/30)+Math.cos(z/7))
  const road={x:-717.4,z:331.9,u:-718.9,v:121.9,width:6.8}
  function seam(key){
    const area=bounds(key)
    const ground=groundMesh(grid,area).positions
    const street=roadMesh(grid,[road],0,area)
    return [ground,street].map(data=>{
      const points=new Set()
      for(let i=0;i<data.length;i+=3){
        const [x,y,z]=data.slice(i,i+3)
        assert.ok(z>=area.top-1e-8&&z<=area.bottom+1e-8)
        if(Math.abs(z-192)<1e-8) points.add(x.toFixed(5)+','+y.toFixed(5))
      }
      assert.ok(points.size>1)
      return points
    })
  }
  assert.deepEqual(seam('-8,1'),seam('-8,2'))
})
