import {sidewalkPlan,cycleLinks,cycleCrossings,clearOfCycles,pondFootprints,entrancePaving,groundAreas} from './sidewalk-plan.mjs'
import {world as config} from '../dist/world.js'
import {stairClearance,woodland} from './woodland.mjs'
import {mappedPond,replacedPool} from './parkTerrain.mjs'
import {underStairs} from '../sites/sanctuaryApproach.mjs'
import {pineLocations,localSpecies} from './planting.mjs'
import {propKey} from '../adapters/objects.mjs'
const layout=config.temporaryLayout
import {streetParking} from '../adapters/streetparking.mjs'
import {addresses} from '../adapters/addresses.mjs'
import {rect,hash,frame} from '../adapters/math.mjs'
import {CARS} from '../adapters/models.mjs'
import {minhoParking} from '../sites/minhoBays.mjs'
import {minhoRoundabout} from '../sites/minhoRoundabout.mjs'
import {cell,cellSize} from '../dist/cells.js'
import {bar,stripes} from '../dist/markings.js'
import {across,along,span,end,half} from '../dist/crossing.js'

const round=n=>Math.round(n*100)/100
const rings=p=>p.rings.map(r=>Array.from(r,round))
const inside=(x,z,[left,top,right,bottom])=>x>=left&&x<=right&&z>=top&&z<=bottom

// March 2024. The temporary layout is evidenced only on the block between
// André Soares and João XXI. Do not change the original game's road records.
export const janeiro=r=>r.name===layout.name&&layout.approach.every((v,i)=>r.p[i]===v)

export function trafficData(road){
  const {flags,info,lanes,sides,limit}=road
  return janeiro(road)?{flags:flags&~1,info,lanes,sides,limit,busLane:true}:
    {flags,info,lanes,sides,limit}
}

// Run the original layout pass here. Only compact, static placements ship.
export function compileScenery(world,chunks,openCuts=new Set()){
  streetParking(world)
  addresses(world)
  const street=config.hortasStreet
  const tileAt=(x,z)=>chunks.get(cell(x,z).join(','))
  const pondOwners=new Set()
  for(const pond of config.bom.ponds){
    const tile=tileAt(pond.x,pond.z)
    if(!tile) continue
    const parts=pondFootprints(world,mappedPond(world,pond))
    if(!pondOwners.has(tile)) tile.ponds=[]
    pondOwners.add(tile)
    tile.ponds.push({x:pond.x,z:pond.z,level:pond.level,terrace:!!pond.terrace,parts})
  }
  const pines=pineLocations(world),groups=new Map()
  // Include adjoining road segments so rows do not change species at seams.
  function plantingRoads(x,z){
    const [i,j]=cell(x,z),key=i+','+j
    if(!groups.has(key)){
      const roads=[]
      for(let a=i-1;a<=i+1;a++) for(let b=j-1;b<=j+1;b++)
        for(const r of chunks.get(a+','+b)?.roads??[]) if(r.name&&
          /Liberdade|Avenida Central|Senhora-a-Branca|Mouzinho|Gonçalves Braga|Rio Este/.test(r.name)) roads.push(r)
      groups.set(key,roads)
    }
    return groups.get(key)
  }
  const counts={}
  function put(prop){
    const s=Math.abs(along(prop.x,prop.z))
    if(s>=span-1&&s<=end+1&&Math.abs(across(prop.x,prop.z))<half+1) return
    const tile=tileAt(prop.x,prop.z)
    if(!tile) return
    // A tall procedural lamp on the road verge would pierce the arch.
    if(prop.kind==='lamp'&&underStairs(config.escadaria,prop.x,prop.z,true)) return
    if(prop.kind==='tree'){
      if(stairClearance(prop.x,prop.z)) return
      const kind=localSpecies(prop.x,prop.z,plantingRoads(prop.x,prop.z),prop.species==='pine')
      if(kind) prop.species=kind
    }
    tile.props.push(prop)
    counts[prop.kind]=(counts[prop.kind]||0)+1
  }
  cycleLinks(chunks)
  // The original paving pass uses crossing points (kind 3). The two
  // signal nodes on the mapped BragaShopping crosswalk are kind 5.
  // Match the endpoints, then take both centre lines from the snapshot.
  const {garden,shop,length}=config.centralCrossing
  const link=world.crosswalks.find(({p})=>p[0]===garden[0]&&p[1]===garden[1]&&
    p.at(-2)===shop[0]&&p.at(-1)===shop[1])
  if(!link) throw Error('Avenida Central crossing endpoints changed')
  const signals=[]
  for(let i=2;i<link.p.length-2;i+=2){
    const x=link.p[i],z=link.p[i+1]
    const q=world.nearestRoad(x,z,{maxKind:4,limit:1})
    if(q&&q.dist<.1) signals.push({x,z,road:q.road,dir:q.segment.dir,half:q.road.width/2,length})
  }
  if(signals.length!==2) throw Error('Avenida Central must cross two carriageways')
  const crossings=new Map(),access=new Map()
  for(const [key,tile] of chunks){
    const [i,j]=key.split(',').map(Number)
    const x=(i+.5)*cellSize,z=(j+.5)*cellSize
    const {parts,ramps:base}=world.paving.cell(i,j)
    // Keep the original paving cache immutable. The southern kerb and
    // stripes cross a cell edge, so both sides need the same ramp field.
    const extra=signals.filter(s=>Math.abs(s.x-x)<cellSize/2+6&&Math.abs(s.z-z)<cellSize/2+6&&
      !base.some(r=>Math.hypot(s.x-r.x,s.z-r.z)<1))
    const ramps=extra.length?[...base,...extra]:base
    tile.props=[]
    tile.paint=[]
    tile.yellow=[]
    const areas=groundAreas(world,i*cellSize,j*cellSize)
    // Broad grass polygons often surround the water. Draw pools over the
    // lawns and under the paths, preserving their island rings.
    const water=p=>p.kind===1||p.kind===9
    tile.ground=areas.filter(p=>p.kind===12||p.kind>=0&&p.kind<=9&&!water(p)).map(p=>[p.kind,rings(p)])
    for(const area of areas) if(water(area)&&!replacedPool(area)) tile.ground.push([area.kind,rings(area)])
    // Packed paving is already cut to 96 m cells. First matching part wins.
    for(const part of [...parts].reverse()) tile.ground.push([10+part.type,rings(part)])
    // Campo das Hortas has small mapped lawn polygons inside a larger
    // paving polygon. Keep the actual garden paths between them visible.
    for(const area of areas){
      if(area.kind===3&&inside(area.minX,area.minZ,street.garden)&&inside(area.maxX,area.maxZ,street.garden))
        tile.ground.push([area.kind,rings(area)])
    }
    entrancePaving(tile,key)
    tile.sidewalk=sidewalkPlan(tile,ramps,key)
    for(const {x,z,dir,half,length,road,ramp,bike} of ramps){
      if(road.underground||tileAt(x,z)!==tile) continue
      if(!access.has(road.index)) access.set(road.index,[])
      access.get(road.index).push({x,z,dir,length:length??3.016})
      if(ramp||bike) continue
      if(!crossings.has(road.index)) crossings.set(road.index,[])
      crossings.get(road.index).push({x,z,dir,half,length:length??3.016})
    }
  }
  cycleCrossings(chunks)
  function allowDash(dash){
    const tiles=new Set(dash.map(([x,z])=>tileAt(x,z)))
    for(const tile of tiles) if(tile&&!clearOfCycles(dash,tile.cycles)) return false
    return true
  }
  function mark(outline,layer='paint',id){
    const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1])
    const [a,b]=cell(Math.min(...xs),Math.min(...zs)),[c,d]=cell(Math.max(...xs),Math.max(...zs))
    for(let i=a;i<=c;i++) for(let j=b;j<=d;j++){
      const tile=chunks.get(i+','+j)
      if(!tile) continue
      if(id!==undefined&&tile.roads?.some(r=>r.deck&&r.id===id))
        (tile.bridgePaint??={})[tile.paint.length]=id
      tile[layer].push(outline.map(p=>p.map(round)))
    }
  }
  for(const r of world.roads){
    if(r.kind>4||(r.underground&&!openCuts.has(r.index))||r.track||r.island) continue
    if(janeiro(r)){
      const [x,z,u,v]=r.p,a=Math.atan2(u-x,z-v),c=Math.cos(a),s=Math.sin(a)
      const at=(d,side)=>({x:x+s*d+c*side,z:z-c*d+s*side})
      const stripe=(side,start,end,width=.135)=>{
        const p=at((start+end)/2,side)
        mark(bar(p.x,p.z,a,width,end-start),'yellow')
      }
      for(const line of layout.stripes) stripe(...line)
      // The yellow taper at the entrance and the three-arrow diagram
      // are visible in the owner's March 2024 view. Dimensions inferred.
      const {offset,length,width,stroke}=layout.taper
      for(const side of [-1,1]){
        const p=at(length/2,offset+side*width/2)
        mark(bar(p.x,p.z,a-side*Math.atan2(width,length),stroke,Math.hypot(length,width)),'yellow')
      }
      for(let d=.4;d<=length-2;d+=.8){
        const p=at(d,offset)
        mark(bar(p.x,p.z,a+.55,.18,(length-d)*.27),'yellow')
      }
      put({kind:'laneBoard',...at(...layout.board),a,scale:1})
      for(const line of stripes({...r,info:r.info|2},crossings.get(r.index))) mark(line)
    }else for(const line of stripes(r,crossings.get(r.index),allowDash)) mark(line,'paint',r.index)
  }
  // Keep the visual trunk, lamp base and collision at the same inferred
  // position outside the adjusted track. Try the opposite verge if needed.
  function verge(x,z,radius){
    const tracks=tileAt(x,z).cycles
    const distance=(x,z,r)=>{
      const dx=r.u-r.x,dz=r.v-r.z
      const t=Math.max(0,Math.min(1,((x-r.x)*dx+(z-r.z)*dz)/(dx*dx+dz*dz)))
      return Math.hypot(x-r.x-t*dx,z-r.z-t*dz)-r.width/2
    }
    const track=tracks.find(r=>distance(x,z,r)<radius)
    if(!track) return {x,z}
    const dx=track.u-track.x,dz=track.v-track.z,len=Math.hypot(dx,dz)
    const side=((x-track.x)*dz-(z-track.z)*dx)/len
    for(const sign of [Math.sign(side)||1,side>0?-1:1]){
      const offset=(sign*(track.width/2+radius+.08)-side)/len
      const u=x+dz*offset,v=z-dx*offset,tile=tileAt(u,v)
      if(!tile||tile.cycles.some(r=>distance(u,v,r)<radius)||world.blocked(u,v,radius,0,false)) continue
      if(tile.roads?.some(r=>r.kind<6&&distance(u,v,r)<radius)) continue
      if(tile.props.some(p=>Math.hypot(u-p.x,v-p.z)<.75)) continue
      return {x:u,z:v}
    }
  }
  const kinds=new Set(['tree','lamp','classicLamp','bench','bin','bollard'])
  // Query the full set of requested cells, including the scenery apron.
  // Query once to retain the source order and avoid duplicates at seams.
  const coords=[...chunks.keys()].map(k=>k.split(',').map(Number))
  const xs=coords.map(p=>p[0]),zs=coords.map(p=>p[1])
  const left=Math.min(...xs),right=Math.max(...xs)+1,top=Math.min(...zs),bottom=Math.max(...zs)+1
  const range=[(left+right)*cellSize/2,(top+bottom)*cellSize/2,Math.max(right-left,bottom-top)*cellSize/2]
  for(const {kind,x,z,a,scale} of world.objects.query(...range)){
    if(!kinds.has(kind)||!tileAt(x,z)) continue
    if(kind==='tree'&&inside(x,z,street.andradeCorvo)){
      // The March 2026 views show parked cars along this block, with
      // isolated tree pits on the north side. Keep mapped tree points.
      const mapped=world.points.query(x,z,.8).some(p=>p.kind<=1&&Math.hypot(p.x-x,p.z-z)<.8)
      if(!mapped&&!street.northTrees.some(([u,v])=>Math.hypot(u-x,v-z)<1)) continue
    }
    const road=world.nearestRoad(x,z,{maxKind:4,limit:10})
    if(road&&!road.road.underground&&road.dist<road.road.width/2+.18) continue
    if(world.blocked(x,z,.18,0,false)) continue
    const angle=kind==='lamp'&&road?Math.atan2(x-road.x,road.z-z):a
    const point=kind==='tree'||kind==='lamp'||kind==='classicLamp'?verge(x,z,kind==='tree'?.55:.35):{x,z}
    if(point){
      const prop={kind,x:round(point.x),z:round(point.z),a:round(angle),scale:round(scale)}
      if(kind==='tree'&&pines.has(propKey('tree',x,z))) prop.species='pine'
      put(prop)
    }
  }
  for(const {from:[x,z],to:[u,v],count} of street.bollards){
    for(let i=0;i<count;i++){
      const t=i/(count-1),px=round(x+t*(u-x)),pz=round(z+t*(v-z))
      if(!tileAt(px,pz)) continue
      // Query the source across seams, even when only one cell is compiled.
      if(world.objects.query(px,pz,.75).some(o=>kinds.has(o.kind)&&Math.hypot(o.x-px,o.z-pz)<.75)) continue
      put({kind:'bollard',x:px,z:pz,a:0,scale:.82})
    }
  }
  for(const {x,z,a,row:r,i} of world.streetParking.query(...range)){
    if(!tileAt(x,z)) continue
    if(r.street===layout.name&&z>=layout.fromZ&&z<=layout.toZ){
      // Restore the continuous pavement in place of the old parallel bays.
      if(i===0) for(const key of new Set(r.ring.map(([u,v])=>cell(u,v).join(','))))
        chunks.get(key)?.ground.push([13,[r.ring.flat().map(round)]])
      continue
    }
    if(r.painted&&!r.angle){
      const point=(u,v)=>[r.x+u*r.ux+v*r.vx,r.z+u*r.uz+v*r.vz]
      const line=(u,v,w,d)=>{
        const poly=[point(u,v),point(u+w,v),point(u+w,v+d),point(u,v+d)]
        mark(r.side<0?poly.reverse():poly)
      }
      const u=r.margin+r.step*i
      line(u,.11,r.step,.10)
      line(u,.11,.10,r.width-.26)
      if(i===r.count-1) line(u+r.step-.10,.11,.10,r.width-.26)
    }
    const seed=hash(x*100,z*100)>>>0
    if(seed%4===0) continue
    const model=[1,1,2,0][(seed>>>4)%4],{len,w}=CARS[model]
    if([-1,0,1].some(t=>{
      const offset=t*(len-w)/2
      return world.blocked(x+Math.sin(a)*offset,z-Math.cos(a)*offset,w/2+.04)
    })) continue
    put({kind:'parked',x,z,a,scale:1,model,paint:(seed>>>8)%8,rings:[rect(x,z,w,len,a)]})
  }
  novaParking(put,mark)
  minhoParking(world.paving,put,mark)
  minhoRoundabout(world.roads,put,mark,tileAt)
  woodland(world,chunks,put)
  console.log('District scenery',counts,'crossings',[...crossings.values()].flat().length)
  return access
}

// Inferred stalls on the four mapped car-park aisles. Keep the centre
// pedestrian route to the canopy and the road along the west edge clear.
// The May 2024 approach and Sierra's aerial show a planted parking margin.
export function novaParking(put,mark){
  const site=config.commercial.find(s=>s.id==='nova')
  const plan=config.malls.find(s=>s.id===site.id)
  const a=site.angle+plan.rotation,at=frame(...frame(site.x,site.z,site.angle)(...plan.origin),a)
  for(const [v,side] of [[40,1],[49,-1],[64.6,-1]]){
      // The diagonal GPS walk crosses the end of the outer row. Keep a
      // pedestrian gap here, including when every marked bay is occupied.
      const bays=v===64.6?17:18
      for(let i=0;i<=bays;i++){
      const u=-46.5+i*2.7
      mark([at(u,v-2.45),at(u+.1,v-2.45),at(u+.1,v+2.45),at(u,v+2.45)])
        if(i===bays) break
      const [x,z]=at(u+1.4,v),seed=hash(x*100,z*100)>>>0
      if(seed%3===0) continue
      const model=seed%2,{w,len}=CARS[model],angle=side>0?a:a+Math.PI
      put({kind:'parked',x,z,a:angle,scale:1,model,paint:(seed>>>8)%8,rings:[rect(x,z,w,len,angle)]})
    }
  }
  for(const u of [-45,-36,-27,-18,-9,0]){
    const [x,z]=at(u,44.5)
    put({kind:u%18?'tree':'lamp',x,z,a,scale:1})
  }
  for(const u of [-63,-57,-43,-31,-19,-7,4]){
    const [x,z]=at(u,u<-50?67:76)
    put({kind:'tree',x,z,a,scale:1.26})
  }
}
