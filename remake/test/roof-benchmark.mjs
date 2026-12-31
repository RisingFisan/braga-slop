// Opt-in offline audit. Run after the shared build with
// node remake/test/roof-benchmark.mjs. No files are generated.
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
import {Color,ShapeUtils,Vector2} from 'three'
import {loadWorld} from '../../tools/snapshot.mjs'
import {bakeRoof,farRoof,ridge} from '../dist/roof.js'
import {importCity} from '../compiler/import-city.mjs'

// Use the actual imported cells, including the outer scenery ring and
// current exclusions. Count a source shared across a seam only once.
function sample(){
  const {chunks,metadata,buildingCount}=importCity(),rows=new Map()
  for(const {buildings} of chunks.values()) for(const source of buildings) rows.set(source.row,source)
  assert.equal(rows.size,buildingCount)
  return {rows,blocks:Object.values(metadata.skyline).flatMap(t=>t.blocks)}
}
const {rows,blocks}=sample(),district=[]
const totals=()=>({rows:0,tagged:0,coloured:0,flatTags:0,skillions:0,pitched:0,oldHips:0,
  courts:0,triangles:0,oldTriangles:0,maxAreaError:0,maxTriangles:0})
const all=totals(),local=totals()
const {fround}=Math
function inspect(source,loops){
  let triangles=0,area=0,highest=-Infinity
  const {height,exterior}=source
  function triangle(a,b,c){
    const ux=fround(b[0])-fround(a[0]),uy=fround(b[1])-fround(a[1]),uz=fround(b[2])-fround(a[2])
    const vx=fround(c[0])-fround(a[0]),vy=fround(c[1])-fround(a[1]),vz=fround(c[2])-fround(a[2])
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    if(!Number.isFinite(nx+ny+nz)||!(nx*nx+ny*ny+nz*nz>0)) throw Error('Collapsed roof at '+source.id)
    const twice=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
    if(twice < -1e-8) throw Error('Inverted roof at '+source.id)
    area+=twice/2
    highest=Math.max(highest,a[1],b[1],c[1])
    triangles++
  }
  bakeRoof(source,loops,(color,a,b,c,d)=>{
    if(exterior?.roof&&Math.abs((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))>1e-8)
      assert.equal(color,exterior.roof,'Mapped roof colour at '+source.id)
    triangle(a,b,c)
    if(d) triangle(a,c,d)
  })
  const footprint=loops.reduce((n,r,i)=>n+(i?-1:1)*Math.abs(ShapeUtils.area(r)),0)
  const error=Math.abs(area-footprint)
  // The packed outline is quantised to decimetres. Clipping fragments
  // which collapse at Float32 precision can lose less than half a grid square.
  assert.ok(triangles&&error<.005,'Roof area at '+source.id+' differs by '+error)
  const pitched=highest>height+1e-6
  assert.equal(pitched,!!(source.roof||exterior?.shape==='skillion'),'Roof pitch at '+source.id)
  const oldHip=!!source.roof&&loops.length===1&&!!ridge(loops[0])
  const oldTriangles=oldHip?6:ShapeUtils.triangulateShape(loops[0],loops.slice(1)).length
  return stats=>{
    stats.rows++
    stats.tagged+=!!exterior?.shape
    stats.coloured+=!!exterior?.roof
    stats.flatTags+=exterior?.shape==='flat'
    stats.skillions+=exterior?.shape==='skillion'
    stats.pitched+=pitched
    stats.oldHips+=oldHip
    stats.courts+=pitched&&loops.length>1
    stats.triangles+=triangles
    stats.oldTriangles+=oldTriangles
    stats.maxAreaError=Math.max(stats.maxAreaError,error)
    stats.maxTriangles=Math.max(stats.maxTriangles,triangles)
  }
}
for(const [row,b] of loadWorld().allBuildings.entries()){
  const loops=b.rings.map(r=>Array.from({length:r.length/2},(_,i)=>new Vector2(r[i*2],r[i*2+1])))
  const count=inspect(b,loops)
  count(all)
  const source=rows.get(row)
  if(!source) continue
  assert.equal(source.id,b.id)
  assert.equal(source.height,b.height)
  assert.equal(source.roof,b.roof)
  assert.equal(source.exterior?.shape,b.exterior?.shape)
  assert.equal(source.exterior?.roof,b.exterior?.roof)
  count(local)
  district.push({source,loops})
}
assert.equal(district.length,rows.size)
let farTriangles=0
for(const block of blocks){
  let count=0
  const up=(a,b,c)=>{
    assert.ok((b[2]-a[2])*(c[0]-a[0])>(b[0]-a[0])*(c[2]-a[2]))
    count++
  }
  farRoof(block,(_,a,b,c,d)=>{up(a,b,c);if(d) up(a,c,d)})
  assert.equal(count,block[10]?6:2)
  farTriangles+=count
}

// Include position, index and linear colour writes from the standard
// building batch. Omit normals, façades, imports and GPU submission.
const color=new Color()
function run(rows,draw){
  const times=[]
  let vertices=0
  for(let pass=0;pass<9;pass++){
    const start=performance.now()
    vertices=0
    for(const row of rows){
      const positions=[],indices=[],colors=[]
      draw(row,(tint,a,b,c,d)=>{
        const n=positions.length/3
        positions.push(...a,...b,...c)
        indices.push(n,n+1,n+2)
        if(d){
          positions.push(...d)
          indices.push(n,n+2,n+3)
        }
        color.setHex(tint)
        for(let i=0;i<(d?4:3);i++) colors.push(color.r,color.g,color.b)
      })
      vertices+=positions.length/3
    }
    if(pass>=2) times.push(performance.now()-start)
  }
  const ms=times.sort((a,b)=>a-b)[3]
  return {vertices,medianMs:+ms.toFixed(2),microsecondsPerRow:+(1000*ms/rows.length).toFixed(2)}
}
const near=run(district,({source,loops},face)=>bakeRoof(source,loops,face))
const far=run(blocks,farRoof)
console.log({all,local,near,skyline:{blocks:blocks.length,triangles:farTriangles,...far}})
