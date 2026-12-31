import {routeIndex} from './routing.mjs'
import {roundaboutProfiles} from './roundaboutProfiles.mjs'
import {loadWorld} from '../../tools/snapshot.mjs'
import {cell,cellSize} from '../dist/cells.js'
import {districtKeys} from '../dist/district.js'
import {world as manifest,heritageHost,landmarkKey} from '../dist/world.js'
import {Walls} from '../dist/walk.js'
import {frontageEdge,locateVenue,point} from '../dist/cafe.js'
import {compileScenery,trafficData} from './scenery.mjs'
import {skyline} from './skyline.mjs'
import {mapFootprints,mapLandcover} from './map-footprints.mjs'
import {compileRailway,railShed} from '../sites/railway.mjs'
import {markPartyWalls} from './party-walls.mjs'
import {bakeSkyAO} from './sky-ao.mjs'

import {grade,step,west,north} from '../dist/terrain.js'
import {districtTerrain} from './districtTerrain.mjs'
import {sameiroPaths} from '../sites/sameiroSteps.mjs'
import {roadFinish} from '../dist/groundCover.js'
import {Finish} from '../sites/finishes.mjs'
import {landmarkPath} from './sidewalk-plan.mjs'

export function importCity(){
  const world = loadWorld()
  const {grid,height,decks,openCuts}=districtTerrain(world)
  const chunks = new Map(districtKeys().map(key=>[key,{buildings:[],roads:[]}]))
  compileRailway(world,chunks,grid)
  let buildingCount=0
  const sites=[manifest.cafe,...manifest.venues],venues={}
  for (const [row,source] of world.allBuildings.entries()) {
    const b=heritageHost(source)
    if(!b||railShed(b)) continue
    const wing=manifest.commercial.find(s=>s.wing&&s.building===b.id)?.wing
    const xs=wing?.filter((_,i)=>!(i%2))??[],zs=wing?.filter((_,i)=>i%2)??[]
    const [a,c]=cell(Math.min(b.minX,...xs),Math.min(b.minZ,...zs))
    const [d,e]=cell(Math.max(b.maxX,...xs),Math.max(b.maxZ,...zs))
    if(!chunks.has(`${Math.max(a,west/cellSize)},${Math.max(c,north/cellSize)}`)||d*cellSize<west||e*cellSize<north) continue
    buildingCount++
    // Bound every triangle touched by the footprint, including long uphill walls.
    // Keep the reviewed court and garden elevations on the full palace datum
    // even after handing the western frontage to the Braganças model.
    const bounds=b.id===manifest.paco.building?source:b
    let low=Infinity, high=-Infinity
    for(let x=Math.floor(bounds.minX/step)*step;x<=bounds.maxX+step;x+=step)
      for(let z=Math.floor(bounds.minZ/step)*step;z<=bounds.maxZ+step;z+=step){
        const y=grade(grid,x,z)
        low=Math.min(low,y)
        high=Math.max(high,y)
      }
    const base=(low+high)/2
    const building={row,id:b.id,base,low,rings:b.rings,height:b.height,floors:b.floors,roof:b.roof,exterior:b.exterior}
    if(b.seed&&landmarkKey(b)!==undefined) building.seed=b.seed
    const site=sites.find(s=>s.building===b.id)
    if(site){
      if(venues[site.id]) throw Error('Ambiguous host for '+site.name)
      const floor=(x,z)=>grade(grid,x,z)
      const room=locateVenue({...site,edge:frontageEdge(site,b.rings[0])},b.rings[0],floor)
      const walls=new Walls([building],0)
      for(let u=-room.halfWidth;u<=room.halfWidth+.001;u+=.1)
        for(let v=.1;v<=room.depth+.001;v+=.1){
          const p=point(room,u,v)
          if(walls.clear(p)||floor(p.x,p.z)>=room.y||room.y+manifest.cafe.ceiling+.28>base+b.height)
            throw Error('Review room fit for '+site.name+' at '+u+','+v)
        }
      building.venue=venues[site.id]=room
    }
    for (let x=a;x<=d;x++) for (let z=c;z<=e;z++)
      chunks.get(`${x},${z}`)?.buildings.push(building)
  }
  markPartyWalls(chunks,manifest)
  for(const site of sites) if(!venues[site.id]) throw Error('Missing host for '+site.name)
  const rings=roundaboutProfiles(world.roads)
  let segments=0
  const overview=[],sources=[],streetNames=new Map()
  const prado=new Set([77740845,1495489343,1495489352,1495489372,1495489377])
  for (const road of world.roads) {
    const {width,underground,index,info}=road
    // The airstrip uses asphalt without a street traffic graph. The Prado
    // deck carries both its carriageway and the four pedestrian traces.
    const airfield=road.kind===12,kind=airfield?4:road.kind
    if ((underground&&!openCuts.has(index))||kind>9) continue
    const p=landmarkPath(road)
    // The original Picoto paths still carry network identity. Only the
    // fitted timber model should draw the walk and the summit platform.
    const replaced=prado.has(road.meta?.[0])||road.meta?.[0]===166257079||kind>=6&&sameiroPaths.some(([x,z,u,v])=>
      x===p[0]&&z===p[1]&&u===p.at(-2)&&v===p.at(-1)||
      u===p[0]&&v===p[1]&&x===p.at(-2)&&z===p.at(-1))||
      kind===8&&road.name==='Miradouro do Picoto'&&p[0]===893.4&&p[1]===1347.6
    // Preserve direction and access when a road is split across streaming cells.
    const excluded=airfield||road.gated||road.track||road.island||road.style===2||
      !!(info&128)||['private','no'].includes(road.meta?.[3])
    const finish=airfield?Finish.asphalt:roadFinish(road)
    const activity=excluded?null:trafficData(road)
    for (let i=2;i<p.length;i+=2) {
      const [x,z,u,v] = p.slice(i-2,i+2)
      const source={x,z,u,v,width,kind,id:index,activity,finish,name:road.name,way:road.meta?.[0]}
      if(replaced) source.replaced=true
      const deck=decks.get(index)?.get(i)
      if(deck) source.deck=deck
      const pad=deck?Math.max(deck.walk?12:0,width+2*(deck.verge??.5)):width/2+.24
      const profile=rings.get(index)?.get(i)
      if(profile&&!deck&&!replaced) source.curve=profile
      let left=Math.min(x,u)-pad,right=Math.max(x,u)+pad,top=Math.min(z,v)-pad,bottom=Math.max(z,v)+pad
      if(source.curve) for(const [cx,cz,,,w] of source.curve){
        left=Math.min(left,cx-w-.24)
        right=Math.max(right,cx+w+.24)
        top=Math.min(top,cz-w-.24)
        bottom=Math.max(bottom,cz+w+.24)
      }
      const [a,c]=cell(left,top)
      const [b,d]=cell(right,bottom)
      let added=false
      for(let i=a;i<=b;i++) for(let j=c;j<=d;j++){
        const chunk=chunks.get(i+','+j)
        if(!chunk) continue
        chunk.roads.push(source)
        added=true
      }
      if(added){
        segments++
        sources.push(source)
        const segment=[x,z,u,v,width]
        if(road.name){
          if(!streetNames.has(road.name)) streetNames.set(road.name,streetNames.size)
          segment.push(streetNames.get(road.name))
        }
        overview.push(segment)
      }
    }
  }
  // The rendered tunnel is a separate lower surface. Include only its
  // verified one-way links in the map, never as streets on the gardens.
  const bores=[]
  for(const way of [132951671,235834891]){
    const road=world.roads.find(r=>r.meta?.[0]===way)
    if(!road?.underground||!(road.flags&1)) throw Error('Review tunnel direction '+way)
    const {p,width,name}=road
    if(!streetNames.has(name)) streetNames.set(name,streetNames.size)
    for(let i=2;i<p.length;i+=2){
      const [x,z,u,v]=p.slice(i-2,i+2)
      bores.push(sources.length)
      sources.push({x,z,u,v,width,bore:true})
      overview.push([x,z,u,v,width,streetNames.get(name)])
    }
  }
  // Attach crossing context once per segment, including both sides of a
  // cell boundary and both approaches when the crossing sits on a bend.
  const access=compileScenery(world,chunks,openCuts)
  for(const road of sources){
    const {x,z,u,v,width}=road,dx=u-x,dz=v-z
    const crossings=access.get(road.id)?.filter(q=>{
      const t=Math.max(0,Math.min(1,((q.x-x)*dx+(q.z-z)*dz)/(dx*dx+dz*dz)))
      return Math.hypot(q.x-x-t*dx,q.z-z-t*dz)<=width/2+q.length/2+.15
    })
    if(crossings?.length) road.crossings=crossings
  }
  return {chunks,metadata:{routing:{...routeIndex(sources,(x,z)=>grade(grid,x,z)),bores},grid,cafe:venues.cafe,venues,overview,footprints:mapFootprints(chunks),landcover:mapLandcover(world,chunks,grid),
    streetNames:[...streetNames.keys()],skyline:skyline(world,chunks,grid,height),skyAO:bakeSkyAO(world,grid)},segments,buildingCount}
}
