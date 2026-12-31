import {readFileSync} from 'node:fs'
import {bounds,inside} from '../dist/district.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {roundaboutProfiles} from '../compiler/roundaboutProfiles.mjs'
import {roadLayer,roadMesh,roadOutlines,sampleGrid} from '../dist/terrain.js'

const {roads}=loadWorld()
const profiles=roundaboutProfiles(roads)
const rings=roads.filter(r=>r.flags&8)
function segments(road){
  const result=[]
  for(let i=2;i<road.p.length;i+=2){
    const [x,z,u,v]=road.p.slice(i-2,i+2)
    result.push({x,z,u,v,width:road.width,id:road.index,kind:road.kind,curve:profiles.get(road.index).get(i)})
  }
  return result
}

test('all snapshot roundabouts have continuous asphalt across source way boundaries',()=>{
  const strips=rings.flatMap(segments)
  const starts=new Map(strips.map(r=>[[r.x,r.z].join(),r.curve[0]]))
  assert.equal(profiles.size,rings.length)
  for(const r of strips){
    assert.deepEqual(r.curve.at(-1),starts.get([r.u,r.v].join()))
    const [x,z,,,half]=r.curve[0]
    assert.ok(Math.hypot(x-r.x,z-r.z)<half*.65,String(r.id))
    for(const row of r.curve) assert.ok(row.every(Number.isFinite))
    // A turn tighter than the inner offset folds the asphalt back on itself.
    if(inside(x,z)) for(let j=1;j<r.curve.length;j++){
      const [a,b,u,v,w]=r.curve[j-1],[c,d,h,k]=r.curve[j]
      assert.ok(w*Math.hypot(u-h,v-k)<Math.hypot(a-c,b-d),String(r.id))
    }
    for(const extra of [0,.24]){
      const faces=roadOutlines([r],extra)
      assert.ok(faces.length>=2)
      for(const [a,b,c] of faces)
        assert.ok((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]))
    }
  }
})

test('Minho asphalt meets the island and has no chord or end-cap intrusions',()=>{
  const strips=[2630,7036,13533,13532,13529,7028].flatMap(i=>segments(roads[i]))
  const grid=sampleGrid(()=>0)
  const {positions,ends}=roadLayer(grid,strips)
  assert.deepEqual(positions,roadMesh(grid,strips))
  assert.equal(ends.length,strips.length)
  for(const extra of [0,.24]){
    const mesh=roadMesh(grid,strips,extra)
    let area=0
    for(let i=0;i<mesh.length;i+=9){
      const [x,,z,u,,v,s,,t]=mesh.slice(i,i+9)
      area+=((v-z)*(s-x)-(u-x)*(t-z))/2
      const radius=Math.hypot(x-1947,z-906.8)
      assert.ok(radius>=9.3-extra-.005&&radius<=17.3+extra+.001)
    }
    const expected=Math.PI*13.3*4*(4+extra)
    assert.ok(Math.abs(area/expected-1)<.001)
  }
})

test('compiled circular asphalt matches across the northern cell seam after reload',
  {skip:!process.env.BRAGA_TEST_IMPORT},()=>{
    const grid=sampleGrid(()=>0)
    function seam(key,extra){
      const tile=JSON.parse(readFileSync(process.env.BRAGA_TEST_IMPORT+'/'+key+'.json'))
      const ring=tile.roads.filter(r=>[74,6999,7004,7005,15711].includes(r.id))
      assert.ok(ring.length&&ring.every(r=>r.curve))
      const mesh=roadMesh(grid,ring,extra,bounds(key))
      const xs=new Set()
      for(let i=0;i<mesh.length;i+=3)
        if(Math.abs(mesh[i+2]+1056)<1e-7) xs.add(mesh[i].toFixed(6))
      assert.ok(xs.size>=4)
      return [...xs].sort()
    }
    for(const extra of [0,.24]){
      const first=seam('12,-11',extra)
      assert.deepEqual(seam('12,-12',extra),first)
      assert.deepEqual(seam('12,-11',extra),first)
    }
  })
