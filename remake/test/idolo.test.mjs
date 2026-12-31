import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {idolo} from '../sites/idolo.mjs'
import {Walls} from '../dist/walk.js'
import {world,landmarkKey} from '../dist/world.js'
import {bake} from '../dist/buildings.js'

test('Fonte do Ídolo has shaded glazing on both leaves, recessed sidelights and a projecting sunshade',()=>{
  const {positions:p,colors:c,indices}=idolo({x:0,z:0,angle:0},{rings:[[-4,0,4,0,4,-10,-4,-10]]},()=>0)
  assert.ok(indices.length<3000*3)
  const panes=new Set(),blades=new Set()
  for(let t=0;t<indices.length;t+=3){
    const [i,j,k]=indices.slice(t,t+3).map(n=>n*3)
    const x=p[i],y=p[i+1],z=p[i+2],width=p[j]-x
    if(y<.15&&width>1&&p[k+1]>2.6&&c[k+2]>c[i+2]){
      const center=x+width/2
      panes.add(Math.round(center*100))
      assert.ok(Math.abs(center)>1.5?z<.4:z>.49)
    }
    if(y>3.95&&y<4.5&&z>.75&&width>6)blades.add(y)
  }
  assert.deepEqual([...panes].sort((a,b)=>a-b),[-215,-70,70,215])
  assert.ok(blades.size>=5)
})

test('Fonte do Ídolo keeps the tapered shelter, closed glass entrance and clear Rua do Raio approach',()=>{
  const site=world.idolo,snapshot=loadWorld(),host=snapshot.byId.get(site.building)
  const base=snapshot.height(site.x,site.z)
  const mesh=idolo(site,host,()=>base)
  assert.equal(landmarkKey(host),site.building)
  const packet=bake({...host,base,row:1})
  assert.deepEqual(packet.walk,mesh.blocks)
  assert.deepEqual(packet.positions,new Float32Array(mesh.positions))
  assert.deepEqual(mesh.blocks[0].rings,host.rings)
  assert.equal(mesh.positions.length,mesh.colors.length)
  assert.ok(mesh.positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite))
  assert.ok(mesh.indices.length&&mesh.indices.every(n=>n>=0&&n<mesh.positions.length/3))
  const walls=new Walls(mesh.blocks,.36)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const point=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})
  assert.ok(!walls.clear(point(0,-29)))
  for(const u of [-2.9,0,2.9]){
    assert.ok(!walls.clear(point(u,.78)))
    assert.ok(walls.clear(point(u,1)))
  }
  assert.ok(walls.clear({x:267,z:189}))
})
