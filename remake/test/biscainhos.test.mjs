import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {biscainhos} from '../sites/biscainhos.mjs'

test('Biscainhos keeps the courtyard open and blocks the plinth and closed entrance',()=>{
  const snapshot=loadWorld(),host=snapshot.byId.get(13337528)
  const site={x:-374.29,z:-138.153,angle:-2.047}
  const base=snapshot.height(site.x,site.z)
  const mesh=biscainhos(site,host,(x,z)=>snapshot.height(x,z))
  assert.deepEqual(mesh.blocks[0].rings,host.rings)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.length<18000*3)
  assert.ok(mesh.indices.every(n=>n>=0&&n<mesh.positions.length/3))
  const walls=new Walls(mesh.blocks,.36)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const point=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})
  assert.ok(!walls.clear(point(0,1.3)))
  assert.ok(walls.clear(point(0,1.65)))
  for(const u of [-12,-8,-4,4,8,12]){
    assert.ok(!walls.clear(point(u,.65)))
    assert.ok(walls.clear(point(u,.9)))
  }
  // Check both arms of the courtyard against projected roof triangles.
  for(const p of [point(8,-10),point(0,-12)]){
    assert.ok(walls.clear(p))
    const v=mesh.positions
    const side=(a,b)=>(v[b]-v[a])*(p.z-v[a+2])-(v[b+2]-v[a+2])*(p.x-v[a])
    for(let i=0;i<mesh.indices.length;i+=3){
      const [a,b,c]=mesh.indices.slice(i,i+3).map(n=>n*3)
      if(Math.min(v[a+1],v[b+1],v[c+1])<base+11) continue
      const edges=[side(a,b),side(b,c),side(c,a)]
      assert.ok(Math.min(...edges)<0&&Math.max(...edges)>0,'roof crosses courtyard')
    }
  }
})

test('Biscainhos retains the neighbouring infill without covering the museum entrance',async()=>{
  const {heritageHost,world}=await import('../dist/world.js')
  const host=loadWorld().allBuildings.find(b=>b.seed===world.biscainhosInfill.seed)
  const adjusted=heritageHost(host)
  assert.deepEqual(host.rings[0],world.biscainhosInfill.original)
  assert.deepEqual(adjusted.rings[0],world.biscainhosInfill.ring)
  const walls=new Walls([adjusted])
  assert.ok(walls.clear(world.biscainhos))
  assert.ok(!walls.clear({x:-365,z:-151}))
  const changed={...host,rings:[[...host.rings[0],0,0]]}
  assert.equal(heritageHost(changed),changed)
})
