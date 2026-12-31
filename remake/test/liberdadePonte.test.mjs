import test from 'node:test'
import assert from 'node:assert/strict'
import {world} from '../dist/world.js'
import {furniture} from '../dist/scenery.js'
import {isDeepStrictEqual} from 'node:util'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3} from 'three'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Router} from '../shared/world/navigation.js'
import {addresses} from '../adapters/addresses.mjs'
import {cell,cellSize,Stream} from '../dist/cells.js'
import {Walls,radius} from '../dist/walk.js'
import {sampleGrid} from '../dist/terrain.js'
import {ponteGarden} from '../sites/ponteGarden.mjs'
import {liberdadePonte} from '../sites/liberdadePonte.mjs'
import {Finish} from '../sites/finishes.mjs'
import {
  avenueFrame,edgeStyles,liberdadePonteBounds,
  liberdadePontePaths,liberdadePonteWalkingRoute,liberdadePonteAlternateRoute,
  liberdadePonteOpenings,liberdadePonteHedges,
  liberdadePonteLamps
} from '../sites/liberdadePonteLayout.mjs'

const liberdadePonteSite=world.liberdadePonte
const snapshot=loadWorld()
addresses(snapshot)
snapshot.buildObjects()
const floor=(x,z)=>snapshot.height(x,z)
const mesh=liberdadePonte(liberdadePonteSite,null,floor)
const gardenSite=world.ponteGarden
const garden=ponteGarden(gardenSite,null,floor)
const nearby=snapshot.colliders.query(510,830,180)
  .filter(o=>!(o.x===gardenSite.x&&o.z===gardenSite.z))
const objects=snapshot.objects.query(510,830,180).filter(o=>Array.isArray(o.rings))
const existingBlocks=[...nearby,...objects,...garden.blocks]
const newBlocks=mesh.blocks
const afterBlocks=[...existingBlocks,...newBlocks]
const points=p=>Array.from({length:p.length/2},(_,i)=>({x:p[i*2],z:p[i*2+1]}))
const same=(a,b)=>Math.abs(a.x-b.x)<1e-6&&Math.abs(a.z-b.z)<1e-6

function clearMove(walls,a,b){
  if(!walls.clear(a)||!walls.clear(b)) return false
  const end=walls.move(a,b.x-a.x,b.z-a.z,false)
  return Math.hypot(end.x-b.x,end.z-b.z)<1e-6
}
function unobstructed(walls,a,b,label){
  assert.ok(clearMove(walls,a,b),`${label}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`)
}
function routeWidth(a,b){
  for(const path of liberdadePontePaths) for(let i=0;i<path.p.length-2;i+=2){
    const c={x:path.p[i],z:path.p[i+1]},d={x:path.p[i+2],z:path.p[i+3]}
    if(same(a,c)&&same(b,d)||same(a,d)&&same(b,c)) return path.width
  }
  if([a,b].every(p=>Math.hypot(p.x-563.9,p.z-793.6)<7)) return 1.8
  throw Error(`Unanchored walking segment ${JSON.stringify(a)} -> ${JSON.stringify(b)}`)
}
const walkingWalls=new Map()
function assertWalk(path,label){
  const forward=points(path)
  for(const route of [forward,[...forward].reverse()]) for(let i=0;i<route.length-1;i++){
    const a=route[i],b=route[i+1],width=routeWidth(a,b)
    if(!walkingWalls.has(width)) walkingWalls.set(width,new Walls(afterBlocks,radius+width/2))
    unobstructed(walkingWalls.get(width),a,b,`${label} width ${width}`)
  }
}
function roadSamples(road){
  const result=[]
  for(let i=0;i<road.p.length-2;i+=2){
    const a={x:road.p[i],z:road.p[i+1]},b={x:road.p[i+2],z:road.p[i+3]}
    const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.5))
    for(let j=0;j<=steps;j++) result.push({x:a.x+(b.x-a.x)*j/steps,z:a.z+(b.z-a.z)*j/steps})
  }
  return result
}
function worldRay(modelMesh){
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(modelMesh.positions,3))
  geometry.setIndex(modelMesh.indices)
  const model=new Mesh(geometry)
  return {model,down(x,z,height=3){
    const ray=new Raycaster(new Vector3(x,floor(x,z)+height,z),new Vector3(0,-1,0))
    const [hit]=ray.intersectObject(model)
    return hit?{y:hit.point.y-floor(x,z),finish:modelMesh.masonry[hit.face.a]}:undefined
  },dispose(){geometry.dispose();model.material.dispose()}}
}
function hedgeRing(hedge,u){
  const outline=[[-hedge.width/2,-hedge.depth/2],[hedge.width/2,-hedge.depth/2],
    [hedge.width/2,hedge.depth/2],[-hedge.width/2,hedge.depth/2]]
  const [x,z]=avenueFrame.xy(u,hedge.t),c=Math.cos(avenueFrame.axis),s=Math.sin(avenueFrame.axis)
  return {rings:[outline.flatMap(([du,dt])=>[x+du*c-dt*s,z+du*s+dt*c])]}
}

test('Liberdade/Ponte anchors equal the snapshot and the router in both directions',()=>{
  for(const path of liberdadePontePaths){
    const road=snapshot.roads[path.id]
    assert.ok(road,`missing road ${path.id}`)
    assert.equal(road.kind,path.id===16770?9:8)
    assert.equal(road.width,path.width)
    assert.deepEqual(road.p,path.p,`road ${path.id}`)
  }
  const liberdadePonteLink=liberdadePontePaths.find(path=>path.id===16770)
  const entrance=liberdadePontePaths.find(path=>path.id===9603),continuation=liberdadePontePaths.find(path=>path.id===16769)
  assert.deepEqual(liberdadePonteLink.p.slice(0,2),entrance.p.slice(-2))
  assert.deepEqual(liberdadePonteLink.p.slice(2),continuation.p.slice(0,2))
  const router=new Router(snapshot),start={x:520.6,z:701.8},end={x:494.8,z:946.2}
  const clean=path=>path.map(({x,z})=>({x,z})).filter((p,i,list)=>!i||!same(p,list[i-1]))
  const forward=clean(router.route(start,end,false)),reverse=clean(router.route(end,start,false))
  assert.deepEqual(forward,points(liberdadePonteWalkingRoute))
  assert.deepEqual(reverse,[...points(liberdadePonteWalkingRoute)].reverse())
})

test('The owned mesh is finite, deterministic and inside the 3 by 3 owner neighbourhood',async ()=>{
  const {positions,colors,masonry,indices,blocks}=mesh
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(masonry.length,positions.length/3)
  assert.deepEqual(new Set(masonry),new Set([Finish.plain,Finish.carved,Finish.ashlar,Finish.foliage,Finish.metal]))
  assert.ok(indices.length>0&&indices.every(i=>Number.isInteger(i)&&i>=0&&i<positions.length/3))
  const inside=(x,z)=>x>=liberdadePonteBounds.left&&x<=liberdadePonteBounds.right&&
    z>=liberdadePonteBounds.top&&z<=liberdadePonteBounds.bottom&&
    cell(x,z)[0]>=4&&cell(x,z)[0]<=6&&cell(x,z)[1]>=7&&cell(x,z)[1]<=9
  for(let i=0;i<positions.length;i+=3) assert.ok(inside(positions[i],positions[i+2]))
  assert.equal(blocks.length,21)
  for(const {rings} of blocks) for(const ring of rings){
    assert.ok(ring.length>=6&&ring.length%2===0&&ring.every(Number.isFinite))
    for(let i=0;i<ring.length;i+=2) assert.ok(inside(ring[i],ring[i+1]))
  }
  const stream=new Stream(),owner=cell(liberdadePonteSite.x,liberdadePonteSite.z).join(',')
  const load=async key=>key===owner?liberdadePonte(liberdadePonteSite,null,floor):null
  await stream.move(liberdadePonteSite.x,liberdadePonteSite.z,load)
  assert.ok(isDeepStrictEqual(stream.resident.get(owner),mesh))
  await stream.move(liberdadePonteSite.x+2*cellSize,liberdadePonteSite.z,load)
  assert.ok(!stream.resident.has(owner))
  await stream.move(liberdadePonteSite.x,liberdadePonteSite.z,load)
  assert.ok(isDeepStrictEqual(stream.resident.get(owner),mesh))
})

test('road 16770 keeps its original surface without a second floor over it',()=>{
  const ray=worldRay(mesh)
  for(let i=1;i<20;i++) assert.equal(ray.down(528-i/20,857.7+2.2*i/20,2),undefined)
})

test('Edging stays outside the walking width and preserves every junction opening',()=>{
  const ray=worldRay(mesh)
  function probe(path,segment,t,offset){
    const i=segment*2,ax=path.p[i],az=path.p[i+1],bx=path.p[i+2],bz=path.p[i+3]
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
    return {x:ax+dx*t-dz/length*offset,z:az+dz*t+dx/length*offset}
  }
  const avenue=liberdadePontePaths.find(path=>path.id===14846)
  const park=liberdadePontePaths.find(path=>path.id===9603)
  for(const [path,segment,offset,height,finish] of [
    [avenue,3,.99,edgeStyles.avenue.height,Finish.ashlar],
    [park,1,.83,edgeStyles.park.height,Finish.carved]
  ]){
    const point=probe(path,segment,.5,offset),hit=ray.down(point.x,point.z,1.5)
    assert.ok(hit,`missing edging at ${point.x},${point.z}`)
    assert.ok(Math.abs(hit.y-height)<.025)
    assert.equal(hit.finish,finish)
  }
  for(const [path,segment,offset] of [[avenue,3,.85],[park,1,.7]]){
    const point=probe(path,segment,.5,offset)
    assert.equal(ray.down(point.x,point.z,1.2),undefined,`edging enters the walking width at ${point.x},${point.z}`)
  }
  for(const opening of liberdadePonteOpenings)
    assert.equal(ray.down(opening.x,opening.z,1.5),undefined,`edging closes opening ${opening.x},${opening.z}`)
  ray.dispose()
})

test('The main route and alternate coreto loop keep their full walking width both ways',()=>{
  assertWalk(liberdadePonteWalkingRoute,'main route')
  assertWalk(liberdadePonteAlternateRoute,'alternate loop')
})

test('The 0.55 m outward hedge adjustment restores the avenue footway clearance',()=>{
  const road=snapshot.roads[14846],samples=roadSamples(road),clearance=Math.max(radius,.56)+road.width/2
  const original=liberdadePonteHedges.map(hedge=>hedgeRing(hedge,hedge.originalU))
  const shifted=liberdadePonteHedges.map(hedge=>hedgeRing(hedge,hedge.u))
  for(let i=0;i<shifted.length;i++) for(let j=0;j<shifted[i].rings[0].length;j++)
    assert.ok(Math.abs(mesh.blocks[i].rings[0][j]-shifted[i].rings[0][j])<1e-9)
  function pointGap(p,a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],length2=dx*dx+dz*dz
    const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/length2))
    return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)
  }
  function orientation(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
  function segmentGap(a,b,c,d){
    if(orientation(a,b,c)*orientation(a,b,d)<0&&orientation(c,d,a)*orientation(c,d,b)<0) return 0
    return Math.min(pointGap(a,c,d),pointGap(b,c,d),pointGap(c,a,b),pointGap(d,a,b))
  }
  function ringGap(ring){
    const r=ring.rings[0]
    let minimum=Infinity
    for(let i=0;i<road.p.length-2;i+=2) for(let j=0;j<r.length;j+=2){
      const k=(j+2)%r.length
      minimum=Math.min(minimum,segmentGap([road.p[i],road.p[i+1]],[road.p[i+2],road.p[i+3]],[r[j],r[j+1]],[r[k],r[k+1]]))
    }
    return minimum
  }
  const originalGaps=original.map(ringGap),shiftedGaps=shifted.map(ringGap)
  assert.ok(originalGaps.some(gap=>gap<clearance),'the original alignment should demonstrate the avoided encroachment')
  for(let i=0;i<shifted.length;i++){
    assert.ok(shiftedGaps[i]>=clearance,`shifted hedge ${i} has only ${shiftedGaps[i]} m clearance`)
    const walls=new Walls([shifted[i]],radius+road.width/2)
    assert.ok(samples.every(point=>walls.clear(point)),`shifted hedge ${i} fails engine clearance`)
  }
})

test('Source hedges and avenue standards have ground contact, collision and adjacent clearance',()=>{
  const walls=new Walls(mesh.blocks),positions=mesh.positions
  for(const prop of [...liberdadePonteHedges,...liberdadePonteLamps]){
    const point={x:prop.x,z:prop.z}
    assert.ok(!walls.clear(point))
    let bottom=Infinity
    for(let i=0;i<positions.length;i+=3) if(Math.hypot(positions[i]-prop.x,positions[i+2]-prop.z)<1.2)
      bottom=Math.min(bottom,positions[i+1])
    const depth=floor(prop.x,prop.z)-bottom
    assert.ok(depth>=-.001&&depth<.3,`ground contact at ${prop.x},${prop.z}: ${depth}`)
  }
  let checks=0
  for(let i=0;i<liberdadePonteLamps.length;i++){
    const lamp=liberdadePonteLamps[i],block=mesh.blocks[liberdadePonteHedges.length+i]
    for(const road of Object.values(snapshot.roads)){
      if(![1,7,8].includes(road.kind)) continue
      const samples=roadSamples(road)
      if(Math.min(...samples.map(point=>Math.hypot(point.x-lamp.x,point.z-lamp.z)))>16) continue
      const clearance=(road.kind===1?1.1:radius)+road.width/2,walls=new Walls([block],clearance)
      for(const point of samples) assert.ok(walls.clear(point),`lamp ${i} encroaches on ${road.kind} width ${road.width}`)
      checks++
    }
  }
  assert.ok(checks>=6)
})

test('Cycle records and both one-way driving routes retain their baseline clearance',()=>{
  for(const id of [14939,16857,16664]){
    const road=snapshot.roads[id]
    assert.equal(road.kind,7)
    const before=new Walls(existingBlocks,radius+road.width/2)
    const after=new Walls(afterBlocks,radius+road.width/2)
    let comparisons=0
    for(let i=0;i<road.p.length-2;i+=2){
      const a={x:road.p[i],z:road.p[i+1]},b={x:road.p[i+2],z:road.p[i+3]}
      for(const [start,end] of [[a,b],[b,a]]){
        if(!clearMove(before,start,end)) continue
        unobstructed(after,start,end,`cycle ${id}`)
        comparisons++
      }
    }
    assert.ok(comparisons>0,`no baseline cycle comparison for ${id}`)
  }
  const router=new Router(snapshot),start={x:538.1,z:699.4},end={x:582.8,z:804.8}
  const before=new Walls(existingBlocks,1.1),after=new Walls(afterBlocks,1.1)
  for(const [a,b] of [[start,end],[end,start]]){
    const path=router.route(a,b,true)
    assert.ok(path)
    const route=path.map(({x,z})=>({x,z})).filter((p,i,list)=>!i||!same(p,list[i-1]))
    let comparisons=0
    for(let i=0;i<route.length-1;i++){
      if(!clearMove(before,route[i],route[i+1])) continue
      unobstructed(after,route[i],route[i+1],'driving route')
      comparisons++
    }
    assert.ok(comparisons>0)
  }
  let checked=0
  for(const road of Object.values(snapshot.roads)){
    if(road.kind!==1) continue
    const xs=road.p.filter((_,i)=>i%2===0),zs=road.p.filter((_,i)=>i%2===1)
    if(Math.max(...xs)<liberdadePonteBounds.left-20||Math.min(...xs)>liberdadePonteBounds.right+20||
      Math.max(...zs)<liberdadePonteBounds.top-20||Math.min(...zs)>liberdadePonteBounds.bottom+20) continue
    const walls=new Walls(newBlocks,1.1+road.width/2)
    for(const point of roadSamples(road)) assert.ok(walls.clear(point),'new solid encroaches on a carriageway')
    checked++
  }
  assert.ok(checked>=3)
})

test('the park approach returns with its lights, collision and GPS clearance',()=>{
  const grid=sampleGrid(()=>0)
  const key=cell(liberdadePonteSite.x,liberdadePonteSite.z).join(',')
  const bake=()=>furniture(grid,[],key)
  const first=bake()
  assert.equal(first.lamps.length,2)
  assert.deepEqual(first.lamps,bake().lamps)
  const walls=new Walls(first.blocks)
  const approach=world.centre.sights.find(s=>s.id==='ponte').walk
  for(const [i,[x,z]] of approach.slice(1).entries()){
    const [u,v]=approach[i]
    const end=walls.move({x:u,z:v},x-u,z-v,false)
    assert.ok(Math.hypot(end.x-x,end.z-z)<.001,'GPS crosses an avenue standard')
  }
  for(const p of liberdadePonteLamps) assert.ok(!walls.clear(p))
})
