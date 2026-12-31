import assert from 'node:assert/strict'
import test from 'node:test'
import {Activity,levels,overlaps} from '../dist/activity.js'
import {Network} from '../dist/lanes.js'
import {Walls} from '../dist/walk.js'
import {Car,drives} from '../dist/drive.js'
import {CARS} from '../shared/vehicles/models.js'
import {loadWorld} from '../../tools/snapshot.mjs'

const blank=new Walls([])
const focus={foot:true,x:0,z:0,a:0,flying:false}
const activity={lanes:2,flags:0,sides:0,limit:0,info:0}
const road={id:1,kind:3,x:-80,z:0,u:80,v:0,width:6,activity}
const pedestrian={...road,id:2,kind:6,z:8,v:8}
const network=(...roads)=>new Network([{roads}])

test('tiles share directed links and respect access, road class and speed',()=>{
  const link={...road,activity:{...activity,flags:1,limit:20}}
  const roads=[link,pedestrian,{...road,id:3,activity:null},
    {...road,id:4,activity:{...activity,info:128}},{...road,id:5,activity:{...activity,flags:4}}]
  const {lanes}=new Network([{roads},{roads}])
  assert.equal(lanes.length,3)
  const [car,a,b]=lanes
  assert.ok(!car.foot&&car.start.x<car.end.x&&car.start.z>0)
  assert.equal(car.speed,20/3.6)
  assert.ok(a.foot&&b.foot&&a.from===b.to)
  assert.equal(network({...road,activity:{...activity,sides:5}}).lanes.filter(l=>l.foot).length,2)
})

test('turns avoid one-way violations and short stubs with no through exit',()=>{
  const incoming={...road,x:0,u:10}
  const stub={...road,x:10,u:14,id:3}
  const wrongWay={...road,x:10,z:-24,u:10,v:0,id:4,activity:{...activity,flags:1}}
  const through={...road,x:10,u:10,v:30,id:5}
  const net=network(incoming,stub,wrongWay,through)
  assert.equal(net.next(net.lanes[0],()=>0).road,5)
})

test('Rua Dom Paio Mendes traffic avoids the two-edge dead end without losing through links',()=>{
  const {roads}=loadWorld()
  const links=[476,16607,7223,9784].flatMap(id=>{
    const {p,kind,width,flags,lanes,info}=roads[id]
    return Array.from({length:p.length/2-1},(_,i)=>{
      const [x,z,u,v]=p.slice(i*2,i*2+4)
      return {id,x,z,u,v,kind,width,activity:{...activity,flags,lanes,info}}
    })
  })
  const net=network(...links)
  const approach=net.lanes.find(l=>l.road===476&&l.end.x>l.start.x&&l.end.x>-300)
  assert.equal(net.next(approach,()=>0).road,9784)
  const through=network(...links,{...road,id:99,x:-288.1,z:38.1,u:-251,v:25})
  assert.equal(through.next(approach,()=>0).road,16607)
})

test('walkers can pass a façade intruding into the outer walking line',()=>{
  const walls=new Walls([{rings:[[-4,9,4,9,4,16,-4,16]]}])
  const [lane]=new Network([{roads:[pedestrian]}],walls).lanes
  assert.ok(lane.start.z<9&&lane.start.z>=8)
  assert.deepEqual(walls.move(lane.start,160,0,false),lane.end)
})

test('turning back on a roadside pavement never cuts diagonally across the vehicle lane',()=>{
  const net=network({...road,activity:{...activity,sides:5}})
  for(const lane of net.lanes.filter(l=>l.foot)){
    for(const reverse of [net.reverse(lane),net.next(lane,()=>0)]){
      assert.deepEqual(reverse.start,lane.end)
      assert.deepEqual(reverse.end,lane.start)
    }
  }
})

test('a customer follows the edited café threshold to service and returns to the walking lane',()=>{
  for(const x of [-.6,.6]){
    const sim=new Activity('quiet')
    const lane=network(pedestrian).lanes[0]
    const customer={x:0,z:8,a:0,foot:true,pace:1,speed:1,slot:0,waited:0,lane,path:[lane.end]}
    sim.agents.push(customer)
    const route=[{x:0,z:8},{x,z:7},{x,z:5},{x,z:4},{x:0,z:2}]
    sim.cafeAccess(route)
    const seen=new Set()
    for(let i=0;i<240;i++){
      sim.update(.05,{...focus,x:22},blank,blank)
      route.forEach((p,j)=>{if(Math.hypot(p.x-customer.x,p.z-customer.z)<.001) seen.add(j)})
    }
    assert.equal(seen.size,route.length)
    assert.equal(customer.visit,undefined)
    assert.ok(customer.x>0)
  }
})

test('traffic keeps boarding clearance while the driver walks away and activity resets',()=>{
  const sim=new Activity('quiet')
  const lane=network(road).lanes[0]
  sim.parked={x:0,z:1.5,a:Math.PI/2,foot:false}
  sim.reset()
  const car={x:-12,z:1.5,a:Math.PI/2,foot:false,pace:1,speed:7,slot:0,waited:0,lane,path:[lane.end]}
  sim.agents.push(car)
  const walker={...focus,z:10}
  for(let i=0;i<120;i++) sim.update(.05,walker,blank,blank)
  assert.ok(car.x< -4.4&&car.stopped&&sim.allows(sim.parked))
  sim.parked=undefined
  for(let i=0;i<60;i++) sim.update(.05,walker,blank,blank)
  assert.ok(car.x>0)
})

test('cars stop for a person and continue after the path clears',()=>{
  const sim=new Activity()
  const lane=network(road).lanes[0]
  const car={x:-12,z:1.5,a:Math.PI/2,foot:false,pace:1,speed:7,slot:0,waited:0,lane,path:[lane.end]}
  sim.agents.push(car)
  const crossing={...focus,z:1.5}
  for(let i=0;i<180;i++){
    sim.update(.05,crossing,blank,blank)
    assert.ok(!overlaps(car,crossing))
  }
  assert.ok(car.x< -3&&car.x> -4&&car.stopped)
  for(let i=0;i<50;i++) sim.update(.05,{...focus,z:10},blank,blank)
  assert.ok(car.x>0&&car.speed>0)
})

test('converging cars and pedestrians can both clear a crossing without overlapping',()=>{
  const avenue={...road,activity:{...activity,flags:1,lanes:1}}
  for(const foot of [true,false]){
    const crossing={...avenue,id:2,x:0,z:80,u:0,v:-80,kind:foot?6:3}
    const [east,north]=network(avenue,crossing).lanes
    const sim=new Activity()
    const approaching=(lane,x,z,slot)=>({x,z,slot,a:lane.heading,foot:lane.foot,pace:1,
      speed:lane.speed,waited:0,lane,path:[lane.end]})
    const car=approaching(east,-14,0,0)
    const other=approaching(north,north.start.x,foot?2.6:14,1)
    sim.agents.push(car,other)
    for(let i=0;i<200;i++){
      sim.update(.05,{...focus,flying:true},blank,blank)
      assert.ok(!overlaps(car,other))
    }
    assert.ok(car.x>5&&other.z< -5)
  }
})

test('a pavement walker makes space at the front of a turning car under normal collision',()=>{
  const lane=network({...road,activity:{...activity,sides:5}}).lanes.find(l=>l.foot)
  const sim=new Activity(),z=lane.start.z
  const walker={x:-2.7,z,a:lane.heading,foot:true,slot:0,speed:0,pace:1,
    lane,path:[lane.end],waited:0,stopped:true}
  sim.agents.push(walker)
  const car={x:0,z,a:Math.PI/2,foot:false,flying:false}
  let retreated=false
  for(let i=0;i<60;i++){
    sim.update(.05,car,blank,blank)
    assert.ok(!overlaps(car,walker))
    if(walker.x< -3.4) retreated=true
  }
  assert.ok(retreated)
  for(let i=0;i<120;i++) sim.update(.05,{...car,z:z+10},blank,blank)
  assert.ok(walker.x>1)
})

test('a walker on a single-sided link backs out of a blocked crossing and resumes',()=>{
  const lane=network(pedestrian).lanes.find(l=>l.foot&&l.end.x>l.start.x)
  const sim=new Activity(),z=lane.start.z
  const walker={x:-6,z,a:lane.heading,foot:true,slot:0,speed:1,pace:1,
    lane,path:[lane.end],waited:0,stopped:false}
  sim.agents.push(walker)
  // No return link exists in the resident graph. Leave the car in place
  // until the walker clears its side, then let the original trip continue.
  const car={x:0,z,a:0,foot:false,flying:false}
  let nearest=-Infinity,retreated=false
  for(let i=0;i<200;i++){
    const old=walker.x
    sim.update(.05,car,blank,blank)
    assert.ok(!overlaps(walker,car))
    assert.ok(Math.abs(walker.x-old)<.1)
    nearest=Math.max(nearest,walker.x)
    if(nearest-walker.x>1.3){retreated=true;break}
  }
  assert.ok(retreated)
  for(let i=0;i<160;i++) sim.update(.05,{...car,z:z+12},blank,blank)
  assert.ok(walker.x>2)
})

test('opposing walkers can pass at a shared corner without entering walls or overlapping',()=>{
  const sim=new Activity('quiet')
  const [a,b]=network(pedestrian).lanes
  const walkers=[a,b].map((lane,i)=>({x:i?.41:-.41,z:8,foot:true,a:lane.heading,
    slot:i,speed:1,pace:1,waited:0,lane,path:[{x:i?-8:8,z:8}]}))
  const walls=new Walls([{rings:[[-4,9,4,9,4,12,-4,12]]}])
  sim.agents.push(...walkers)
  for(let i=0;i<120;i++){
    sim.update(.05,{...focus,flying:true},walls,blank)
    assert.ok(!overlaps(...walkers))
    for(const w of walkers) assert.ok(walls.clear(w))
  }
  assert.ok(walkers[0].x>2&&walkers[1].x< -2)
})

test('player cannot drive through traffic or walkers and can reverse away',()=>{
  for(const foot of [true,false]){
    const car=new Car(CARS[1])
    car.a=Math.PI/2
    const other={x:car.x+8,z:car.z,a:0,foot}
    const free=(x,z,a)=>!overlaps({x,z,a,foot:false},other)
    car.speed=30
    car.update(.1,{throttle:1,steering:0,brake:false,free},blank,()=>0)
    car.update(.1,{throttle:1,steering:0,brake:false,free},blank,()=>0)
    assert.ok(car.blocked&&car.speed===0&&free(car.x,car.z,car.a))
    car.update(.1,{throttle:-1,steering:0,brake:false,free},blank,()=>0)
    assert.ok(car.speed<0)
  }
})

test('publishing neighbouring cells retains actors, respects caps and retires distant slots',()=>{
  const sim=new Activity('busy')
  sim.publish(network(road,pedestrian))
  sim.update(.02,focus,blank,blank)
  const first=[...sim.agents]
  assert.ok(first.some(a=>a.foot)&&first.some(a=>!a.foot))
  sim.publish(network(road,pedestrian))
  sim.update(.02,focus,blank,blank)
  assert.ok(first.every(a=>sim.agents.includes(a)))
  for(const [level,{cars,people}] of Object.entries(levels)){
    sim.reset(level)
    sim.update(.02,focus,blank,blank)
    assert.ok(sim.agents.filter(a=>a.foot).length<=people)
    assert.ok(sim.agents.filter(a=>!a.foot).length<=cars)
    assert.equal(new Set(sim.agents.map(a=>[a.foot,a.slot].join())).size,sim.agents.length)
    sim.update(.02,{...focus,x:500},blank,blank)
    sim.publish(network())
    sim.update(.02,{...focus,x:500},blank,blank)
    assert.equal(sim.agents.length,0)
  }
})

test('Santa Margarida still has passing traffic after a minute with a stopped player',()=>{
  const spec=drives[2],r=loadWorld().roads[spec.id],roads=[]
  for(let i=2;i<r.p.length;i+=2){
    const [x,z,u,v]=r.p.slice(i-2,i+2)
    roads.push({x,z,u,v,id:spec.id,width:r.width,kind:r.kind,activity:r})
  }
  const sim=new Activity()
  sim.publish(new Network([{roads}]))
  const player={...spec,foot:false,flying:false}
  let passed=0
  for(let i=0;i<1200;i++){
    sim.update(.05,player,blank,blank)
    for(const a of sim.agents){
      assert.ok(!overlaps(a,player))
      if(i>=900&&Math.abs(a.z-player.z)<1&&a.speed>2) passed++
    }
  }
  assert.ok(passed>0)
})
