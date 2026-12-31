import test from 'node:test'
import assert from 'node:assert/strict'
import {stripes} from '../dist/markings.js'
import {drape,grade,sampleGrid} from '../dist/terrain.js'
import {bounds} from '../dist/district.js'
import {furniture} from '../dist/scenery.js'
import {Walls} from '../dist/walk.js'
import {Network} from '../dist/lanes.js'
import {Car,drives} from '../dist/drive.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {compileScenery,trafficData} from '../compiler/scenery.mjs'
import {windowAt} from '../dist/cells.js'
import {CARS} from '../shared/vehicles/models.js'

const grid=sampleGrid((x,z)=>Math.sin(x*.2)+Math.sin(z*.37))
const road={kind:1,lanes:3,width:9.9,style:0,flags:1,info:0,p:[-10,15,12,15]}

test('traffic follows the outer lane of a three-lane avenue, clear of the divider',()=>{
  const {kind,width}=road
  const {lanes}=new Network([{roads:[{id:1,x:-10,z:15,u:12,v:15,width,kind,activity:road}]}])
  assert.equal(lanes.length,1)
  assert.ok(Math.abs(lanes[0].start.z-15-3.3)<1e-8)
  for(const stripe of stripes(road)) for(const [,z] of stripe)
    assert.ok(Math.abs(lanes[0].start.z-z)>1.5)
})

test('crossings interrupt dashes, survive missing centre paint and follow both sides of a seam',()=>{
  const crossing={x:0,z:15,half:4.95,length:3,dir:Math.PI/2}
  const zebra=stripes({...road,info:2},[crossing])
  assert.equal(zebra.length,11)
  assert.deepEqual(stripes({...road,info:2}),[])
  for(const stripe of stripes(road,[crossing]).slice(zebra.length))
    assert.ok(stripe.every(([x])=>Math.abs(x)>1.5))
  const seam=key=>{
    const mesh=drape(grid,zebra,bounds(key)),edge=new Set()
    for(let i=0;i<mesh.length;i+=3){
      const [x,y,z]=mesh.slice(i,i+3)
      assert.ok(Math.abs(grade(grid,x,z)-y)<1e-6)
      if(Math.abs(x)<1e-7) edge.add(z.toFixed(5))
    }
    assert.ok(edge.size>=22)
    return edge
  }
  assert.deepEqual(seam('-1,0'),seam('0,0'))
})

test('placements have a single owner and drive starts clear the actual scenery',()=>{
  const chunks=new Map(drives.flatMap(({x,z})=>windowAt(x,z)).map(key=>[key,{}]))
  const world=loadWorld()
  compileScenery(world,chunks)
  for(const start of drives){
    const tile=world.paving.cell(Math.floor(start.x/96),Math.floor(start.z/96))
    for(const q of tile.ramps){
      const dx=start.x-q.x,dz=start.z-q.z
      const along=Math.abs(dx*Math.sin(q.dir)-dz*Math.cos(q.dir))
      const side=Math.abs(dx*Math.cos(q.dir)+dz*Math.sin(q.dir))
      const {len,w}=CARS[1]
      const c=Math.abs(Math.cos(start.a-q.dir)),s=Math.abs(Math.sin(start.a-q.dir))
      assert.ok(along>((q.length??3.016)+len*c+w*s)/2||side>q.half+(w*c+len*s)/2,
        start.name+' blocks a crossing')
    }
  }
  const props=[...chunks.values()].flatMap(t=>t.props)
  // March 2024 layout on the one photographed block. Keep the original
  // geometry and the adjoining one-way approach intact.
  const avenue=world.roads[6926]
  const [x,z,u,v]=avenue.p
  const lanes=id=>new Network([{roads:[{x,z,u,v,id,kind:1,width:9.9,
    activity:trafficData(world.roads[id])}]}]).lanes.filter(l=>!l.foot)
  const [forward,reverse]=lanes(6926)
  assert.ok(avenue.flags&1)
  assert.deepEqual(forward.start,{x,z})
  assert.ok(reverse.start.z>0&&reverse.end.z>reverse.start.z)
  assert.ok(Math.abs(Math.hypot(reverse.end.x-x,reverse.end.z-z)-3.3)<1e-6)
  assert.equal(lanes(10216).length,1)
  assert.equal(props.filter(p=>p.kind==='laneBoard').length,1)
  assert.ok(chunks.get('9,2').yellow.length>0&&chunks.get('8,2').yellow.length>0)
  assert.ok(!props.some(p=>p.kind==='parked'&&p.z>=122&&p.z<=242&&
    Math.abs((p.x-x)*(v-z)-(p.z-z)*(u-x))/Math.hypot(u-x,v-z)<8))
  assert.equal(new Set(props.map(p=>[p.kind,p.x,p.z].join())).size,props.length)
  for(const kind of ['tree','lamp','classicLamp','parked','bench'])
    assert.ok(props.some(p=>p.kind===kind),kind)
  for(const [key,{props}] of chunks){
    const area=bounds(key)
    const {positions,colors,indices,lamps,glass,glassIndices,blocks}=furniture(grid,props)
    assert.ok(positions.length===colors.length&&positions.every(Number.isFinite))
    assert.ok(!positions.length||indices.length>positions.length/3)
    assert.equal(lamps.length,props.filter(p=>p.kind==='lamp'||p.kind==='classicLamp').length)
    assert.equal(glass.length,lamps.length*24*3)
    assert.equal(glassIndices.length,lamps.length*36)
    const walking=new Walls(blocks),driving=new Walls(blocks,.92)
    for(const p of props){
      assert.ok(p.x>=area.left&&p.x<area.right&&p.z>=area.top&&p.z<area.bottom)
      assert.ok(!walking.clear(p)&&!driving.clear(p))
    }
    for(const start of drives) assert.ok(Object.assign(new Car(CARS[1]),start).fits(driving))
  }
})
