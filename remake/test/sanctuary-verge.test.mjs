import test from 'node:test'
import assert from 'node:assert/strict'
import {dSegment2,inside} from '../shared/core/math.js'
import {hillPoint,localHill} from '../shared/world/sites/hills.js'
import {railXY} from '../shared/world/sites/incline.js'
import {boarding,stationFloor} from '../sites/elevador.mjs'
import {cell,cellSize,windowAt} from '../dist/cells.js'
import {importCity} from './compiled-city.mjs'
import {elevationProbe} from './landmark-elevation.mjs'

const {chunks,metadata:{grid,landcover,skyline}}=importCity()
const support=elevationProbe(grid,chunks),sample=(u,v)=>ground(...hillPoint(u,v))
function ground(x,z){
  const tile=chunks.get(cell(x,z).join(','))
  const kind=tile.ground.filter(([,rings])=>inside(x,z,rings)).at(-1)?.[0]
  const roads=tile.roads.filter(r=>dSegment2(x,z,r.x,r.z,r.u,r.v)<(r.width/2)**2)
  return {kind,roads,paving:support(x,z).paving}
}

test('Bom Jesus woodland meets both stair walls and continues around the lower square',()=>{
  for(const s of [-1,1]){
    for(let v=0;v<=70;v++) for(const u of [10,12,16]){
      const {kind,roads,paving}=sample(s*u,v)
      assert.equal(kind,2,'Bare ground at '+[s*u,v])
      assert.equal(roads.length,0)
      assert.equal(paving,undefined)
    }
    for(const [u,v] of [[4,-16],[4,-42],[7,-50],[18,-55],[13,-60],[4,-73]])
      assert.equal(sample(s*u,v).kind,2,'Old apron at '+[s*u,v])
  }
  // Both streaming owners meet at the side of the upper approach.
  const [x,z]=hillPoint(5,-19),seam=Math.round(x/cellSize)*cellSize
  for(const d of [-.01,.01]){
    const p=localHill(seam+d,z)
    assert.equal(sample(p.u,p.v).kind,2)
  }
})

test('the viaduct carries the stairs above continuous asphalt, with no second footpath',()=>{
  for(let u=-8;u<=8;u+=.25){
    const v=-27.1-.51*u,{kind,roads,paving}=sample(u,v)
    assert.equal(kind,10)
    assert.ok(roads.some(r=>r.kind<6))
    assert.equal(paving,undefined)
    if(Math.abs(u)<5) for(const offset of [-4.8,4.8]) assert.equal(sample(u,v+offset).kind,2)
  }
  for(const [u,v] of [[5,-63],[1,-54],[1,-38],[1,-27],[-7,-6],[0,17],[1,45],[-7,88],[0,105]]){
    const {roads,paving}=sample(u,v)
    assert.ok(roads.every(r=>r.kind<6),'Draped footpath at '+[u,v])
    assert.equal(paving,undefined)
  }
  // The actual approach from the city meets the edge of the patterned plaza.
  const path=sample(10.2,-63.85).paving
  assert.ok(Math.abs(path-support(...hillPoint(9.7,-63.65)).outdoor)<.04)
  assert.ok(sample(13,-64.8).roads.some(r=>r.kind===9))
})

test('funicular ballast stops at the abutments and the road crosses the wooded cutting',()=>{
  for(let u=9;u<242;u++) for(const v of [-5,-3.9,0,3.9,5]){
    const {kind,roads}=ground(...railXY(u,v))
    if(kind===10) continue
    const ballast=(u<155.05||u>188.3)&&Math.abs(v)<4.09
    assert.equal(kind,ballast?12:2,'Unexpected rail verge at '+[u,v])
    assert.ok(roads.every(r=>r.kind<6))
  }
  const crossing=ground(...railXY(171,0))
  assert.equal(crossing.kind,10)
  assert.ok(crossing.roads.some(r=>r.kind<6))
})

test('the station paths stop on the aprons and leave both summit landings usable',()=>{
  for(const p of [...boarding,railXY(-9,5),railXY(251.4,-3.96),railXY(253,0)]){
    const {roads,kind,paving}=ground(...p)
    assert.ok(Number.isFinite(stationFloor(...p)))
    assert.equal(kind,0)
    assert.equal(paving,undefined)
    assert.ok(roads.every(r=>r.kind<6))
  }
  const approach=ground(...railXY(-9.16,7))
  assert.equal(approach.kind,12)
  assert.ok(approach.roads.some(r=>r.kind===8))
  // The modelled stone walk now covers both landings at the summit.
  for(const [u,v] of [[251.5,-4.8],[255,-4.8],[259,-6.4]]){
    const {paving,outdoor}=support(...railXY(u,v))
    assert.ok(Number.isFinite(outdoor))
    assert.equal(paving,undefined)
  }
  for(const [u,v] of [[255.8,-4.8],[256.5,-6.6],[258,-6.6]]){
    const {roads,paving}=ground(...railXY(u,v))
    assert.equal(paving,undefined)
    assert.equal(roads.length,0)
  }
})

test('the woodland and plaza opening agree on the map and distant terrain',()=>{
  const {green}=landcover
  const verge=hillPoint(-11,30).map(v=>v*10),square=hillPoint(0,-59.72).map(v=>v*10)
  const lawn=railXY(254.5,0).map(v=>v*10),stations=[boarding[0],railXY(253,0)].map(p=>p.map(v=>v*10))
  let mapped=false,planted=false
  for(let i=0;i<green.length;){
    const rings=[]
    do {
      const n=Math.abs(green[i++])
      rings.push(green.slice(i,i+n))
      i+=n
    } while(green[i]<0)
    if(inside(...verge,rings)) mapped=true
    if(inside(...lawn,rings)) planted=true
    assert.ok(!inside(...square,rings))
    for(const p of stations) assert.ok(!inside(...p,rings))
  }
  assert.ok(mapped&&planted)
  const sides=new Set()
  for(const key of windowAt(...hillPoint(0,30))){
    const [i,j]=key.split(',').map(Number)
    let k=0
    for(let z=0;z<=cellSize;z+=12) for(let x=0;x<=cellSize;x+=12,k++){
      const p=localHill(i*cellSize+x,j*cellSize+z)
      if(Math.abs(p.u)>10&&Math.abs(p.u)<16&&p.v>=0&&p.v<=70){
        sides.add(Math.sign(p.u))
        assert.equal(skyline[key].cover[k],'2')
      }
    }
  }
  assert.equal(sides.size,2)
})
