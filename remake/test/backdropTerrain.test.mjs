import test from 'node:test'
import assert from 'node:assert/strict'
import {Color,Raycaster,Scene,Vector3} from 'three'
import {backdrop} from '../dist/backdrop.js'
import {cell,cellSize,windowAt} from '../dist/cells.js'
import {bounds,districtKeys,east,north,south} from '../dist/district.js'
import {boundsOverlap,lowered,openings,site} from '../dist/crossing.js'
import {grade,groundMesh,groundNormal,sampleGrid,step} from '../dist/terrain.js'

// Synthetic relief includes a narrow notch at the Montariol regression
// probe, a flat bridge site and progressively steeper banks at the origin.
const grid=sampleGrid((x,z)=>{
  if(Math.abs(x-822)<=12&&Math.abs(z+2340)<=12) return x===822&&z===-2340?-40.122:-25.743
  if(Math.abs(x-800)<200&&Math.abs(z-110)<150) return -6
  if(Math.abs(x)<200&&Math.abs(z)<200) return .4*Math.max(0,x-24)+2*Math.max(0,x-48)
  return ((x*17+z*19)%37)/64
})
const skyline=keys=>Object.fromEntries(keys.map(key=>[key,{blocks:[]}]))
function view(tiles){
  const scene=new Scene(),publish=backdrop(scene,tiles,grid)
  function move(i,j){
    const resident=new Map(windowAt(i*cellSize,j*cellSize).map(key=>[key,true]))
    publish(resident,new Set())
    return resident
  }
  const find=key=>scene.children.find(m=>m.userData.skyline===key)
  const ray=(x,z)=>new Raycaster(new Vector3(x,500,z),new Vector3(0,-1,0))
    .intersectObjects(scene.children.filter(m=>m.visible))
  return {scene,move,find,ray}
}

test('every detailed cell and its apron have the same triangles in the skyline and the worker',t=>{
  const keys=districtKeys(),pending=new Set(keys),{scene,move}=view(skyline(keys))
  let count=0
  for(const key of pending){
    const [i,j]=key.split(',').map(Number)
    const resident=move(i+2<east/cellSize?i+2:i-2,Math.max(north/cellSize,Math.min(south/cellSize-1,j)))
    for(const mesh of scene.children){
      const id=mesh.userData.skyline
      if(!id) continue
      assert.equal(mesh.visible,!resident.has(id),id)
      if(!mesh.visible||!pending.delete(id)) continue
      const area=bounds(id),{positions,indices}=groundMesh(grid,area)
      const p=mesh.geometry.attributes.position.array,index=mesh.geometry.index.array
      if(boundsOverlap(area)){
        const actual=new Float32Array(index.length*3)
        for(let k=0;k<index.length;k++) actual.set(p.subarray(index[k]*3,index[k]*3+3),k*3)
        assert.deepEqual(actual,new Float32Array(openings(grid,positions,indices)),id)
      }else{
        // The Bom Jesus packet also appends a distant sanctuary and
        // funicular. These faces must never borrow a terrain vertex.
        assert.deepEqual(p.subarray(0,positions.length),new Float32Array(positions),id)
        assert.deepEqual(index.subarray(0,indices.length),new Uint16Array(indices),id)
        for(const i of index.subarray(indices.length)) assert.ok(3*i>=positions.length&&3*i<p.length,id)
      }
      count+=(boundsOverlap(area)?index.length:indices.length)/3
    }
  }
  assert.equal(pending.size,0)
  t.diagnostic(count+' terrain triangles compared before publication')
})

test('Montariol keeps its interior grade in both directions and after eviction',()=>{
  const key='8,-25',{move,find,ray}=view(skyline([key]))
  let previous
  for(const delta of [-2,-1,0,1,2,9,2,1,0,-1,-2,-9,-2]){
    const resident=move(8+delta,-25),mesh=find(key)
    if(Math.abs(delta)>6){assert.ok(!mesh);continue}
    assert.equal(mesh.visible,!resident.has(key))
    if(!mesh.visible) continue
    for(const [x,z] of [[822,-2340],[822.3,-2338.8],[823.2,-2339.7]]){
      const [hit]=ray(x,z)
      assert.ok(Math.abs(hit.point.y-grade(grid,x,z))<.00001)
    }
    if(previous) assert.deepEqual(mesh.geometry.attributes.position.array,previous)
    previous=mesh.geometry.attributes.position.array
  }
})

test('both João XXI ramps stay open over the seams with one road and one bridge',()=>{
  const keys=districtKeys().filter(key=>boundsOverlap(bounds(key)))
  const {scene,move,find,ray}=view(skyline(keys))
  const [crossing]=scene.children
  assert.equal(crossing.visible,false)
  // The last two rays lie on the west ramp's X seam and the east ramp's Z seam.
  for(const [x,z] of [[813,102],[825,90],[753,132],[768,124.6],[823,96]]){
    const [i,j]=cell(x,z),key=i+','+j
    for(const delta of [-12,-6,-2,-1,0,1,2,6,12,6,2,1,0,-1,-2,-6,-12]){
      const resident=move(i+delta,j)
      assert.equal(crossing.visible,Math.abs(delta)<=6)
      if(!crossing.visible){assert.ok(!find(key));continue}
      assert.equal(!!find(key)?.visible,!resident.has(key))
      const hits=ray(x,z)
      assert.equal(hits.length,1,[x,z,delta].join(','))
      assert.equal(hits[0].object,crossing)
      assert.ok(Math.abs(hits[0].point.y-(grade(grid,x,z)-lowered(x,z)+.036))<.01)
    }
  }
  const {x,z}=site(.3,.2)
  move(5,1)
  const deck=ray(x,z)
  assert.equal(deck.filter(hit=>hit.object!==crossing).length,1)
  assert.ok(Math.abs(deck[0].point.y-grade(grid,x,z))<.00001)
})

test('shared normals and slope colours survive both tile boundaries and a tree in the batch',()=>{
  const city=skyline(['0,0','1,0','0,1'])
  for(const tile of Object.values(city)) tile.cover='1'.repeat(81)
  city['0,0'].cover='2'+'1'.repeat(80)
  city['1,0'].cover='2'.repeat(81)
  city['0,0'].crowns=[7200,6000,120,40,0x597c47]
  const {move,find}=view(city)
  move(3,3)
  const rgb=color=>color.toArray().map(Math.fround)
  function sample(key,x,z){
    const {left,top}=bounds(key),k=(z-top)/step*(cellSize/step+1)+(x-left)/step
    const {normal,color}=find(key).geometry.attributes
    const values=a=>[a.getX(k),a.getY(k),a.getZ(k)]
    assert.deepEqual(values(normal),groundNormal(grid,x,z).map(Math.fround))
    return values(color)
  }
  assert.deepEqual(sample('0,0',3,6),rgb(new Color(0x73935d).lerp(new Color(0x6799a0),.5)))
  assert.deepEqual(sample('0,0',12,60),rgb(new Color(0x6799a0)))
  assert.deepEqual(sample('0,0',36,60),rgb(new Color(.35,.29,.22)))
  assert.deepEqual(sample('0,0',72,60),rgb(new Color(.33,.31,.28)))
  assert.deepEqual(sample('1,0',120,60),rgb(new Color(.33,.31,.28)))
  for(let d=0;d<=cellSize;d+=step){
    assert.deepEqual(sample('0,0',cellSize,d),sample('1,0',cellSize,d))
    assert.deepEqual(sample('0,0',d,cellSize),sample('0,1',d,cellSize))
  }
  const {position,color}=find('0,0').geometry.attributes
  const crown=(cellSize/step+1)**2
  assert.equal(position.getY(crown+1),Math.fround(grade(grid,72,60)+12))
  assert.equal(position.getY(crown+12),Math.fround(grade(grid,72,60)-.6))
  assert.ok(color.getY(crown)>color.getX(crown))
})

test('the outer scenery samples slopes across the edge even after its neighbour retires',()=>{
  const j=north/cellSize-2,west='0,'+j,east='1,'+j
  const city=skyline([west,east])
  for(const key of [west,east]){
    const {left}=bounds(key)
    city[key].ground=Array.from({length:81},(_,k)=>3*Math.max(0,left+12*(k%9)-cellSize))
    city[key].cover='2'.repeat(81)
  }
  const {move,find}=view(city)
  function edge(key){
    const {position,normal,color}=find(key).geometry.attributes
    const points=[]
    for(let i=0;i<position.count;i++) if(position.getX(i)===cellSize)
      points.push([position.getZ(i),normal.getX(i),normal.getY(i),color.getX(i),color.getY(i)])
    return points
  }
  move(0,j+2)
  const common=edge(west)
  assert.deepEqual(common,edge(east))
  assert.equal(common.length,9)
  assert.ok(common[4][1]<-.8&&common[4][3]>common[4][4])
  move(12,j+2)
  move(-6,j+2)
  assert.ok(!find(east))
  assert.deepEqual(common,edge(west))
  move(0,j+2)
  assert.deepEqual(common,edge(east))
})
