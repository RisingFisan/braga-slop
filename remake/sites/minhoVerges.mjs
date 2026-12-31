import C from 'clipper-lib'
import {roadOutlines} from '../dist/terrain.js'
import {cellSize} from '../dist/cells.js'
import {world} from '../dist/world.js'
import {extents} from '../adapters/math.mjs'

// March 2024 owner views of the Minho Center roundabout show grass verges
// and continuous calcada paths where the packed snapshot left unmapped tan
// gaps and disconnected pavement fragments. The infill is anchored on the
// manifest minhoRoundabout record, clipped per cell like the minhoLanes
// cuts, and never repaints asphalt, existing surfaces or buildings.
const GRID=1000
function path(ring,outer){
  const points=[]
  for(let i=0;i<ring.length;i+=2)
    points.push({X:Math.round(ring[i]*GRID),Y:Math.round(ring[i+1]*GRID)})
  if(C.Clipper.Orientation(points)!==outer) points.reverse()
  return points
}
function flat(points){
  const ring=[]
  for(const p of points) ring.push(p.X/GRID,p.Y/GRID)
  return ring
}
// Subject and clip are arrays of polygons; each polygon is an array of flat
// rings with the outer ring first, matching the ground entry convention.
function bool(op,subject,clip,rule=C.PolyFillType.pftNonZero){
  if(!subject.length) return []
  const c=new C.Clipper(),tree=new C.PolyTree()
  for(const [polys,type] of [[subject,C.PolyType.ptSubject],[clip,C.PolyType.ptClip]])
    for(const rings of polys) c.AddPaths(rings.map((ring,i)=>path(ring,i===0)),type,true)
  c.Execute(op,tree,rule,rule)
  return C.JS.PolyTreeToExPolygons(tree).map(({outer,holes})=>
    [flat(outer),...holes.map(h=>flat(h))])
}
// Ground entries paint even-odd across all their rings (see groundColours),
// so normalise them through an even-odd union before non-zero clipping.
const normalize=rings=>bool(C.ClipType.ctUnion,[rings],[],C.PolyFillType.pftEvenOdd)
function area(rings){
  let total=0
  for(const [i,ring] of rings.entries()){
    let sum=0
    for(let j=0;j<ring.length;j+=2){
      const k=(j+2)%ring.length
      sum+=ring[j]*ring[k+1]-ring[k]*ring[j+1]
    }
    total+=(i===0?1:-1)*Math.abs(sum)/2
  }
  return total
}
const anchor=world.minhoRoundabout
const CX=anchor.x,CZ=anchor.z
// The ledger keeps the garage verge (4287, 13526) and the unassessed south
// access 13527 for their own audit, so their verges get no grass infill.
const GARAGE=new Set([4287,13526,13527])
// The same verge is anchored by the manifest vergeTrees and vergeLamp
// records; keep that south-west swath out of the grass mask entirely.
const gx=anchor.vergeTrees.map(p=>p[0]).concat([anchor.vergeLamp[0]])
const gz=anchor.vergeTrees.map(p=>p[1]).concat([anchor.vergeLamp[1]])
const REACH=95
function disc(r){
  const ring=[]
  for(let i=0;i<64;i++){
    const a=i*Math.PI/32
    ring.push(CX+r*Math.cos(a),CZ+r*Math.sin(a))
  }
  return ring
}
const rect=(x0,z0,x1,z1)=>[x0,z0,x1,z0,x1,z1,x0,z1]
const garageRect=rect(Math.min(...gx)-26,920,Math.max(...gx)+12,Math.max(...gz)+12)

export function minhoVergeInfill(tile,key,phase='both',repaired=[]){
  const [col,row]=key.split(',').map(Number)
  if(!Number.isFinite(col)||!Number.isFinite(row)) return
  const left=col*cellSize,top=row*cellSize
  if(left>CX+REACH||left+cellSize<CX-REACH||top>CZ+REACH||top+cellSize<CZ-REACH) return
  const streets=(tile.roads??[]).filter(r=>r.kind<6&&r.width>0)
  // Asphalt stays open: carriageways and their crossings are never repainted.
  const asphalt=streets.flatMap(r=>roadOutlines([r]).map(o=>[o.flat()]))
  // Existing surfaces and building footprints are never repainted either.
  const occupied=[]
  for(const [,rings] of tile.ground??[]) occupied.push(...normalize(rings))
  for(const [,rings] of repaired) occupied.push(...normalize(rings))
  for(const b of tile.buildings??[]) occupied.push(...normalize(b.rings))
  // Continuous calcada paths, anchored on the manifest lawns and the west
  // approach. Extents inferred from the March 2024 owner views and the
  // packed crossing ramps; the carriageway subtraction keeps zebras open.
  const med=extents(anchor.median),east=extents(anchor.eastLawn)
  const west=anchor.approaches.reduce((a,b)=>b[0]<a[0]?b:a)
  const walk=[
    [rect(med.maxX,Math.min(med.minZ,east.minZ)-6.5,east.minX,med.maxZ+8.5)],
    [rect(med.maxX,med.maxZ+8.5,east.minX,med.maxZ+15)],
    [rect(west[0]+2,west[1]-10,west[0]+8,west[1]+5.5)],
    // Continue the refuge through the two staggered garage zebras.
    // Limit this to the gap between the arms before the planted splitter.
    [rect(CX-6,CZ+14,CX+1,CZ+20)]
  ]
  const cell=[[rect(left,top,left+cellSize,top+cellSize)]]
  if(phase!=='grass'){
    const paved=bool(C.ClipType.ctIntersection,
      bool(C.ClipType.ctDifference,walk,[...asphalt,...occupied]),cell)
    for(const rings of paved) if(area(rings)>.05) tile.ground.push([13,rings])
    if(phase==='paving') return
  }
  // Grass verges: the ring disc plus a measured buffer along every local
  // carriageway, gated to the roundabout locality. Ledger garage roads are
  // exclusion zones, not fill sources.
  let grass=[[disc(36)]]
  const garageBuff=[]
  for(const r of streets){
    const outlines=roadOutlines([r],7).map(o=>[o.flat()])
    if(GARAGE.has(r.id)) garageBuff.push(...outlines)
    else grass.push(...outlines)
  }
  grass=bool(C.ClipType.ctIntersection,grass,[[disc(80)]])
  grass=bool(C.ClipType.ctDifference,grass,[...asphalt,...occupied,...walk,[garageRect],...garageBuff])
  grass=bool(C.ClipType.ctIntersection,grass,cell)
  for(const rings of grass) if(area(rings)>.05) tile.ground.push([3,rings])
}
