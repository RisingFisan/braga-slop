import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3} from 'three'
import {castelo} from '../sites/castelo.mjs'
import {world} from '../dist/world.js'
import {Walls,eyeHeight} from '../dist/walk.js'
import {grade} from '../dist/terrain.js'
import {windowAt} from '../dist/cells.js'
import {cellBaker} from '../dist/cellBaker.js'
import {project} from '../dist/preview.js'
import {furniture} from '../dist/scenery.js'
import {importCity} from './compiled-city.mjs'

const site=world.castelo,c=Math.cos(site.angle),s=Math.sin(site.angle)
const point=(u,v)=>({x:site.x+u*c-v*s,z:site.z+u*s+v*c})

function walk(walls,a,b){
  for(const [p,q] of [[a,b],[b,a]]){
    const end=walls.move(p,q.x-p.x,q.z-p.z,false)
    assert.ok(walls.clear(p)&&Math.hypot(end.x-q.x,end.z-q.z)<.001,JSON.stringify({p,q,end}))
  }
}

test('Castelo has clear passages, closed arch soffits and solid piers on the straight and rounded fronts',()=>{
  const floor=10
  const {positions,indices,colors,blocks}=castelo(site,floor)
  assert.ok(positions.length===colors.length&&positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(indices.length%3===0&&indices.every(i=>Number.isInteger(i)&&i>=0&&3*i<positions.length))
  const walls=new Walls(blocks)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  const vertices=geometry.attributes.position,a=new Vector3(),b=new Vector3(),d=new Vector3()
  for(let i=0;i<indices.length;i+=3){
    a.fromBufferAttribute(vertices,indices[i])
    b.fromBufferAttribute(vertices,indices[i+1])
    d.fromBufferAttribute(vertices,indices[i+2])
    assert.ok(b.sub(a).cross(d.sub(a)).lengthSq()>0,'Degenerate triangle '+i/3)
  }
  const mesh=new Mesh(geometry)
  function ray(p,h,dir){
    return new Raycaster(new Vector3(p.x,floor+h,p.z),dir).intersectObject(mesh)[0]?.distance??Infinity
  }
  function check(u,v,nx,nz,pier){
    const at=d=>point(u+nx*d,v+nz*d),outside=at(1.45),inside=at(-2.1)
    const out=new Vector3(c*nx-s*nz,0,s*nx+c*nz),into=out.clone().negate()
    const label=' at '+[u,v]
    if(pier){
      assert.ok(!walls.clear(at(-.384))&&ray(outside,eyeHeight,into)<1.65,'Missing pier'+label)
      const end=walls.move(outside,inside.x-outside.x,inside.z-outside.z,false)
      assert.ok(Math.hypot(end.x-inside.x,end.z-inside.z)>2,'Passed through a pier'+label)
      return
    }
    walk(walls,outside,inside)
    assert.ok(ray(outside,eyeHeight,into)>3.55&&ray(inside,eyeHeight,out)>3.55,'Blocked arch'+label)
    const crown=ray(at(-.38),1,new Vector3(0,1,0))+1
    assert.ok(crown>4.4&&crown<4.7,'Missing soffit'+label)
    assert.ok(ray(outside,4.72,into)<1.6&&ray(inside,4.72,out)<1.6,'Open spandrel'+label)
  }
  for(const [x,z,u,v,count] of [[-55.2,0,1.08,0,17],[7.256,-6.174,6.812,-18.362,3],
    [-61.368,-16.823,-61.553,-6.16,3]]){
    const dx=u-x,dz=v-z,length=Math.hypot(dx,dz)
    for(let i=0;i<=2*count;i++) check(x+dx*i/(2*count),z+dz*i/(2*count),-dz/length,dx/length,i%2===0)
  }
  for(const [x,z,r,start] of [[4.87,-2.38,3.84,-45],[-58.66,-2.47,3.62,45]]){
    for(let i=0;i<=6;i++){
      const a=(start+i*30)*Math.PI/180,nx=Math.cos(a),nz=Math.sin(a)
      check(x+r*nx,z+r*nz,nx,nz,i%2===0)
    }
    const cap=ray(point(x,z),16,new Vector3(0,-1,0))
    assert.ok(cap>1.5&&cap<2.6,'Missing turret above the roof')
  }
  // The gates by the keep are closed, even where an arch resembles an entry.
  for(const bay of [8,9,10]){
    const f=(bay+.5)/18,u=2.99-60.28*f,v=-18.714+1.354*f
    assert.ok(!walls.clear(point(u,v+.3)))
    const hit=ray(point(u,v-1),eyeHeight,new Vector3(-s,0,c))
    assert.ok(hit>.85&&hit<1.01,'Missing closed gate '+bay)
  }
  geometry.dispose()
  mesh.material.dispose()
})

test('Castelo replaces one mapped host across the seam and keeps the centre routes clear after undo and reload',()=>{
  const {chunks,metadata:{grid}}=importCity()
  const keys=windowAt(site.x,site.z),tiles=keys.map(k=>chunks.get(k))
  const hosts=tiles.flatMap(t=>t.buildings).filter(b=>b.id===site.building)
  assert.equal(site.building,167193932)
  assert.ok(hosts.length>1&&new Set(hosts.map(b=>b.row)).size===1)
  const source=hosts[0],{row}=source
  const ring=source.rings[0]
  for(const p of [site,point(-56.257,0),point(6.795,-18.8),point(-61.36,-17.267)]){
    assert.ok(ring.some((x,i)=>i%2===0&&Math.hypot(x-p.x,ring[i+1]-p.z)<.01),'Misaligned footprint')
  }
  assert.ok(!new Walls(hosts).clear(point(-24,-2.3)))
  const build=cellBaker(grid)
  function receive(host){
    const packet=build(host)
    const transfer=[packet.positions,packet.colors,packet.normals,packet.indices].map(a=>a.buffer)
    return {roads:[],packets:[structuredClone(packet,{transfer})]}
  }
  const loaded=hosts.map(receive),empty=new Map()
  const active=project(loaded,empty,empty,grid).active
  const first=active.get(row)
  const edit=new Map([['building/'+site.building,{kind:'facade',tint:0xf7ecc9}]])
  const draft=project(loaded,edit,active,grid).active
  assert.equal(draft.get(row).source.tint,0xf7ecc9)
  const undo=project(loaded,empty,draft,grid).active
  assert.ok(undo.get(row)===first)
  const retired=project([],empty,undo,grid).active
  assert.equal(retired.size,0)
  const reload=project([receive(hosts.at(-1))],empty,retired,grid).active
  for(const state of [active,draft,undo,reload]){
    assert.equal(state.size,1)
    const packet=state.get(row)
    for(const key of ['positions','normals','colors','indices']){
      const field=packet[key]
      assert.ok(field.length&&field.length===first[key].length&&
        field.every((n,i)=>Number.isFinite(n)&&n===first[key][i]),'Invalid or changed '+key)
    }
    const walls=new Walls(packet.walk)
    for(const v of [-1.95,-2.9]) walk(walls,point(-59,v),point(4.87,v))
    for(const u of [-59.36,4.93]) walk(walls,point(u,-2.4),point(u,-19.5))
    assert.ok(!walls.clear(point(-22,-4.32))&&!walls.clear(point(-55.2,-.38)))
  }

  // Sample the treads against the same terrain triangles used by walking.
  const p=first.positions,index=first.indices,base=grade(grid,site.x,site.z)
  let samples=0
  for(let i=0;i<index.length;i+=3){
    const a=3*index[i],b=3*index[i+1],d=3*index[i+2]
    if(p[a+1]>base+.49||p[b+1]>base+.49||p[d+1]>base+.49) continue
    const ny=(p[b+2]-p[a+2])*(p[d]-p[a])-(p[b]-p[a])*(p[d+2]-p[a+2])
    if(ny<.02) continue
    for(let j=0;j<=4;j++) for(let k=0;k<=4-j;k++){
      const coord=h=>(p[a+h]*(4-j-k)+p[b+h]*j+p[d+h]*k)/4
      const rise=coord(1)-grade(grid,coord(0),coord(2))
      assert.ok(rise>0&&rise<.17,'Tread offset '+rise)
      samples++
    }
  }
  assert.ok(samples>1000)
  const neighbours=new Map(tiles.flatMap(t=>t.buildings).map(b=>[b.row,b]))
  neighbours.delete(row)
  const props=keys.flatMap(k=>furniture(grid,chunks.get(k).props,k).blocks)
  const walls=new Walls([...neighbours.values(),...props,...reload.get(row).walk])
  walk(walls,point(-59,-2.36),point(4.87,-2.36))
  for(const u of [-59.36,4.93]) walk(walls,point(u,-2.4),point(u,-19.5))
  const streets=new Set([1553,1554,13312,8771,8774,8808,18873,9980,604])
  const roads=tiles.flatMap(t=>t.roads).filter(r=>streets.has(r.id))
  assert.equal(new Set(roads.map(r=>r.id)).size,streets.size)
  for(const {x,z,u,v} of roads) walk(walls,{x,z},{x:u,z:v})
  for(const line of [world.centre.walk,world.centre.fromAvenue,world.centre.fromCafe]){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i]
      walk(walls,{x,z},{x:u,z:v})
    }
  }
})
