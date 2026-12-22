import assert from 'node:assert/strict'
import test from 'node:test'
import {Car,start} from '../dist/drive.js'
import {Walls} from '../dist/walk.js'
import {CARS} from '../../src/vehicles/models.js'
const spec=CARS[1], flat=()=>0
const clear=new Walls([],spec.w/2+.065)
function run(car,seconds,input,rate=60,walls=clear,floor=flat){
  for(let i=0;i<seconds*rate;i++) car.update(1/rate,{throttle:1,brake:false,steering:0,...input},walls,floor)
}
test('fixed steps produce consistent movement and brake holds at rest',()=>{
  const a=new Car(spec),b=new Car(spec)
  run(a,3,{},30)
  run(b,3,{},144)
  assert.ok(a.speed>8&&Math.abs(a.x-b.x)<1e-8)
  run(a,2,{brake:true})
  assert.equal(a.speed,0)
  run(a,1,{throttle:-1})
  assert.ok(a.speed<0)
  run(a,1,{throttle:0,brake:true})
  assert.equal(a.speed,0)
})
test('reverse turns the opposite way and steering recentres',()=>{
  for(const throttle of [-1,1]){
    const car=new Car(spec)
    run(car,1,{steering:1,throttle})
    assert.ok((car.a-start.a)*throttle>0)
    run(car,.5,{throttle:0})
    assert.equal(car.steer,0)
  }
})
test('uphill acceleration accounts for grade',()=>{
  const up=new Car(spec),down=new Car(spec)
  run(up,2,{},60,clear,x=>x*.08)
  run(down,2,{},60,clear,x=>-x*.08)
  assert.ok(up.speed<down.speed-1)
})
test('a thin wall stops the bumper and the driver can back away',()=>{
  const walls=new Walls([{rings:[[-290,-94,-289.99,-94,-289.99,-70,-290,-70]]}],spec.w/2+.065)
  const car=new Car(spec)
  car.speed=30
  run(car,1,{},20,walls)
  assert.ok(car.blocked&&car.fits(walls)&&car.x<-291.9)
  assert.equal(car.speed,0)
  const stop=car.x
  run(car,1,{throttle:-1},60,walls)
  assert.ok(car.x<stop&&!car.blocked)
})
