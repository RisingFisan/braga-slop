import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {dSegment2,inside} from '../../src/core/math.js'
import {Walls} from '../dist/walk.js'
import {sameiro} from '../sites/sameiro.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'
import {bake} from '../dist/buildings.js'

// Keep this independent of the playable bounds and the worker's grade grid.
const site={building:146227475,x:4601.4,z:905.3,angle:1.744,inferred:true}
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const point=(u,v)=>({x:site.x+c*u-s*v,z:site.z+s*u+c*v})
const city=loadWorld(),source=city.byId.get(site.building)
const floor=(x,z)=>city.height(x,z),base=floor(site.x,site.z)
const mesh=sameiro(site,source,floor)
const {positions,colors,masonry,indices,blocks}=mesh
const walls=new Walls(blocks)

test('Sameiro retains the crossing, raised ribs, lantern and both belfries after worker packing',()=>{
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(masonry.length,positions.length/3)
  assert.deepEqual(new Set(masonry),new Set([Finish.plain,Finish.carved,Finish.ashlar,Finish.plaster,
    Finish.timber,Finish.board,Finish.roof,Finish.glass]))
  assert.ok(indices.length>0&&indices.length<70000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
  const p=Float32Array.from(positions)
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,d=indices[i+2]*3
    const u=p[b]-p[a],v=p[b+1]-p[a+1],w=p[b+2]-p[a+2]
    const x=p[d]-p[a],y=p[d+1]-p[a+1],z=p[d+2]-p[a+2]
    assert.ok(v*z!==w*y||w*x!==u*z||u*y!==v*x,'collapsed triangle')
  }
  const towers=[0,0],ribs=new Set()
  let peak=0
  for(let i=0;i<p.length;i+=3){
    const dx=p[i]-site.x,dz=p[i+2]-site.z,h=p[i+1]-base
    const u=c*dx+s*dz,v=c*dz-s*dx
    if(Math.abs(Math.abs(u)-7.652)<.5&&Math.abs(v+1.914)<.5){
      const side=Number(u>0)
      towers[side]=Math.max(towers[side],h)
    }
    if(h>29&&h<33&&masonry[i/3]===Finish.carved){
      const meridian=Math.atan2(v+32.7,u)*4/Math.PI
      if(Math.abs(meridian-Math.round(meridian))<.035) ribs.add((Math.round(meridian)+8)%8)
    }
    peak=Math.max(peak,h)
  }
  assert.equal(ribs.size,8)
  assert.ok(towers.every(h=>h>25.8&&h<25.9))
  assert.ok(Math.abs(peak-46.975)<.001)
})

test('Sameiro projects plaster and slate continuously across the packed dome and lantern',()=>{
  const packet=bake({...source,base})
  for(const [id,height] of [[Finish.plaster,23.6],[Finish.roof,40.8]]){
    const dome=landmarkUVScale(packet,(finish,y)=>finish===id&&y>base+height)
    assert.ok(dome.edges>1000)
    assert.ok(dome.maxRepeatsPerMetre>.1&&dome.maxRepeatsPerMetre<1,JSON.stringify(dome))
  }
})

test('Sameiro keeps the glazed oculi, plaster cupola and timber doors distinct from the carved trim',()=>{
  const ray=landmarkRay(mesh,site,base)
  for(const sign of [-1,1]){
    const leaf=ray.hit(sign*.72,1.56),jamb=ray.hit(sign*1.72,1.56)
    assert.equal(leaf.finish,Finish.timber)
    assert.equal(jamb.finish,Finish.carved)
    assert.ok(jamb.z>leaf.z+.06)
    assert.equal(ray(sign*7.952,1.21),Finish.timber)
    assert.equal(ray(sign*7.652,20.18),Finish.board)
    assert.equal(ray(sign*4.5,45,-22.6,0,-1,0),Finish.glass)
  }
  assert.equal(ray(.35,8.5),Finish.glass)
  assert.equal(ray(.35,11.67),Finish.glass)
  assert.equal(ray(-.74,2,.92,0,1,0),Finish.carved)
  assert.equal(ray(3.6,9),Finish.plaster)
  assert.equal(ray(1.1,50,-23,0,-1,0),Finish.plaster)
  assert.equal(ray(1,25,-5,0,-1,0),Finish.roof)
})

test('Sameiro blocks the visible stone bases, leaving the side and rear paths open',()=>{
  const key=(x,z)=>Math.round(x*1000)+','+Math.round(z*1000)
  const feet=new Set()
  for(let i=0;i<positions.length;i+=3){
    if(positions[i+1]<base) feet.add(key(positions[i],positions[i+2]))
  }
  for(const block of blocks) for(const ring of block.rings){
    for(let i=0;i<ring.length;i+=2) assert.ok(feet.has(key(ring[i],ring[i+1])))
  }
  for(const sign of [-1,1]){
    for(const [u,v] of [[0,0],[8,1.3],[10.9,-9.17],[10.35,-12],[19,-32.7],[0,-54.1]]){
      assert.ok(!walls.clear(point(sign*u,v)))
    }
    for(const [u,v] of [[8,1.5],[11.1,-9.17],[10.5,-12],[19.4,-32.7],[0,-54.4]]){
      assert.ok(walls.clear(point(sign*u,v)))
    }
  }
  // The unadapted footprint would obstruct the path around the east steps.
  const rear=point(0,-54.4)
  assert.ok(inside(rear.x,rear.z,source.rings))
  const start=point(0,40),end=point(0,0)
  const stop=walls.move(start,end.x-start.x,end.z-start.z,false)
  assert.ok(Math.abs(Math.hypot(stop.x-end.x,stop.z-end.z)-3.87)<.001)
})

test('Sameiro statues fit the two lawns and the six lamps leave the forecourt paths clear',()=>{
  for(const u of [-3,0,3]){
    const a=point(u,48),b=point(u,4)
    for(const [from,to] of [[a,b],[b,a]]){
      const end=walls.move(from,to.x-from.x,to.z-from.z,false)
      assert.ok(Math.hypot(end.x-to.x,end.z-to.z)<1e-6)
    }
  }
  const lawns=new Set()
  for(const sign of [-1,1]){
    const center=point(sign*7.293-.78,18.2)
    const lawn=city.allAreas.find(a=>a.kind===3&&inside(center.x,center.z,a.rings))
    const plinth=blocks.find(b=>inside(center.x,center.z,b.rings))
    assert.ok(lawn&&plinth)
    lawns.add(lawn)
    const ring=plinth.rings[0]
    for(let i=0;i<ring.length;i+=2) assert.ok(inside(ring[i],ring[i+1],lawn.rings))
    for(const v of [5.8,20.467,35.3]){
      const lamp=point(sign*12.911,v)
      assert.ok(!walls.clear(lamp))
      assert.ok(walls.clear(point(sign*12.2,v)))
      for(const {p,width} of city.roads){
        const clearance=width/2+.32+.36
        for(let i=2;i<p.length;i+=2){
          assert.ok(dSegment2(lamp.x,lamp.z,p[i-2],p[i-1],p[i],p[i+1])>clearance**2)
        }
      }
    }
  }
  assert.equal(lawns.size,2)
})
