import {northExit,applyNorthExitGrade,northExitFloor} from '../sites/bragaNorthExit.mjs'
import {dSegment2,inside,mix,smoothstep} from '../adapters/math.mjs'
import {INCLINE,railLocal} from '../adapters/incline.mjs'
import {localHill} from '../adapters/hills.mjs'
import {world as city} from '../dist/world.js'
import {columns,rows,west,north,step,grade} from '../dist/terrain.js'
import {along,across,depression} from '../dist/crossing.js'
import {mappedPond,parkHeight} from './parkTerrain.mjs'
import {districtSamples,filteredSurvey,outsideHeight,readSurvey} from './terrainSurvey.mjs'
import {fitCamber,fitStrip,joinGrades,sourcePath,streetGrade} from './streetGrade.mjs'
import {fitPicoto} from './picotoGrade.mjs'
import {fitAthletics} from '../sites/athletics.mjs'
import {bridgeProfiles,fitBridges,clearDecks} from './bridgeGrade.mjs'
import {fitBomRoads} from './bomRoadGrade.mjs'
import {fitSameiro} from './sameiroGrade.mjs'
import {fitStation,fitBuffers} from './stationGrade.mjs'
import {local as minhoLocal,xy as minhoXY,drop as minhoDrop} from '../adapters/minhocenter.mjs'

// The raised outer walk and the submerged bank can share a triangle.
// Constrain the wet side only, at every change of facet around the rim.
// A linear facet cannot peak between these crossings.
function fitShore(grid,{rings,bridges,level}){
  const landings=bridges.flatMap(({path})=>[path.slice(0,2),path.slice(-2)])
  const rim=rings[0],changes=new Map()
  function check(x,z){
    const excess=grade(grid,x,z)-level
    if(excess<-.005) return
    const u=(x-west)/step,v=(z-north)/step,i=Math.floor(u),j=Math.floor(v)
    const a=u-i,b=v-j,k=i+j*columns
    const weights=[[k,1-Math.max(a,b)],[k+columns+1,Math.min(a,b)],[k+(a>b?1:columns),Math.abs(a-b)]]
    for(const [index,w] of weights.sort((l,r)=>r[1]-l[1])){
      const px=west+index%columns*step,pz=north+Math.floor(index/columns)*step
      if(w<.01||!inside(px,pz,rings)||landings.some(([x,z])=>Math.hypot(x-px,z-pz)<=step*Math.SQRT2)) continue
      changes.set(index,Math.max(changes.get(index)??0,(excess+.01)/w))
      break
    }
  }
  for(let i=0,j=rim.length-2;i<rim.length;j=i,i+=2){
    const x=rim[j],z=rim[j+1],dx=rim[i]-x,dz=rim[i+1]-z
    check(x,z)
    for(const [s,d] of [[x,dx],[z,dz],[x-z,dx-dz]])
      for(let k=Math.floor(Math.min(s,s+d)/step)+1;k*step<Math.max(s,s+d);k++){
        const t=(k*step-s)/d
        check(x+dx*t,z+dz*t)
      }
  }
  for(const [k,d] of changes) grid[k]-=d
}

// Two narrow links run down from the dry perimeter to the lake. Spread
// the rise across their length while holding both ends, including the
// cross path beside the second landing. Only adjust dry-side vertices.
function fitLakeWalks(grid,lake){
  for(const [i,{from:[x,z],end,flat}] of lake.approachPads.entries()){
    const {path,landing}=lake.bridges[i],[u,v]=end?path.slice(-2):path
    const dx=u-x,dz=v-z,len=Math.hypot(dx,dz),high=grade(grid,x,z),low=landing[end]-.156
    const l=Math.floor((Math.min(x,u)-4-west)/step),r=(Math.max(x,u)+4-west)/step
    const t=Math.floor((Math.min(z,v)-4-north)/step),b=(Math.max(z,v)+4-north)/step
    for(let j=t;j<=b;j++) for(let a=l;a<=r;a++){
      const px=west+a*step,pz=north+j*step,s=((px-x)*dx+(pz-z)*dz)/len
      if(s<=flat||s>len-.6||Math.abs((px-x)*dz-(pz-z)*dx)>3.8*len||
        Math.hypot(px-u,pz-v)<2.1||inside(px,pz,lake.rings)) continue
      grid[j*columns+a]=mix(high,low,(s-1.6)/(len-2.2))
    }
  }
}

// Modelled floors, water, openings and abutments must be fitted *before*
// the importer seats buildings and bakes the walkable and distant surfaces.
// Each pad has a hard contact area and a soft shoulder in world metres.
function fitSites(world,reference,ground,fixed){
  const legacy=parkHeight(world)
  function patch(left,top,right,bottom,fade,distance,height){
    const l=Math.max(0,Math.ceil((left-west-fade)/step)),r=Math.min(columns-1,(right-west+fade)/step)
    const t=Math.max(0,Math.ceil((top-north-fade)/step)),b=Math.min(rows-1,(bottom-north+fade)/step)
    for(let j=t;j<=b;j++) for(let i=l;i<=r;i++){
      const x=west+i*step,z=north+j*step,k=i+j*columns,d=distance(x,z)
      if(d>=fade||fixed[k]) continue
      ground[k]=mix(height(x,z),ground[k],smoothstep(0,fade,d))
      if(d<=0) fixed[k]=1
    }
  }
  function level({x,z},radius,fade){
    const y=grade(reference,x,z)
    patch(x-radius,z-radius,x+radius,z+radius,fade,(a,b)=>Math.hypot(a-x,b-z)-radius,()=>y)
  }
  function adapted(site,radius,fade){
    const {x,z}=site,shift=grade(reference,x,z)-legacy(x,z)
    patch(x-radius,z-radius,x+radius,z+radius,fade,(a,b)=>Math.hypot(a-x,b-z)-radius,
      (a,b)=>legacy(a,b)+shift)
  }
  // The connected historic plazas, thresholds and interiors were built
  // together. Retain their relative grade and align the group to the MDT.
  const [l,t,r,b]=city.terrain.centre
  const corrections=[]
  for(let z=t;z<=b;z+=24) for(let x=l;x<=r;x+=24)
    corrections.push(grade(reference,x,z)-legacy(x,z))
  const shift=corrections.sort((a,b)=>a-b)[corrections.length>>1]
  patch(l,t,r,b,48,(x,z)=>Math.max(l-x,t-z,x-r,z-b),(x,z)=>legacy(x,z)+shift)
  adapted(city.market,64,28)
  fitStation(city.station,reference,patch,level)
  adapted(city.guadalupe,14,16)
  level(city.ponteGarden,11,12)
  level(city.ponte,10,9)
  fitPicoto(city.picoto,reference,ground,fixed)
  fitAthletics(city.athletics,patch)
  const sameiro=city.sameiro,cs=Math.cos(sameiro.angle),sn=Math.sin(sameiro.angle)
  const summit=grade(reference,sameiro.x,sameiro.z)
  patch(sameiro.x-60,sameiro.z-60,sameiro.x+60,sameiro.z+60,14,(x,z)=>{
    const u=(x-sameiro.x)*cs+(z-sameiro.z)*sn,v=(z-sameiro.z)*cs-(x-sameiro.x)*sn
    return Math.max(Math.abs(u)-22,v-7,-v-55)
  },()=>summit)
  // The lower deck is cut once by crossing.ts. Use the supported upper
  // road here, never a second depression from the bare-earth product.
  const {x,z,span,end,half,drop}=city.crossing,deck=grade(reference,x,z)
  patch(x-end-22,z-end-22,x+end+22,z+end+22,12,
    (a,b)=>Math.max(Math.abs(along(a,b))-end-9,Math.abs(across(a,b))-half-3.5),
    (a,b)=>{
      // Both open João XXI approaches rise 7.4% away from the portals.
      // Ease into that gradient over the first five metres on either side.
      const s=along(a,b),d=Math.max(0,Math.abs(s)-span)
      const rise=.074*(d<5?d*d/10:d-2.5)
      const crown=.025*across(a,b)*(1-smoothstep(0,span,Math.abs(s)))
      return deck+rise+crown+depression(s)-drop
    })

  function bank(rings,margin,height){
    const p=rings[0],xs=p.filter((_,i)=>!(i%2)),zs=p.filter((_,i)=>i%2)
    patch(Math.min(...xs)-margin,Math.min(...zs)-margin,Math.max(...xs)+margin,Math.max(...zs)+margin,18,
      (x,z)=>{
        if(inside(x,z,[p])) return 0
        let d=Infinity
        for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
          d=Math.min(d,dSegment2(x,z,p[j],p[j+1],p[i],p[i+1]))
        return Math.sqrt(d)-margin
      },height)
  }
  // Keep the relative clearance at the two timber bridges and the island.
  const lake=city.ponteLake
  const shore=(x,z)=>legacy(x,z)+lake.level-lake.sourceLevel
  bank(lake.rings,2.7,shore)
  for(const {path} of lake.bridges) for(const [x,z] of [path,path.slice(-2)])
    patch(x-5,z-5,x+5,z+5,4,(a,b)=>Math.hypot(a-x,b-z)-step*Math.SQRT2,shore)
  for(const pond of city.bom.ponds) bank(mappedPond(world,pond).rings,step*Math.SQRT2+.2,()=>pond.level)
  // The buildings beside the forecourt span two sides of the hill. Hold
  // their entire footprint and one interpolation cell at the local terrace
  // datum so the surveyed hillside cannot cut diagonally through a facade.
  for(const {level,hosts} of city.bom.terraces) for(const id of hosts)
    bank(world.byId.get(id).rings,step*Math.SQRT2+.2,()=>level)
  const stairs=city.escadaria
  patch(INCLINE.x-30,stairs.z-120,stairs.x+220,stairs.z+110,36,(x,z)=>{
    const {u,v}=localHill(x,z),rail=railLocal(x,z)
    const steps=Math.max(Math.abs(u)-22,-v-78,v-79)
    const court=Math.max(-56-u,u-64,60-v,v-191)
    const line=Math.max(Math.abs(rail.v)-12,-rail.u-19,rail.u-INCLINE.length-12)
    const crossing=Math.max(-u-73,u-44,-v-52,v-29)
    return Math.min(steps,court,line,crossing)
  },legacy)
}

export function districtTerrain(world){
  const survey=readSurvey(undefined,world),reference=districtSamples(survey),sheet=filteredSurvey(survey)
  const natural=districtSamples(sheet),ground=natural.slice(),fixed=new Uint8Array(ground.length)
  const bridges=bridgeProfiles(world),{decks}=bridges
  const kind=streetGrade(world,reference,ground,decks)
  fitSites(world,reference,ground,fixed)
  // Some snapshot ways use the underground flag for the entire length
  // of an open cutting. Only expose links verified against the survey.
  const openCuts=new Set()
  for(const route of city.terrain.routes) if(route.openCut){
    const {p,road}=sourcePath(world,route)
    if(!road.underground) throw Error('Review exposed carriageway at '+route.location)
    openCuts.add(road.index)
    fitStrip(p,road.width,route.profile,ground,fixed,1.65,3)
  }
  fitBridges(bridges,ground,fixed)
  fitSameiro(world,reference,ground,fixed)
  for(const route of city.terrain.routes){
    if(route.openCut) continue
    const {p,road}=sourcePath(world,route)
    fitStrip(p,road.width,route.profile,ground,fixed,route.kind>=6?3.2:1.75)
  }
  fitBomRoads(world,reference,ground,fixed)
  joinGrades(ground,natural,kind,fixed)
  for(let pass=0;pass<2;pass++){
    fitCamber(world,ground,fixed,decks)
    joinGrades(ground,natural,kind,fixed)
  }
  clearDecks(bridges,ground)
  fitBuffers(city.station,ground)
  fitLakeWalks(ground,city.ponteLake)
  fitShore(ground,city.ponteLake)
  // Level the open parking terrace to the surveyed entrance. Feather
  // into the existing roundabout and perimeter streets on the same grid.
  const level=grade(ground,...minhoXY(0,0))
  const [cx,cz]=minhoXY(62,60)
  for(let j=Math.floor((cz-north-140)/step);j<(cz-north+140)/step;j++)
    for(let i=Math.floor((cx-west-140)/step);i<(cx-west+140)/step;i++){
      const [u,v]=minhoLocal(west+i*step,north+j*step)
      const edge=Math.max(-14-u,u-148,-v-5,v-113)
      if(edge<14) ground[j*columns+i]=mix(level,ground[j*columns+i],smoothstep(0,14,edge))
      // Robert Smith passes the foot of the deck. Keep the ring close to
      // that datum, then blend back into the survey beyond the approaches.
      // The visible vertical break is built by minhoLot inside the cut.
      const streetEdge=Math.max(-74-u,u+19,-v-8,v-116)
      if(streetEdge<21){
        const road=level-(minhoDrop-.1)
        const target=mix(road,level,smoothstep(-30,-22,u))
        const blend=smoothstep(0,21,streetEdge)
        ground[j*columns+i]=mix(target,ground[j*columns+i],blend)
      }
    }
  // Match the north threshold on the shared terrain, paving and walking grid.
  const site=city.commercial.find(s=>s.id===northExit.mall)
  const plan=city.malls.find(p=>p.id===northExit.mall)
  applyNorthExitGrade(ground,{west,north,step,columns,rows},site,plan,
    northExitFloor(site,plan,(x,z)=>grade(ground,x,z)))
  const grid=Array.from(ground,y=>Math.round(y*1000)/1000)
  // Keep the parapet only on an exposed edge. Islands and approaches
  // merge with the surrounding footway and must remain open to walkers.
  for(const {deck} of bridges.parts) for(const edge of deck.rim??[]){
    const [a,b]=edge
    if((a[1]+b[1])/2-grade(grid,(a[0]+b[0])/2,(a[2]+b[2])/2)<1.1) edge[2]=0
  }
  const height=(x,z)=>x<west||z<north||x>west+(columns-1)*step||z>north+(rows-1)*step
    ?outsideHeight(sheet,x,z):grade(grid,x,z)
  return {grid,height,decks,openCuts}
}
