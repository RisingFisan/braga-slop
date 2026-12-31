import {clamp,dist2,dSegment2,frame,hash,inside,mix,rng,smooth,smoothstep,TAU} from '../src/core/math.js'
import {hasPropGround,treeAllowed} from '../src/world/objects.js'
import {hillPoint,localHill} from '../src/world/sites/hills.js'
import {summitWoods} from './sidewalk-plan.mjs'
import {byTracks,INCLINE,railLocal} from '../src/world/sites/incline.js'
import {groves,inClearing} from '../src/world/sites/parque.js'
import {MUNICIPAL} from '../src/world/sites/pitches.js'
import {inCentre,Spatial,TILE} from '../src/world/spatial.js'
import {clearGround} from '../src/scenery/addresses.js'
import {cell,windowAt} from './dist/cells.js'
import {localSpecies} from './planting.mjs'
import {world as city} from './dist/world.js'

const round=n=>Math.round(n*100)/100
const parks=[city.picoto,city.ponteGarden,city.bom,city.escadaria,city.sameiro,...city.sete,...city.rodovia]
const plazaV=-59.72

// Both mapped points and inferred woodland must leave the two station
// forecourts, stair terraces, chapels and lower road crossing open.
export function stairClearance(x,z){
  if(dist2(x,z,city.escadaria.x,city.escadaria.z)>205**2) return false
  // Allow another six metres around each platform for crown overhang.
  const rail=railLocal(x,z)
  if(rail.u> -15&&rail.u<20&&Math.abs(rail.v)<16.5) return true
  if(rail.u>INCLINE.length-18&&rail.u<INCLINE.length+11&&Math.abs(rail.v)<11.2) return true
  const {u,v}=localHill(x,z),along=round(v)
  if(along>127||along< -78) return false
  // Keep the entire crown outside the lower circular landing and chapels.
  if(along< -20){
    if(along>=-49&&Math.abs(u)<14) return true
    return dist2(u,v,0,plazaV)<17.5**2||city.escadaria.approach.centres.some(([a,b])=>dist2(u,v,a,-b)<10**2)
  }
  if(along>=59&&along<90&&u>0&&u<39) return true
  return Math.abs(u)<(along>=64?35:along<=0?21:14)
}

// Inferred clearances for routes and views which don't necessarily have
// matching roads in the snapshot. Include both ends of every open path.
function reservations(chunks){
  const index=new Spatial()
  function reserve(x,z,u,v,r){
    const minX=Math.min(x,u)-r,minZ=Math.min(z,v)-r,maxX=Math.max(x,u)+r,maxZ=Math.max(z,v)+r
    index.add({x,z,u,v,r,minX,minZ,maxX,maxZ},minX,minZ,maxX,maxZ)
  }
  const circle=({x,z},r)=>reserve(x,z,x,z,r)
  const line=(path,r)=>{
    for(let i=1;i<path.length;i++) reserve(...path[i-1],...path[i],r)
  }
  const {centre,station,picoto,ponteLake,bom,sameiro}=city
  for(const path of [centre.walk,centre.fromAvenue,centre.fromCafe,centre.loop,station.walk,...centre.links]) line(path,3)
  for(const path of station.trackRuns) line(path,5)
  for(const {walk,lookAt} of centre.sights){
    line(walk,3)
    if(lookAt) reserve(...walk.at(-1),...lookAt,5)
  }
  for(const house of city.sete) circle(house,11)
  for(const site of city.rodovia) circle(site,site.part==='pavilion'?20:67)
  circle(MUNICIPAL,165)
  circle(picoto,28)
  line(picoto.boardwalk,4)
  for(const {path,width} of ponteLake.bridges){
    for(let i=2;i<path.length;i+=2) reserve(path[i-2],path[i-1],path[i],path[i+1],width/2+3)
  }
  circle(bom,18)
  reserve(sameiro.x,sameiro.z,...frame(sameiro.x,sameiro.z,sameiro.angle)(0,115),31)
  for(const {props} of chunks.values()) for(const p of props){
    if(!p.woodland) circle(p,p.kind==='tree'||p.kind==='parked'?5:3)
  }
  const reserved=(x,z)=>stairClearance(x,z)||index.query(x,z,0).some(p=>dSegment2(x,z,p.x,p.z,p.u,p.v)<p.r*p.r)
  return {reserved,circle}
}

// Vary stand density over tens of metres, independently of cell boundaries.
function cover(x,z,pitch){
  const u=x/pitch,v=z/pitch,i=Math.floor(u),j=Math.floor(v)
  const t=smooth(u-i),s=smooth(v-j)
  return mix(mix(hash(i,j),hash(i+1,j),t),mix(hash(i,j+1),hash(i+1,j+1),t),s)/4294967296
}

// Keep the higher priority of two close seeds, even if its owner cell is
// missing. A greedy pass over already-emitted trees would depend on load order.
const pitch=8
function seed(i,j){
  const priority=hash(i,j),random=rng(priority)
  const x=round((i+.01+.98*random())*pitch),z=round((j+.01+.98*random())*pitch)
  return {x,z,priority,random}
}
function crowded(i,j,{x,z,priority}){
  for(let u=i-1;u<=i+1;u++) for(let v=j-1;v<=j+1;v++){
    if(hash(u,v)<=priority) continue
    const other=seed(u,v)
    if(dist2(x,z,other.x,other.z)<4.8**2) return true
  }
  return false
}

function near(x,z,{rings},r){
  if(inside(x,z,rings)) return true
  for(const p of rings) for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    if(dSegment2(x,z,p[j],p[j+1],p[i],p[i+1])<r*r) return true
  }
  return false
}

function suitable(world,x,z,scale,trackMargin=12){
  if(inCentre(x,z)||inClearing(x,z)||byTracks(x,z,trackMargin)||
    !treeAllowed(world,x,z,scale)||!hasPropGround(world,x,z)) return false
  // A wider road can be closer to the trunk than the nearest centreline.
  // Allow for the remake's cycle links shifting up to 5 m onto the verge.
  for(const {road,ax,az,bx,bz} of world.segments.query(x,z,20)){
    const margin=road.kind===7?7:2.2
    if(!road.underground&&dSegment2(x,z,ax,az,bx,bz)<(road.width/2+margin)**2) return false
  }
  if(world.paving.typeAt(x,z)>=0||!clearGround(world,x,z,1.4)||world.blocked(x,z,3)) return false
  if(world.buildings.query(x,z,4).some(b=>near(x,z,b,4))) return false
  // Check original objects too, including neighbours absent from partial builds.
  if(world.objects.query(x,z,5).some(p=>p.kind==='tree'&&dist2(x,z,p.x,p.z)<25)||
    world.streetParking.query(x,z,5).length) return false
  for(const area of world.areas.query(x,z,6)){
    if(area.kind>=2&&area.kind<=4) continue
    if(near(x,z,area,area.kind===7?6:2)) return false
  }
  return true
}

// Select whole lawn polygons by their centres so the edge of a cluster
// follows the mapped parcel instead of a circle around a landmark.
function plantingArea(area){
  if(area.kind===2) return true
  return (area.kind===3||area.kind===4)&&parks.some(p=>dist2(area.x,area.z,p.x,p.z)<300**2)
}

// Inferred from views along and above the Escadório. The lawn map has gaps
// around the lower plaza, on the funicular bank and south of the flights.
function stairBanks(world,chunks,put,reserved,circle){
  if(![0,-90].some(v=>windowAt(...hillPoint(0,v)).some(key=>chunks.has(key)))) return
  function plant(u,v,random,edge=false){
    const [x,z]=hillPoint(u,v).map(round),species=localSpecies(x,z,[])
    // Let deep green oaks dominate the back rows, with taller pine accents.
    const height=species==='pine'?1.95:edge?1.55:species==='oak'?2.04:1.85
    const scale=round(height+.35*random()),a=round(random()*TAU)
    if(reserved(x,z)||!suitable(world,x,z,scale,edge?9:11.5)) return
    const gap=(u<0&&v>39&&v<60)||(Math.abs(u)<28&&v< -16&&v>=-78)||(u>28&&u<52&&v>19&&v<56)
    if(!gap&&!world.areas.query(x,z,0).some(p=>plantingArea(p)&&inside(x,z,p.rings))) return
    // Reserve neighbouring seeds even when rebuilding just one cell.
    circle({x,z},edge?5:6.5)
    if(chunks.has(cell(x,z).join(','))) put({kind:'tree',x,z,a,scale,woodland:true})
  }
  // Two close, staggered bands flank the flights and break at the Estrada.
  for(const side of [-1,1]) for(const outer of [false,true]){
    const offset=outer?24:side<0?17.2:17.6,random=rng(hash(offset,side))
    for(let i=0;i<(outer?16:9);i++){
      const v=(outer?-39.3:3)+6.5*i+1.5*random()-.75
      const jitter=2*random()-1
      const u=outer&&side<0?9.7-railLocal(...hillPoint(0,v)).v-jitter*.5:side*(offset+jitter)
      plant(u,v,random,true)
    }
  }
  // The woods hug the north side of the viaduct, then wrap around the
  // circular landing. Leave the southern approach from Tenões open.
  const rim=rng(hash(0,-59))
  for(let i=-2;i<=2;i++) plant(19.75*Math.sin(i*.46),plazaV-19.75*Math.cos(i*.46),rim)
  for(const [u,v] of [[-16,-42.7],[-15,-36],[-16,-28],[-16,-66]]) plant(u,v,rim)

  // Wider groups behind the railway and the garden. The three northern
  // groups follow the rails from the bend at 35.5 m off the stair axis.
  for(const [offset,start,end] of [[-23.8,-71,-44],[25,-70,-44],[-48,-96,54],[-57,-102,54],
    [-66,-99,51],[32,-118,54],[41,-115,54],[50,-104,51]]){
    const random=rng(hash(offset,start))
    const spread=Math.abs(offset)<28?1:3
    for(let v=start;v<=end;v+=8.7){
      const u=offset< -40?offset+35.5-railLocal(...hillPoint(0,v)).v:offset
      plant(u+spread*(random()-.5),v+3*random()-1.5,random)
    }
  }
  for(const v of [-78,-86,-95,-104,-113,-122,-131]){
    const random=rng(hash(0,v))
    for(let u=-24;u<=28;u+=8.7){
      plant(u+4*random()-2,v+3*random()-1.5,random)
    }
  }
}

// Inferred planting, supplementary to the original point survey and groves.
export function woodland(world,chunks,put){
  const {reserved,circle}=reservations(chunks)
  stairBanks(world,chunks,put,reserved,circle)
  // The mapped lawns around the upper lake and the long approach are
  // wooded parkland. Keep the terraces, the paths and the view axis open.
  const {bom,escadaria}=city
  for(const key of chunks.keys()){
    const [a,b]=key.split(',').map(Number),cx=(a+.5)*TILE,cz=(b+.5)*TILE
    const plots=world.areas.query(cx,cz,TILE/2).filter(plantingArea)
    for(const plot of summitWoods) if(plot.minX<cx+TILE/2&&plot.maxX>cx-TILE/2&&
      plot.minZ<cz+TILE/2&&plot.maxZ>cz-TILE/2) plots.push(plot)
    if(!plots.length) continue
    for(let i=a*TILE/pitch;i<(a+1)*TILE/pitch;i++) for(let j=b*TILE/pitch;j<(b+1)*TILE/pitch;j++){
      const candidate=seed(i,j),{x,z,random}=candidate
      const density=.72*cover(x,z,35)+.28*cover(x,z,15),roll=random()
      const hillside=dSegment2(x,z,escadaria.x,escadaria.z,bom.x,bom.z)
      const local=hillside<165**2&&localHill(x,z)
      const approach=local&&Math.abs(local.u)<82&&local.v>=-140&&local.v<55
      const groveDensity=approach?.9:hillside<210**2?.69*(1-smoothstep(135,210,Math.sqrt(hillside))):0
      if(roll>Math.max(groveDensity,clamp(density*2.1-.48,.03,.87))||crowded(i,j,candidate)) continue
      const forest=plots.some(p=>p.kind===2&&inside(x,z,p.rings))
      if(!forest&&!plots.some(p=>p.kind!==2&&inside(x,z,p.rings))) continue
      const grove=!forest&&groves.find(g=>inside(x,z,[g.ring]))
      if(!forest&&!grove&&roll>Math.max(groveDensity,clamp(density*2.1-.965,.02,.74))) continue
      const [lo,hi]=grove?grove.size:approach?[1.57,2.1]:forest||groveDensity>.35?[1.12,1.78]:[.93,1.57]
      const scale=round(mix(lo,hi,random()))
      if(reserved(x,z)||!suitable(world,x,z,scale)) continue
      put({kind:'tree',x,z,a:round(random()*TAU),scale,woodland:true})
    }
  }
}
