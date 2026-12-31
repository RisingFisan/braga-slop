import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {districtKeys} from '../dist/district.js'
import {grade,sampleGrid} from '../dist/terrain.js'
import {world as city} from '../dist/world.js'
import {compileRailway,railShed,railway} from '../sites/railway.mjs'

test('Braga tracks keep platform grade, seam continuity and clear road edges on reimport',()=>{
  const world=loadWorld(),before=sampleGrid((x,z)=>world.height(x,z))
  const shed=world.allBuildings.filter(railShed)
  assert.equal(shed.length,15)
  assert.ok(shed.every(b=>b.id===0&&!railShed({...b,id:1})))
  const build=()=>{
    const chunks=new Map(districtKeys().map(key=>[key,{}])),grid=before.slice()
    compileRailway(world,chunks,grid)
    return {grid,tracks:[...chunks.values()].flatMap(t=>t.railway??[])}
  }
  const result=build(),{grid}=result
  const tracks=result.tracks.filter(t=>t[3]<=city.station.railEnd)
  world.roads.reverse()
  assert.deepEqual(build(),result)
  const ends=tracks.filter(t=>t[3]===city.station.railEnd)
  assert.equal(ends.length,6)
  assert.equal(tracks.filter(t=>t[5]===0).length,6)
  for(const [x,z,u,v,h,s,first,last] of tracks){
    if(s){
      const previous=tracks.filter(p=>Math.hypot(p[2]-x,p[3]-z)<1e-6)
      assert.equal(previous.length,1)
      assert.equal(previous[0][7],first)
    }
    assert.ok(Number.isFinite(last))
    for(let i=0;i<=24;i++) for(const d of [-1.64,0,1.64]){
      const f=i/24,a=first+(last-first)*f
      const floor=grade(grid,x+(u-x)*f+d*Math.cos(a),z+(v-z)*f-d*Math.sin(a))
      assert.ok(Math.abs(floor-h)<.002)
    }
  }
  for(const {kind,p,width,index} of world.roads){
    if(kind>9) continue
    for(let i=2;i<p.length;i+=2){
      const [x,z,u,v]=p.slice(i-2,i+2),length=Math.hypot(u-x,v-z)
      if(!length||Math.min(x,u)>-710||Math.max(x,u)<-930||Math.min(z,v)>430||Math.max(z,v)<100) continue
      for(let j=0;j<=Math.ceil(length);j++) for(const side of [-.5,0,.5]){
        const f=j/Math.ceil(length),k=side*width/length
        const a=x+(u-x)*f+(v-z)*k,b=z+(v-z)*f-(u-x)*k
        assert.equal(grade(grid,a,b),grade(before,a,b),'Changed street '+index)
      }
    }
  }
  const mesh=railway(tracks)
  assert.ok(mesh.positions.length===mesh.colors.length&&mesh.positions.every(Number.isFinite))
  assert.ok(mesh.indices.length>0&&mesh.indices.every(i=>i>=0&&i*3<mesh.positions.length))
  assert.deepEqual(mesh.blocks,[])
  const [x,z]=city.station.trackRuns[0][0]
  world.roads=world.roads.filter(r=>r.p[0]!==x||r.p[1]!==z)
  assert.throws(build,/Check station track/)
})
