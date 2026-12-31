import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {frame} from '../../src/core/math.js'
import {base,xy,rise,parqueGrade} from '../../src/world/sites/bragaParque.js'
import {commercial} from '../sites/commercial.mjs'
import {containsPoint} from '../sites/mallGeometry.mjs'
import {Finish} from '../sites/finishes.mjs'
import {
  northExit,mallPlanFrame,northExitEdge,northExitFrontage,northExitGradeLocal,applyNorthExitGrade
} from '../sites/bragaNorthExit.mjs'
import {galleryHeight,mallFloors} from '../dist/malls.js'
import {grade} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'
import {importCity} from './compiled-city.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const site=world.commercial.find(s=>s.id==='bragaparque')
const plan=world.malls.find(p=>p.id==='bragaparque')
const mesh=commercial(site,loadWorld().byId.get(site.building),()=>0)
const angle=site.angle+plan.rotation
const at=frame(site.x,site.z,angle)
const upper=plan.sill+plan.rise*northExit.level
const walls=[0,1].map(l=>new Walls(mesh.mall.floors[l]))

test('Braga Parque north exit matches original edge 9, portal span and exterior grade',()=>{
  const ring=loadWorld().byId.get(northExit.building).rings[0]
  const local=([x,z])=>{
    const dx=x-site.x,dz=z-site.z,c=Math.cos(angle),s=Math.sin(angle)
    return [dx*c+dz*s,dz*c-dx*s]
  }
  const a=local([ring[18],ring[19]]),b=local([ring[20],ring[21]])
  for(const [got,want] of [[a[0],northExit.edgeLine[0]],[a[1],northExit.edgeLine[1]],
    [b[0],northExit.edgeLine[2]],[b[1],northExit.edgeLine[3]]])
    assert.ok(Math.abs(got-want)<1e-6)
  const edge=northExitEdge()
  assert.equal(edge.start[0],59)
  assert.equal(edge.end[0],65)
  assert.equal(edge.centre[0],62)
  assert.ok(Math.abs(edge.start[1]-(-197.3172475))<1e-5)
  const front=northExitFrontage(edge.length)
  assert.ok(Math.abs(front.half-3)<.001)
  assert.ok(Math.abs(front.x-(-8.34945))<1e-4)
  // Compare the remake grade directly with the original parqueGrade(),
  // using the original datum base+rise and the original world frame.
  for(const v of [-191,-195,-197.3,-198,-199,-200,-205,-210,-215,-218]){
    for(const u of [45,46,50,55,59,62,65,70,74,78,79]){
      const [x,z]=xy(u,v)
      const want=parqueGrade(x,z,1.3)
      const got=northExitGradeLocal(u,v,1.3,base+rise)
      assert.ok(Math.abs(got-want)<1e-9,`grade at ${u},${v}`)
    }
  }
  assert.ok(Math.abs(northExitGradeLocal(62,-198,1.3,base+rise)-(base+rise-.13))<1e-9)
  assert.equal(northExitGradeLocal(62,-215,1.3,base+rise),1.3)
})

test('Braga Parque north exit is open on the upper floor and keeps the facade glazing and wall',()=>{
  const ray=landmarkRay(mesh,{...site,angle},0)
  const centre=ray.hit(62,upper+1.7,-230,0,0,1)
  assert.ok(!centre||centre.z>-190,'portal centre is closed by facade at '+centre?.z)
  const inside=ray.hit(62,upper+1.7,-190,0,0,-1)
  assert.ok(!inside||inside.z<-198,'interior wall closes the north exit')
  const side=ray.hit(58,upper+1.7,-230,0,0,1)
  assert.ok(side&&side.finish===Finish.carved&&Math.abs(side.z+197.3)<.25)
  const glass=ray.hit(60,upper+1.7,-230,0,0,1)
  assert.ok(glass&&glass.finish===Finish.glass&&Math.abs(glass.z+197.3)<.25)
  const header=ray.hit(62,upper+4.5,-230,0,0,1)
  assert.ok(header&&header.finish===Finish.carved&&Math.abs(header.z+197.3)<.25)
  const below=ray.hit(62,1,-230,0,0,1)
  assert.ok(below&&below.finish===Finish.carved&&Math.abs(below.z+197.3)<.25)
  // Both levels must leave the collision ring open at the portal for the
  // viewer's inside/outside collision handover; the wall stays solid away from it.
  for(const level of [0,1]) for(const offset of [-.7,0,.7]){
    const [x,z]=at(62+offset,-197.5)
    assert.ok(walls[level].clear({x,z}),`blocked portal at level ${level}, u=${62+offset}`)
  }
  for(const level of [0,1]){
    // The wall lies at v=-197.32 for u=55; sample inside its clearance.
    const [x,z]=at(55,-197.32)
    assert.equal(walls[level].clear({x,z}),false,`missing wall at level ${level}`)
  }
  for(const level of [0,1]){
    const [x,z]=at(63.5,-197.35)
    assert.equal(walls[level].clear({x,z}),false,'side glazing')
  }
  const [x,z]=at(62,-196.46)
  assert.equal(walls[0].clear({x,z}),false,'lower storey must stay closed')
  const upperWalls=walls[1],p0=at(62,-196),p1=at(62,-199)
  const stop=upperWalls.move({x:p0[0],z:p0[1]},p1[0]-p0[0],p1[1]-p0[1])
  assert.ok(Math.hypot(stop.x-p1[0],stop.z-p1[1])<.001)
  const q0=at(55,-196),q1=at(55,-199)
  const blocked=upperWalls.move({x:q0[0],z:q0[1]},q1[0]-q0[0],q1[1]-q0[1])
  assert.ok(Math.hypot(blocked.x-q1[0],blocked.z-q1[1])>.5)
})

test('Braga Parque north exit fits the exterior landing and grade into the terrain grid',async ()=>{
  const frame0=mallPlanFrame(site,plan)
  const pts=[[45,-212],[79,-212],[45,-189],[79,-189]].map(([u,v])=>frame0.at(u,v))
  const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1])
  const step=3
  const small={step,west:Math.floor((Math.min(...xs)-12)/step)*step,
    north:Math.floor((Math.min(...zs)-12)/step)*step,
    columns:Math.ceil((Math.max(...xs)-Math.min(...xs)+24)/step)+1,
    rows:Math.ceil((Math.max(...zs)-Math.min(...zs)+24)/step)+1}
  const data=Array(small.columns*small.rows).fill(1.3)
  const top=5.214126666666697
  applyNorthExitGrade(data,small,site,plan,top)
  let raised=0,outside=0
  for(let j=0;j<small.rows;j++) for(let i=0;i<small.columns;i++){
    const x=small.west+i*small.step,z=small.north+j*small.step
    const [u,v]=frame0.local(x,z)
    const got=data[j*small.columns+i]
    const want=northExitGradeLocal(u,v,1.3,top)
    assert.ok(Math.abs(got-want)<1e-12)
    if(got>1.31) raised++
    if(v<-213&&Math.abs(u-62)<2){ assert.equal(got,1.3); outside++ }
  }
  assert.ok(raised>0&&outside>0)
  // Actual compiled terrain carries the same landing for walking, and the
  // two-way route crosses the wall opening using the same collision layers
  // as the viewer (upper walls inside, ground walls outside).
  const {metadata:{grid:cityGrid}}=importCity()
  const floorY=grade(cityGrid,site.x,site.z)
  const landing=floorY+plan.sill+plan.rise*northExit.level-northExit.threshold
  const [px,pz]=at(62,-198)
  assert.ok(Math.abs(grade(cityGrid,px,pz)-landing)<.06,
    'district terrain has not fitted the Braga Parque north landing')
  const baked=commercial(site,loadWorld().byId.get(site.building),(x,z)=>grade(cityGrid,x,z))
  const packet={source:{},walk:baked.blocks,mall:baked.mall}
  const city=mallFloors([packet])
  const ground=new Walls(city.ground)
  const walk=path=>{
    let p,y
    const [sx,sz]=at(...path[0])
    p={x:sx,z:sz}
    y=containsPoint(baked.mall.ring,p.x,p.z)?galleryHeight(baked.mall,p.x,p.z,upper):grade(cityGrid,p.x,p.z)
    for(const target of path.slice(1)){
      const [tx,tz]=at(...target)
      const dx=tx-p.x,dz=tz-p.z,dist=Math.hypot(dx,dz),n=Math.ceil(dist/.08)
      for(let i=0;i<n;i++){
        const active=city.walls(p,y)??ground
        const next=active.move(p,dx/n,dz/n)
        assert.ok(Math.hypot(next.x-p.x-dx/n,next.z-p.z-dz/n)<.001,'blocked near '+[p.x,p.z])
        p=next
        const now=containsPoint(baked.mall.ring,p.x,p.z)
        const h=now?galleryHeight(baked.mall,p.x,p.z,y):grade(cityGrid,p.x,p.z)
        assert.ok(Math.abs(h-y)<.3,'height jump '+Math.abs(h-y)+' at '+[p.x,p.z])
        y=h
      }
    }
    return {p,y}
  }
  const out=walk([[62,-190],[62,-207]])
  assert.ok(Math.abs(out.y-grade(cityGrid,out.p.x,out.p.z))<.01)
  const back=walk([[62,-207],[62,-190]])
  assert.ok(Math.abs(back.y-(floorY+plan.sill+plan.rise))<.01)
})
