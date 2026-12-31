import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {frame,mix,nearest} from '../shared/core/math.js'
import {picoto as original,picotoRails} from '../shared/world/sites/picoto.js'
import {world} from '../dist/world.js'
import {cell,windowAt} from '../dist/cells.js'
import {columns,computeNormals,drape,grade,north,rows,step,west} from '../dist/terrain.js'
import {stoneCoords} from '../dist/granite.js'
import {outdoorMeshes} from '../dist/outdoors.js'
import {Walls} from '../dist/walk.js'
import {districtTerrain} from '../compiler/districtTerrain.mjs'
import {datum} from '../compiler/terrainSurvey.mjs'
import {compileScenery} from '../compiler/scenery.mjs'
import {Finish} from '../sites/finishes.mjs'
import {picoto,picotoDeck,picotoFloor,picotoPlan} from '../sites/picoto.mjs'
import {fitPicoto} from '../compiler/picotoGrade.mjs'
import {edgeSamples,elevationProbe} from './landmark-elevation.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

const snapshot=loadWorld(),{grid,height:floor}=districtTerrain(snapshot)
const points=p=>p.flatMap((x,i)=>i%2?[]:[[x,p[i+1]]])
const boardwalk=points(snapshot.roads.find(r=>r.meta?.[0]===166257079).p)
const {picoto:site}=world,{line,strips,length}=picotoPlan(site)
const at=frame(site.x,site.z,site.angle)
const point=(u,v)=>{const [x,z]=at(u,v);return {x,z}}
const mesh=picoto(site,{},floor),walls=new Walls(mesh.blocks)
const {positions,indices,colors,masonry}=mesh

const worldRay=packet=>landmarkRay(packet,{x:0,z:0,angle:0},0)
const ray=worldRay(mesh)
const top=(x,z)=>ray.hit(x,floor(site.x,site.z)+10,z,0,-1,0)?.y

test('Monte do Picoto retains the cross, granite tiers and five open-ended rail spans',()=>{
  assert.deepEqual([site.x,site.z,site.angle],[original.x,original.z,original.a])
  assert.deepEqual(site.boardwalk,boardwalk)
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(indices.length>0&&indices.length<18000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<positions.length/3))
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(masonry.length,positions.length/3)
  for(const type of [Finish.carved,Finish.ashlar,Finish.timber,Finish.board])
    assert.ok(masonry.includes(type))
  const deck=picotoFloor(site,site.x,site.z,floor)
  const height=top(...at(3.342,.642))-deck
  assert.ok(height>6.2&&height<6.4)
  for(const [x,z,u,v] of picotoRails)
    assert.ok(!walls.clear(point((x+u)/2,(z+v)/2)))
  for(const [u,v] of [[3.342,.642],[-5.924,4.608],[-9.739,2.095],[9.739,2.095],[-5.378,8.487],[5.378,8.487]])
    assert.ok(!walls.clear(point(u,v)))
  assert.ok(walls.clear(point(0,-7.4)))
  assert.ok(!walls.clear(point(0,-7.6)))
  assert.equal(picotoFloor(site,...at(0,-8.5),floor),undefined)
  assert.equal(picotoFloor(site,...at(7,9),floor),undefined)
})

test('The southern approach, boardwalk, entrance and panorama stay clear in both directions',()=>{
  const loop=points(snapshot.roads.find(r=>r.name==='Miradouro do Picoto').p)
  const approach=world.centre.links.find(p=>p.at(-1).every((v,i)=>v===boardwalk[0][i]))
  const sight=world.centre.sights.find(p=>p.id==='picoto')
  const walk=[...boardwalk,...sight.walk.slice(1)]
  for(const path of [approach,walk,loop]){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i]
      const end=walls.move({x,z},u-x,v-z,false)
      const start=walls.move({x:u,z:v},x-u,z-v,false)
      assert.ok(Math.hypot(end.x-u,end.z-v)<1e-6&&Math.hypot(start.x-x,start.z-z)<1e-6)
    }
  }
  // Leave the raised pavement at the first junction uncovered. Keep the
  // walk continuous at the real cell boundary, including the final lookout.
  assert.equal(picotoFloor(site,...boardwalk[0],floor),undefined)
  const chunks=new Map(windowAt(site.x,site.z).map(key=>[key,{roads:[],buildings:[]}]))
  compileScenery(snapshot,chunks)
  const support=elevationProbe(grid,chunks)
  const [first,second]=line
  for(const [x,,z] of strips[0].cuts[0]){
    const dx=(second.x-first.x)/second.d,dz=(second.z-first.z)/second.d
    const before=support(x-dx*.001,z-dz*.001),after=support(x+dx*.001,z+dz*.001)
    assert.equal(before.outdoor,undefined)
    assert.ok(Math.abs(after.y-before.y-.026)<.001)
  }
  let prev,seams=0
  for(let i=1;i<walk.length;i++){
    for(const [x,z] of edgeSamples(walk[i-1],walk[i],.1)){
      const {terrain,outdoor,y}=support(x,z),key=cell(x,z).join(',')
      if(i===1&&Math.hypot(x-boardwalk[0][0],z-boardwalk[0][1])<1) continue
      assert.ok(y===outdoor&&y>terrain+.018)
      if(prev){
        const dist=Math.hypot(x-prev.x,z-prev.z)
        assert.ok(y>=prev.y-1e-8&&y<=prev.y+.065*dist+1e-8)
        if(prev.key!==key){
          assert.equal(support(x,z,prev.key).y,y)
          assert.equal(support(prev.x,prev.z,key).y,prev.y)
          seams++
        }
      }
      prev={x,z,key,y}
    }
  }
  assert.equal(seams,3)
})

test('The spiral climbs past the overhanging summit instead of joining it at the nearest corner',()=>{
  const {halfWidth,halfDepth,run,plankHalf}=picotoDeck
  const deck=picotoFloor(site,site.x,site.z,floor),toe=line.at(-1),first=line[0]
  const entry=picotoFloor(site,first.x,first.z,floor),end=picotoFloor(site,toe.x,toe.z,floor)
  assert.ok(Math.abs(entry-floor(first.x,first.z)-.026)<1e-8)
  assert.ok(Math.abs(entry+datum-288.3)<.12&&Math.abs(deck+datum-298.06)<.05)
  assert.ok(Math.abs(deck-end-.096)<1e-8)
  assert.ok(Math.abs((end-entry)/length-.0514)<.001)
  const corners=[[-halfWidth,-halfDepth],[halfWidth,-halfDepth],[halfWidth,halfDepth],[-halfWidth,halfDepth]]
    .map(([u,v])=>at(u,v))
  const apron=[at(-4.4,halfDepth),at(4.4,halfDepth),at(1,halfDepth+run),at(-4,halfDepth+run)]
  const terrain=drape(grid,[corners,apron])
  for(let i=0;i<terrain.length;i+=3)
    assert.ok(picotoFloor(site,terrain[i],terrain[i+2],floor)>terrain[i+1]+.04)
  const [x,z]=corners[0]
  const closest=line.slice(1).map((b,i)=>nearest(x,z,line[i].x,line[i].z,b.x,b.z))
    .sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0]
  const clearance=Math.hypot(x-closest.x,z-closest.z)-plankHalf
  assert.ok(clearance>0&&clearance<.03)
  const lower=picotoFloor(site,closest.x,closest.z,floor)
  assert.ok(deck-lower>4.6&&deck-lower<4.8)
  assert.ok(deck-floor(x,z)>4.5)
})

test('Every plank and both edges match the rendered climb, clear the terrain and have rails',()=>{
  const plan=([x,,z])=>[x,z],height=p=>picotoFloor(site,...plan(p),floor)
  let planks=0
  for(const [i,{cuts}] of strips.entries()){
    for(let j=1;j<cuts.length;j++){
      const [a,b]=cuts[j-1],[d,c]=cuts[j]
      assert.ok(Math.abs(height(a)-height(b))<1e-8&&Math.abs(height(c)-height(d))<1e-8)
      for(const [p,q] of [[a,d],[b,c]]){
        const slope=(height(q)-height(p))/Math.hypot(q[0]-p[0],q[2]-p[2])
        assert.ok(slope>.04&&slope<.065)
      }
      // Intersect both board triangles with every ground triangle below
      // them. The minimum vertical clearance occurs at a clipped vertex.
      const terrain=drape(grid,[[a,b,c].map(plan),[a,c,d].map(plan)])
      assert.ok(terrain.length)
      for(let k=0;k<terrain.length;k+=3){
        const y=picotoFloor(site,terrain[k],terrain[k+2],floor)
        assert.ok(y-terrain[k+1]>(i===0 ? .018 : .135))
      }
      if(!(j%2)) continue
      planks++
      for(const t of [.1,.5,.9]){
        const [x,,z]=a.map((p,k)=>mix(mix(p,b[k],t),mix(d[k],c[k],t),.5))
        const y=picotoFloor(site,x,z,floor),hit=ray.hit(x,y+1.6,z,0,-1,0)
        assert.equal(hit?.finish,Finish.board)
        assert.ok(Math.abs(y-hit.y)<.0001)
      }
      for(const [x,,z] of [a,b]) assert.ok(!walls.clear({x,z}))
    }
  }
  assert.equal(planks,697)
})

test('Both handrails follow each bend and carry the grain along the timber',()=>{
  const p=Float32Array.from(positions),idx=Uint16Array.from(indices)
  const packet={...mesh,positions:p,indices:idx,normals:computeNormals(p,idx)}
  const uv=new Float32Array(p.length)
  assert.ok(stoneCoords(uv,0,packet))
  const scale=landmarkUVScale(packet,id=>id===Finish.timber||id===Finish.board)
  assert.ok(scale.maxRepeatsPerMetre>0&&scale.maxRepeatsPerMetre<1)
  for(const {cuts} of strips) for(const side of [0,1]){
    const [a,,b]=cuts[0][side],[u,,v]=cuts.at(-1)[side],span=Math.hypot(u-a,v-b)
    const dx=(u-a)/span,dz=(v-b)/span,x=a+.4*dx,z=b+.4*dz
    const y=picotoFloor(site,x,z,floor)
    for(const level of [.48,1.04]){
      const hit=ray.hit(x,y+level+.2,z,0,-1,0)
      assert.equal(hit?.finish,Finish.board)
      assert.ok(Math.abs(hit.y-y-level-.052)<.0001)
      const {a:i,b:j,c:k}=hit.face
      for(const [l,r] of [[i,j],[j,k],[k,i]]){
        const run=(p[l*3]-p[r*3])*dx+(p[l*3+2]-p[r*3+2])*dz
        assert.ok(Math.abs(Math.abs(uv[l*3+1]-uv[r*3+1])-Math.abs(run)/2.8)<.001)
      }
    }
  }
})

test('Tall timber supports reach the downhill ground and carry the overhanging deck',()=>{
  let feet=0
  for(let i=0;i<indices.length;i+=3){
    if(masonry[indices[i]]!==Finish.timber) continue
    const face=indices.slice(i,i+3).map(k=>positions.slice(3*k,3*k+3))
    const heights=face.map(p=>p[1]),low=Math.min(...heights)
    if(Math.max(...heights)-low<1.31) continue
    const bottom=face.filter(p=>p[1]===low).map(([x,,z])=>[x,z])
    if(bottom.length!==2) continue
    for(const [x,z] of edgeSamples(...bottom,.05)) assert.ok(low<floor(x,z)-.05)
    feet++
  }
  assert.ok(feet>=2*4*Math.ceil(length/3.2))
  const {halfWidth,halfDepth}=picotoDeck,base=floor(site.x,site.z)
  const local=landmarkRay(mesh,site,base),u=.7-halfWidth,v=.65-halfDepth
  assert.equal(local(u+1,-1,v,-1,0,0),Finish.timber)
  assert.equal(local(u+1,-1,v,0,1,0),Finish.board)
  assert.equal(local(u+1,-1,v+.5,0,1,0),Finish.board)
})

test('The owner rebuilds the same plan over a different slope without caching elevations',()=>{
  const key=cell(site.x,site.z).join(','),first=line[0],last=line.at(-1)
  const reference=new Float32Array(columns*rows)
  for(let j=Math.floor((site.z-80-north)/step);north+j*step<site.z+80;j++)
    for(let i=Math.floor((site.x-80-west)/step);west+i*step<site.x+80;i++)
      reference[j*columns+i]=120-.04*(west+i*step-site.x)-.12*(north+j*step-site.z)
  const slope=reference.slice(),fixed=new Uint8Array(slope.length)
  const entry=grade(reference,first.x,first.z)+.026,deck=grade(reference,last.x,last.z)
  fitPicoto(site,reference,slope,fixed)
  const surface=(x,z)=>grade(slope,x,z)
  for(const {x,z} of [first,last,site]) assert.equal(grade(fixed,x,z),1)
  assert.ok(Math.abs(picotoFloor(site,site.x,site.z,surface)-deck)<.00001)
  const [changed]=outdoorMeshes(slope,key),probe=worldRay(changed)
  for(const {cuts} of strips){
    for(const pair of cuts) for(const [x,f,z] of pair){
      const y=picotoFloor(site,x,z,surface)
      assert.ok(Math.abs(y-mix(entry,deck-.096,f))<.00001&&y>surface(x,z)+.018)
    }
    const [[a,,b],[c,,d]]=cuts[1],x=(a+c)/2,z=(b+d)/2
    const y=picotoFloor(site,x,z,surface)
    assert.ok(Math.abs(probe.hit(x,y+1,z,0,-1,0).y-y)<.0001)
  }
  const [again]=outdoorMeshes(grid,key)
  assert.deepEqual(again.blocks,changed.blocks)
  assert.deepEqual(again,mesh)
})

test('Walking heights follow the rendered timber on the slope, apron and level deck after a rebake',()=>{
  const samples=[...boardwalk.slice(1,-2),at(-2,9.33),at(.4,5.545),at(.4,-6.63)]
  const shifted=(x,z)=>floor(x,z)+3
  for(const [x,z] of samples){
    const y=picotoFloor(site,x,z,floor)
    assert.ok(Math.abs(y-top(x,z))<.002,`Board surface at ${x},${z}`)
    assert.ok(Math.abs(picotoFloor(site,x,z,shifted)-y-3)<1e-8)
  }
  const next=picoto(site,{},shifted)
  assert.deepEqual(next.blocks,mesh.blocks)
  assert.deepEqual(next.indices,indices)
  assert.ok(next.positions.every((n,i)=>Math.abs(n-positions[i]-(i%3===1?3:0))<1e-8))
})
