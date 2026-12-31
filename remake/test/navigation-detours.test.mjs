import test from 'node:test'
import assert from 'node:assert/strict'
import {directions} from '../dist/navigation.js'
import {distance,pickup,walk} from '../dist/delivery.js'
import {world} from '../dist/world.js'
import {Walls} from '../dist/walk.js'

const point=([x,z])=>({x,z})

test('shared streets turn at the junction without overshooting and doubling back',()=>{
  const avenue=point(world.centre.fromAvenue[1])
  for(const [start,turn,end] of [
    [{x:-330,z:-31.2},walk[2],walk[4]],
    [{x:185,z:-100},avenue,walk[11]]
  ]){
    assert.deepEqual(directions(start,end)[0],turn)
    assert.deepEqual(directions(end,start).at(-2),turn)
  }
})

test('centre, pickup and station routes retain the destination exactly once',()=>{
  const stops=[...walk,pickup,...world.station.walk.map(point)]
  for(const start of stops) for(const end of stops){
    const path=directions(start,end)
    assert.equal(path.at(-1),end)
    for(let i=1;i<path.length;i++) assert.ok(distance(path[i-1],path[i])>=.05)
  }
})

test('a building between a side street and the station walk blocks either projection',()=>{
  const walls=new Walls([{rings:[[-480,-2,-465,-2,-465,1,-480,1]]}])
  const side={x:-473,z:5}
  for(const [a,b] of [[side,walk[0]],[walk[0],side]]){
    assert.ok(directions(a,b,new Walls([])))
    assert.equal(directions(a,b,walls),undefined)
  }
})
