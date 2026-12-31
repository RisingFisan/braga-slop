import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster} from 'three'
import {loadWorld} from '../../tools/snapshot.mjs'
import {grade,sampleGrid} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import {santiago} from '../sites/santiago.mjs'
import {seminary} from '../sites/seminary.mjs'

const site={x:-104.424,z:201.177,angle:-.565,pio:{x:-56.87,z:179.29,angle:.681}}
const tower={x:-128.137,z:222.389,angle:-.398}
const snapshot=loadWorld(),host=snapshot.byId.get(10537692)
const grid=sampleGrid((x,z)=>snapshot.height(x,z))
const floor=(x,z)=>grade(grid,x,z)
const original=structuredClone(host.rings)
const mesh=seminary(site,host,floor)
const point=({x,z,angle},u,v)=>({x:x+u*Math.cos(angle)-v*Math.sin(angle),z:z+u*Math.sin(angle)+v*Math.cos(angle)})
const centre=point(site,10.35,4.1)

// Probe the first visible face, including the recesses between the uprights.
function chapelRay(packet,terrain){
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(packet.positions,3))
  geometry.setIndex(packet.indices)
  const model=new Mesh(geometry),ray=new Raycaster()
  const datum=terrain(centre.x,centre.z)
  return (u,y,v,vertical=0)=>{
    const {x,z}=point(site,10.35+u,4.1+v)
    ray.ray.origin.set(x,datum+y,z)
    if(vertical) ray.ray.direction.set(0,vertical,0)
    else ray.ray.direction.set(Math.sin(site.angle),0,-Math.cos(site.angle))
    const [hit]=ray.intersectObject(model)
    assert.ok(hit,'Missing chapel face near '+[u,y,v])
    return {finish:packet.masonry[hit.face.a],height:hit.point.y-datum,depth:hit.distance}
  }
}

function stoneHeights({positions:p,masonry},x,z){
  const heights=[]
  for(let i=0;i<p.length;i+=3){
    if(Math.abs(p[i]-x)>1e-5||Math.abs(p[i+2]-z)>1e-5) continue
    if(masonry[i/3]===Finish.ashlar||masonry[i/3]===Finish.carved) heights.push(p[i+1])
  }
  return heights
}

function* triangles(){
  const {indices,positions}=mesh
  for(let i=0;i<indices.length;i+=3)
    yield indices.slice(i,i+3).map(n=>positions.slice(3*n,3*n+3))
}

function area(ring){
  let twice=0
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)
    twice+=ring[j]*ring[i+1]-ring[i]*ring[j+1]
  return Math.abs(twice)/2
}
const up=(a,b,c)=>(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])

test('Seminário Conciliar keeps its three open courts in both the pitched roof and ground plan',()=>{
  const {positions,colors,masonry,indices,blocks}=mesh
  assert.deepEqual(host.rings,original)
  assert.deepEqual(blocks[0].rings,original)
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(masonry.length,positions.length/3)
  assert.deepEqual(new Set(masonry),new Set([Finish.plain,Finish.carved,Finish.ashlar,Finish.plaster,
    Finish.timber,Finish.board,Finish.roof,Finish.glass]))
  assert.ok(indices.length>0&&indices.length<25000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<positions.length/3))
  const footprint=new Walls([host],0),walls=new Walls(blocks)
  for(const [x,z] of [[-111,177],[-88,131],[-85,161]]) assert.ok(walls.clear({x,z}))
  let projected=0
  const eaves=floor(site.x,site.z)+12.11
  for(const [a,b,c] of triangles()){
    if(Math.max(a[1],b[1],c[1])<=eaves+1e-6) continue
    assert.ok(up(a,b,c)>0)
    assert.ok(!footprint.clear({x:(a[0]+b[0]+c[0])/3,z:(a[2]+b[2]+c[2])/3}))
    projected+=up(a,b,c)/2
  }
  const expected=area(original[0])-original.slice(1).reduce((sum,r)=>sum+area(r),0)
  assert.ok(Math.abs(projected-expected)<.001)
})

test('The seminary and Museu Pio XII block their own projecting steps but leave the square open',()=>{
  const walls=new Walls(mesh.blocks)
  for(const [front,u,depth] of [[site,0,1.222],[site,-3.2,.5425],
    [site.pio,3.498,1.251],[site.pio,-3.572,.856],[site.pio,0,.5205]]){
    assert.ok(!walls.clear(point(front,u,-1)))
    assert.ok(!walls.clear(point(front,u,depth+.34)))
    assert.ok(walls.clear(point(front,u,depth+.38)))
    const from=point(front,u,3),to=point(front,u,-2)
    const hit=walls.move(from,to.x-from.x,to.z-from.z)
    assert.ok(Math.abs(Math.hypot(hit.x-from.x,hit.z-from.z)-(3-depth-.36))<.001)
  }
})

test('Granite reaches below the sloping paving at both outer corners of every doorstep',()=>{
  for(const [front,u,v,w] of [[site,0,1.222,3.673],[site,10.35,8.33,2.89],
    [site.pio,3.498,1.251,3.448],[site.pio,-3.572,.856,2.248]]){
    for(const f of [-1,1]){
      const {x,z}=point(front,u+f*w/2,v),ground=floor(x,z)
      const heights=stoneHeights(mesh,x,z)
      assert.ok(Math.min(...heights)<ground&&Math.max(...heights)>ground)
    }
  }
})

test('Timber grain reaches the chapel lining, reveals, ties, soffits and cross',()=>{
  const ray=chapelRay(mesh,floor)
  const lining=ray(0,4.52,5),post=ray(.18,4.52,5)
  assert.equal(lining.finish,Finish.timber)
  assert.equal(post.finish,Finish.timber)
  assert.ok(lining.depth-post.depth>.4)
  for(const [u,y] of [[.27,1.3],[.77,1.3],[0,8.44]]) assert.equal(ray(u,y,5).finish,Finish.timber)
  for(const [u,y] of [[2,.29],[0,3.015],[0,3.2],[0,6.17],[0,6.44],[.45,9.06]])
    assert.equal(ray(u,y,5).finish,Finish.board)
  assert.equal(ray(.85,1.5,3.45,1).finish,Finish.board)
  assert.equal(ray(3.45,1,0,-1).finish,Finish.carved)
  assert.equal(ray(2,10,1.1,-1).finish,Finish.roof)
  assert.equal(ray(.02,10,.02,-1).finish,Finish.carved)
})

test('The detached plinth seats on the grid and the three treads divide the rise from the square',()=>{
  const crossSlope=(x,z)=>2.5+.019*(x-centre.x)-.008*(z-centre.z)
  for(const terrain of [floor,crossSlope]){
    const packet=terrain===floor?mesh:seminary(site,host,terrain)
    const ray=chapelRay(packet,terrain),base=terrain(centre.x,centre.z)
    const oval=packet.blocks.slice(1).find(b=>b.rings[0].length>8).rings[0]
    const cap=base+ray(3.45,1,0,-1).height
    for(let i=0;i<oval.length;i+=2){
      const x=oval[i],z=oval[i+1],j=(i+2)%oval.length
      const bottom=Math.min(...stoneHeights(packet,x,z))
      for(const t of [0,.25,.5,.75]){
        const ground=terrain(x+t*(oval[j]-x),z+t*(oval[j+1]-z))
        assert.ok(bottom<ground&&ground<cap)
      }
    }
    const toe=point(site,10.35,8.33),start=terrain(toe.x,toe.z)-base
    const rise=ray(0,1,4.1,-1).height-start
    assert.ok(rise>.12&&rise<.2)
    for(let i=0;i<3;i++) for(const u of [-1.18,0,1.18]) for(const inset of [.015,.275]){
      const hit=ray(u,1,4.23-.29*i-inset,-1)
      assert.equal(hit.finish,Finish.carved)
      assert.ok(Math.abs(hit.height-start-(i+1)*rise)<.001)
    }
    assert.ok(Math.abs(ray(0,1,3.36,-1).height-.425)<.001)
  }
})

test('Capela Árvore da Vida has a detached oval plinth, closed threshold and upward roof',()=>{
  const walls=new Walls(mesh.blocks),hostOnly=new Walls([host],.15)
  const base=floor(centre.x,centre.z)
  const oval=mesh.blocks.slice(1).find(b=>b.rings[0].length>8).rings[0]
  for(let i=0;i<oval.length;i+=2) assert.ok(hostOnly.clear({x:oval[i],z:oval[i+1]}))
  assert.ok(!walls.clear(centre))
  assert.ok(!walls.clear(point(site,14.28,4.1)))
  assert.ok(walls.clear(point(site,14.38,4.1)))
  assert.ok(!walls.clear(point(site,10.35,8.65)))
  assert.ok(walls.clear(point(site,10.35,8.73)))
  assert.ok(walls.clear(point(site,13.2,7.25))) // Clear of the curved corner.
  let slope=0
  for(const tri of triangles()){
    if(!tri.every(([x,y,z])=>Math.hypot(x-centre.x,z-centre.z)<3.8&&y>base+6.5&&y<base+7.35)) continue
    const [a,b,c]=tri
    if(a[1]===b[1]&&a[1]===c[1]) continue
    const normal=up(a,b,c)
    if(Math.abs(normal)<1e-9) continue
    assert.ok(normal>0)
    slope+=normal/2
  }
  assert.ok(slope>40&&slope<42)
})

test('Both outdoor approaches stay reachable in either direction through Santiago',()=>{
  const gate=santiago(tower,snapshot.byId.get(160393061),floor)
  const walls=new Walls([...gate.blocks,...mesh.blocks])
  // The host and the arch meet at the east pier. No seminary windows or
  // sills should protrude through the pier at the junction.
  const masonry=new Walls(gate.blocks,0),base=floor(site.x,site.z)
  for(let i=0;i<mesh.positions.length;i+=3){
    const x=mesh.positions[i],y=mesh.positions[i+1]-base,z=mesh.positions[i+2]
    if(y>1.5&&y<9.5) assert.ok(masonry.clear({x,z}))
  }
  const route=[[-127.62,200.04],[-119.86,218.48],[-89.5,209.6],[-65.8,190.2]]
  for(const path of [route,route.toReversed()]) for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i]
    assert.ok(walls.clear({x,z}))
    const end=walls.move({x,z},u-x,v-z)
    assert.ok(Math.hypot(end.x-u,end.z-v)<1e-6)
  }
})
