import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {raceway} from '../../src/jobs/circuit.js'
import {frame} from '../../src/core/math.js'
import {PRADO} from '../../src/world/sites/prado.js'
import {cell} from '../dist/cells.js'
import {grade,columns,north,west,step,computeNormals} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import {cavado,cavadoFloor} from '../sites/cavado.mjs'
import manifest from '../world/manifest.json' with {type:'json'}
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'
import {edgeSamples,footingRange} from './landmark-elevation.mjs'

const world=loadWorld(),sites=manifest.cavado
const site=part=>sites.find(s=>s.part===part)
const draw=(s,floor)=>cavado(s,world.byId.get(s.building),floor)
const xy=s=>frame(s.x,s.z,s.angle)
const snapshot=(x,z)=>world.height(x,z)
const slope=(x,z)=>.027*x-.034*z

// These sites are outside the central MDT. Sample only the 3m fallback
// grid around each owner, retaining the grid diagonal and mm rounding.
function localGrid(s){
  const grid=[],x0=step*Math.floor((s.x-120)/step),z0=step*Math.floor((s.z-120)/step)
  for(let i=0;i<83;i++) for(let j=0;j<83;j++)
    grid[i+j*columns]=Math.round(1000*snapshot(x0+i*step,z0+j*step))/1000
  return (x,z)=>grade(grid,x-x0+west,z-z0+north)
}
function through(walls,[x,z],[u,v]){
  for(const [a,b,c,d] of [[x,z,u,v],[u,v,x,z]]){
    assert.ok(walls.clear({x:a,z:b}))
    const stop=walls.move({x:a,z:b},c-a,d-b,false)
    assert.ok(Math.hypot(stop.x-c,stop.z-d)<.001,'Blocked from '+[a,b]+' to '+[c,d])
  }
}

test('Cávado hosts, freestanding meshes and their complete walks fit the owner neighbourhood',()=>{
  assert.deepEqual(sites.filter(s=>s.building).map(s=>s.building).sort((a,b)=>a-b),
    [14291979,507427836,507427837,825158013,825158014])
  for(const s of sites){
    assert.equal(s.inferred,true)
    const m=draw(s,snapshot),{positions:p,colors,indices,masonry}=m
    assert.ok(p.length===colors.length&&p.every(Number.isFinite)&&colors.every(Number.isFinite))
    assert.ok(masonry instanceof Uint8Array&&masonry.length===p.length/3&&masonry.some(Boolean))
    assert.ok(indices.length&&indices.length%3===0&&masonry.length<65536)
    assert.ok(indices.every(i=>Number.isSafeInteger(i)&&i>=0&&i<masonry.length))
    const [a,b]=cell(s.x,s.z)
    for(let i=0;i<p.length;i+=3){
      const [x,z]=cell(p[i],p[i+2])
      assert.ok(Math.abs(a-x)<=1&&Math.abs(b-z)<=1,s.part+' crosses streaming window')
    }
    const positions=Float32Array.from(p),normals=computeNormals(positions,indices)
    const scale=landmarkUVScale({...m,positions,normals},tag=>!!tag)
    assert.ok(scale.edges&&scale.maxRepeatsPerMetre<1.01,s.part+' '+JSON.stringify(scale))
    if(!s.building) continue
    const source=world.byId.get(s.building)
    assert.deepEqual(m.blocks,[{rings:source.rings}])
    for(const tag of [Finish.glass,Finish.metal,Finish.plaster]) assert.ok(masonry.includes(tag))
    for(const floor of [localGrid(s),slope]){
      const {positions:p,masonry:tags}=draw(s,floor)
      let low=Infinity,top=-Infinity
      for(let i=0;i<tags.length;i++) if(tags[i]===Finish.plaster){
        low=Math.min(low,p[3*i+1])
        top=Math.max(top,p[3*i+1])
      }
      const fit=footingRange(source.rings[0],(x,z)=>({y:floor(x,z)}),low,top)
      assert.ok(fit.gap<=0&&fit.reveal>=6,JSON.stringify(fit))
    }
  }
})

test('Ponte do Prado supports both footways and the carriageway over all nine arches',()=>{
  const s=site('bridge'),at=xy(s)
  assert.deepEqual(at(-PRADO.end,0),world.roads.find(o=>o.meta?.[0]===77740845).p.slice(0,2))
  for(const floor of [localGrid(s),slope]){
    const mesh=draw(s,floor),ray=landmarkRay(mesh,s,0),walls=new Walls(mesh.blocks)
    const base=floor(s.x,s.z)
    for(const v of [-3.84,0,3.84]){
      through(walls,at(-103,v),at(103,v))
      let previous
      for(const [x,z] of edgeSamples(at(-103,v),at(103,v),.23)){
        const height=cavadoFloor(s,x,z,floor)??floor(x,z)
        assert.ok(height>=floor(x,z)-.0001)
        if(previous!==undefined) assert.ok(Math.abs(height-previous)<.19)
        previous=height
      }
      for(let i=-20;i<=20;i++){
        const u=i*5.09,hit=ray.hit(u,base+15,v,0,-1,0)
        assert.equal(hit?.finish,v===0?Finish.calcada:Finish.slabs)
        assert.ok(Math.abs(hit.y-cavadoFloor(s,...at(u,v),floor))<.001)
      }
    }
    for(const v of [-4.53,4.53]){
      const [x,z]=at(0,v)
      assert.ok(!walls.clear({x,z}))
    }
    assert.equal(ray(0,base+9.27,0,0,0,1),Finish.metal)
    if(floor!==slope){
      let u=-86.15
      for(const span of [14.4,17.4,19.5,23,23.9,22.4,19.6,17.7,14.4]){
        const mid=u+span/2
        assert.equal(ray(mid,base+1,0,0,1,0),Finish.ashlar)
        assert.equal(ray(mid,base+1,9),undefined)
        u+=span
      }
    }
    const fresh=draw(s,floor)
    assert.deepEqual(fresh.blocks,mesh.blocks)
    assert.deepEqual(fresh.positions,mesh.positions)
  }
})

test('Merelim planks follow the bank through the parking access and sit above sand',()=>{
  const s=site('shore'),at=xy(s)
  for(const floor of [localGrid(s),slope]){
    const mesh=draw(s,floor),walls=new Walls(mesh.blocks),ray=landmarkRay(mesh,s,0)
    through(walls,at(-33,2.77),at(45,2.77))
    for(const v of [2.01,2.92,3.29]) for(let i=0;i<40;i++){
      const u=-31.7+1.9*i,[x,z]=at(u,v),y=cavadoFloor(s,x,z,floor)
      const hit=ray.hit(u,y+.45,v,0,-1,0)
      assert.equal(hit?.finish,Finish.board)
      assert.ok(y>floor(x,z)&&y-floor(x,z)<.16&&Math.abs(hit.y-y)<.001)
    }
    assert.equal(ray(-21,floor(...at(-21,7))+1,7,0,-1,0),Finish.sand)
    // The source parasol used a double-sided material. The outdoor
    // renderer culls back faces, so check both sides between the ribs.
    const base=floor(...at(-30,7.44))
    const upper=ray.hit(-29.35,base+4,7.7,0,-1,0)
    const lower=ray.hit(-29.35,base+1.6,7.7,0,1,0)
    assert.ok(upper.y>base+2.6&&Math.abs(upper.y-lower.y)<.001)
    for(const id of [2896,14539,16304,16305,16306,16307,16308]){
      const {p}=world.roads[id]
      for(let i=2;i<p.length;i+=2) through(walls,p.slice(i-2,i),p.slice(i,i+2))
    }
    const [x,z]=at(-28,4)
    assert.ok(!walls.clear({x,z}))
  }
})

test('Both faces of the starting lights have steel hangers spanning the gap to the gantry',()=>{
  const s=site('start'),at=xy(s)
  for(const floor of [localGrid(s),slope]){
    const base=Math.max(floor(...at(-8,0)),floor(...at(8,0)))
    const ray=landmarkRay(draw(s,floor),s,base)
    for(const side of [-1,1]) for(const x of [-1.186,1.186]){
      for(const h of [5.783,5.825,5.867]){
        const hit=ray.hit(x,h,side,0,0,-side)
        assert.equal(hit?.finish,Finish.metal)
        assert.ok(Math.abs(hit.z-side*.21)<.001)
      }
    }
  }
})

test('Airfield runway and the complete circuit stay clear of planes, pits and starting lights',()=>{
  const all=sites.filter(s=>s.id==='air'||s.id==='circuit')
  const walls=new Walls(all.flatMap(s=>draw(s,snapshot).blocks))
  const track=raceway(world),strips=all.filter(s=>s.part==='kerbs')
  const points=track.points.map(({x,z})=>[x,z])
  for(let i=1;i<points.length;i++) through(walls,points[i-1],points[i])
  for(let i=0;i<strips.length;i++){
    const path=strips[i].path
    assert.deepEqual(path.slice(-6),strips[(i+1)%strips.length].path.slice(0,6))
    for(let j=0;j<path.length;j+=2) assert.ok(points.some(([x,z])=>x===path[j]&&z===path[j+1]))
  }
  const runway=world.roads.find(o=>o.kind===12&&o.width===24)
  through(walls,runway.p.slice(0,2),runway.p.slice(-2))
  const start=site('start'),tower=site('tower'),apron=site('apron')
  const light=landmarkRay(draw(start,snapshot),start,snapshot(start.x,start.z))
  assert.equal(light(0,6.83,6),Finish.metal)
  assert.equal(light(.12,1,.28,0,-1,0),Finish.carved)
  const windows=landmarkRay(draw(tower,snapshot),tower,snapshot(tower.x,tower.z))
  assert.equal(windows(.4,10,20),Finish.glass)
  assert.equal(windows(.4,18,0,0,-1,0),Finish.metal)
  const wing=landmarkRay(draw(apron,snapshot),apron,snapshot(-1546,-4100))
  assert.equal(wing(-14,4,12,0,-1,0),Finish.metal)
  assert.ok(!walls.clear({x:-1546,z:-4100}))
})
