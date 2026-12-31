import test from 'node:test'
import assert from 'node:assert/strict'
import {memorial} from '../sites/memorial.mjs'

test('Campo da Vinha retains the building and blocks the rotated bust garden up to its curb',()=>{
  const site={x:-167.95,z:-289.56,angle:-.05}
  const source={rings:[[-164.2,-294.1,-164,-289.8,-171.9,-289.4,-172.1,-293.7]]}
  const bake=()=>memorial(site,source,()=>12)
  const mesh=bake(),{positions,colors,indices,blocks}=mesh
  assert.deepEqual(bake(),mesh)
  assert.deepEqual(blocks[0].rings,source.rings)
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(indices.length>0&&indices.every(i=>i>=0&&i<positions.length/3))
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  function local(x,z){
    return [(x-site.x)*c+(z-site.z)*s,(z-site.z)*c-(x-site.x)*s]
  }
  const border=blocks[1].rings[0]
  const [right,front]=local(border[4],border[5])
  assert.ok(Math.abs(right-4)<1e-8)
  let extent=0,head=false
  for(let i=0;i<positions.length;i+=3){
    const [u,d]=local(positions[i],positions[i+2])
    extent=Math.max(extent,d)
    if(Math.abs(u-2.159)<.16&&d>.4&&positions[i+1]>14.2) head=true
  }
  assert.ok(head,'bronze bust projects from the wall above the pedestal')
  assert.ok(Math.abs(extent-front)<1e-8)
})
