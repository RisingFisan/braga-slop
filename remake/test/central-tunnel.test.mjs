import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {importCity} from './compiled-city.mjs'
import {world} from '../dist/world.js'
import {centralTunnelMesh,centralRails,centralWalls} from '../dist/centralTunnel.js'
import {below,lowered,openings} from '../dist/crossing.js'
import {grade,groundMesh} from '../dist/terrain.js'
import {sidewalkHeight,sidewalkMesh} from '../dist/sidewalk.js'
import {bounds} from '../dist/district.js'
import {cell} from '../dist/cells.js'
import {cityRoutes} from '../dist/world/routes.js'
import {Network} from '../dist/lanes.js'
import {Walls} from '../dist/walk.js'
import {Car} from '../dist/drive.js'
import {CARS} from '../shared/vehicles/models.js'

const {chunks,metadata:{grid,overview,routing}}=importCity()
const original=loadWorld(),{entry,exit,bore,depth}=world.centralTunnel
const lane=[entry,...bore,exit]
const car=new Car(CARS[1])
const tunnel=new Walls(centralWalls,car.spec.w/2+.065)
const surface=new Walls(centralRails,car.spec.w/2+.065)
test('central ramp and Liberdade exit follow the archived open approaches and one-way tunnel',()=>{
  const branch=original.infra.routes.find(r=>r.osm===132951671)
  const main=original.infra.routes.find(r=>r.roads.some(r=>r.index===5361))
  assert.deepEqual(bore.flat(),[...original.roads[1738].p,...original.roads[5361].p.slice(2)])
  for(const [[x,z],p] of [[entry,branch.points[0]],[exit,main.points.at(-1)]])
    assert.ok(Math.hypot(x-p.x,z-p.z)<.001)
  assert.equal(depth,branch.depth)
  const floor=[]
  centralTunnelMesh(grid,(_,a,b,c,d)=>{
    assert.ok([...a,...b,...c,...d].every(Number.isFinite))
    if(a[1]-grade(grid,a[0],a[2])< -5) floor.push(a)
  })
  assert.ok(floor.length>500)
  for(const points of [lane,lane.toReversed()]){
    let lower=false
    for(const [i,[u,v]] of points.slice(1).entries()){
      const [x,z]=points[i],len=Math.ceil(Math.hypot(u-x,v-z)*5)
      const a=Math.atan2(u-x,z-v)
      for(let j=1;j<len;j++){
        const X=x+(u-x)*j/len,Z=z+(v-z)*j/len
        lower=below(X,Z,lower)
        assert.ok(lower&&car.fits(tunnel,X,Z,a),'Lost passage at '+[X,Z])
        if(i>0&&i<points.length-2){
          assert.equal(below(X,Z,false),false)
          assert.ok(Math.abs(lowered(X,Z)-depth)<.01)
        }
      }
    }
  }
  assert.ok(!below(234,-192,true)&&!below(314,194,true))
  assert.ok(!surface.clear({x:163.4,z:-187.5}))
})

test('the lamp pool follows raised panels and both sides of the covered roadway stay marked',()=>{
  const panels=[],studs=new Set(),guides=new Set()
  const lights=centralTunnelMesh(grid,(_,a,b,c,d,...corners)=>{
    assert.ok(corners.every(v=>v.length===4&&v.every(Number.isFinite)))
    const [phase,x,h,kind]=corners[0]
    if(kind===2){
      assert.ok(h>3.8&&h<depth-.62)
      assert.equal(Math.round(phase)%6,0)
      panels.push([a,b,c,d])
    }
    if(kind===3&&h>1&&h<1.6) guides.add(Math.sign(x))
    if(kind===4&&h<.1) studs.add(Math.sign(x))
  })
  assert.deepEqual(guides,new Set([-1,1]))
  assert.deepEqual(studs,new Set([-1,1]))
  assert.equal(lights.length,panels.length)
  for(const [i,p] of lights.entries()){
    const points=panels[i]
    for(const [j,key] of ['x','y','z'].entries())
      assert.ok(Math.abs(points.reduce((sum,v)=>sum+v[j]/4,0)-p[key])<.08)
  }
  for(const [i,[x,z]] of bore.slice(1).entries()){
    const [a,b]=bore[i]
    for(let n=0;n<=100;n++){
      const X=a+(x-a)*n/100,Z=b+(z-b)*n/100
      assert.ok(lights.some(p=>Math.hypot(p.x-X,p.z-Z)<5),'Unlit roadway at '+[X,Z])
    }
  }
})

test('upper ground remains above the bend and opens only on the two ramps after rebaking',()=>{
  for(const [x,z,open] of [[210,-190.54,true],[182,-188.7,true],[156,-173,false],[252,56,false],[297,156,true]]){
    const area=bounds(cell(x,z).join(','))
    const {positions,indices}=groundMesh(grid,area)
    for(let i=0;i<2;i++) assert.equal(sidewalkHeight([openings(grid,positions,indices)],x,z)===undefined,open)
  }
})

test('GPS connects road 33 to 1043 through the tunnel only in the driving direction',()=>{
  const route=cityRoutes(overview,routing)
  const from={x:234,z:-192.1},to={x:314,z:194}
  const approach=[...chunks.get('2,-2').roads,...chunks.get('3,1').roads]
    .filter(r=>r.u===163.4&&r.v===-187.5||r.x===284.3&&r.z===127.6)
  assert.equal(new Set(approach.map(r=>r.id)).size,2)
  assert.ok(new Network([{roads:approach}]).lanes.every(l=>l.foot))
  for(const [x,z] of [[185,-188.9],[157,-164],[202,-54],[297,156]])
    assert.ok(route({x,z},to,true,tunnel,true),'GPS lost the lower road at '+[x,z])
  const path=route(from,to,true,surface)
  assert.ok(path)
  for(const [x,z] of bore) assert.ok(path.some(p=>Math.hypot(x-p.x,z-p.z)<.01))
  for(const other of [route(to,from,true),route(from,to,false)])
    assert.ok(!other?.some(p=>p.x===155.8&&p.z===-177.8))
})

test('BragaShopping crosswalk -15 lowers each kerb and shares its southern stripe across the seam',()=>{
  const cross=original.crosswalks.find(r=>r.index===-15)
  assert.deepEqual(world.centre.sights.find(s=>s.id==='bragashopping').walk.slice(1,-1).flat(),cross.p)
  const north=chunks.get('2,-3'),south=chunks.get('2,-2')
  assert.equal(north.paint.filter(line=>line.every(([x,z])=>Math.abs(x-247)<3&&z< -191&&z> -204)).length,6)
  assert.ok(south.paint.some(line=>north.paint.some(p=>JSON.stringify(p)===JSON.stringify(line))))
  for(const [x,z] of [[247.85,-190.7],[247.5,-195],[247.3,-199.25],[247.2,-203.5]]){
    const key=cell(x,z).join(','),tile=chunks.get(key)
    const height=sidewalkHeight(sidewalkMesh(grid,key,tile.sidewalk),x,z)-grade(grid,x,z)
    assert.ok(height>.03&&height<.065,'Dropped kerb at '+[x,z,height])
  }
})
