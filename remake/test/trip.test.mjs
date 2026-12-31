import test from 'node:test'
import assert from 'node:assert/strict'
import {Car} from '../dist/drive.js'
import {Walls} from '../dist/walk.js'
import {canBoard,exitPoint,footprint} from '../dist/trip.js'
import {CARS} from '../shared/vehicles/models.js'

const ria=()=>Object.assign(new Car(CARS[1]),{x:0,z:0,a:0})
const free=()=>true
const street=new Walls([])
test('both doors support reentry at any bearing and the parked body stops a walker',()=>{
  for(const a of [0,.5,Math.PI/2,Math.PI,-2.3]){
    const car=Object.assign(ria(),{a})
    const parked=street.withObstacle(footprint(car))
    const left=exitPoint(car,street,free)
    const right=exitPoint(car,street,p=>Math.hypot(p.x-left.x,p.z-left.z)>1)
    for(const p of [left,right]){
      assert.ok(parked.clear(p)&&canBoard(car,p,parked))
      const hit=parked.move(p,-2*p.x,-2*p.z)
      assert.ok(Math.hypot(hit.x,hit.z)>1&&canBoard(car,hit,parked))
    }
    assert.ok(!parked.clear(car)&&street.clear(car))
    assert.ok(!canBoard(car,{x:6,z:0},parked))
  }
})
test('a fence blocks boarding and dismount, occupied exits and moving cars stay closed',()=>{
  const car=ria()
  const fence=new Walls([{rings:[[-1.3,-4,-1.31,-4,-1.31,4,-1.3,4]]}])
  assert.ok(!canBoard(car,{x:-2,z:0},fence))
  assert.ok(exitPoint(car,fence,free).x>0)
  assert.equal(exitPoint(car,fence,p=>p.x<0),undefined)
  for(const speed of [-.1,1]){
    car.speed=speed
    assert.equal(exitPoint(car,street,free),undefined)
    assert.ok(!canBoard(car,{x:-1.6,z:0},street))
  }
})
