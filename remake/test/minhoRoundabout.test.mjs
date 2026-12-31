import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {minhoRoundabout} from '../sites/minhoRoundabout.mjs'
import {furniture} from '../dist/scenery.js'
import {Walls} from '../dist/walk.js'
import {cell,Stream} from '../dist/cells.js'

test('Minho signs and verge clear the roadways on both sides of the cell seam after eviction',async()=>{
  const {roads}=JSON.parse(gunzipSync(readFileSync(new URL('../../assets/city.json.gz',import.meta.url))))
  const ring=[2630,7036,13533,13532,13529,7028].map(i=>{
    const [,width,,flags,,points]=roads[i]
    return {width:width/10,flags,p:points.map(v=>v/10)}
  })
  const props=[],paint=[],tile={ground:[],sidewalk:{kerbs:[]}}
  minhoRoundabout(ring,p=>props.push(p),line=>paint.push(line),()=>tile)
  assert.equal(props.filter(p=>p.kind==='tree').length,6)
  assert.equal(props.filter(p=>p.kind==='lamp').length,3)
  assert.equal(props.filter(p=>p.kind==='zebraSign').length,3)
  const signs=props.filter(p=>p.kind==='chevrons'||p.kind==='roundabout')
  assert.equal(signs.length,6)
  assert.equal(tile.sidewalk.kerbs[0].length,2)
  assert.deepEqual(tile.ground.map(([kind])=>kind),[10,3,3,3])
  const [outside,inside]=tile.sidewalk.kerbs[0]
  const turf=tile.ground[1][1][0]
  assert.ok(turf[0]>inside[0]&&turf[0]<outside[0])
  for(const [, [lawn]] of tile.ground)
    assert.ok(lawn.every((x,i)=>i%2||Math.abs(x-1974.8)>1.5))
  const stream=new Stream()
  const load=async key=>furniture([],props.filter(p=>cell(p.x,p.z).join(',')===key),
    undefined,undefined,()=>0,undefined,undefined,undefined,true)
  await stream.move(1919,921,load)
  const first=stream.resident.get('20,9')
  await stream.move(100,300,load)
  for(const key of ['19,9','20,9']) assert.ok(!stream.resident.has(key))
  await stream.move(1921,921,load)
  const again=stream.resident.get('20,9')
  assert.deepEqual(first.blocks,again.blocks)
  assert.deepEqual(first.positions,again.positions)
  const blocks=[...stream.resident.values()].flatMap(t=>t.blocks)
  assert.equal(blocks.length,20)
  assert.equal(again.lamps.length,5)
  const walls=new Walls(blocks,1.05)
  for(const id of [4287,13526,13527,2631,2633,16839,15807,15317]){
    const p=roads[id][5]
    for(let i=2;i<p.length;i+=2) for(let j=0;j<=20;j++){
      const x=(p[i-2]+j*(p[i]-p[i-2])/20)/10,z=(p[i-1]+j*(p[i+1]-p[i-1])/20)/10
      assert.ok(walls.clear({x,z}),String(id))
    }
  }
  for(const {p,width} of ring) for(let i=2;i<p.length;i+=2){
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,d=Math.hypot(dx,dz)
    for(const side of [-1,1]) for(let j=0;j<=10;j++){
      const offset=side*width/4/d
      assert.ok(walls.clear({x:x+j*dx/10-dz*offset,z:z+j*dz/10+dx*offset}))
    }
  }
  const east=signs.filter(p=>p.x>1953)
  assert.equal(east.length,2)
  assert.ok(Math.abs(Math.cos(east.find(p=>p.kind==='roundabout').a))>.9)
  assert.ok(Math.abs(Math.cos(east.find(p=>p.kind==='chevrons').a))<.3)
  const stencil=paint.filter(line=>line[0][0]>1964)
  assert.equal(stencil.length,3)
  for(const quad of stencil){
    assert.ok(quad.every(([x,z])=>x>1965&&x<1974&&z>899&&z<901.5))
    const [a,b,c]=quad
    assert.ok((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]))
  }
  const radius=([x,z])=>Math.hypot(x-1947,z-906.8)
  const edge=paint.filter(line=>radius(line[0])<10)
  assert.equal(edge.length,128)
  for(const [i,quad] of edge.entries()){
    assert.ok(quad.every(p=>radius(p)>9.42&&radius(p)<9.54))
    const next=edge[(i+1)%edge.length]
    for(const j of [0,1]) assert.ok(Math.hypot(quad[3-j][0]-next[j][0],quad[3-j][1]-next[j][1])<1e-8)
  }
  const arcs=paint.filter(line=>!stencil.includes(line)&&radius(line[0])>10)
  assert.equal(arcs.length,16*6)
  for(const [i,quad] of arcs.entries()){
    for(const [j,[x,z]] of quad.entries()){
      const radius=Math.hypot(x-1947,z-906.8)
      assert.ok(Math.abs(radius-(j===0||j===3?13.23:13.37))<1e-6)
    }
    if(i%6) assert.deepEqual(quad.slice(0,2),arcs[i-1].slice(2).reverse())
  }
})
