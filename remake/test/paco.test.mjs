import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {paco} from '../sites/paco.mjs'
import {Walls} from '../dist/walk.js'
import {grade,sampleGrid} from '../dist/terrain.js'
import {cell,Stream} from '../dist/cells.js'
import {furniture} from '../dist/scenery.js'
import {world} from '../dist/world.js'
import {pacoFront} from '../dist/pacoFront.js'
import {bake} from '../dist/buildings.js'

const site=world.paco
const city=loadWorld(),host=city.allBuildings.find(b=>b.id===site.building)
const grid=sampleGrid((x,z)=>city.height(x,z))
const y=grade(grid,site.x,site.z),mesh=paco(site,y)
const walls=new Walls([host,...mesh.blocks])
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`)
const at=(u,v)=>({
  x:site.x+Math.cos(site.angle)*u-Math.sin(site.angle)*v,
  z:site.z+Math.sin(site.angle)*u+Math.cos(site.angle)*v
})

function walk(a,b){
  for(const [p,q] of [[a,b],[b,a]]){
    assert.ok(walls.clear(p))
    const end=walls.move(p,q.x-p.x,q.z-p.z,false)
    near(end.x,q.x)
    near(end.z,q.z)
  }
}

test('Paço uses the courtyard point and only new solids have grounded walk blocks',()=>{
  const [point]=city.points.query(-112,-79,1).filter(p=>p.kind===8)
  near(site.x,point.x)
  near(site.z,point.z)
  const {positions,colors,indices,blocks}=mesh
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(v=>v>=0&&v<=1))
  assert.ok(indices.length&&indices.length%3===0)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&3*i<positions.length))
  assert.equal(blocks.length,15)
  const hostWalls=new Walls([host],0)
  for(const {rings:[ring]} of blocks){
    for(let i=0;i<ring.length;i+=2){
      const x=ring[i],z=ring[i+1],floor=grade(grid,x,z)
      assert.deepEqual(cell(x,z),cell(site.x,site.z))
      assert.ok(hostWalls.clear({x,z})&&!walls.clear({x,z}))
      let low=Infinity,high=-Infinity
      for(let j=0;j<positions.length;j+=3){
        if(Math.hypot(positions[j]-x,positions[j+2]-z)>1e-5) continue
        low=Math.min(low,positions[j+1])
        high=Math.max(high,positions[j+1])
      }
      assert.ok(low<floor&&high>floor,`ungrounded footprint at ${x},${z}`)
    }
  }
})

test('the twelve-sided stepped fountain blocks the centre and allows a full circuit',()=>{
  const [ring]=mesh.blocks[0].rings
  assert.equal(ring.length,24)
  assert.equal(walls.clear(site),false)
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12
    const radial=(r,angle=a)=>at(r*Math.cos(angle),r*Math.sin(angle))
    walk(radial(4.5),radial(4.5,a+Math.PI/12))
    const p=radial(5),stop=walls.move(p,site.x-p.x,site.z-p.z,false)
    const distance=Math.hypot(stop.x-site.x,stop.z-site.z)
    assert.ok(distance>3.85&&distance<4.01)
  }
})

test('the west gallery follows the host edge, with a clear passage and 13 open gaps',()=>{
  const start={x:-128.5,z:-61.9},end={x:-132.9,z:-93.1}
  const length=Math.hypot(end.x-start.x,end.z-start.z)
  const dx=(end.x-start.x)/length,dz=(end.z-start.z)/length
  const point=(u,v)=>({x:start.x+u*dx-v*dz,z:start.z+u*dz+v*dx})
  const ring=host.rings[0],i=ring.findIndex((x,i)=>i%2===0&&x===end.x&&ring[i+1]===end.z)
  assert.deepEqual(ring.slice(i+2,i+4),[start.x,start.z])
  walk(point(-.75,.8),point(length-.6,.8))
  let prev
  for(const {rings:[r]} of mesh.blocks.slice(1)){
    const x=(r[0]+r[4])/2,z=(r[1]+r[5])/2
    const u=(x-start.x)*dx+(z-start.z)*dz
    near(-(x-start.x)*dz+(z-start.z)*dx,1.766)
    assert.ok(!walls.clear({x,z}))
    if(prev!==undefined){
      const gap=(u+prev)/2
      walk(point(gap,.8),point(gap,3.8))
    }
    prev=u
  }
})

test('only the three inward palace walls use the court treatment, whatever the ring order',()=>{
  const ring=host.rings[0],edges=[]
  const end=i=>({x:ring[i],y:ring[i+1]})
  const reject=()=>assert.fail('unrelated face emitted courtyard geometry')
  for(let i=0;i<ring.length;i+=2){
    const a=end(i),b=end((i+2)%ring.length)
    if(pacoFront(site.court,a,b,host.height,4.999,undefined,()=>[0,0,0],()=>{})) edges.push(i)
    else assert.equal(pacoFront(site.court,b,a,host.height,4.999,grid,reject,reject),false)
  }
  assert.equal(edges.length,3)
  const [x,z,u,v]=site.court
  assert.equal(pacoFront(site.court,{x,y:z},{x:u,y:v},host.height,4.999,grid,reject,reject),true)
})

test('north and east windows stay above the local grade on the sloping Paço court',()=>{
  // The host base comes from the entire U, including the much lower outer
  // wing. The original generic openings were buried here by up to a metre.
  const base=4.999
  const packet=bake({...host,row:city.allBuildings.indexOf(host),base,low:2.573,
    finish:'Granite & plaster',floors:2,balconies:'Individual'},grid)
  assert.ok(packet.rings===host.rings&&!packet.walk)
  const vertices=packet.positions
  function baked([x,y,z]){
    for(let i=0;i<vertices.length;i+=3){
      if(Math.abs(x-vertices[i])<1e-4&&Math.abs(z-vertices[i+2])<1e-4&&Math.abs(y-vertices[i+1])<1e-4) return true
    }
    return false
  }
  for(const [edge,uppers,lowers] of [[2,7,5],[4,9,6]]){
    const [x,z,u,v]=site.court.slice(edge,edge+4),length=Math.hypot(u-x,v-z)
    const dx=(u-x)/length,dz=(v-z)/length
    const p={x,y:z},q={x:u,y:v}
    function panels(reverse){
      const points=[]
      const at=(s,h,d)=>{
        if(reverse) s=length-s
        return [x+dx*s-dz*d,h+base,z+dz*s+dx*d]
      }
      const draw=(t,a,b,c,d)=>points.push(...(reverse?[a,d,c,b]:[a,b,c,d]))
      assert.ok(pacoFront(site.court,reverse?q:p,reverse?p:q,host.height,base,grid,at,draw))
      return points
    }
    const faces=panels(false),other=panels(true)
    assert.equal(faces.length,other.length)
    assert.ok(faces.every((p,i)=>p.every((v,j)=>Math.abs(v-other[i][j])<1e-8)))
    let upper=0,lower=0
    for(let i=0;i<faces.length;i+=4){
      const [a,b,c]=faces.slice(i,i+3)
      const width=Math.hypot(b[0]-a[0],b[2]-a[2]),h=c[1]-a[1]
      // Wide flat lights frame the divided panes and the barred lower openings.
      if(width<1.26||width>1.5||h<1.28) continue
      for(const [x,y,z] of [a,b]) assert.ok(y>grade(grid,x,z)+.45)
      assert.ok(baked(a)&&baked(b),'the building baker dropped a courtyard opening')
      if(a[1]>base+5) upper++
      else lower++
    }
    assert.equal(upper,uppers)
    assert.equal(lower,lowers)
  }
})

test('Rua do Souto and the short Paço approach stay clear in both directions',()=>{
  for(const id of [307,16753]){
    const {p}=city.roads[id]
    for(let i=2;i<p.length;i+=2) walk({x:p[i-2],z:p[i-1]},{x:p[i],z:p[i+1]})
  }
  const [,,x,z]=city.roads[16753].p
  walk({x,z},at(0,4.5))
})

test('Paço scenery and collision have one owner across a seam, eviction and return',async()=>{
  const stream=new Stream(),owner=cell(site.x,site.z).join(',')
  const visit=async(x,z)=>stream.move(x,z,async key=>furniture(grid,[],key))
  function check(){
    const active=[...stream.resident.entries()].filter(([,packet])=>!new Walls(packet.blocks).clear(site))
    assert.deepEqual(active.map(([key])=>key),[owner])
    const packet=stream.resident.get(owner)
    // Other landmarks and props can follow Paço in this cell.
    assert.deepEqual(packet.blocks.slice(0,mesh.blocks.length),mesh.blocks)
    for(const key of ['positions','colors','indices']){
      const actual=packet[key],expected=mesh[key]
      assert.ok(actual.length>=expected.length,key)
      assert.ok(expected.every((v,i)=>actual[i]===Math.fround(v)),key)
    }
    return packet.positions
  }
  await visit(site.x,site.z)
  const first=check()
  await visit(-95,-74)
  assert.ok(check()===first)
  await visit(200,-74)
  assert.ok(!stream.resident.has(owner))
  await visit(site.x,site.z)
  assert.ok(check()!==first)
})
