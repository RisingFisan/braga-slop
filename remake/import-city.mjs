import {loadWorld} from '../tools/snapshot.mjs'
import {cell,cellSize} from './dist/cells.js'
import {districtKeys} from './dist/district.js'
import {world as manifest} from './dist/world.js'
import {Walls} from './dist/walk.js'
import {frontageEdge,locateVenue,point} from './dist/cafe.js'
import {compileScenery,trafficData} from './scenery.mjs'
import {skyline} from './skyline.mjs'

import {sampleGrid,grade,step,west,north} from './dist/terrain.js'

export function importCity(){
  const world = loadWorld()
  const grid=sampleGrid((x,z)=>world.height(x,z))
  const chunks = new Map(districtKeys().map(key=>[key,{buildings:[],roads:[]}]))
  let buildingCount=0
  const sites=[manifest.cafe,...manifest.venues],venues={}
  for (const [row,b] of world.allBuildings.entries()) {
    const [a,c] = cell(b.minX,b.minZ), [d,e] = cell(b.maxX,b.maxZ)
    if(!chunks.has(`${Math.max(a,west/cellSize)},${Math.max(c,north/cellSize)}`)||d*cellSize<west||e*cellSize<north) continue
    buildingCount++
    // Bound every triangle touched by the footprint, including long uphill walls.
    let low=Infinity, high=-Infinity
    for(let x=Math.floor(b.minX/step)*step;x<=b.maxX+step;x+=step)
      for(let z=Math.floor(b.minZ/step)*step;z<=b.maxZ+step;z+=step){
        const y=grade(grid,x,z)
        low=Math.min(low,y)
        high=Math.max(high,y)
      }
    const base=(low+high)/2
    const building={row,id:b.id,base,low,rings:b.rings,height:b.height,floors:b.floors,roof:b.roof}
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
  for(const site of sites) if(!venues[site.id]) throw Error('Missing host for '+site.name)
  let segments=0
  const overview=[],sources=[]
  for (const road of world.roads) {
    const {p,width,kind,underground,index,info}=road
    if (underground||kind>9) continue
    // Preserve direction and access when a road is split across streaming cells.
    const excluded=road.gated||road.track||road.island||road.style===2||
      !!(info&128)||['private','no'].includes(road.meta?.[3])
    const activity=excluded?null:trafficData(road)
    for (let i=2;i<p.length;i+=2) {
      const [x,z,u,v] = p.slice(i-2,i+2)
      const source={x,z,u,v,width,kind,id:index,activity,name:road.name,way:road.meta?.[0]}
      const pad=width/2+.24
      const [a,c]=cell(Math.min(x,u)-pad,Math.min(z,v)-pad)
      const [b,d]=cell(Math.max(x,u)+pad,Math.max(z,v)+pad)
      let added=false
      for(let i=a;i<=b;i++) for(let j=c;j<=d;j++){
        const chunk=chunks.get(i+','+j)
        if(!chunk) continue
        chunk.roads.push(source)
        added=true
      }
      if(added){segments++;sources.push(source)}
      if(added&&kind<=4) overview.push([x,z,u,v,width])
    }
  }
  // Attach crossing context once per segment, including both sides of a
  // cell boundary and both approaches when the crossing sits on a bend.
  const access=compileScenery(world,chunks)
  for(const road of sources){
    const {x,z,u,v,width}=road,dx=u-x,dz=v-z
    const crossings=access.get(road.id)?.filter(q=>{
      const t=Math.max(0,Math.min(1,((q.x-x)*dx+(q.z-z)*dz)/(dx*dx+dz*dz)))
      return Math.hypot(q.x-x-t*dx,q.z-z-t*dz)<=width/2+q.length/2+.15
    })
    if(crossings?.length) road.crossings=crossings
  }
  return {chunks,metadata:{grid,cafe:venues.cafe,venues,overview,skyline:skyline(world)},segments,buildingCount}
}
