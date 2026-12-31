import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {world} from '../dist/world.js'
import {Walls} from '../dist/walk.js'
import {santaBarbara} from '../sites/santaBarbara.mjs'

test('Santa Bárbara paths clear the parterres, arcade and fountain in both directions',()=>{
  const site=world.santaBarbara,snapshot=loadWorld()
  const y=snapshot.height(site.x,site.z)
  const mesh=santaBarbara(site,y)
  assert.equal(mesh.blocks.length,26)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.every(n=>n>=0&&n<mesh.positions.length/3))
  assert.ok(mesh.indices.length<30000*3)
  const walls=new Walls(mesh.blocks,.8)
  assert.ok(!walls.clear(site))
  const paths=snapshot.roads.filter(r=>[3718,3719,3720,3721,4008,4033,6494,6495].includes(r.index)||
    r.index>=3728&&r.index<=3748)
  assert.equal(paths.length,29)
  for(const {p,index} of paths) for(let i=2;i<p.length;i+=2){
    const [x,z,u,v]=p.slice(i-2,i+2)
    for(const [a,b,c,d] of [[x,z,u,v],[u,v,x,z]]){
      const end=walls.move({x:a,z:b},c-a,d-b,false)
      assert.ok(walls.clear({x:a,z:b})&&Math.hypot(end.x-c,end.z-d)<.001,'Blocked path '+index)
    }
  }
  assert.deepEqual(santaBarbara(site,y),mesh)
})
