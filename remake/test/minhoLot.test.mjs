import test from 'node:test'
import assert from 'node:assert/strict'
import {xy,A,walks,drop,deckBays,lamps,shelters,ramp,local} from '../shared/world/sites/minhocenter.js'
import {minhoLot,lotCentre,walkRings,garageWalls,garageCars,frontageHeight} from '../sites/minhoLot.mjs'
import {below,lowered} from '../dist/crossing.js'
import {outdoorMeshes} from '../dist/outdoors.js'
import {grade} from '../dist/terrain.js'
import {cell} from '../dist/cells.js'
import {Walls} from '../dist/walk.js'
import {Car} from '../dist/drive.js'
import {CARS} from '../shared/vehicles/models.js'
import {importCity} from './compiled-city.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const {metadata:{grid},chunks}=importCity(),floor=(x,z)=>grade(grid,x,z)
const mesh=minhoLot(floor),level=floor(...xy(0,0))
const ray=landmarkRay(mesh,{x:xy(0,0)[0],z:xy(0,0)[1],angle:A},level)
const point=(u,v)=>{const [x,z]=xy(u,v);return {x,z}}
test('Robert Smith stays below the upper deck and both garage mouths join P-1 without a step',()=>{
  const car=new Car(CARS[0]),walls=[new Walls(mesh.blocks,1.02),new Walls(garageWalls,1.02)]
  for(const [x,z] of [[1940.4,918.4],[1948.6,920],[1947,906.8],[1934.1,903.7]])
    assert.ok(Math.abs(floor(x,z)-level+drop-.1)<.05)
  for(const [X,Z] of [[1941,941.2],[1950.1,940.4]]){
    const [,v]=local(X,Z)
    let lower=false
    for(const dir of [1,-1]) for(let i=0;i<=120;i++){
      const u=dir===1?-36+i*.2:-12-i*.2,[x,z]=xy(u,v)
      lower=below(x,z,lower)
      const y=lower?level-lowered(x,z):frontageHeight(x,z,level)??floor(x,z)
      assert.ok(Math.abs(y-level+drop-.1)<.04,String(u))
      assert.ok(car.fits(walls[+lower],x,z,A+dir*Math.PI/2),String([u,v]))
      if(u> -21) assert.ok(lower)
      if(u< -27) assert.ok(!lower)
    }
    assert.equal(below(...xy(-20,v),false),false)
  }
  const feet=new Walls(mesh.blocks)
  for(let i=0;i<60;i++){
    const u=-34.9+i*.2,p=point(u,12.5)
    assert.ok(feet.clear(p))
    const y=frontageHeight(p.x,p.z,level)-level
    assert.ok(Math.abs(ray.hit(u,1,12.5,0,-1,0).y-y)<.18)
  }
})
const parked=[...chunks.values()].flatMap(t=>t.props).filter(p=>{
  if(p.kind!=='parked') return false
  const [u,v]=local(p.x,p.z)
  return u>=-11&&u<=146&&v>30&&v<112
})
test('Minho terrace keeps original bays, lamps, trolley shelters and both approaches after reload',()=>{
  const walls=new Walls([...mesh.blocks,...parked])
  assert.ok(parked.length>150)
  for(const p of parked){
    const [u,v]=local(p.x,p.z)
    assert.ok(deckBays.some(q=>Math.hypot(u-q.u,v-q.v)<.02))
    assert.ok(Math.abs(floor(p.x,p.z)-level)<.01)
  }
  for(const [u,v] of [...lamps,...shelters]) assert.ok(!walls.clear(point(u,v)))
  for(const x of [0,117.46]) for(let v=2;v<30;v+=.25) assert.ok(walls.clear(point(x,v)))
  const key=cell(...lotCentre).join(',')
  const bake=()=>outdoorMeshes(grid,key).find(m=>m.indices.length===mesh.indices.length)
  assert.deepEqual(bake(),mesh)
  assert.deepEqual(bake(),mesh)
})
test('Minho internal ramp carries walkers and cars down and back with a continuous floor',()=>{
  const car=new Car(CARS[0]),upper=new Walls([...mesh.blocks,...parked],1.02),lower=new Walls(garageWalls,1.02)
  assert.ok(garageCars.length>0)
  for(const p of garageCars){
    assert.ok(!lower.clear(p))
    assert.equal(lowered(p.x,p.z),p.drop)
    assert.ok(Math.abs(floor(p.x,p.z)-level)<.01)
  }
  let under=false,last=0
  for(const sign of [1,-1]) for(let j=0;j<=200;j++){
    const v=sign>0?52+j*.25:102-j*.25,[x,z]=xy(ramp.u,v)
    under=below(x,z,under)
    assert.equal(under,v>=59)
    const h=under?-lowered(x,z):0
    assert.ok(Math.abs(h-last)<.04)
    assert.ok(car.fits(under?lower:upper,x,z,A+(sign>0?Math.PI:0)),String(v))
    if(v>59&&v<91) assert.ok(Math.abs(ray.hit(ramp.u,h+1.6,v,0,-1,0).y-h)<.06)
    last=h
  }
  assert.equal(below(...xy(33,96),false),false)
  assert.equal(below(...xy(33,96),true),true)
})

test('Both outdoor escalators connect the plaza and P-1 for pedestrians only',()=>{
  const walls=[new Walls(mesh.blocks),new Walls(garageWalls)]
  const cars=new Walls(walkRings.map(ring=>({rings:[ring]})))
  for(const {top,base,hand} of walks) for(const ascending of [false,true]){
    let lower=ascending,last=ascending?drop-.1:0
    for(let i=-10;i<=230;i++){
      const u=(ascending?base:top)+(ascending?-1:1)*hand*i/10
      const p=point(u,6.7)
      assert.ok(walls[+lower].clear(p),'blocked at '+u)
      lower=below(p.x,p.z,lower,true)
      const depth=lower?lowered(p.x,p.z):0
      assert.ok(Math.abs(depth-last)<.03,'jump at '+u)
      last=depth
      if(i>0&&i<220){
        assert.ok(!cars.clear(p))
        assert.ok(!below(p.x,p.z,false))
        assert.ok(Math.abs(ray.hit(u,1-depth,6.7,0,-1,0).y+depth)<.07,'tread at '+u)
      }
    }
    assert.equal(lower,!ascending)
  }
})
