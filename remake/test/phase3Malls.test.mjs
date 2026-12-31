// Phase 3 corridor regression tests: entrance anchors and approach routes
// for Braga Parque, Minho Center and Nova Arcada. Anchors are checked
// against the original 54735f4 records and walked with the same collision
// layers the viewer uses (ground outside, gallery floors inside).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mallFloors,galleryHeight,malls} from '../dist/malls.js'
import {Walls} from '../dist/walk.js'
import {grade} from '../dist/terrain.js'
import {commercial} from '../sites/commercial.mjs'
import {containsPoint} from '../sites/mallGeometry.mjs'
import {loadWorld} from '../../tools/snapshot.mjs'
import {
  entranceAnchors,anchorWorld,mallFrame,siteFrame,
  corridorApproaches,corridorRoadIds
} from './fixtures/mallApproaches.mjs'
import {northExit} from '../sites/bragaNorthExit.mjs'
import {importCity} from './compiled-city.mjs'

const {metadata:{grid}}=importCity()
const snapshot=loadWorld()

// Bake each mall host building once, following the same path as
// malls.test.mjs and bragaNorthExit.test.mjs.
function bakeMall(id){
  const entry=[...malls.values()].find(m=>m.site.id===id)
  const floor=(x,z)=>grade(grid,x,z)
  const building=commercial(entry.site,snapshot.byId.get(entry.site.building),floor)
  return {building}
}

const baked={}
for(const id of ['bragaparque','minho','nova']) baked[id]=bakeMall(id)

function cityFor(id){
  const {building}=baked[id]
  const packet={source:{},walk:building.blocks,mall:building.mall}
  const city=mallFloors([packet])
  const ground=new Walls(city.ground)
  return {city,ground,building,walls:(p,y)=>city.walls(p,y)??ground}
}

test('Phase 3 entrance anchors match the original 54735f4 records',()=>{
  // Braga Parque main portal: original perimeter() edge 0 cuts z-11.7..z+11.7
  // at u=0; the remake recesses the door line 5.6 m into the site frame.
  const bpMain=entranceAnchors.find(a=>a.mall==='bragaparque'&&a.level===0)
  assert.equal(bpMain.u,0)
  assert.equal(bpMain.v,-5.6)
  assert.equal(bpMain.level,0)
  assert.equal(bpMain.frame,'site')
  // Braga Parque north exit: original perimeter() edge 18 cuts u=59..65 at
  // v=-197.3; parqueMove() switches level at |u-62|<3.05. Matches northExit.
  const bpNorth=entranceAnchors.find(a=>a.mall==='bragaparque'&&a.level===1)
  assert.equal(bpNorth.u,northExit.u)
  assert.equal(bpNorth.v,northExit.v)
  assert.equal(bpNorth.level,northExit.level)
  assert.equal(bpNorth.halfWidth,northExit.half)
  assert.equal(bpNorth.frame,'plan')
  // Minho Center entries: original entries=[[0,0,1],[117.46,1.254,-1]].
  const minho=entranceAnchors.filter(a=>a.mall==='minho')
  assert.equal(minho.length,2)
  assert.deepEqual([minho[0].u,minho[0].v],[0,0])
  assert.deepEqual([minho[1].u,minho[1].v],[117.46,1.254])
  // Nova Arcada main entrance: manifest commercial record places the site
  // origin at the doorway; original podium edge 5 opening is 4.7 m wide.
  const nova=entranceAnchors.find(a=>a.mall==='nova')
  assert.equal(nova.u,0)
  assert.equal(nova.v,0)
  assert.equal(nova.frame,'site')
})

test('Phase 3 anchor world coordinates resolve to finite positions',()=>{
  for(const anchor of entranceAnchors){
    const w=anchorWorld(anchor)
    assert.ok(Number.isFinite(w.x)&&Number.isFinite(w.z),anchor.name+' has non-finite world position')
    assert.ok(Number.isFinite(w.dx)&&Number.isFinite(w.dz),anchor.name+' has non-finite approach vector')
    assert.ok(Math.abs(Math.hypot(w.dx,w.dz)-1)<1e-9,anchor.name+' approach vector not unit length')
    assert.ok(Number.isFinite(w.levelY),anchor.name+' has non-finite levelY')
  }
})

for(const anchor of entranceAnchors){
  test('Phase 3 anchor walkable both directions: '+anchor.name,()=>{
    const {city,ground,building,walls}=cityFor(anchor.mall)
    const g=building.mall
    const w=anchorWorld(anchor)
    const baseY=g.base+anchor.level*g.rise
    // Step from 3 m outside the threshold to 3 m inside, along the approach
    // normal, then back. The approach vector points outward (threshold to
    // street), matching the existing malls.test.mjs outside=v+3 convention.
    const at=d=>({x:w.x+w.dx*d,z:w.z+w.dz*d})
    const outside=at(3),inside=at(-3)
    const inRing=p=>containsPoint(g.ring,p.x,p.z)
    const heightAt=(p,y)=>inRing(p)?galleryHeight(g,p.x,p.z,y):grade(grid,p.x,p.z)
    function walk(from,to,startY){
      let p={...from},y=startY
      const dx=to.x-p.x,dz=to.z-p.z,dist=Math.hypot(dx,dz)
      const n=Math.max(1,Math.ceil(dist/0.08))
      for(let i=0;i<n;i++){
        const active=walls(p,y)
        const next=active.move(p,dx/n,dz/n)
        assert.ok(Math.hypot(next.x-p.x-dx/n,next.z-p.z-dz/n)<0.001,
          anchor.name+' blocked at '+[p.x.toFixed(2),p.z.toFixed(2)]+' heading to '+[to.x.toFixed(2),to.z.toFixed(2)])
        p=next
        const h=heightAt(p,y)
        assert.ok(Math.abs(h-y)<0.35,anchor.name+' height jump '+Math.abs(h-y).toFixed(3)+' at '+[p.x.toFixed(2),p.z.toFixed(2)])
        y=h
      }
      return {p,y}
    }
    const startY=grade(grid,outside.x,outside.z)
    assert.ok(Number.isFinite(startY),anchor.name+' no terrain at outside point')
    const inResult=walk(outside,inside,startY)
    // Inside the mall the walker must reach the gallery floor level.
    assert.ok(Math.abs(inResult.y-baseY)<0.5,
      anchor.name+' did not reach gallery level: y='+inResult.y.toFixed(3)+' expected~'+baseY.toFixed(3))
    const outResult=walk(inResult.p,outside,inResult.y)
    assert.ok(Math.abs(outResult.y-grade(grid,outResult.p.x,outResult.p.z))<0.1,
      anchor.name+' did not return to terrain level')
  })
}

test('Phase 3 Minho roundabout crossing route 16839/13532/13533 follows mapped road bounds and finite terrain',()=>{
  // The north corridor crosses Avenida Robert Smith (16839) at the zebra,
  // then the roundabout links 13532 and 13533. Walk the mapped crossing
  // sequence on terrain, verifying finite grade at every step.
  const corridor=corridorApproaches['minho-north']
  assert.ok(corridor.roads.includes(16839))
  assert.ok(corridor.roads.includes(13532))
  assert.ok(corridor.roads.includes(13533))
  const route=corridor.points
  let p={x:route[0][0],z:route[0][1]}
  for(const [tx,tz] of route.slice(1)){
    const dx=tx-p.x,dz=tz-p.z,dist=Math.hypot(dx,dz)
    const n=Math.max(1,Math.ceil(dist/0.5))
    for(let i=0;i<n;i++){
      p={x:p.x+dx/n,z:p.z+dz/n}
      const h=grade(grid,p.x,p.z)
      assert.ok(Number.isFinite(h),'No terrain at '+[p.x.toFixed(2),p.z.toFixed(2)])
    }
  }
  // Verify the crossing points are finite and on their named roads.
  for(const crossing of corridor.crossings){
    assert.ok(Number.isFinite(crossing.at[0])&&Number.isFinite(crossing.at[1]))
    const road=snapshot.roads[crossing.road]
    assert.ok(road,'Missing crossing road '+crossing.road)
    // The crossing point must be within the road's bounding box plus margin.
    const pts=road.p
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
    for(let i=0;i<pts.length;i+=2){
      minX=Math.min(minX,pts[i]);maxX=Math.max(maxX,pts[i])
      minZ=Math.min(minZ,pts[i+1]);maxZ=Math.max(maxZ,pts[i+1])
    }
    const margin=road.width
    assert.ok(crossing.at[0]>=minX-margin&&crossing.at[0]<=maxX+margin&&
      crossing.at[1]>=minZ-margin&&crossing.at[1]<=maxZ+margin,
      'Crossing at '+crossing.at+' outside road '+crossing.road+' bounds')
  }
})

test('Phase 3 corridor road IDs are valid packed snapshot roads',()=>{
  for(const id of corridorRoadIds()){
    const road=snapshot.roads[id]
    assert.ok(road,'Missing road '+id)
    assert.ok(Array.isArray(road.p)&&road.p.length>=4,'Road '+id+' has no polyline')
  }
})

test('Phase 3 corridor approaches start outside and end near their anchor',()=>{
  for(const [key,corridor] of Object.entries(corridorApproaches)){
    const anchor=entranceAnchors.find(a=>a.name===corridor.anchor)
    assert.ok(anchor,'No anchor named '+corridor.anchor)
    const w=anchorWorld(anchor)
    const last=corridor.points[corridor.points.length-1]
    const dist=Math.hypot(last[0]-w.x,last[1]-w.z)
    // The north exit corridor ends at the footway below the upper landing;
    // allow a larger tolerance for the level change.
    const tolerance=anchor.level>0?30:5.0
    assert.ok(dist<tolerance,key+' ends '+dist.toFixed(1)+' m from anchor threshold')
    // First point must be outside the mall ring (on the public street).
    const {building}=baked[corridor.mall]
    const first=corridor.points[0]
    assert.ok(!containsPoint(building.mall.ring,first[0],first[1]),
      key+' starts inside the mall ring')
  }
})

test('Phase 3 Braga Parque north exit anchor matches bragaNorthExit record',()=>{
  const anchor=entranceAnchors.find(a=>a.mall==='bragaparque'&&a.level===1)
  assert.equal(anchor.u,northExit.u)
  assert.equal(anchor.v,northExit.v)
  assert.equal(anchor.level,northExit.level)
  assert.equal(anchor.halfWidth,northExit.half)
  const f=mallFrame('bragaparque')
  const [x,z]=f.at(northExit.u,northExit.v)
  const w=anchorWorld(anchor)
  assert.ok(Math.hypot(x-w.x,z-w.z)<1e-9,'Anchor world position diverges from mallFrame')
})

test('Phase 3 site and plan frames agree for malls with zero plan origin',()=>{
  // Minho has plan origin [0,0] and rotation 0, so site and plan frames
  // must produce identical world coordinates.
  const sf=siteFrame('minho'),mf=mallFrame('minho')
  for(const [u,v] of [[0,0],[117.46,1.254],[50,50],[-20,30]]){
    const [sx,sz]=sf.at(u,v),[mx,mz]=mf.at(u,v)
    assert.ok(Math.hypot(sx-mx,sz-mz)<1e-9,'Frame divergence at '+[u,v])
  }
})
