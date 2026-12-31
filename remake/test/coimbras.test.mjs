import test from 'node:test'
import assert from 'node:assert/strict'
import {coimbras,soutoChurch} from '../sites/coimbras.mjs'
import {Walls} from '../dist/walk.js'
import {bake} from '../dist/buildings.js'
import world from '../world/manifest.json' with {type:'json'}

test('Coimbras and São João do Souto leave the churchyard open between the adjoining façades',()=>{
  const solids=[]
  for(const [build,site] of [[coimbras,world.coimbras],[soutoChurch,world.soutoChurch]]){
    const source={id:site.building,base:8,rings:[],row:1}
    const mesh=build(site,source,()=>8)
    const packet=bake(source)
    assert.deepEqual(packet.walk,mesh.blocks)
    assert.equal(packet.positions.length,mesh.positions.length)
    assert.equal(packet.positions.length,packet.colors.length)
    assert.ok(packet.positions.every(Number.isFinite)&&packet.colors.every(Number.isFinite))
    assert.ok(packet.indices.length>0&&packet.indices.every(i=>i<packet.positions.length/3))
    assert.ok(packet.indices.length<7000*3)
    assert.equal(packet.walk.length,build===coimbras?1:4)
    solids.push(...packet.walk)
  }
  const walls=new Walls(solids)
  for(const p of [{x:22,z:10},{x:29,z:-4},{x:43,z:-14}]) assert.ok(!walls.clear(p))
  const a={x:5,z:9},b={x:18,z:3}
  for(const [from,to] of [[a,b],[b,a]]){
    const end=walls.move(from,to.x-from.x,to.z-from.z,false)
    assert.ok(Math.hypot(end.x-to.x,end.z-to.z)<.001)
  }
})

test('the chapel has a glazed fanlight on each elevation above the stone sill',()=>{
  const {positions:p}=coimbras({x:0,z:0,angle:0},{},()=>0)
  for(const [x,z] of [[0,3.422],[3.744,0],[0,-3.422],[-3.744,0]]){
    let rim=0
    for(let i=0;i<p.length;i+=3){
      const u=p[i]-x,h=p[i+1]-6.745,v=p[i+2]-z
      if(h>0&&Math.abs(u*x+v*z)<.001&&Math.abs(Math.hypot(u,h,v)-.798)<.001) rim++
    }
    assert.ok(rim>=23)
  }
})
