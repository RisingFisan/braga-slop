import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {world} from '../dist/world.js'
import {sampleGrid} from '../dist/terrain.js'
import {gardenFront} from '../dist/gardenFront.js'
import {pacoFront} from '../dist/pacoFront.js'

test('garden stonework only decorates the six palace edges outside the Paço courtyard',()=>{
  const snapshot=loadWorld(),site=world.paco
  const grid=sampleGrid((x,z)=>snapshot.height(x,z))
  const ring=snapshot.byId.get(site.building).rings[0]
  const vertex=i=>({x:ring[i%ring.length],y:ring[(i+1)%ring.length]})
  const garden=[],court=[]
  let count=0
  for(let i=0;i<ring.length;i+=2){
    const p=vertex(i),q=vertex(i+2),len=Math.hypot(q.x-p.x,q.y-p.y)
    const at=(s,y,d)=>[p.x+((q.x-p.x)*s+(q.y-p.y)*d)/len,y,p.y+((q.y-p.y)*s-(q.x-p.x)*d)/len]
    const faces=[]
    const build=(a,b,point,draw)=>gardenFront(site.garden,a,b,10.03,5,grid,point,draw)
    const matched=build(p,q,at,(t,...points)=>faces.push([t,...points]))
    if(pacoFront(site.court,p,q,10.03,5,grid,at,()=>{})) court.push(i)
    assert.equal(matched,faces.length>0)
    if(!matched) continue
    garden.push(i)
    assert.ok(!court.includes(i))
    assert.ok(faces.flat(2).every(Number.isFinite))
    const reverse=[]
    assert.ok(build(q,p,(s,y,d)=>at(len-s,y,d),(t,a,b,c,d)=>reverse.push([t,a,d,c,b])))
    assert.equal(faces.length,reverse.length)
    const reversed=reverse.flat(2)
    assert.ok(faces.flat(2).every((n,j)=>Math.abs(n-reversed[j])<1e-6))
    count+=faces.length
  }
  assert.equal(garden.length,6)
  assert.equal(court.length,3)
  assert.ok(count<6000)
})
