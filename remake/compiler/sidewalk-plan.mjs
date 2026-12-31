import C from 'clipper-lib'
import {xy as minhoXY} from '../adapters/minhocenter.mjs'
import earcut from 'earcut'
import {clip,roadOutlines} from '../dist/terrain.js'
import {deckSurface} from '../dist/bridges.js'
import {cellSize} from '../dist/cells.js'
import {world} from '../dist/world.js'
import {extents,frame,inside,nearest,pointInRing} from '../adapters/math.mjs'
import {INCLINE,railXY,stationAprons} from '../sites/elevador.mjs'
import {minhoVergeInfill} from '../sites/minhoVerges.mjs'

// Snapshot paving is already split at cell boundaries. Boolean operations
// stay in the importer, on a millimetre grid shared by adjacent cells.
function paths(rings){
  return rings.map((ring,i)=>{
    const points=[]
    for(let n=0;n<ring.length;n+=2)
      points.push({X:Math.round(ring[n]*1000),Y:Math.round(ring[n+1]*1000)})
    if(C.Clipper.Orientation(points)!==(i===0)) points.reverse()
    return points
  })
}
// Inferred corner radius. Only trim convex tips between long edges at
// street junctions. Keep shared cell edges and narrow kerbs exactly intact.
// Clipping may insert a new point midway along a shared boundary. Test
// distance to segments in millimetres, allowing for integer rounding.
function onBoundary(X,Y,rings){
  return rings.some(ring=>ring.some((a,i)=>{
    const b=ring[(i+1)%ring.length],u=b.X-a.X,v=b.Y-a.Y
    const t=Math.max(0,Math.min(1,((X-a.X)*u+(Y-a.Y)*v)/(u*u+v*v||1)))
    return (X-a.X-t*u)**2+(Y-a.Y-t*v)**2<=1
  }))
}
function corners(ring,streets,shared){
  return ring.flatMap(({X,Y},i)=>{
    const x=X/1000,z=Y/1000
    const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length]
    const ax=(a.X-X)/1000,az=(a.Y-Y)/1000,bx=(b.X-X)/1000,bz=(b.Y-Y)/1000
    const l=Math.hypot(ax,az),r=Math.hypot(bx,bz)
    if(x%cellSize===0||z%cellSize===0||Math.min(l,r)<1||
        ax*bz-az*bx>-.55*l*r) return [x,z]
    let near=0
    for(const road of streets){
      const u=road.u-road.x,v=road.v-road.z,dx=x-road.x,dz=z-road.z
      const t=Math.max(0,Math.min(1,(dx*u+dz*v)/(u*u+v*v)))
      if(Math.abs(Math.hypot(dx-t*u,dz-t*v)-road.width/2)<.38) near++
    }
    if(near<2||onBoundary(X,Y,shared)) return [x,z]
    const d=Math.min(1.05,l*.4,r*.4),arc=[]
    for(let n=0;n<=6;n++){
      const t=n/6,p=d*(1-t)**2/l,q=d*t*t/r
      arc.push(x+p*ax+q*bx,z+p*az+q*bz)
    }
    return arc
  })
}
function polygons(operation,subject,mask,streets=[],shared=[]){
  if(!subject.length) return []
  const clip=new C.Clipper(),tree=new C.PolyTree()
  const simple=operation===C.ClipType.ctUnion
  clip.StrictlySimple=simple
  clip.AddPaths(subject,C.PolyType.ptSubject,true)
  clip.AddPaths(mask,C.PolyType.ptClip,true)
  clip.Execute(operation,tree,simple?C.PolyFillType.pftPositive:C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero)
  return C.JS.PolyTreeToExPolygons(tree).map(({outer,holes})=>
    [corners(outer,streets,shared),...holes.map(ring=>ring.flatMap(({X,Y})=>[X/1000,Y/1000]))])
}
const subtract=(subject,mask,streets,shared)=>polygons(C.ClipType.ctDifference,subject,mask,streets,shared)
const intersect=(subject,mask)=>polygons(C.ClipType.ctIntersection,subject,mask)

// The Maximinos road decks and offset footways describe one structure.
// Construct the pavement once, before cell clipping. Subtract the actual
// carriageway triangles, including flared corners and adjoining streets.
const cuttings=world.station.cuttings.map(points=>{
  const ring=points.flat()
  return {...extents(ring),ring,shape:paths([ring])}
})
export function bridgePaving(parts,source){
  const streets=parts.filter(p=>p.deck.verge)
  if(!streets.length) return
  const area={left:-Infinity,top:-Infinity,right:Infinity,bottom:Infinity}
  const surface=[],outside=[],joins=new Set()
  const ends=({x,z,dx,dz,deck,road})=>{
    const a=deck.profile[0][0],b=deck.profile.at(-1)[0]
    return {x:x+dx*a,z:z+dz*a,u:x+dx*b,v:z+dz*b,width:road.width}
  }
  const outline=(p,w)=>paths([roadOutlines([p],w)[0].flat()])
  for(const p of streets){
    const {x,z,u,v,deck,road}=p
    const top=deckSurface({x,z,u,v,deck,width:road.width},area)
    for(let i=0;i<top.length;i+=9)
      surface.push(...paths([[top[i],top[i+2],top[i+3],top[i+5],top[i+6],top[i+8]]]))
    outside.push(...outline(ends(p),deck.verge))
    for(const [a,b] of [[x,z],[u,v]]) joins.add(a+','+b)
  }
  for(const road of source.roads){
    if(road.kind>=6||road.underground||streets.some(p=>p.road===road)) continue
    for(let i=2;i<road.p.length;i+=2){
      const [x,z,u,v]=road.p.slice(i-2,i+2)
      if(joins.has(x+','+z)||joins.has(u+','+v)) surface.push(...outline({x,z,u,v,width:road.width},0))
    }
  }
  // Use the nearest edge and interpolate along the original deck profile.
  // Assign each triangle to one approach for streaming and floor queries.
  function closest(x,z){
    let best,d=Infinity
    for(const p of streets){
      const {dx,dz,deck:{profile}}=p
      const s=Math.max(profile[0][0],Math.min(profile.at(-1)[0],(x-p.x)*dx+(z-p.z)*dz))
      const gap=Math.hypot(x-p.x-dx*s,z-p.z-dz*s)-p.road.width/2
      if(gap>=d) continue
      let i=1
      while(i<profile.length-1&&profile[i][0]<s) i++
      const [a,y]=profile[i-1],[b,h]=profile[i]
      d=gap
      best={deck:p.deck,y:y+(h-y)*(s-a)/(b-a),gap}
    }
    return best
  }
  for(const p of parts) if(p.road.kind===8){
    const span=ends(p),{x,z,u,v}=span
    const a=closest(x,z),b=closest(u,v)
    if(Math.max(a.gap,b.gap)>4.5||Math.abs(a.y-p.deck.profile[0][1])>.8||
      Math.abs(b.y-p.deck.profile.at(-1)[1])>.8) continue
    p.deck.covered=true
    // Merge the outside path with the road-side flags even where the
    // imported centre line swings away from the parapet at a bend.
    outside.push(...outline(span,Math.max(.12,Math.max(a.gap,b.gap)-1.65-span.width/2+.18)))
  }
  // Split long edges on a shared lattice. This keeps both the
  // walking triangles and their fascias fitted to the changing gradient.
  const spacing=2,mm=v=>Math.round(v*1000)/1000
  const vertex=([x,z])=>[mm(x),mm(closest(x,z).y+.156),mm(z)]
  function eachStrip(poly,axis,emit){
    const values=poly.map(p=>p[axis])
    for(let n=Math.floor(Math.min(...values)/spacing)*spacing;n<Math.max(...values);n+=spacing){
      const q=clip(clip(poly,(...p)=>p[axis]-n),(...p)=>n+spacing-p[axis])
      if(q.length>2) emit(q)
    }
  }
  for(const rings of subtract(outside,surface)){
    const coords=rings.flat(),holes=[]
    let count=0
    for(const ring of rings){
      if(count) holes.push(count)
      count+=ring.length/2
      for(let i=0;i<ring.length;i+=2){
        const x=ring[i],z=ring[i+1],dx=ring[(i+2)%ring.length]-x,dz=ring[(i+3)%ring.length]-z
        const cuts=[0,1]
        for(const [a,d] of [[x,dx],[z,dz]])
          for(let j=(Math.floor(Math.min(a,a+d)/spacing)+1)*spacing;j<Math.max(a,a+d);j+=spacing) cuts.push((j-a)/d)
        cuts.sort((a,b)=>a-b)
        const at=t=>[x+t*dx,z+t*dz]
        for(let k=1;k<cuts.length;k++){
          if(cuts[k]-cuts[k-1]<1e-6) continue
          const [a,b]=at((cuts[k-1]+cuts[k])/2),{deck,gap}=closest(a,b)
          const barrier=gap>1
          const p=vertex(at(cuts[k-1])),q=vertex(at(cuts[k]))
          if(p[0]!==q[0]||p[2]!==q[2]) (deck.rim??=[]).push([p,q,Number(barrier)])
        }
      }
    }
    const indices=earcut(coords,holes)
    for(let i=0;i<indices.length;i+=3){
      const tri=indices.slice(i,i+3).map(k=>[coords[2*k],coords[2*k+1]])
      eachStrip(tri,0,strip=>eachStrip(strip,1,poly=>{
        const a=poly[0]
        for(let j=2;j<poly.length;j++){
          const b=poly[j],c=poly[j-1]
          if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))<1e-8) continue
          const {deck}=closest((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3)
          ;(deck.walk??=[]).push([vertex(a),vertex(b),vertex(c)])
        }
      }))
    }
  }
}
// The unnamed chapel spur has no way id. Match the two source endpoints,
// never a row number. Keep the rest of the path, including the junction.
const spur=world.guadalupe.approach
export function landmarkPath({p,kind}){
  return kind===8&&spur.source.every((v,i)=>v===p[i])?[...spur.path,...p.slice(4)]:p
}

function box(site,l,t,r,b){
  const at=frame(site.x,site.z,site.angle)
  return [at(l,t),at(r,t),at(r,b),at(l,b)].flat()
}
const walk=spur.path
const guadalupe=paths([box(world.guadalupe,-1.475,1.29,1.475,2.52)])
for(let i=2;i<walk.length;i+=2){
  const [x,z,u,v]=walk.slice(i-2,i+2)
  for(const polygon of roadOutlines([{x,z,u,v,width:1.8}])) guadalupe.push(...paths([polygon.flat()]))
}
const spurCut=paths([box(world.guadalupe,-4.06,-.4,1.65,4.35)])
const spurKey=[world.guadalupe.x,world.guadalupe.z].map(v=>Math.floor(v/cellSize)).join(',')

// Inferred woodland up to the stair walls. Positive local depth runs downhill.
const stairs=world.escadaria,at=frame(stairs.x,stairs.z,stairs.angle)
const square=Array.from({length:32},(_,i)=>{
  const a=i*Math.PI/16
  return at(10.63*Math.cos(a),59.72+10.63*Math.sin(a))
}).flat()
const slope=[[-33,83],[-31,18],[-28,-55],[-26,-68],[-17,-70],[-9.5,-74],
  [-9.5,13.65],[9.5,13.65],[9.5,-74],[23,-72],[37,-64],[33,-14],[29,36],[37,81]]
  .flatMap(([u,d])=>at(u,d))
// The snapshot paints one uninterrupted rail parcel straight down the
// cutting. Split the ballast at the bridge abutments. Only woodland and
// the crossing road belong on the ground beneath the raised span.
const railCentre=railXY(INCLINE.length/2,0)
const railStrip=(a,b,w)=>[railXY(a,-w),railXY(b,-w),railXY(b,w),railXY(a,w)].flat()
const lowerBed=railStrip(8,155.05,4.09),upperBed=railStrip(188.3,242,4.09)
const parcel=(kind,...rings)=>({...extents(rings[0]),kind,rings})
// Inferred from the summit views. Keep the trees and the ground paint on
// the same plots. Street and path surfaces take priority over both.
const place=frame(world.bom.x,world.bom.z,world.bom.angle)
const summitPlot=ring=>ring.flatMap(([u,v])=>place(u,v))
export const summitWoods=world.bom.woods.map(ring=>parcel(2,summitPlot(ring)))
const sanctuaryGround=[
  ...summitWoods,parcel(0,summitPlot(world.bom.apron)),
  parcel(2,slope,square),
  parcel(2,railStrip(7.9,242.1,6.6),lowerBed,upperBed),
  parcel(12,lowerBed),parcel(12,upperBed),
  ...stationAprons.map(ring=>parcel(0,ring))
]
const overlaps=(a,left,top)=>a.minX<left+cellSize&&a.maxX>left&&a.minZ<top+cellSize&&a.maxZ>top

// Keep the same parcels, including their cutouts, in the colour bake,
// both maps and the distant terrain. Asphalt and actual paths sit above it.
export function groundAreas(city,left,top){
  const areas=city.areas?.query(left+cellSize/2,top+cellSize/2,cellSize/2)??[]
  const extra=sanctuaryGround.filter(a=>overlaps(a,left,top))
  if(!extra.length) return areas
  return areas.filter(a=>a.kind!==5||!pointInRing(...railCentre,a.rings[0])).concat(extra)
}

// The old summit link climbs the retaining wall. Its two landings and
// stair now have their own surface, ramp and rails in pelicano.mjs.
const spurRise=box(world.bom,-37.23,29.3,-31.8,49.87)
const lookout=world.bom.court.lookout
const roofWalk=Array.from({length:lookout.length/2},(_,i)=>place(lookout[2*i],lookout[2*i+1])).flat()
const landings=[square,...stationAprons,spurRise,roofWalk]
const terraces=[
  box(stairs,-12,-74,12,0),
  box(stairs,-18,0,18,40),
  box(stairs,-3,39,3,50),
  box(stairs,-11,48,11,56), // old rectangular apron above the round landing
  ...landings,
  box(world.bom,-32,-2,32,57.4),
  box(world.bom,31.8,29.3,39.6,41.66),
  box(world.bom,-30.4,42,-15.8,60.5),
  box(world.bom,15.9,41.66,33.6,64.4)
].map(ring=>({...extents(ring),ring,shape:paths([ring])}))

// Unlike the ground texture, the map draws only the green polygons.
// Open the station aprons in the woodland and the small summit bed too.
const aprons=terraces.filter(t=>stationAprons.includes(t.ring))
export function mappedGreen({rings,minX,minZ,maxX,maxZ}){
  const cut=aprons.filter(t=>t.minX<maxX&&t.maxX>minX&&t.minZ<maxZ&&t.maxZ>minZ)
  return cut.length?subtract(paths(rings),cut.flatMap(t=>t.shape)):[rings]
}

// The gravel walk from the south meets the street across the outer corner
// of the station. Stop its round cap at that corner, leaving the rest of
// the walk and the original map junction intact.
function stationWalk(road){
  if(road.kind!==8) return road
  const [a,b]=stationAprons[0],{x,z,u,v,width}=road
  const p=nearest(a,b,x,z,u,v)
  if(p.t<=0||p.t>=.5||Math.hypot(a-p.x,b-p.z)>=width/2) return road
  const f=width*.5/Math.hypot(u-x,v-z)
  return {...road,x:p.x+f*(u-x),z:p.z+f*(v-z)}
}

// Remove superseded paving before both the colour bake and kerb solver.
// The overview keeps the original path links. Estrada de Bom Jesus still
// passes under the stair deck.
// The imported footpaths continue across Minho's two zebra crossings.
// End the raised paving at the kerb so the stripes sit on the access lane.
const minhoLanes=[[0,17.4],[117.117,18.1]].map(([u,v])=>{
  const ring=[...minhoXY(u-6,v),...minhoXY(u+6,v),...minhoXY(u+6,25),...minhoXY(u-6,25)]
  return {...extents(ring),shape:paths([ring])}
})
export function entrancePaving(tile,key){
  if(key===spurKey){
    tile.ground=tile.ground.flatMap(([kind,rings])=>kind!==14?[[kind,rings]]:
      subtract(paths(rings),spurCut).map(part=>[kind,part]))
    for(const part of subtract(guadalupe,[])) tile.ground.push([14,part])
  }
  const [col,row]=key.split(',').map(Number)
  for(const lane of minhoLanes) if(overlaps(lane,col*cellSize,row*cellSize)){
    tile.ground=tile.ground.flatMap(([kind,rings])=>subtract(paths(rings),lane.shape).map(part=>[kind,part]))
    const cell=paths([[col*cellSize,row*cellSize,(col+1)*cellSize,row*cellSize,
      (col+1)*cellSize,(row+1)*cellSize,col*cellSize,(row+1)*cellSize]])
    for(const part of intersect(cell,lane.shape)) tile.ground.push([10,part])
  }
  minhoVergeInfill(tile,key,'paving')
  const rail=cuttings.filter(t=>overlaps(t,col*cellSize,row*cellSize)).flatMap(t=>t.shape)
  // The packed snapshot also paints the footways onto the ground. Remove
  // that copy below the two bridges before both colour and kerb baking.
  if(rail.length) tile.ground=tile.ground.flatMap(([kind,rings])=>kind>0&&kind<10?[[kind,rings]]:
    subtract(paths(rings),rail).map(part=>[kind,part]))
  // Packed paving also contains the old ground projection of mapped
  // upper footways. Cut just the raised part, keeping each landward end.
  const walks=[]
  for(const r of tile.roads??[]) if(r.deck&&(r.kind===8||r.deck.verge)){
    const {profile,verge}=r.deck,dx=r.u-r.x,dz=r.v-r.z,len=Math.hypot(dx,dz)
    const a=profile[0][0]/len,b=profile.at(-1)[0]/len
    const strip={x:r.x+a*dx,z:r.z+a*dz,u:r.x+b*dx,v:r.z+b*dz,width:r.width}
    for(const ring of roadOutlines([strip],verge??.22)) walks.push(...paths([ring.flat()]))
  }
  if(walks.length) tile.ground=tile.ground.flatMap(([kind,rings])=>kind!==13&&kind!==14&&kind!==21?[[kind,rings]]:
    subtract(paths(rings),walks).map(part=>[kind,part]))
  const cut=terraces.filter(t=>overlaps(t,col*cellSize,row*cellSize))
  if(!cut.length) return
  const mask=cut.flatMap(t=>t.shape)
  const lower=cut.some(t=>t.ring===stationAprons[0])
  tile.ground=tile.ground.flatMap(([kind,rings])=>kind<(lower?12:13)||kind===20?[[kind,rings]]:
    subtract(paths(rings),mask).map(part=>[kind,part]))
  const covered=(x,z)=>terraces.some(t=>pointInRing(x,z,t.ring))
  if(tile.roads) tile.roads=tile.roads.filter(({kind,x,z,u,v})=>{
    if(kind!==8&&kind!==9) return true
    // At a landing, the clipped sidewalk reaches the actual model edge.
    // Do not lay a second, round-capped strip over the join.
    if(landings.some(r=>pointInRing(x,z,r)||pointInRing(u,v,r))) return false
    return !covered(x,z)||!covered(u,v)
  })
  if(lower&&tile.roads) tile.roads=tile.roads.map(stationWalk)
}

// Cut open the same two path crossings in both the water and its collision.
// Query all neighbouring paving cells so the lake owner's output is stable
// even if the importer is rebuilding only that one cell.
export function pondFootprints(source,area){
  const {minX,minZ,maxX,maxZ}=area,mask=[]
  const crossings=[]
  for(const {road,ax,az,bx,bz} of source.segments.query(area.x,area.z,Math.max(maxX-minX,maxZ-minZ)/2+4)){
    if(road.kind!==8||road.underground) continue
    crossings.push({x:ax,z:az,u:bx,v:bz,width:road.width})
  }
  for(const ring of roadOutlines(crossings,.08)) mask.push(...paths([ring.flat()]))
  for(let i=Math.floor(minX/cellSize);i<=Math.floor(maxX/cellSize);i++)
    for(let j=Math.floor(minZ/cellSize);j<=Math.floor(maxZ/cellSize);j++){
      for(const p of source.paving.cell(i,j).parts){
        if(p.minX>maxX||p.maxX<minX||p.minZ>maxZ||p.maxZ<minZ) continue
        if([3,4,5,11].includes(p.type)) mask.push(...paths(p.rings))
      }
    }
  return subtract(paths(area.rings),mask)
}
// Visual alignment is independent of the snapshot roads and their stable IDs.
// At wide avenues a mapped cycle line may sit in a modelled car lane. Fit
// parallel links outside its edge, sharing the adjustment at junctions.
export function cycleLinks(chunks){
  const moves=new Map(),links=new Set(),degree=new Map()
  for(const {roads=[]} of chunks.values()) for(const link of roads){
    if(link.kind!==7||links.has(link)) continue
    links.add(link)
    for(const key of [link.x+','+link.z,link.u+','+link.v])
      degree.set(key,(degree.get(key)??0)+1)
  }
  for(const {roads=[]} of chunks.values()){
    const streets=roads.filter(r=>r.kind<6&&r.width>=9)
    for(const link of roads){
      if(link.kind!==7) continue
      for(const r of streets){
        const dx=r.u-r.x,dz=r.v-r.z,len=Math.hypot(dx,dz)
        const a=link.u-link.x,b=link.v-link.z
        if(!len) continue
        const parallel=Math.abs(a*dx+b*dz)>=.86*len*Math.hypot(a,b)
        for(const [x,z] of [[link.x,link.z],[link.u,link.v]]){
          const s=((x-r.x)*dx+(z-r.z)*dz)/len
          if(s<-.6||s>len+.6) continue
          const t=((x-r.x)*dz-(z-r.z)*dx)/len
          const shift=(r.width+link.width)/2+.12-Math.abs(t)
          const key=x+','+z
          // A short curved approach can end at a T before reaching the
          // parallel section. Preserve the through movement at that node.
          if(!parallel&&degree.get(key)<3) continue
          if(Math.abs(t)<1||shift<=0||shift>5||shift<=(moves.get(key)?.shift??0)) continue
          const q=Math.sign(t)*shift/len
          moves.set(key,{shift,x:x+q*dz,z:z-q*dx})
        }
      }
    }
  }
  for(const tile of chunks.values()) tile.cycles=[]
  for(const link of links){
    const from=moves.get(link.x+','+link.z),to=moves.get(link.u+','+link.v)
    const x=from?.x??link.x,z=from?.z??link.z,u=to?.x??link.u,v=to?.z??link.v
    const radius=link.width/2
    const cycle={x,z,u,v,width:link.width}
    if(link.deck) cycle.deck=link.deck
    for(let i=Math.floor((Math.min(x,u)-radius)/cellSize);i<=Math.floor((Math.max(x,u)+radius)/cellSize);i++)
      for(let j=Math.floor((Math.min(z,v)-radius)/cellSize);j<=Math.floor((Math.max(z,v)+radius)/cellSize);j++)
        chunks.get(i+','+j)?.cycles.push(cycle)
  }
}
// Calculate the actual crossing after visual realignment. Project each
// overlap onto its link so even an oblique crossing has two flush ends.
export function cycleCrossings(chunks){
  // All paving plans are available now, including tiles without tracks.
  sidewalkBorders(chunks)
  const repairs=restorePaving(chunks)
  if(repairs.size){
    sidewalkBorders(chunks)
    if(closeCorners(chunks,repairs)) sidewalkBorders(chunks)
  }
  // A lawn painted before frontageGap would block the missing footway
  // tips on Rua Doutor Egídio Guimarães. Reserve the restored paths first.
  for(const [key,tile] of chunks) if(tile.ground)
    minhoVergeInfill(tile,key,'grass',repairs.get(key)?.extra)
  const seen=new Set()
  for(const {roads=[],cycles=[]} of chunks.values()){
    if(!cycles.length) continue
    const streets=roadOutlines(roads.filter(r=>r.kind<6)).flatMap(r=>paths([r.flat()]))
    if(!streets.length) continue
    for(const link of cycles){
      const {x,z,u,v}=link,len=Math.hypot(u-x,v-z)
      if(!len) continue
      const dx=(u-x)/len,dz=(v-z)/len
      const clip=new C.Clipper(),result=[]
      clip.AddPaths(streets,C.PolyType.ptClip,true)
      clip.AddPaths(paths([roadOutlines([link])[0].flat()]),C.PolyType.ptSubject,true)
      clip.Execute(C.ClipType.ctIntersection,result,C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero)
      for(const polygon of result){
        const along=polygon.map(p=>(p.X/1000-x)*dx+(p.Y/1000-z)*dz)
        const lo=Math.min(...along),hi=Math.max(...along),mid=(lo+hi)/2
        // Leave enough flat pavement for every corner of an intersecting
        // half-metre ramp grid triangle, including at a cell boundary.
        const ramp={x:x+mid*dx,z:z+mid*dz,dx,dz,half:(hi-lo)/2+.27,width:link.width/2+.52}
        const id=JSON.stringify(ramp)
        if(seen.has(id)) continue
        seen.add(id)
        const pad=link.width/2+5
        for(let i=Math.floor((Math.min(x,u)-pad)/cellSize);i<=Math.floor((Math.max(x,u)+pad)/cellSize);i++)
          for(let j=Math.floor((Math.min(z,v)-pad)/cellSize);j<=Math.floor((Math.max(z,v)+pad)/cellSize);j++)
            chunks.get(i+','+j)?.sidewalk?.ramps.push(ramp)
      }
    }
  }
}

const raised=type=>type===13||type===14||type===15||type===21
const minPackedArea=.33

// The source packer drops clipped polygons below 0.33 m². Recover the
// inferred tip by continuing its two flanks up to their intersection or
// the packing limit. The receiving tile's own masks still take precedence.
function tip(ring,i,{axis,line,sign,point,corner,from,to},ground,kind){
  const n=ring.length
  const at=k=>ring[(k+n)%n+1-axis]
  const a=at(i),b=at(i+2)
  const start=Math.min(to,Math.max(from,a)),stop=Math.min(to,Math.max(from,b))
  // Two clipped sides of the same missing corner give both endpoints.
  // Using them avoids projecting one side past the end of the other.
  const endPoint=corner(start)??corner(stop)
  if(endPoint&&Math.abs((start-stop)*(endPoint[axis]-line))/2<=minPackedArea)
    return [point(start,0),point(stop,0),endPoint].flat()
  const slope=(t,k)=>(t-at(k))/(sign*(line-ring[(k+n)%n+axis]))
  const u=slope(a,i-2),v=slope(b,i+4)
  if(!Number.isFinite(u)||!Number.isFinite(v)||a===b) return
  if(!u&&!v) return
  // Area at depth d is width*d + widening*d²/2. Stop before a narrow
  // parallel strip can project beyond the length of a discarded kerb.
  const width=Math.abs(a-b),widening=(v-u)*Math.sign(b-a)
  const root=width*width+2*widening*minPackedArea
  let d=root<0?-width/widening:Math.min(1.6,2*minPackedArea/(width+Math.sqrt(root)))
  // Follow the return of a surviving footway instead of extending its
  // narrow strip of kerbstone across a driveway or the end of a verge.
  if(kind===21&&root>0) for(const [k,rings] of ground){
    if(k!==13&&k!==14) continue
    for(const r of rings) for(let j=0;j<r.length;j+=2){
      if(r[j+axis]!==line) continue
      const t=r[j+1-axis]
      if(t!==a&&t!==b) continue
      for(const h of [(j+2)%r.length,(j+r.length-2)%r.length]){
        const depth=sign*(r[h+axis]-line)
        if(depth>0&&depth<d&&Math.abs(r[h+1-axis]-t-depth*(t===a?u:v))<.02) d=depth
      }
    }
  }
  return [point(start,0),point(stop,0),point(b+v*d,d),point(a+u*d,d)].flat()
}

function missingTip(tile,kind,ring,i,border){
  const {axis,line,x,z,cell,from,to}=border
  const gutter=tile.ground.some(([k,r])=>k===20&&inside(x,z,r))
  const occupied=tile.ground.filter(([k])=>k>=10&&!(kind===21&&(k===18||k===19||gutter&&k===20)))
    .flatMap(([,r])=>paths(r))
  // A void bounded by packed neighbours gives a better outline than an
  // extrapolation. Paths may also have a mapped centreline and end cap.
  const walks=kind===14?roadOutlines((tile.roads??[]).filter(r=>r.kind===8)):[]
  const footprint=walks.length?intersect(walks.flatMap(r=>paths([r.flat()])),cell).flatMap(paths):cell
  for(const gap of subtract(footprint,occupied)){
    if(!inside(x,z,gap)||C.Clipper.Area(paths(gap)[0])>1e6*minPackedArea) continue
    const r=gap[0],edge=[]
    for(let j=0;j<r.length;j+=2) if(r[j+axis]===line) edge.push(j+1-axis)
    if(edge.length!==2) continue
    const [lo,hi]=edge.sort((a,b)=>r[a]-r[b])
    if(Math.abs(r[lo]-from)>=.005||Math.abs(r[hi]-to)>=.005) continue
    // The packed outline is rounded to centimetres. Keep its exact joint.
    r[lo]=from
    r[hi]=to
    return [gap]
  }
  // Discard islands on the far side of a mask. Only the portion touching
  // this mouth was lost when the two original paving tiles were split.
  const cap=tip(ring,i,border,tile.ground,kind)
  if(!cap) return []
  return subtract(intersect(paths([cap]),cell).flatMap(paths),occupied).filter(([r])=>
    r.some((v,i)=>i%2===axis&&v===line&&r[i^1]>=from&&r[i^1]<=to))
}

// The Irmãos Sousa and Egídio Guimarães shop aprons in the source extend
// 9.2 m from the carriageway. Some older packed cells have only the narrow
// perimeter walk. Restore only the connected gap against a wider neighbour.
function frontageGap(tile,x,z,cell){
  const streets=tile.roads.filter(r=>r.name==='Rua Irmãos Sousa'||r.name==='Rua Doutor Egídio Guimarães')
  if(!streets.length) return []
  const apron=roadOutlines(streets,9.2).flatMap(r=>paths([r.flat()]))
  const occupied=tile.ground.filter(([k])=>k>=10||[0,3,6,7,8].includes(k)).flatMap(([,r])=>paths(r))
  for(const b of tile.buildings??[]) occupied.push(...paths(b.rings))
  for(const r of roadOutlines(tile.roads.filter(r=>r.kind<6))) occupied.push(...paths([r.flat()]))
  return subtract(intersect(apron,cell).flatMap(paths),occupied).filter(r=>inside(x,z,r))
}

function restorePaving(chunks){
  const repairs=new Map()
  for(const [key,owner] of chunks){
    if(!owner.sidewalk?.exposed||!owner.ground) continue
    const ij=key.split(',').map(Number)
    for(const [side,from,to] of owner.sidewalk.exposed){
      if(to-from<.005) continue
      const axis=side>>1,sign=side%2?1:-1
      const line=(ij[axis]+(sign>0?1:0))*cellSize
      const next=ij.slice()
      next[axis]+=sign
      const dest=next.join(','),tile=chunks.get(dest)
      if(!tile?.ground) continue
      const point=(t,d)=>axis===0?[line+d*sign,t]:[t,line+d*sign]
      const mid=(from+to)/2,[x,z]=point(mid,.0001)
      if(tile.ground.some(([k,r])=>raised(k)&&inside(x,z,r))) continue
      // A mapped footway can run exactly along the boundary, as on Rua
      // do Matadouro. Its outside edge is a true kerb, not a clipped tip.
      if(tile.roads?.some(r=>{
        if(r.kind!==8) return false
        const [u,v,a,b]=axis===0?[r.x,r.u,r.z,r.v]:[r.z,r.v,r.x,r.u]
        return u===v&&Math.abs(Math.abs(u-line)-r.width/2)<.005&&mid>=Math.min(a,b)&&mid<=Math.max(a,b)
      })) continue
      const start=ij[1-axis]*cellSize
      function corner(t){
        const step=t===start?-1:t===start+cellSize?1:0
        if(!step) return
        const other=next.slice()
        other[1-axis]+=step
        const matching=2*(1-axis)+(step<0?1:0)
        const span=chunks.get(other.join(','))?.sidewalk?.exposed?.find(([s,a,b])=>
          s===matching&&(sign>0?a===line:b===line))
        if(span) return point(t,span[2]-span[1])
      }
      const cell=paths([[point(start,0),point(start+cellSize,0),point(start+cellSize,cellSize),point(start,cellSize)].flat()])
      const border={axis,line,sign,point,corner,from,to,x,z,cell}
      const pending=repairs.get(dest)??{extra:[],ramps:tile.sidewalk?.ramps??owner.sidewalk.ramps.slice()}
      for(const [kind,rings] of owner.ground){
        if(!raised(kind)&&!([12,17,19].includes(kind)&&hortas.some(site=>pointInRing(x,z,site.ring)))) continue
        // A manually added pedestrian island can overhang its source cell.
        if(inside(x,z,rings)){
          pending.extra.push([kind,rings])
          continue
        }
        for(const ring of rings) for(let i=0;i<ring.length;i+=2){
          const j=(i+2)%ring.length
          if(ring[i+axis]!==line||ring[j+axis]!==line) continue
          const a=ring[i+1-axis],b=ring[j+1-axis]
          if(Math.min(a,b)>=to||Math.max(a,b)<=from) continue
          const apron=kind===13&&Math.abs(a-b)>to-from+.01&&tile.roads?frontageGap(tile,x,z,cell):[]
          if(apron.length){
            for(const r of apron) pending.extra.push([kind,r])
            continue
          }
          for(const part of missingTip(tile,kind,ring,i,border)) pending.extra.push([kind,part])
        }
      }
      if(pending.extra.length) repairs.set(dest,pending)
    }
  }
  applyRepairs(chunks,repairs,repairs.keys())
  return repairs
}

function applyRepairs(chunks,repairs,keys){
  for(const key of keys){
    const tile=chunks.get(key),{extra,ramps}=repairs.get(key)
    tile.sidewalk=sidewalkPlan({...tile,ground:[...tile.ground,...extra]},[],key)
    tile.sidewalk.ramps=ramps
  }
}

// At a four-cell corner two restored tips can end at different depths.
// Close the remaining notch against an existing flagstone edge. Only
// consider tiles touched by the packer's area cutoff, never a full kerb.
function closeCorners(chunks,repairs){
  const updates=new Set()
  for(const [key,{sidewalk}] of chunks) for(const [side,a,b] of sidewalk?.exposed??[]){
    if(b-a<=.02||b-a>.33) continue
    const ij=key.split(',').map(Number),axis=side>>1,sign=side%2?1:-1
    const line=(ij[axis]+(sign>0?1:0))*cellSize
    ij[axis]+=sign
    const dest=ij.join(','),tile=chunks.get(dest),repair=repairs.get(dest)
    if(!tile?.sidewalk||!repair&&!repairs.has(key)) continue
    const point=t=>axis?[t,line]:[line,t]
    const [x,z]=point((a+b)/2)
    const kerb=sidewalk.kerbs.some(r=>inside(x-(axis?0:sign*.001),z-(axis?sign*.001:0),r))
    let tip
    for(const rings of tile.sidewalk.flags) for(const ring of rings){
      const n=ring.length
      for(let i=0;i<n;i+=2){
        if(ring[i+axis]!==line||Math.min(Math.abs(ring[i+1-axis]-a),Math.abs(ring[i+1-axis]-b))>.005) continue
        for(const j of [(i+2)%n,(i+n-2)%n]){
          const d=sign*(ring[j+axis]-line)
          if(d>0&&d<=1.6&&d*(b-a)/2<=minPackedArea&&
            Math.abs(ring[j+1-axis]-ring[i+1-axis])<=d) tip=ring.slice(j,j+2)
        }
      }
    }
    if(!tip) continue
    const pending=repair??{extra:[],ramps:tile.sidewalk.ramps}
    pending.extra.push([kerb?21:13,[[...point(a),...point(b),...tip]]])
    repairs.set(dest,pending)
    updates.add(dest)
  }
  applyRepairs(chunks,repairs,updates)
  return updates.size
}

// Scan just inside the boundary, counting an endpoint on it only when the
// edge continues into this tile. This also handles holes, spanning polygons
// and different subdivisions/materials on either side of the same slab.
function coverage(plan,axis,line,sign,start){
  const spans=[]
  if(!plan) return spans
  for(const layer of [plan.flags,plan.kerbs,plan.cycleTracks]) for(const rings of layer){
    const hits=[]
    for(const ring of rings) for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const a=ring[j+axis]-line,b=ring[i+axis]-line
      if((sign*a>0)===(sign*b>0)) continue
      const u=ring[j+1-axis],v=ring[i+1-axis]
      hits.push(u+(v-u)*a/(a-b))
    }
    hits.sort((a,b)=>a-b)
    for(let i=0;i<hits.length;i+=2){
      const lo=Math.max(start,hits[i]),hi=Math.min(start+cellSize,hits[i+1])
      if(hi>lo) spans.push([lo,hi])
    }
  }
  const merged=[]
  for(const [a,b] of spans.sort((a,b)=>a[0]-b[0])){
    const prev=merged.at(-1)
    if(prev&&a<=prev[1]+1e-8) prev[1]=Math.max(b,prev[1])
    else merged.push([a,b])
  }
  return merged
}

// Only the raised owner emits a face. Persist just the exposed intervals
// so the worker can bake either side independently, in any streaming order.
function expose(plan,side,here,there){
  const add=(a,b)=>{
    if(b-a>1e-8) (plan.exposed??=[]).push([side,a,b])
  }
  for(let [a,b] of here){
    for(const [u,v] of there){
      if(v<=a) continue
      if(u>=b) break
      add(a,u)
      a=Math.max(a,v)
    }
    add(a,b)
  }
}
function sidewalkBorders(chunks){
  for(const {sidewalk} of chunks.values()) if(sidewalk) delete sidewalk.exposed
  for(const [key,tile] of chunks){
    const [i,j]=key.split(',').map(Number)
    for(const axis of [0,1]){
      const next=chunks.get(axis===0?(i+1)+','+j:i+','+(j+1))
      if(!next||!tile.sidewalk&&!next.sidewalk) continue
      const line=(axis===0?i+1:j+1)*cellSize,start=(axis===0?j:i)*cellSize
      const a=coverage(tile.sidewalk,axis,line,-1,start)
      const b=coverage(next.sidewalk,axis,line,1,start)
      expose(tile.sidewalk,2*axis+1,a,b)
      expose(next.sidewalk,2*axis,b,a)
    }
  }
}

// Lane dividers stop before a track. Test the complete dash rectangle,
// including its ends, against a small clearance around each cycle link.
export function clearOfCycles(dash,cycles){
  if(!cycles.length) return true
  const clip=new C.Clipper(),overlap=[]
  clip.AddPaths(paths([dash.flat()]),C.PolyType.ptSubject,true)
  clip.AddPaths(roadOutlines(cycles,.12).flatMap(r=>paths([r.flat()])),C.PolyType.ptClip,true)
  clip.Execute(C.ClipType.ctIntersection,overlap,C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero)
  return !overlap.length
}
const historic=new Set(world.historicPaving.streets.map(s=>s.name))
const {garden:[west,north,east,south],forecourt}=world.hortasStreet
const garden=[west,north,east,north,east,south,west,south]
const hortas=[garden,forecourt.ring,forecourt.frontage].map(ring=>({
  ...extents(ring),ring,shape:paths([ring])
}))
function gardenBed(ring){
  const b=extents(ring)
  return b.minX>=west&&b.maxX<=east&&b.minZ>=north&&b.maxZ<=south
}
export function sidewalkPlan({ground,roads=[],buildings=[],cycles},ramps,key){
  const flags=[],kerbs=[],cycleTracks=[],mask=[],oldEdges=[],background=[]
  // The kiosk is only in two cells. The garden and both forecourts have
  // their own extents, independent of the building and of the cell grid.
  const [col,row]=key?.split(',').map(Number)??[]
  const local=hortas.filter(site=>key?overlaps(site,col*cellSize,row*cellSize):
    ground.some(([,rings])=>{
      const b=extents(rings[0])
      return b.minX<site.maxX&&b.maxX>site.minX&&b.minZ<site.maxZ&&b.maxZ>site.minZ
    }))
  const square=local.flatMap(site=>site.shape)
  let packed=false
  for(const [type,rings] of ground){
    // Footways and cycle tracks meeting a sidewalk share its grade.
    // The garden square is a single plaza split into negative spaces by
    // individual footpaths. Join its pieces before applying the lawn cuts.
    if(raised(type)){
      packed=true
      const group=type===21?kerbs:type===15&&!cycles?.length?cycleTracks:flags
      group.push(...paths(rings))
    }else if(square.length&&[12,17,19].includes(type)){
      const source=paths(rings)
      for(const part of intersect(source,square)){
        packed=true
        flags.push(...paths(part))
      }
      const outside=type===17?oldEdges:type===19?background:mask
      for(const part of subtract(source,square)) outside.push(...paths(part))
    }else if(type===10||type===20||type===11||type===17){
      // Packed asphalt, setts, steps and gutters can bisect a realigned track.
      // Clip the riding surface only to the actual rendered carriageway.
      oldEdges.push(...paths(rings))
    }else if(type===16&&square.length){
      for(const part of subtract(paths(rings),paths([forecourt.frontage]))) mask.push(...paths(part))
    }else if(type===18||type===19){
      background.push(...paths(rings))
    }else if(type>=10||type===3&&(packed||square.length&&gardenBed(rings[0]))) mask.push(...paths(rings))
  }
  for(const site of local) if(site.ring!==garden) flags.push(...site.shape)
  if(!packed&&!flags.length&&!cycles?.length) return
  // The packed kerb takes precedence over the underlying car park or square, which
  // may itself have been clipped out of the neighbouring paving tile.
  for(const part of subtract(background,kerbs)) mask.push(...paths(part))
  // Keep the entire cycle route in the network and map. Only trim the
  // draped surface where the worker publishes a separate measured span.
  const groundLinks=(cycles??[]).flatMap(r=>{
    if(!r.deck) return [r]
    const dx=r.u-r.x,dz=r.v-r.z,len=Math.hypot(dx,dz)
    const a=r.deck.profile[0][0]/len,b=r.deck.profile.at(-1)[0]/len
    const links=[]
    if(a>.0001) links.push({...r,u:r.x+a*dx,v:r.z+a*dz})
    if(b<.9999) links.push({...r,x:r.x+b*dx,z:r.z+b*dz})
    return links
  })
  for(const ring of roadOutlines(groundLinks)) cycleTracks.push(...paths([ring.flat()]))
  // Narrow stone edging is flush with the riding surface. Leave the
  // carriageway open at crossings and avoid any lip across a branch.
  for(const ring of roadOutlines(groundLinks,.11)) kerbs.push(...paths([ring.flat()]))
  for(const b of buildings) mask.push(...paths(b.rings))
  // Only routed tracks have calculated crossings. Isolated packed
  // fragments still end at the carriageway.
  const ridingSurface=cycles?.length?subtract(cycleTracks,mask):undefined
  // Match rendered asphalt at junctions, including its rounded caps.
  for(const ring of roadOutlines(roads.filter(r=>r.kind<6||historic.has(r.name))))
    mask.push(...paths([ring.flat()]))
  for(const r of roads) if(r.deck?.verge){
    const {profile,verge}=r.deck,dx=r.u-r.x,dz=r.v-r.z,len=Math.hypot(dx,dz)
    const a=profile[0][0]/len,b=profile.at(-1)[0]/len
    const strip={x:r.x+a*dx,z:r.z+a*dz,u:r.x+b*dx,v:r.z+b*dz,width:r.width}
    for(const ring of roadOutlines([strip],verge)) mask.push(...paths([ring.flat()]))
  }
  const shared=[...kerbs,...cycleTracks]
  // Where a realigned track crosses a packed kerb, rounding the cut to
  // millimetres can fold a short edge back across itself. Remove those
  // loops before scanning the border and triangulating the same outline.
  const edging=subtract(kerbs,[...mask,...cycleTracks])
  return {flags:subtract(flags,[...mask,...oldEdges,...shared],roads.filter(r=>r.kind<6),shared),
    kerbs:cycles?.length?polygons(C.ClipType.ctUnion,edging.flatMap(paths),[]):edging,
    cycleTracks:ridingSurface??subtract(cycleTracks,mask),
    ramps:ramps.filter(r=>!r.road.underground).map(({x,z,dir,half,length})=>
      ({x,z,dx:Math.cos(dir),dz:Math.sin(dir),half,width:(length??3.016)/2}))}
}
