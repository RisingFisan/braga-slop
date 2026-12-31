import test from 'node:test'
import assert from 'node:assert/strict'
import {Walls} from '../dist/walk.js'
import {vicente} from '../sites/vicente.mjs'
import {loadWorld} from '../../tools/snapshot.mjs'
import {world} from '../dist/world.js'

test('São Vicente keeps its rear belfry, recessed sacristy and open approach on the hill',()=>{
  const city=loadWorld(),site=world.vicente
  const {x,z,angle,building}=site,c=Math.cos(angle),s=Math.sin(angle)
  const host=city.byId.get(building)
  assert.ok(host.minZ< -672&&host.maxZ> -672)
  const floor=(x,z)=>city.height(x,z)
  const {positions,colors,indices,blocks}=vicente(site,host,floor)
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(indices.length>0&&indices.every(i=>i>=0&&i<positions.length/3))
  const walls=new Walls(blocks,.36)
  const point=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v})
  assert.ok(walls.clear({x:300,z:-651}))
  assert.ok(walls.clear(point(0,1.6)))
  assert.ok(!walls.clear(point(0,.9)))
  for(const sign of [-1,1]){
    assert.ok(!walls.clear(point(8*sign,-12)))
    assert.ok(walls.clear(point(8*sign,-37)))
    assert.ok(!walls.clear(point(6*sign,-37)))
  }
  let peak=-Infinity
  for(let i=0;i<positions.length;i+=3){
    const dx=positions[i]-x,dz=positions[i+2]-z
    if(Math.abs(dx*c+dz*s-5.45)<2.5&&Math.abs(dz*c-dx*s+24.94)<2.5)
      peak=Math.max(peak,positions[i+1]-floor(x,z))
  }
  assert.ok(peak>27&&peak<29)
})
