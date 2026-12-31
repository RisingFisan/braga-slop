import test from 'node:test'
import assert from 'node:assert/strict'
import {sidewalkPlan,cycleLinks} from '../compiler/sidewalk-plan.mjs'
import {kerbUV,sidewalkHeight,sidewalkMesh} from '../dist/sidewalk.js'
import {pointInRing} from '../../src/core/math.js'
import {sampleGrid,grade,roadOutlines} from '../dist/terrain.js'
import {mapLandcover} from '../compiler/map-footprints.mjs'
import {Network} from '../dist/lanes.js'

const grid=sampleGrid((x,z)=>x*.01+z*.02)
const rect=(x,z,u,v)=>[x,z,u,z,u,v,x,v]
const cycle={x:88,z:7,u:104,v:7,width:2,kind:7,id:1,activity:{flags:0,info:0}}
const road={x:88,z:2,u:104,v:2,width:4,kind:2,id:2}
const ramp={x:96,z:2,half:2,dir:Math.PI/2,road}
const bake=(key,x,u)=>sidewalkMesh(grid,key,sidewalkPlan({
  buildings:[{rings:[rect(89,9,91,11)]}],roads:[road,cycle],
  ground:[[13,[rect(x,2,u,12)]],[15,[rect(x,6,u,8)]],[21,[rect(x,4,u,4.2)]]]
},[ramp]))
test('kerb grain follows the top edge and drops to the actual ground at both ends of each ramp',()=>{
  const joins=new Map()
  let lowered=0,full=0
  for(const [key,x,u] of [['0,0',88,96],['1,0',96,104]]){
    const walls=new Float32Array(bake(key,x,u)[3]),uv=kerbUV(walls)
    assert.ok(uv.length&&uv.every(Number.isFinite))
    for(let i=0,k=0;i<walls.length;i+=18,k+=12){
      const [x,y,z,a,h,b]=walls.subarray(i,i+6)
      const dx=a-x,dz=b-z,d=Math.hypot(dx,dz)
      if(d<1e-5) continue
      assert.ok(Math.abs(uv[k+2]-uv[k]-d)<2e-5)
      assert.equal(uv[k+1],0)
      assert.equal(uv[k+3],0)
      assert.deepEqual(uv.slice(k+4,k+6),uv.slice(k+8,k+10))
      assert.deepEqual(uv.slice(k,k+2),uv.slice(k+6,k+8))
      for(const [X,Y,Z,t,r] of [[x,y,z,uv[k],uv[k+11]],[a,h,b,uv[k+2],uv[k+5]]]){
        assert.ok(Math.abs(Y-grade(grid,X,Z)-r)<1e-5)
        if(r<.06) lowered++
        if(r>.15) full++
        if(X===96&&dz===0){
          const point=[Z,Math.sign(dx)].join(',')
          const values=joins.get(point)??[]
          values.push(t)
          joins.set(point,values)
        }
      }
    }
  }
  assert.ok(lowered&&full&&joins.size)
  for(const values of joins.values()) assert.ok(values.length>=2&&Math.max(...values)-Math.min(...values)<1e-5)
})
test('cycle track and paving meet flush on both sides of a streaming seam and reload',()=>{
  const a=bake('0,0',88,96),b=bake('1,0',96,104)
  assert.deepEqual(a,bake('0,0',88,96))
  for(const z of [4.1,5,6,7,8,11]){
    assert.ok(Math.abs(sidewalkHeight(a,96,z)-sidewalkHeight(b,96,z))<1e-5)
  }
  assert.equal(sidewalkHeight(a,90,10),undefined)
  assert.equal(sidewalkHeight(a,90,3),undefined)
  assert.equal(sidewalkHeight([a[0]],92,7),undefined)
  assert.ok(sidewalkHeight([a[2]],92,7)>grade(grid,92,7))
  assert.ok(Math.abs(sidewalkHeight(a,96,4.1)-grade(grid,96,4.1)-.042)<.002)
  assert.ok(Math.abs(sidewalkHeight(a,90,4.1)-grade(grid,90,4.1)-.156)<.002)
  for(const z of [6,8]) assert.ok(Math.abs(sidewalkHeight([a[0]],92,z)-sidewalkHeight([a[2]],92,z))<1e-6)
})
test('one cycle link across two cells is drawn once and creates no car or pedestrian lane',()=>{
  const tiles=new Map(['0,0','1,0'].map(k=>[k,{roads:[cycle],props:[]}]))
  cycleLinks(tiles)
  assert.deepEqual(mapLandcover({areas:{query:()=>[]}},tiles).cycleTracks,[88,7,104,7,2])
  assert.equal(new Network(tiles.values()).lanes.length,0)
})
test('parallel cycle links clear the outer traffic lane and keep their crossing connected',()=>{
  const wide={...road,width:13}
  const crossing={...cycle,x:96,z:2,u:96,v:7}
  const parallel={...cycle,u:96}
  const tiles=new Map(['0,0','1,0'].map(k=>[k,{roads:[wide,parallel,crossing]}]))
  cycleLinks(tiles)
  const [track,join]=tiles.get('0,0').cycles
  assert.ok(track.z-track.width/2>wide.z+wide.width/2)
  assert.equal(track.v,join.v)
  assert.equal(join.z,wide.z)
  assert.equal(tiles.get('1,0').cycles[0],track)
  assert.equal(parallel.z,7)
})
test('Campo das Hortas forecourt joins paths but respects the kiosk and planted beds',()=>{
  const plan=sidewalkPlan({ground:[[19,[rect(-414,-11,-398,-7)]],[13,[rect(-406,-14,-405,-8)]],[3,[rect(-415,-7,-413,-5)]]],
    buildings:[{id:552449978,rings:[rect(-409,-6,-406,-3)]}]},[])
  const mesh=sidewalkMesh(grid,'-5,-1',plan)
  for(const x of [-410,-405,-400]) assert.ok(Number.isFinite(sidewalkHeight(mesh,x,-8)))
  for(const x of [-414,-408]) assert.equal(sidewalkHeight(mesh,x,-5.5),undefined)
})

import {moveRide,trackAt} from '../dist/movement.js'
import {Walls} from '../dist/walk.js'
test('player bicycles and scooters retain speed when leaving a cycle track',()=>{
  const tracks=[0,5,20,5,2],walls=new Walls([])
  for(const [kind,speed] of [['bicycle',9],['scooter',6.94]]){
    const p={x:1,z:5.9}
    const ride={kind,front:.54,rear:.53,dynamics:()=>({a:Math.PI,slide:0,speed})}
    const step=()=>moveRide(ride,p,Math.PI,.05,{},true,walls,()=>true)
    assert.ok(trackAt(tracks,p))
    assert.equal(step().speed,speed)
    assert.ok(!trackAt(tracks,p))
    assert.equal(step().speed,speed)
    assert.ok(Math.abs(p.z-5.9-speed*.1)<1e-8)
  }
})
test('riding respects track width, obstacles and coverage',()=>{
  const tracks=[0,5,20,5,2],clear=new Walls([])
  const ride={kind:'bicycle',front:.54,rear:.53,dynamics:()=>({a:Math.PI/2,slide:0,speed:8})}
  const move=(p,covered=true,walls=clear,allow=()=>true)=>moveRide(ride,p,Math.PI/2,.5,{},covered,walls,allow)
  assert.ok(trackAt(tracks,{x:1,z:6}))
  assert.equal(move({x:1,z:6.1}).speed,8)
  assert.equal(move({x:1,z:5}).speed,8)
  const p={x:1,z:5}
  assert.equal(move(p,false).speed,0)
  assert.equal(move(p,true,clear,()=>false).speed,0)
  assert.equal(p.x,1)
  assert.equal(move(p,true,new Walls([{rings:[rect(3,4,3.2,6)]}])).speed,0)
  assert.ok(p.x>1&&p.x<2.46)
})
import {importCity} from './compiled-city.mjs'
import {bounds} from '../dist/district.js'
import {level} from '../dist/sidewalk.js'

test('all imported sidewalks, kerbs and cycle tracks share a continuous ramp surface',()=>{
  const {chunks,metadata:{grid}}=importCity()
  const border=new Map()
  let edges=0
  for(const [key,{sidewalk,roads,cycles}] of chunks){
    if(!sidewalk) continue
    const {left,right,top,bottom}=bounds(key)
    const heights=new Map()
    function node(x,z){
      const id=x*100000+z
      if(!heights.has(id)) heights.set(id,level(x,z,sidewalk.ramps))
      return heights.get(id)
    }
    function seam(x,z){
      const id=x+','+z
      if(border.has(id)) assert.ok(Math.abs(node(x,z)-border.get(id))<1e-6,'ramp seam '+id+' in '+key)
      border.set(id,node(x,z))
    }
    for(let x=left;x<=right;x+=.5){seam(x,top);seam(x,bottom)}
    for(let z=top;z<=bottom;z+=.5){seam(left,z);seam(right,z)}
    // Check every edge midpoint, including long diagonals opposite several
    // short edges. Matching only endpoints missed the Campo das Hortas split.
    const layers=sidewalkMesh(grid,key,sidewalk)
    if(cycles.length){
      const track=layers[2]
      for(const r of roads){
        if(r.kind>=6) continue
        const dx=r.u-r.x,dz=r.v-r.z,len=dx*dx+dz*dz
        if(!len) continue
        // Roundabout asphalt follows the rendered loop, including the
        // area outside the old chord. Check both halves of every section.
        const curve=r.curve&&roadOutlines([r],-.002).map(p=>p.flat())
        for(let i=0;i<track.length;i+=3){
          const x=track[i],z=track[i+2],t=((x-r.x)*dx+(z-r.z)*dz)/len
          if(curve?!curve.some(poly=>pointInRing(x,z,poly)):
            t<0||t>1||Math.hypot(x-r.x-t*dx,z-r.z-t*dz)>=r.width/2-.002) continue
          if(Math.abs(track[i+1]-grade(grid,x,z)-.042)>.0001)
            assert.fail('raised cycle crossing in '+key+' at '+[x,z])
        }
      }
    }
    for(const p of layers.slice(0,3)){
      for(let i=0;i<p.length;i+=3){
        const j=i%9===6?i-6:i+3
        const x=(p[i]+p[j])/2,z=(p[i+2]+p[j+2])/2
        const u=Math.floor(x*2)/2,v=Math.floor(z*2)/2,a=2*(x-u),b=2*(z-v)
        const height=grade(grid,x,z)+node(u,v)*(1-Math.max(a,b))+node(u+.5,v+.5)*Math.min(a,b)
          +Math.abs(a-b)*(a>b?node(u+.5,v):node(u,v+.5))
        const error=Math.abs((p[i+1]+p[j+1])/2-height)
        if(!(error<1e-6)) assert.fail('split in '+key+' at '+[x,z]+', error '+error)
        edges++
      }
    }
  }
  assert.ok(edges>0)
})
test('rounding a junction never cuts a wedge away from a kerb or cycle track',()=>{
  const roads=[{...road,x:0,z:8,u:24,v:8},{...road,x:8,z:0,u:8,v:24}]
  for(const type of [21,15]){
    const ground=[[13,[rect(8,8,20,20)]],[type,[rect(10,6,10.2,20)]]]
    const layers=sidewalkMesh(grid,'0,0',sidewalkPlan({ground,roads},[]))
    for(const z of [10.01,10.1,10.25,10.5,11]){
      for(const x of [10.15,10.2,10.21,10.3]){
        assert.ok(Number.isFinite(sidewalkHeight(layers,x,z)),type+' gap at '+[x,z])
      }
    }
  }
})

import {cycleCrossings,clearOfCycles} from '../compiler/sidewalk-plan.mjs'
import {stripes} from '../dist/markings.js'

test('realigned track crosses the kerb on a continuous deck even without a mapped ramp',()=>{
  const street={...road,x:96,z:2,u:96,v:30,width:8}
  const link={...cycle,x:86,z:10,u:106,v:14}
  const tiles=new Map()
  for(const key of ['0,0','1,0']){
    const tile={ground:[[13,[rect(80,1,112,30)]]],roads:[street],cycles:[link]}
    tile.sidewalk=sidewalkPlan(tile,[],key)
    tiles.set(key,tile)
  }
  cycleCrossings(tiles)
  for(const [key,tile] of tiles){
    const deck=sidewalkMesh(grid,key,tile.sidewalk)[2]
    for(const x of key==='0,0'?[92,92.1,94,96]:[96,98,99.9,100]){
      for(const offset of [-.9,0,.9]){
        const z=12+(x-96)*.2+offset
        assert.ok(Math.abs(sidewalkHeight([deck],x,z)-grade(grid,x,z)-.042)<1e-5)
      }
    }
    const x=key==='0,0'?87:105
    const z=12+(x-96)*.2
    assert.ok(sidewalkHeight([deck],x,z)-grade(grid,x,z)>.15)
  }
})
test('cycle crossings interrupt lane dashes while zebra markings remain visible',()=>{
  const street={p:[0,0,0,40],width:8,kind:2,flags:0,info:0,style:0,lanes:2}
  const tracks=[{x:-8,z:9,u:8,v:9,width:2}]
  const zebra=[{x:0,z:24,dir:0,half:4,length:3}]
  const allow=d=>clearOfCycles(d,tracks)
  const paint=stripes(street,zebra,allow)
  const bars=stripes({...street,lanes:1},zebra)
  assert.deepEqual(paint.slice(0,bars.length),bars)
  assert.ok(paint.length>bars.length&&paint.length<stripes(street,zebra).length)
  assert.ok(paint.slice(bars.length).every(allow))
})
