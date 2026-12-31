import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshBasicMaterial,PerspectiveCamera,Raycaster,Scene,Vector3} from 'three'
import {atStation,platform,Cable,coaches,rideSeconds} from '../dist/funicular.js'
import {cell,windowAt} from '../dist/cells.js'
import {backdrop} from '../dist/backdrop.js'
import {sampleGrid} from '../dist/terrain.js'
import {courtOwner} from '../dist/sanctuaryView.js'
import {world} from '../dist/world.js'
import {frame} from '../../src/core/math.js'
import {boarding,carEnd,carStart,railCentres,railLocal,railXY,railY,railOffset,passengerEye,INCLINE,stationFloor} from '../sites/elevador.mjs'

const L=INCLINE.length
const point=(u,v)=>{
  const [x,z]=railXY(u,v)
  return {x,z}
}
test('the opposite end of the incline remains visible in the terrain batch until its real station arrives',()=>{
  const scene=new Scene(),keys=railCentres.map(p=>cell(...p).join(','))
  const city=Object.fromEntries(keys.map(key=>[key,{blocks:[]}]))
  const publish=backdrop(scene,city,sampleGrid(()=>0))
  const move=([x,z])=>publish(new Map(windowAt(x,z).map(k=>[k,true])),new Set())
  const far=()=>scene.children.filter(m=>m.visible&&m.userData.skyline)
  const ray=new Raycaster()
  for(const end of [0,1,0]){
    move(boarding[end])
    assert.deepEqual(far().map(m=>m.userData.skyline),[keys[end?0:2]])
    const u=end?20:L-20
    for(const v of [railOffset-.693,railOffset+.693,-railOffset-.693,-railOffset+.693]){
      const [x,z]=railXY(u,v)
      ray.ray.origin.set(x,railY(u)+2,z)
      ray.ray.direction.set(0,-1,0)
      const [hit]=ray.intersectObjects(far())
      assert.ok(hit&&Math.abs(hit.point.y-railY(u)-.373)<.001)
    }
    move(railCentres[1])
    assert.equal(far().length,0)
    move([0,0])
    assert.ok(scene.children.every(m=>!m.userData.skyline))
  }
})
test('the distant Casa dos Capelães keeps its openings until the detailed terrace loads',()=>{
  const scene=new Scene(),key=cell(courtOwner.x,courtOwner.z).join(',')
  const publish=backdrop(scene,{[key]:{blocks:[]}},sampleGrid(()=>0))
  const move=(x,z)=>publish(new Map(windowAt(x,z).map(k=>[k,true])),new Set())
  move(...railCentres[1])
  const mesh=scene.children.find(m=>m.userData.skyline===key)
  assert.ok(mesh?.visible)
  const {x,z,angle,court}=world.bom,at=frame(x,z,angle)
  const ring=court.lookout,ray=new Raycaster()
  for(let i=8;i<ring.length;i+=2){
    const j=(i+2)%ring.length,dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1],w=Math.hypot(dx,dz)
    const bays=i===14?10:3
    for(let n=0;n<bays;n++){
      const t=(n+.5)/bays,u=ring[i]+t*dx,v=ring[i+1]+t*dz
      const [a,b]=at(u+2*dz/w,v-2*dx/w),[p,q]=at(u,v)
      ray.ray.direction.set(p-a,0,q-b).normalize()
      for(const h of [-6.08,-1.69]){
        ray.ray.origin.set(a,court.upper+h,b)
        const [hit]=ray.intersectObject(mesh)
        assert.ok(hit&&Math.abs(hit.distance-1.92)<.003,'missing opening at '+[i,n,h])
      }
    }
  }
  move(courtOwner.x,courtOwner.z)
  assert.equal(mesh.visible,false)
  publish(new Map(),new Set())
})
test('only the walkable side of a station gate has a boarding prompt',()=>{
  for(const stop of [0,1]){
    const p=platform(stop)
    assert.deepEqual([p.x,p.z],boarding[stop])
    assert.equal(atStation(p),stop)
    for(const u of [-8,-7.2,-6.9,-5,-.05,0,.24,7]) for(const v of [-4.6,-3.3,0,3.3,4.6]){
      const p=point(u+L*stop,v)
      if(stationFloor(p.x,p.z)===undefined) assert.equal(atStation(p),undefined)
    }
  }
  for(const u of [0,6,42,170,208,L-.2,L]) assert.equal(atStation(point(u,0)),undefined)
})
test('paired coaches keep their track, passenger, timeline and cancellation state in either direction',()=>{
  const cable=new Cable(),eye=new Vector3(),camera=new PerspectiveCamera()
  for(const stop of [0,1,1,0]){
    const start=cable.car(1)
    cable.board(stop)
    cable.step(rideSeconds*.43)
    cable.cancel()
    assert.deepEqual(start,cable.car(1))
    assert.equal(cable.progress,0)
    assert.ok(cable.board(stop))
    const {side}=cable.rider
    assert.equal(cable.board(1-stop),undefined)
    const [dx,dy]=passengerEye(!stop)
    for(const t of [0,.02,.21,.492,.5,.74,.91,.993]){
      assert.equal(cable.step(rideSeconds*(t-cable.progress)),undefined)
      const car=cable.car(side)
      assert.ok(Math.abs(car.u+cable.car(-side).u-carStart-carEnd)<1e-8)
      cable.passenger(eye)
      const {u,v}=railLocal(eye.x,eye.z)
      assert.ok(Math.abs(u-car.u-dx)<1e-8&&Math.abs(v-side*railOffset)<1e-8)
      assert.ok(Math.abs(eye.y-railY(car.u)-dy)<1e-8)
      assert.equal(cable.rider.side,side)
      cable.exterior(camera)
      camera.updateMatrixWorld()
      const centre=new Vector3(car.x,car.y+2.35,car.z).project(camera)
      assert.ok(Math.max(Math.abs(centre.x),Math.abs(centre.y),Math.abs(centre.z))<1)
    }
    assert.equal(cable.step(1),1-stop)
    assert.equal(cable.rider,undefined)
    assert.ok(Math.abs(cable.car(side).u-(stop?carStart:carEnd))<1e-8)
  }
})
test('one coach buffer is shared, retired once on eviction and recreated at the last cable position',()=>{
  const scene=new Scene(),material=new MeshBasicMaterial(),cable=new Cable()
  const fleet=coaches(scene,material)
  const keys=new Map([0,1,2].map(n=>[cell(...railXY((n+.5)*L/3,0)).join(','),{}]))
  fleet.publish(cable,keys)
  const [a,b]=scene.children
  assert.equal(scene.children.length,2)
  assert.equal(a.geometry,b.geometry)
  for(const end of [0,1]){
    const partial=new Map(windowAt(...boarding[end]).map(key=>[key,true]))
    fleet.publish(cable,partial)
    assert.ok(a.visible&&b.visible,'opposite car must remain visible on the distant rails')
    assert.equal(a.castShadow,!end)
    assert.equal(b.castShadow,!!end)
  }
  let disposed=0
  a.geometry.addEventListener('dispose',()=>disposed++)
  cable.board(0)
  cable.step(rideSeconds)
  fleet.position(cable,keys)
  const final=a.position.clone()
  fleet.publish(cable,new Map())
  fleet.publish(cable,new Map())
  assert.equal(disposed,1)
  assert.equal(scene.children.length,0)
  fleet.publish(cable,keys)
  assert.equal(scene.children.length,2)
  assert.notEqual(scene.children[0].geometry,a.geometry)
  assert.ok(scene.children[0].position.equals(final))
  fleet.publish(cable,new Map())
  material.dispose()
})
