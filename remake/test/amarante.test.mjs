import test from 'node:test'
import assert from 'node:assert/strict'
import {amarante} from '../sites/amarante.mjs'
import {Walls} from '../dist/walk.js'
import {bake} from '../dist/buildings.js'
import world from '../world/manifest.json' with {type:'json'}

for(const [site,view] of [[world.santaCruz,{x:97,z:41}],[world.saoMarcos,{x:120,z:87}]]){
  test(site.style+' church keeps the square open and blocks its stairs, lamps and nave',()=>{
    const {x,z,angle,width,depth,building}=site
    const c=Math.cos(angle),s=Math.sin(angle)
    const point=(u,v)=>({x:x+c*u-s*v,z:z+s*u+c*v})
    const mesh=amarante(site,5)
    const packet=bake({id:building,base:5,rings:[],row:1})
    assert.deepEqual(packet.walk,mesh.blocks)
    assert.equal(packet.positions.length,mesh.positions.length)
    assert.ok(packet.positions.every(Number.isFinite)&&packet.colors.every(Number.isFinite))
    assert.equal(packet.colors.length,packet.positions.length)
    assert.ok(packet.indices.length>0&&packet.indices.every(i=>i<packet.positions.length/3))
    const walls=new Walls(packet.walk)
    assert.ok(walls.clear(view))
    assert.ok(walls.clear(point(0,3.389)))
    assert.ok(!walls.clear(point(0,1.5)))
    assert.ok(!walls.clear(point(0,-depth+.5)))
    for(const side of [-1,1]){
      assert.ok(!walls.clear(point(side*width*.464,3.389)))
      if(site.style==='marcos'){
        assert.ok(!walls.clear(point(side*14.688,-4)))
        assert.ok(!walls.clear(point(side*14.688,.35)))
        assert.ok(walls.clear(point(side*14.688,1.2)))
      }
    }
  })
}

test('twin church door hardware stays in front of the projecting base course',()=>{
  for(const site of [world.santaCruz,world.saoMarcos,world.populo,world.congregados]){
    const {positions:p}=amarante({...site,x:0,z:0,angle:0},0)
    for(const side of [-1,1]){
      const handle=p.some((x,i)=>i%3===0&&Math.abs(x*side-.12)<.05&&
        p[i+1]>1&&p[i+1]<1.9&&p[i+2]>.7)
      assert.ok(handle,site.style)
    }
  }
})
