import test from 'node:test'
import assert from 'node:assert/strict'
import {FloatType,NearestFilter,Vector4} from 'three'
import {uniform} from 'three/tsl'
import {createLampGrid,LAMP_GRID_HEIGHT,LAMP_GRID_SIZE,LAMP_GRID_SPAN,LAMP_GRID_WIDTH,LAMP_SLOTS,lampLightNode,nearestLampNode} from '../dist/lampGrid.js'
import {stoneCoords} from '../dist/granite.js'
import {Finish} from '../sites/finishes.mjs'

function readCell(grid,wx,wz){
  const gx=Math.floor(wx/LAMP_GRID_SPAN)&(LAMP_GRID_SIZE-1)
  const gz=Math.floor(wz/LAMP_GRID_SPAN)&(LAMP_GRID_SIZE-1)
  const data=grid.texture.image.data
  const rowBase=(gz*LAMP_GRID_WIDTH+gx*LAMP_SLOTS)*4
  const out=[]
  for(let k=0;k<LAMP_SLOTS;k++){
    const o=rowBase+k*4
    if(data[o+3]!==0) out.push({x:data[o],y:data[o+1],z:data[o+2],w:data[o+3]})
  }
  return out
}

test('createLampGrid packs distant streetlamps into fixed 4-slot 8m cells without a 28 m cutoff',()=>{
  const grid=createLampGrid()
  assert.equal(grid.texture.image.width,LAMP_GRID_WIDTH)
  assert.equal(grid.texture.image.height,LAMP_GRID_HEIGHT)
  assert.equal(LAMP_GRID_WIDTH,256)
  assert.equal(LAMP_GRID_HEIGHT,64)
  assert.equal(grid.texture.type,FloatType)
  assert.equal(grid.texture.minFilter,NearestFilter)
  assert.equal(grid.texture.magFilter,NearestFilter)

  const lamps=[
    {x:10,y:7,z:10},
    {x:80,y:7,z:10},
    {x:150,y:7,z:10},
  ]
  grid.update(lamps)
  assert.deepEqual(grid.count,{lamps:3,windows:0})
  for(const l of lamps){
    const entries=readCell(grid,l.x,l.z)
    assert.ok(entries.some(e=>e.w>0&&Math.abs(e.x-l.x)<1e-3&&Math.abs(e.z-l.z)<1e-3&&Math.abs(e.y-(l.y-0.32))<1e-3),
      `expected lamp at (${l.x},${l.z}) to be packed into its spatial cell`)
  }
  const node=lampLightNode(grid,uniform(0))
  assert.ok(node&&node.isNode)
  grid.dispose()
})

test('stoneCoords emits outward-offset clustered emitters only for lit windows and 4-slot cells preserve both lamps and window spill',()=>{
  // Build several separated windows along a facade facing +Z so we get both dark and lit seeds.
  const pos=[],norm=[],idx=[],tags=[]
  for(let i=0;i<24;i++){
    const x=i*6,base=i*4
    pos.push(x,4,0, x+1.2,4,0, x+1.2,6,0, x,6,0)
    for(let k=0;k<4;k++){norm.push(0,0,1);tags.push(Finish.glass)}
    idx.push(base,base+1,base+2, base,base+2,base+3)
  }
  const uv=new Float32Array(pos.length)
  const wl=[]
  stoneCoords(uv,0,{positions:new Float32Array(pos),normals:new Float32Array(norm),indices:new Uint16Array(idx),masonry:new Uint8Array(tags)},wl)
  assert.ok(wl.length>=4&&wl.length%4===0,'expected at least one lit window emitter')
  // Verify exact agreement with seed >= 0.70 and outward +0.45 m offset.
  let litCount=0,darkCount=0
  for(let i=0;i<24;i++){
    const seed=uv[i*12]
    if(seed>=0.70){
      litCount++
      const x=i*6+0.6
      assert.ok(wl.some((v,k)=>k%4===0&&Math.abs(v-x)<3.0&&Math.abs(wl[k+2]-0.45)<1e-3&&wl[k+3]>0&&wl[k+3]<=0.42),
        'lit window must have outward-offset emitter')
    }else{
      darkCount++
      const x=i*6+0.6
      assert.ok(!wl.some((v,k)=>k%4===0&&Math.abs(v-x)<0.2),
        'dark window must not emit a window light')
    }
  }
  assert.ok(litCount>0&&darkCount>0,`expected mix of lit/dark windows, got ${litCount}/${darkCount}`)

  // Pack 5 streetlamps + 5 window lights into the same cell -> capped at 4, keeping 3 lamps + 1 window.
  const grid=createLampGrid()
  const lamps=Array.from({length:5},(_,i)=>({x:4+i*.1,y:7,z:4}))
  const manyWins=new Float32Array(5*4)
  for(let i=0;i<5;i++){manyWins[i*4]=4+i*.1;manyWins[i*4+1]=5;manyWins[i*4+2]=4;manyWins[i*4+3]=.25}
  grid.update(lamps,[manyWins])
  const entries=readCell(grid,4,4)
  assert.equal(entries.length,4)
  assert.equal(entries.filter(e=>e.w>0).length,3,'up to 3 closest streetlamps kept when windows share cell')
  assert.equal(entries.filter(e=>e.w<0).length,1,'at least 1 closest window emitter preserved when windows share cell')

  // Without window emitters in the cell, all 4 slots go to the closest streetlamps.
  grid.update(lamps)
  const lampsOnly=readCell(grid,4,4)
  assert.equal(lampsOnly.length,4)
  assert.equal(lampsOnly.filter(e=>e.w>0).length,4)

  // Verify nearestLampNode creates a valid zero-texture node.
  const single=nearestLampNode(uniform(new Vector4(0,6,0,1)))
  assert.ok(single&&single.isNode)
  grid.dispose()
})
