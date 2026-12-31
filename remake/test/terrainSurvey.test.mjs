import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {districtTerrain} from '../compiler/districtTerrain.mjs'
import {districtSamples,readSurvey} from '../compiler/terrainSurvey.mjs'
import {compileRailway,railway} from '../sites/railway.mjs'
import {inspectTerrain,roadProfile} from '../tools/terrain-audit.mjs'
import {entrancePaving,landmarkPath} from '../compiler/sidewalk-plan.mjs'
import {grade,columns,rows,roadLayer} from '../dist/terrain.js'
import {bridgeFloor,deckSurface,onBridge,bridgeShell} from '../dist/bridges.js'
import {bounds,districtKeys} from '../dist/district.js'
import {sidewalkHeight} from '../dist/sidewalk.js'
import {Finish} from '../sites/finishes.mjs'

const city=loadWorld(),{grid,decks,openCuts}=districtTerrain(city)
const chunks=new Map(districtKeys().map(key=>[key,{}]))
compileRailway(city,chunks,grid)
const roads=[]
for(const r of city.roads){
  const p=landmarkPath(r)
  for(const [i,deck] of decks.get(r.index)??[]){
    const [x,z,u,v]=p.slice(i-2,i+2)
    roads.push({x,z,u,v,deck,kind:r.kind,id:r.index,way:r.meta?.[0],name:r.name,width:r.width})
  }
}

test('Blended ground covers every triangle, retains the quarry and removes the spurious Bom Jesus cliff',()=>{
  const reference=districtSamples(readSurvey(undefined,city))
  // Check the three exposed edges of the survey and the original heights beyond.
  for(const [x,z,dx,dz] of [[-1824,0,3,0],[0,-2976,0,3],[0,2208,0,-3],[-3954,6840,0,3]]){
    assert.ok(Math.abs(grade(reference,x,z)-city.height(x,z))<.001)
    assert.ok(Math.abs(grade(reference,x+dx,z+dz)-city.height(x+dx,z+dz))<.02)
  }
  const report=inspectTerrain(grid,reference)
  assert.equal(report.vertices,columns*rows)
  assert.equal(report.edges,(columns-1)*rows+(rows-1)*columns+(columns-1)*(rows-1))
  assert.equal(report.triangles,2*(columns-1)*(rows-1))
  assert.ok(report.mean<.4&&report.p95<1.5)
  assert.ok(Math.abs(grade(grid,4245,-546)-grade(grid,4242,-546))<1.5)
  const relief=table=>grade(table,882,-2292)-grade(table,822,-2292)
  assert.ok(relief(grid)>70&&Math.abs(relief(grid)-relief(reference))<3)
})

test('each mapped approach meets its measured deck and keeps the lower route independent',()=>{
  for(const [x,z,y] of [[-1003,942,-19.87],[-1008,987,-20.4],[1784,932,11.16],[2165.6,-2101.4,84.25]]){
    const top=bridgeFloor(roads,x,z),bottom=grade(grid,x,z)
    assert.ok(Math.abs(top-y)<.04&&top-bottom>4)
    assert.equal(onBridge(top,bottom,bottom),undefined)
    assert.equal(onBridge(top,bottom,top-.12),top)
  }
  for(const r of roads){
    if(r.deck.covered) continue
    const L=Math.hypot(r.u-r.x,r.v-r.z)
    for(const [s,y] of r.deck.profile){
      const x=r.x+(r.u-r.x)*s/L,z=r.z+(r.v-r.z)*s/L
      assert.ok(Math.abs(bridgeFloor([r],x,z,y)-y)<.001,'deck '+r.id)
    }
  }
})

test('exposed lower carriageways connect to an approach at both ends and clear the upper decks',()=>{
  const joins=new Map()
  for(const r of city.roads){
    if(r.kind>=6||r.underground&&!openCuts.has(r.index)) continue
    for(let i=0;i<r.p.length;i+=2){
      const key=r.p[i]+','+r.p[i+1]
      joins.set(key,(joins.get(key)??0)+1)
    }
  }
  let crossings=0
  for(const r of city.roads.filter(r=>openCuts.has(r.index))){
    const {p,width}=r
    assert.ok(r.underground)
    for(const i of [0,p.length-2]) assert.ok(joins.get(p[i]+','+p[i+1])>1,'open end on '+r.index)
    for(let i=2;i<p.length;i+=2){
      const [x,z,u,v]=p.slice(i-2,i+2),n=Math.ceil(Math.hypot(u-x,v-z))
      assert.ok(roadProfile({x,z,u,v,width},grid,grid).centre<.2,r.name)
      for(let j=0;j<=n;j++){
        const X=x+(u-x)*j/n,Z=z+(v-z)*j/n,h=grade(grid,X,Z)
        const top=bridgeFloor(roads,X,Z)
        if(top===undefined) continue
        assert.ok(top-h>5.5,'low clearance on '+r.index)
        assert.equal(onBridge(top,h,h),undefined)
        crossings++
      }
    }
  }
  assert.ok(crossings>100)
})

test('Maximinos junctions are driveable across every arm, with no rails across the lanes',()=>{
  const streets=roads.filter(r=>r.deck.verge)
  assert.ok(streets.some(r=>r.way===831704985)&&streets.some(r=>r.way===1178099129))
  const region={left:-1040,right:-970,top:927,bottom:1019}
  const {positions}=roadLayer(grid,streets,region)
  for(const r of streets){
    const {x,z,u,v,deck}=r,L=Math.hypot(u-x,v-z)
    const a=deck.profile[0][0],b=deck.profile.at(-1)[0]
    assert.ok(roadProfile(r,grid,grid).centre<.2,r.name)
    if(x>region.right||x<region.left||z<region.top||z>region.bottom) continue
    for(let d=-1;d<=1;d++){
      let prev
      for(let s=a;s<=b;s+=.25){
        const X=x+((u-x)*s-(v-z)*d)/L,Z=z+((v-z)*s+(u-x)*d)/L
        if(X<region.left||X>region.right||Z<region.top||Z>region.bottom) continue
        const y=bridgeFloor(streets,X,Z,prev,undefined,true)
        const drawn=sidewalkHeight([positions],X,Z)
        assert.ok(Number.isFinite(y)&&Math.abs(drawn-y)<.26,'missing carriageway '+r.id)
        if(prev!==undefined) assert.ok(Math.abs(y-prev)<.25,'road step '+r.id)
        prev=y
      }
    }
    for(const [e,f,rail] of deck.rim??[]) if(rail){
      const X=(e[0]+f[0])/2,Z=(e[2]+f[2])/2
      for(const q of streets){
        const dx=q.u-q.x,dz=q.v-q.z,l=Math.hypot(dx,dz),s=((X-q.x)*dx+(Z-q.z)*dz)/l
        if(s<q.deck.profile[0][0]||s>q.deck.profile.at(-1)[0]) continue
        assert.ok(Math.abs((X-q.x)*dz-(Z-q.z)*dx)/l>=q.width/2-.01,'parapet in lane')
      }
    }
  }
})

test('both footways cross above the railway, including the offset pedestrian route after reload',()=>{
  const key='-11,9',area=bounds(key)
  const local=roads.filter(r=>r.deck.verge||r.deck.covered)
  const surfaces=rs=>rs.flatMap(r=>deckSurface(r,area,0,true))
  const p=surfaces(local)
  assert.deepEqual(surfaces(JSON.parse(JSON.stringify(local))),p)
  for(const way of [831704985,1178099129]){
    const r=local.find(q=>q.way===way),{x,z,u,v}=r,L=Math.hypot(u-x,v-z)
    const t=way===831704985?p:local.flatMap(r=>deckSurface(r,bounds('-11,10'),0,true))
    for(const d of [-4.18,4.18]) for(let s=1.5;s<L-1.5;s+=.2){
      const X=x+((u-x)*s-(v-z)*d)/L,Z=z+((v-z)*s+(u-x)*d)/L
      const y=sidewalkHeight([t],X,Z)
      assert.ok(y>-21&&y<-19,'missing upper sidewalk '+way)
      assert.ok(Math.abs(bridgeFloor(local,X,Z)-y)<.005)
    }
  }
  const path=local.find(r=>r.way===1391816897)
  assert.ok(path.deck.covered)
  assert.ok(bridgeFloor(local,-1003.6,947.05,undefined,path.id)>-21)
  const tile={ground:[[13,[[ -1006,937,-1000,937,-1000,945,-1006,945 ]]]]}
  entrancePaving(tile,key)
  assert.equal(tile.ground.length,0,'old pavement in the railway bed')
  const shell=bridgeShell(local,area)
  assert.ok(shell.positions.length&&shell.positions.every(Number.isFinite))
})

test('Avenida Robert Smith keeps both parapets on the outside and the lower road open',()=>{
  const area={left:1745,top:908,right:1820,bottom:960}
  for(const [way,side] of [[1463242653,-1],[1467468538,1]]){
    const road=roads.find(r=>r.way===way)
    const {x,z,u,v,width}=road,len=Math.hypot(u-x,v-z)
    const shell=bridgeShell([road],area)
    assert.deepEqual(shell,bridgeShell([structuredClone(road)],area))
    assert.deepEqual(shell.blocks,[])
    const top=[]
    for(let i=0;i<shell.positions.length;i+=3){
      const [a,y,b]=shell.positions.slice(i,i+3)
      if(y<=Math.max(...road.deck.profile.map(k=>k[1]))+.08) continue
      const offset=((b-z)*(u-x)-(a-x)*(v-z))/len
      assert.ok(Math.abs(offset-side*width/2)<.001)
      top.push(a)
    }
    assert.ok(Math.max(...top)-Math.min(...top)>54)
    for(const bounds of [{...area,right:1784},{...area,left:1784}]){
      const p=bridgeShell([road],bounds).positions
      assert.ok(p.some((v,i)=>i%3===0&&v===1784))
      assert.ok(p.every((v,i)=>i%3!==0||v>=bounds.left&&v<=bounds.right))
    }
  }
})

test('both tracks continue south of the platforms, clear every sleeper and bridge Rua Frei José Vilaça',()=>{
  const tracks=[...chunks.values()].flatMap(t=>t.railway??[])
  for(const z of [942,987,1540,1661,1727]) assert.equal(tracks.filter(t=>t[1]<=z&&t[3]>z).length,2)
  for(const [x,z,u,v,h,start,first,last,k=h] of tracks){
    if(z<390) continue
    assert.ok(Math.abs(h-k)/Math.hypot(x-u,z-v)<.025)
    for(let i=0;i<=48;i++) for(const d of [-1.64,-.834,0,.834,1.64]){
      const f=i/48,a=first+(last-first)*f
      const floor=grade(grid,x+(u-x)*f+d*Math.cos(a),z+(v-z)*f-d*Math.sin(a))
      const bed=h+(k-h)*f
      assert.ok(floor<=bed+.045,'buried railway at '+[x,z])
      if(z>1655&&v<1669) assert.ok(bed-floor>4)
    }
  }
  const mesh=railway(chunks.get('-11,9').railway,'-11,9')
  assert.ok(mesh.masonry.includes(Finish.gravel)&&mesh.masonry.includes(Finish.concrete))
  assert.equal(mesh.positions.length,3*mesh.masonry.length)
})
