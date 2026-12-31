import test from 'node:test'
import assert from 'node:assert/strict'
import {minhoVergeInfill} from '../sites/minhoVerges.mjs'
import {roadOutlines} from '../dist/terrain.js'
import {cellSize} from '../dist/cells.js'
import {world} from '../dist/world.js'
import {pointInRing} from '../shared/core/math.js'

// Synthetic tile at the real manifest anchor: the refuge between the Median
// and East Lawn polygons, crossed by the two east-arm carriageways, with tan
// gaps where the packed snapshot dropped paving. March 2024 owner views show
// grass verges and a continuous calcada path here.
const anchor=world.minhoRoundabout
const CX=anchor.x,CZ=anchor.z
const KEY='20,9'
const LEFT=20*cellSize,TOP=9*cellSize
const rect=(x0,z0,x1,z1)=>[x0,z0,x1,z0,x1,z1,x0,z1]
const med=anchor.median,east=anchor.eastLawn
const medMaxX=Math.max(...med.filter((_,i)=>i%2===0))
const eastMinX=Math.min(...east.filter((_,i)=>i%2===0))
const north={x:1976.5,z:898.8,u:1958.1,v:898.2,width:6.8,kind:2,id:16839}
const south={x:1957.8,z:914.7,u:1975.8,v:915.0,width:6.8,kind:2,id:2633}
const garage={x:1892.0,z:933.5,u:1923.3,v:928.9,width:4.4,kind:4,id:4287}
// Same ledger id outside the manifest garage swath: tests the id exclusion.
const garageEast={x:1950,z:940,u:1970,v:940,width:4.4,kind:4,id:4287}
const avenue={x:1910.4,z:913.6,u:1862.8,v:921.0,width:4.5,kind:2,id:207}

function makeTile(){
  return {key:KEY,ground:[
    [3,[med]],
    [3,[east]],
    [13,[rect(1972.5,904.5,1976.0,908.7)]], // existing refuge calcada
    [10,[rect(1930,890,1960,905),rect(1940,895,1950,900)]] // packed apron with a tan hole
  ],roads:[north,south,garage,garageEast,avenue],buildings:[{rings:[rect(1975,925,1985,935)]}]}
}
function inEntry(x,z,rings){let inside=false;for(const ring of rings) if(pointInRing(x,z,ring)) inside=!inside;return inside}
function topKind(tile,x,z){
  let kind=-1
  for(const [k,rings] of tile.ground) if(inEntry(x,z,rings)) kind=k
  return kind
}
function inOutline(x,z,o){
  let inside=false
  for(let a=0,b=o.length-2;a<o.length;b=a,a+=2){
    const [ax,az]=o[a],[bx,bz]=o[b]
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside
  }
  return inside
}
const carriageways=tile=>tile.roads.filter(r=>r.kind<6).flatMap(r=>roadOutlines([r]))

test('Minho verge infill keeps the refuge path continuous and the crossings open',()=>{
  const tile=makeTile()
  const before=JSON.stringify(tile.ground)
  minhoVergeInfill(tile,KEY)
  // Append-only: every original entry survives untouched at the same index.
  const after=tile.ground
  const original=JSON.parse(before)
  for(let i=0;i<original.length;i++)
    assert.deepEqual(after[i],original[i],'original entry '+i+' changed')
  for(let i=original.length;i<after.length;i++)
    assert.ok([3,13].includes(after[i][0]),'unexpected kind '+after[i][0])
  // Every appended vertex stays inside the cell.
  for(let i=original.length;i<after.length;i++) for(const ring of after[i][1])
    for(let j=0;j<ring.length;j+=2){
      assert.ok(ring[j]>=LEFT-.001&&ring[j]<=LEFT+cellSize+.001,'x '+ring[j])
      assert.ok(ring[j+1]>=TOP-.001&&ring[j+1]<=TOP+cellSize+.001,'z '+ring[j+1])
    }
  // The refuge line between the lawns is continuous: paved where there is no
  // carriageway, open asphalt across both zebra crossings.
  const outlines=carriageways(tile)
  for(let z=892;z<=919;z+=.5){
    const onRoad=outlines.some(o=>inOutline(1974.8,z,o))
    const kind=topKind(tile,1974.8,z)
    if(onRoad) assert.notEqual(kind,13,'raised paving over the crossing at z '+z)
    else assert.ok(kind===13||kind===3,'gap on the refuge path at z '+z+' kind '+kind)
  }
  // No appended calcada point sits more than 2 cm inside a carriageway.
  const shrunk=tile.roads.filter(r=>r.kind<6).flatMap(r=>roadOutlines([r],-.02))
  for(let i=original.length;i<after.length;i++){
    if(after[i][0]!==13) continue
    for(const ring of after[i][1]) for(let j=0;j<ring.length;j+=2)
      assert.ok(!shrunk.some(o=>inOutline(ring[j],ring[j+1],o)),
        'calcada over asphalt at '+ring[j]+','+ring[j+1])
  }
  // Existing surfaces are never repainted, including inside the packed
  // apron's even-odd hole pattern.
  assert.equal(topKind(tile,1935,892),10,'apron repainted')
  assert.equal(topKind(tile,1974,906),13,'existing refuge calcada lost')
  // The apron hole is unmapped tan inside the ring disc: it fills with grass.
  assert.equal(topKind(tile,1945,897),3,'apron hole not filled')
  // Building footprints are never repainted.
  for(let i=original.length;i<after.length;i++) for(const ring of after[i][1])
    for(let j=0;j<ring.length;j+=2)
      assert.ok(!(ring[j]>1975.01&&ring[j]<1984.99&&ring[j+1]>925.01&&ring[j+1]<934.99),
        'fill inside building at '+ring[j]+','+ring[j+1])
})

test('Minho verge infill fills local verges but spares the garage verge and far cells',()=>{
  const tile=makeTile()
  minhoVergeInfill(tile,KEY)
  // Verge beside the east-arm carriageway, inside the locality: grass.
  assert.equal(topKind(tile,1965,893),3,'carriageway verge not filled')
  // Verge inside the ring disc but inside the manifest garage swath: untouched.
  assert.equal(topKind(tile,1935,925),-1,'garage swath filled')
  assert.equal(topKind(tile,1922.9,933),-1,'garage verge south filled')
  // A ledger garage road outside the swath still gets no verge buffer.
  assert.equal(topKind(tile,1960,934),-1,'garage id verge filled')
  // Beyond the locality gate but inside the cell: untouched.
  assert.equal(topKind(tile,2010,960),-1,'far verge filled')
  // A far cell is rejected without changes.
  const far={key:'0,0',ground:[],roads:[north],buildings:[]}
  minhoVergeInfill(far,'0,0')
  assert.equal(far.ground.length,0,'far cell modified')
})

test('Minho lawns leave room for paving restored from a neighbouring cell',()=>{
  const tile=makeTile()
  minhoVergeInfill(tile,KEY,'paving')
  const repair=[13,[rect(1950,869,1952,871)]]
  tile.roads.push({x:1947,z:865,u:1947,v:880,width:4,kind:2,id:13528})
  minhoVergeInfill(tile,KEY,'grass',[repair])
  assert.equal(topKind(tile,1951,870),-1)
  assert.equal(topKind(tile,1953,870),3)
})

test('Minho verge infill anchors on the manifest roundabout record',()=>{
  const tile=makeTile()
  minhoVergeInfill(tile,KEY)
  assert.equal(topKind(tile,1944,925),13,'garage crossing refuge')
  // The refuge path rect must lie in the gap between the two manifest lawns.
  assert.ok(medMaxX<eastMinX,'manifest lawns overlap')
  const west=anchor.approaches.reduce((a,b)=>b[0]<a[0]?b:a)
  assert.ok(west[0]<CX&&Math.abs(west[1]-CZ)<40,'west approach not west of centre')
  // The garage swath rect derives from the manifest verge records.
  assert.ok(anchor.vergeTrees.length>0&&anchor.vergeLamp,'manifest verge anchors missing')
})
