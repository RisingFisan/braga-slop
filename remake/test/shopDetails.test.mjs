import test from 'node:test'
import assert from 'node:assert/strict'
import {frame} from '../../src/core/math.js'
import {bakeStore,units,shopFrontages,shopStock} from '../dist/malls.js'
import {Walls} from '../dist/walk.js'
import {landmarkRay} from './landmark-ray.mjs'

const point=([x,z])=>({x,z})

test('A Ritinha has luminous lettering on the counter pier only while the matching tenant occupies it',()=>{
  const q=units.get('store/minho/0-a-ritinha')
  const letters=tenant=>{
    const p=bakeStore(q,0,tenant),ray=landmarkRay(p,q,0)
    let found=0
    for(let i=0;i<50;i++){
      const hit=ray.hit(-.9+i*.02,2.77)
      if(hit&&hit.z>-.475&&hit.z<-.38&&p.emission[hit.face.a]>1) found++
    }
    return found
  }
  assert.ok(letters(q.tenant)>5)
  assert.equal(letters({...q.tenant,name:'Another tenant'}),0)
  assert.equal(letters({...q.tenant,frontage:'Flush'}),0)
})

test('exposed counter returns open above the barrier and close when edited',()=>{
  for(const [id,s] of [['minho/0-a-ritinha',-1],['nova/2-pizza-hut',1]]){
    const q=units.get('store/'+id),at=frame(q.x,q.z,q.angle)
    assert.equal(q.tenant.frontage,'Corner')
    for(const frontage of ['Corner','Flush']){
      const p=bakeStore(q,0,{...q.tenant,frontage})
      const ray=landmarkRay(p,q,0)
      const depth=y=>ray.hit(s*(q.w/2+1),y,-1.34,-s,0,0).distance
      assert.ok(Math.abs(depth(.35)-1)<.05,id)
      assert.equal(depth(1.8)>2,frontage==='Corner',id)
      const walls=new Walls(p.walk)
      assert.ok(!walls.clear(point(at(s*q.w/2,-1.34))))
      assert.ok(walls.clear(point(at(s*(q.w/2+.5),-1.34))))
    }
  }
})

test('the upright display stays lit and visible above and below the oak counter edge',()=>{
  const q=units.get('store/minho/0-a-ritinha'),p=bakeStore(q,0,q.tenant)
  const ray=landmarkRay(p,q,0)
  for(const height of [.51,1.26]){
    const hit=ray.hit(-2.526,height)
    assert.ok(Math.abs(hit.z-.008)<.001)
    assert.ok(p.emission[hit.face.a]>1)
  }
})

test('stocked entrance tables and gates leave a two-way central aisle',()=>{
  for(const id of ['bragaparque/1-zara-man','nova/0-ikea']){
    const q=units.get('store/'+id),at=frame(q.x,q.z,q.angle)
    const p=bakeStore(q,0,q.tenant),walls=new Walls(p.walk)
    const ray=landmarkRay(p,q,0)
    for(const s of [-1,1]){
      const x=s*1.72,z=-3.3
      assert.ok(!walls.clear(point(at(x,z))))
      assert.ok(ray.hit(x,1.8,z,0,-1,0).y>.7)
      const gate=s*(q.mall==='nova'?6:7)*.34
      assert.ok(!walls.clear(point(at(gate,-1.34))))
      assert.ok(ray.hit(gate,1.8,-1.34,0,-1,0).y>1.5)
    }
    for(const x of [-.5,0,.5]){
      const a=point(at(x,.6)),b=point(at(x,-4.7))
      for(const [start,end] of [[a,b],[b,a]]){
        const stop=walls.move(start,end.x-start.x,end.z-start.z)
        assert.ok(Math.hypot(stop.x-end.x,stop.z-end.z)<.001,id)
      }
    }
  }
})

test('editable fronts and stock bake consistently for shops, counters and kiosks',()=>{
  for(const id of ['nova/2-oakberry','bragaparque/1-trincas','bragaparque/1-zara-man']){
    const q=units.get('store/'+id)
    for(const frontage of shopFrontages){
      let sparse
      for(const stock of shopStock){
        const p=bakeStore(q,0,{...q.tenant,frontage,stock})
        assert.ok(!p.masonry.includes(0)&&p.normals.every(Number.isFinite))
        assert.equal(p.positions.length,3*p.emission.length)
        if(stock==='Sparse') sparse=p.indices.length
        if(stock==='Full') assert.ok(p.indices.length>sparse,id+' '+frontage)
      }
    }
  }
})
