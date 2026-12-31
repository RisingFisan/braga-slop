import test from 'node:test'
import assert from 'node:assert/strict'
import {mapFootprints,mapLandcover} from '../compiler/map-footprints.mjs'
import {footprintLayer,landcoverLayer} from '../dist/mapFootprints.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {cell} from '../dist/cells.js'
import {Walls} from '../dist/walk.js'
import {world,landmarkIds,landmarkKey} from '../dist/world.js'
import {bake} from '../dist/buildings.js'

test('landmark plans leave the gateway and the Arcada gallery open on both maps',()=>{
  const city=loadWorld(),gate=world.portaNova,site=world.arcada
  const buildings=city.allBuildings.flatMap((b,row)=>landmarkKey(b)>0?[{...b,row,base:0,low:0}]:[])
  assert.equal(buildings.length,landmarkIds.size)
  const tile={props:[],buildings}
  const chunks=new Map([[cell(gate.x,gate.z).join(','),tile],['0,0',tile]])
  assert.deepEqual(mapFootprints(chunks),[])
  const {landmarks}=mapLandcover(city,chunks)
  assert.deepEqual(mapLandcover(city,chunks).landmarks,landmarks)
  const blocks=[]
  for(let i=0;i<landmarks.length;){
    const n=landmarks[i++]
    if(n>0) blocks.push({rings:[]})
    blocks.at(-1).rings.push(landmarks.slice(i,i+Math.abs(n)).map(v=>v/10))
    i+=Math.abs(n)
  }
  assert.equal(blocks.length,2+buildings.reduce((n,b)=>n+bake(b).walk.length,0))
  const walls=new Walls(blocks,.2)
  const point=({x,z,angle},u,v)=>({x:x+u*Math.cos(angle)-v*Math.sin(angle),z:z+u*Math.sin(angle)+v*Math.cos(angle)})
  assert.equal(new Walls(buildings).clear(point(site,0,-2.25)),false)
  for(let i=-26;i<=26;i++) assert.ok(walls.clear(point(site,i,-2.25)))
  for(const s of [-1,1]){
    assert.ok(!walls.clear(point(site,s*1.6,0)))
    assert.ok(!walls.clear(point(gate,s*2.82,0)))
    assert.ok(walls.clear(point(gate,0,s)))
  }
})

test('land cover retains water and planted surfaces once across seams and only draws trees close up',()=>{
  const areas=[0,1,2,3,4,5,6,7,8,9].map(kind=>({kind,rings:[[95,0,98,1,95,2]]}))
  const world={areas:{query:()=>areas}}
  const chunks=new Map([
    ['0,0',{props:[{kind:'lamp',x:95,z:1},{kind:'tree',x:95.9,z:3.1}]}],
    ['1,0',{props:[{kind:'tree',x:101,z:1}]}]
  ])
  const data=mapLandcover(world,chunks)
  assert.equal(data.green.length,4*7)
  assert.equal(data.water.length,2*7)
  assert.deepEqual(data.trees,[959,31,1010,10])
  const paints=[]
  const draw=landcoverLayer(data,()=>({
    points:[],moveTo(){},lineTo(){},closePath(){},arc(x,z){this.points.push([x,z])}
  }))
  const ctx={canvas:{width:24,height:24},save(){},scale(){},translate(){},restore(){},
    fill(p){paints.push(p.points)}}
  draw(ctx,96,0,1.5)
  assert.deepEqual(paints,[[],[]])
  paints.length=0
  draw(ctx,96,0,3.6)
  assert.deepEqual(paints,[[],[[95.9,3.1]],[[101,1]],[]])
})

test('footprints deduplicate by snapshot row and preserve courtyards across cells',()=>{
  const building={row:0,id:17,rings:[
    [-1.1,0,110,0,110,25,-1.1,25],
    [97,5,106,5,106,12,97,12]
  ]}
  const distant={row:1,id:17,rings:[[400,0,400,2,402,2,402,0]]}
  const data=mapFootprints([{buildings:[building]},{buildings:[building,distant]}])
  assert.deepEqual(data,[
    8,-11,0,1100,0,1100,250,-11,250,
    -8,970,120,1060,120,1060,50,970,50,
    8,4020,0,4020,20,4000,20,4000,0
  ])
  const paths=[]
  let allocated=0
  const draw=footprintLayer(data,()=>({
    serial:++allocated,
    rings:[],
    moveTo(x,y){this.rings.push([x,y])},
    lineTo(x,y){this.rings.at(-1).push(x,y)},
    closePath(){}
  }))
  const ctx={canvas:{width:40,height:40},save(){},scale(){},translate(){},restore(){},fill(p){paths.push(p)}}
  assert.equal(allocated,0)
  draw(ctx,98,1,4)
  assert.equal(allocated,1)
  assert.equal(paths.length,1)
  assert.deepEqual(paths[0].rings,[building.rings[0],[97,12,106,12,106,5,97,5]])
  draw(ctx,0,0,4)
  assert.equal(paths[0],paths[1])
  draw(ctx,390,0,2)
  assert.equal(paths.length,3)
  assert.notEqual(paths[0],paths[2])
  assert.equal(allocated,2)
})
