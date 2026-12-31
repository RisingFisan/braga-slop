import {bounds,districtKeys} from '../dist/district.js'
import {cell,cellSize} from '../dist/cells.js'
import {grade} from '../dist/terrain.js'
import {heritageHost,landmarkKey,world as manifest} from '../dist/world.js'
import {tree} from '../dist/tree.js'
import {Finish} from '../sites/finishes.mjs'
import {Color} from 'three'
import {railShed} from '../sites/railway.mjs'
import {hash,inside} from '../adapters/math.mjs'
import {groundAreas} from './sidewalk-plan.mjs'
import {replacedPool} from './parkTerrain.mjs'
import {episcopalRoofs} from '../sites/promenade.mjs'
import {plaster as wallPlaster} from '../dist/buildings.js'
import {bake} from '../dist/buildings.js'
import {storeys} from '../dist/architecture.js'

const roofTiles=[0xc46b49,0xd58459,0xb65a42,0xd78d67],flatRoof=0xc4b9a2
const roofShapeCodes={flat:0,hipped:1,gabled:2,gabled_row:2,skillion:3,pyramidal:4,dome:5,round:6}
function buildingRoofTint(b,pitched){
  if(b.exterior?.roof) return b.exterior.roof
  if(!pitched) return flatRoof
  const seed=b.id||Math.round((b.minX+b.maxX)*5)*31+Math.round((b.minZ+b.maxZ)*5)
  return roofTiles[(seed^(seed>>>7))&3]
}
function roofCodeOf(b,pitched){
  const shape=b.exterior?.shape
  if(shape&&Object.hasOwn(roofShapeCodes,shape)) return roofShapeCodes[shape]
  return pitched?1:0
}
function ringArea(ring){
  let area=0
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2) area+=ring[j]*ring[i+1]-ring[i]*ring[j+1]
  return Math.abs(area)/2
}
function simplifyRing(ring,eps=0.45,minVerts=4){
  const cur=[]
  for(let i=0;i<ring.length;i+=2) cur.push([ring[i],ring[i+1]])
  while(cur.length>minVerts){
    let bestErr=Infinity,bestIdx=-1
    const n=cur.length
    for(let i=0;i<n;i++){
      const a=cur[(i-1+n)%n],b=cur[i],c=cur[(i+1)%n]
      const dx=c[0]-a[0],dz=c[1]-a[1],l2=dx*dx+dz*dz
      const err=l2<1e-9?Math.hypot(b[0]-a[0],b[1]-a[1]):Math.abs((b[0]-a[0])*dz-(b[1]-a[1])*dx)/Math.sqrt(l2)
      if(err<bestErr){bestErr=err;bestIdx=i}
    }
    if(bestErr>=eps) break
    cur.splice(bestIdx,1)
  }
  const out=[]
  for(const [x,z] of cur) out.push(Math.round(x*10)/10,Math.round(z*10)/10)
  return out
}
function bakedLandmarkHeight(b,y,low,row,grid){
  try{
    const pkt=bake({...b,base:y,low,row},grid)
    const p=pkt.positions,idx=pkt.indices
    const triCount=idx?idx.length:p.length/3
    const samples=[]
    let totalArea=0
    for(let i=0;i+2<triCount;i+=3){
      const a=(idx?idx[i]:i)*3,c=(idx?idx[i+1]:i+1)*3,d=(idx?idx[i+2]:i+2)*3
      const e1x=p[c]-p[a],e1y=p[c+1]-p[a+1],e1z=p[c+2]-p[a+2]
      const e2x=p[d]-p[a],e2y=p[d+1]-p[a+1],e2z=p[d+2]-p[a+2]
      const nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x
      const len=Math.hypot(nx,ny,nz)
      if(len<1e-4||ny/len<=0.55) continue
      const cy=(p[a+1]+p[c+1]+p[d+1])/3-y
      if(cy<=1.5) continue
      const area=len*0.5
      samples.push({y:cy,area})
      totalArea+=area
    }
    if(!samples.length) return b.height
    samples.sort((a,b)=>a.y-b.y)
    let acc=0,target=totalArea*0.85,chosen=samples.at(-1).y
    for(const s of samples){
      acc+=s.area
      if(acc>=target){chosen=s.y;break}
    }
    return Math.max(2.2,Math.min(60,chosen))
  }catch{
    return b.height
  }
}
function pushBlock(tile,block,wallTint,roofTint,floors,height){
  tile.blocks.push(block)
  ;(tile.styles??=[]).push(wallTint,roofTint,(floors<<12)|Math.min(4095,Math.max(0,Math.round(height*10))))
}
function pushPoly(tile,rings,top,low,roofCode,wallTint,roofTint,floors,height,key){
  const entry=[rings,top,low,roofCode,wallTint,roofTint,(floors<<12)|Math.min(4095,Math.max(0,Math.round(height*10)))]
  if(key!==undefined) entry.push(key)
  ;(tile.polys??=[]).push(entry)
}

// Measure each shared detailed tree variant once. Keep only the crown
// envelope and mean leaf colour, including the surveyed species.
const shapes=new WeakMap()
function crownShape({x,z,woodland,species}){
  const [west,north,east,south]=manifest.hortasStreet.garden
  const pruned=x>=west&&x<=east&&z>=north&&z<=south
  const model=tree(Math.abs(Math.round(31*x+47*z)),pruned,!!woodland,species)
  let shape=shapes.get(model)
  if(shape) return shape
  const {positions:p,colors:c,masonry}=model
  let height=0,radius=0,r=0,g=0,b=0,n=0
  for(let i=0;i<p.length;i+=3) if(masonry[i/3]===Finish.foliage){
    height=Math.max(height,p[i+1])
    radius=Math.max(radius,Math.hypot(p[i],p[i+2]))
    r+=c[i];g+=c[i+1];b+=c[i+2];n++
  }
  shape={height,radius,tint:new Color(r/n,g/n,b/n).getHex()}
  shapes.set(model,shape)
  return shape
}

// Keep a real tree as the anchor of each inferred stand. The 12 m bins
// divide a cell exactly, including on the negative side of the origin.
// Local centimetres, signed height (negative for pine) and radius in
// decimetres, then sRGB tint. No per-tree mesh data crosses to the viewer.
function crowns(props,left,top){
  const stands=new Map()
  for(const prop of props){
    if(prop.kind!=='tree'||manifest.blcs.pollards.some(([x,z])=>prop.x===x&&prop.z===z)) continue
    const shape=crownShape(prop),height=shape.height*prop.scale
    const pine=prop.species==='pine'||(!prop.species&&prop.woodland&&shape.height>9)
    const slot=Math.floor((prop.x-left)/12)+8*Math.floor((prop.z-top)/12)+(pine?64:0)
    const stand=stands.get(slot)
    if(!stand||height>stand.height)
      stands.set(slot,{prop,shape,height,pine,count:(stand?.count??0)+1})
    else stand.count++
  }
  const packed=[]
  for(const {prop:{x,z,scale},shape,height,pine,count} of stands.values()){
    const radius=shape.radius*scale+Math.min(count-1,3)*.95
    packed.push(Math.round((x-left)*100),Math.round((z-top)*100),Math.round(height*10)*(pine?-1:1),Math.round(radius*10),shape.tint)
  }
  return packed
}

// Sample the original polygons, including their holes. Water takes priority
// over the lawns enclosing it, as it does in compileScenery. One character
// per terrain vertex lets the GPU interpolate across plot and cell edges.
function clipRoad(x0,z0,x1,z1,left,top,right,bottom){
  const dx=x1-x0,dz=z1-z0
  let t0=0,t1=1
  const clip=(p,q)=>{
    if(p===0) return q>=0
    const r=q/p
    if(p<0){if(r>t1) return false;if(r>t0) t0=r}
    else{if(r<t0) return false;if(r<t1) t1=r}
    return true
  }
  if(!clip(-dx,x0-left)||!clip(dx,right-x0)||!clip(-dz,z0-top)||!clip(dz,bottom-z0)) return
  const ax=x0+dx*t0,az=z0+dz*t0,bx=x0+dx*t1,bz=z0+dz*t1
  if(Math.hypot(bx-ax,bz-az)<2.5) return
  return [ax,az,bx,bz]
}
function packRoads(roads,left,top){
  if(!roads?.length) return
  const right=left+cellSize,bottom=top+cellSize
  const seen=new Set(),out=[]
  for(const r of roads){
    if(r.replaced||r.kind>5||r.width<4.2) continue
    const clipped=clipRoad(r.x,r.z,r.u,r.v,left,top,right,bottom)
    if(!clipped) continue
    const ax=Math.round((clipped[0]-left)*10),az=Math.round((clipped[1]-top)*10)
    const bx=Math.round((clipped[2]-left)*10),bz=Math.round((clipped[3]-top)*10)
    const key=ax<bx||ax===bx&&az<=bz?`${ax},${az},${bx},${bz}`:`${bx},${bz},${ax},${az}`
    if(seen.has(key)) continue
    seen.add(key)
    out.push(ax,az,bx,bz,Math.round(r.width*10),r.kind)
  }
  return out.length?out:undefined
}
function landscape(world,chunk,left,top,hasGrid,height){
  const tile={blocks:[]}
  const roads=packRoads(chunk?.roads,left,top)
  if(roads) tile.roads=roads
  const areas=groundAreas(world,left,top).filter(a=>!replacedPool(a))
  function kindAt(x,z){
    let kind=0
    for(const a of areas){
      if(a.kind<1||a.kind>9||x<a.minX||x>a.maxX||z<a.minZ||z>a.maxZ||!inside(x,z,a.rings)) continue
      if(a.kind===1||a.kind===9) return 1
      // Spatial queries can enumerate overlapping parcels in different
      // orders on opposite sides of the very same edge.
      kind=Math.max(kind,a.kind)
    }
    return kind
  }
  // The resident three-metre grid already contains all playable heights.
  // Only the outer apron needs a separate coarse elevation array.
  if(!hasGrid) tile.ground=[]
  let cover=''
  const trees=crowns(chunk?.props??[],left,top)
  for(let z=0;z<=cellSize;z+=12) for(let x=0;x<=cellSize;x+=12){
    tile.ground?.push(Math.round(height(left+x,top+z)*10)/10)
    cover+=kindAt(left+x,top+z)
    // Outside the compiled district no detailed trees exist. Retain just
    // one local metre index per inferred stand inside mapped woodland.
    if(!chunk&&x<cellSize&&z<cellSize){
      const seed=hash(left+x,top+z),dx=x+3+seed%7,dz=z+3+(seed>>>8)%7
      if(kindAt(left+dx,top+dz)===2) (tile.wood??=[]).push(dx+dz*cellSize)
    }
  }
  if(/[1-9]/.test(cover)) tile.cover=cover
  if(trees.length) tile.crowns=trees
  return tile
}

// A round mass adds its side count, wall tint and successive profile rings
// (rise above the eaves, fraction of the footprint radius, surface tint).
const drum=(sides,wall,...rings)=>[0,sides,wall,...rings.flat()]
const dome=(rise,tint)=>[[rise*.5,.866,tint],[rise*.866,.5,tint],[rise,0,tint]]
const gable=(rise,tint)=>[1,rise,tint]
const stone=0xafa79b,plaster=0xf5ebd7

function waterHouse(site,ring){
  const c=Math.cos(site.angle),s=Math.sin(site.angle),u=[],v=[]
  for(let i=0;i<ring.length;i+=2){
    const dx=ring[i]-site.x,dz=ring[i+1]-site.z
    u.push(dx*c+dz*s)
    v.push(dz*c-dx*s)
  }
  const span=p=>Math.max(...p)-Math.min(...p)
  return [[0,0,span(u),span(v),2.36,...drum(ring.length/2,site.tint,
    [.74,.8,stone],[1.29,.46,stone],[1.49,.18,stone],[1.92,.21,stone],[2.38,0,stone])]]
}

// Orient each distant block to the longest edge of its source footprint.
// No windows, interior plans, collision or activity go into this outer ring.
export function skyline(world,chunks,grid,heightAt=(x,z)=>world.height(x,z)){
  const tiles={}
  // Local centre, span and roofline in the corresponding model's frame.
  const [modern,old]=manifest.station.exteriors
  // The courtyard stays an editable, tile-owned building. Split its
  // inferred masses around the court and the separately streamed wing.
  const court={site:manifest.paco,masses:[
    [-22.55,-6,8.4,40.5],[-.8,-30.1,43,20.6],[25,-14.5,14.2,57.8],
    [-23.8,-45,10.4,36],[-29.5,-63.7,17,8.7],[-17,-70,24.6,11.8]
  ]}
  const models=new Map([
    [manifest.promenade.find(s=>s.id==='episcopal'),episcopalRoofs.map(([x,z,w,d])=>[x,z,w,d,12.48])],
    [manifest.cathedral,[[0,-25,20,50,16],[0,-41,33,11,14],[0,-54,16,17,15],[-7,-3,6,6,29],[7,-3,6,6,29]]],
    [manifest.arcada,[[0,-7.6,56.6,15,11],[-.41,-18,41,6,11],[15.1,-15.3,4.7,4.7,22],[-18.8,-10,17.4,10,14]]],
    [manifest.municipal,[[0,-8.25,38.44,16.5,14]]],
    [manifest.castelo,[[-27,-9,68,18,11.4],[2.5,-4,9,9,14],[-57,-4,9,9,14]]],
    [manifest.keep,[[0,0,9.44,9.49,28,0]]],
    [manifest.populo,[[0,-30.5,18.7,61,17],...[-7.2,7.2].map(x=>[x,-2,4.27,4.27,25])]],
    [manifest.convent,[[0,-8,62,16,14],[2.55,-36.1,67.1,4.6,11],[-27.15,-24.9,7.7,17.8,11],[1.8,-24.9,17.8,17.8,12],[33.35,-17.35,5.5,32.9,11]]],
    [manifest.market,[[0,-35.65,96.85,74.456,8.13,0]]],
    [manifest.santiago,[[0,0,11.8,10.6,21],[9.14,-10.4,12,5.7,11],[0,-10,11,10,14]]],
    [manifest.coimbras,[[0,0,7,6.4,10]]],
    [manifest.soutoChurch,[[0,-14,13,28,8.5]]],
    [manifest.crivos,[[-.95,-22.1,12.7,44.4,11.9]]],
    [manifest.termas,[[0,0,26,31.5,6.5]]],
    [manifest.carmo,[[0,-15,13.4,30,16],[0,-36,10.35,12.76,14],[0,-3.254,5.264,5.264,31]]],
    [manifest.terceiros,[[0,-12.13,14.66,24.31,17],[.038,-28.81,11.86,10.76,14],[0,-36.29,7.34,5.49,11],[0,0,6.7,1,20,0]]],
    [manifest.vicente,[[0,-15.25,16.52,30.3,14],[0,-36.1,12.77,12.9,12],[5.45,-24.94,4.24,4.24,27]]],
    [manifest.nogueira,[[0,-13.37,21.1,26.74,12.8]]],
    [manifest.caranda,[[0,-38.39,25.43,76.91,4.94,0],[3.21,-44.67,11.66,51.36,7.51,0]]],
    [manifest.rolao,[[0,-10.8,11.8,21.6,11.3]]],
    [manifest.domus,[[0,-4.8,27.8,9.6,6.1],[7.8,-11.2,15.2,3.2,6.1]]],
    [manifest.blcs,[[0,-6.8,30.2,13.6,12.4,0],[-3.4,-26.5,23,26,12.1,0]]],
    [manifest.diogo,[[-12,-14,26,28,7,0],[20,-14,28,28,7,0],[3.5,-3,5,6,7,0],[18.5,5,5,10,7,0]]],
    // Break the two seminary complexes and convent into ranges of buildings
    // so the distant roofs leave the main courts open to the sky.
    [manifest.seminary,[[18.5,-8,63,16,12.11],[-7,-33.5,12,35,12.11],[21,-33.5,14,35,12.11],
      [6.5,-41,15,20,12.11],[42,-32,28,10,12.11],[37.8,-56,15.2,38,12.11],
      [53,-69,15,12,12.11],[65.4,-48,9.8,76,12.11],[58.3,-26,4.4,32,12.11],
      [68,-91,52,12,12.11],[61,1,22,22,12.11],[10.35,4.1,6.36,6.84,5.92,...drum(10,0x76513d,...dome(1.33,0x66756e))]]],
    [manifest.traje,[[0,-13.3,8.7,26.6,7.65]]],
    [manifest.convertidas,[[0,-6,22,12,13.1],[-6.5,-20,7.8,16,13.1],[8,-20,5,16,13.1],[0,-31,20,6,13.1]]],
    [manifest.guadalupe,[[0,-5.3,7.9,10.9,7.33],[-.16,-17,9,13.8,6.4],[0,-7.34,17.7,6.2,6.2]]],
    [manifest.imaculada,[[5,-19,69,38,13.1],[60,-7,41,14,13.1],[-10,-56.5,14,37,13.1],
      [31.5,-56.5,15,37,13.1],[10.5,-48.5,27,21,13.1],[11,-84,79,16,13.1],
      [0,-3.32,8.35,7.96,14.94,...gable(2.91,0xbf6747)],[0,.92,.3,.3,20.46,0]]],
    // Inferred profiles from the detailed sanctuary models. Both summits
    // have a crossing dome behind two smaller towers facing the approach.
    [manifest.bom,[[0,-18.5,13,35.6,17.08],[0,-30.1,34.2,9.5,15.53],[0,-45.5,14,19.5,15.8],
      [0,-30,13.8,13.8,20.2,...drum(12,plaster,...dome(5.28,0x9b6551))],[0,-30,.36,.36,28.34,0],
      ...[-1,1].flatMap(s=>[[s*9.15,-15.26,6.44,21,13.98],[s*9.34,-2.22,5.39,5.39,22.94,0],
        [s*9.34,-2.22,3.93,3.93,23.94,...drum(8,stone,...dome(1.73,stone))],[s*9.34,-2.22,.31,.31,27.78,0]])]],
    [manifest.sameiro,[[0,-9.41,19.78,18.99,16.03],
      [0,-32.7,37.4,37.4,18.55,...drum(8,plaster,[0,0,stone])],
      [0,-32.7,26.49,26.49,23.64,...drum(16,plaster,...dome(13.97,0xf5f2e9))],
      [0,-32.7,5.18,5.18,40.9,...drum(8,stone,...dome(2.7,0x57595b))],[0,-32.7,.43,.43,46.98,0],
      ...[-7.65,7.65].flatMap(x=>[[x,-1.91,4.43,4.43,21.3,0],[x,-1.91,2.94,2.94,22.12,...drum(8,stone,...dome(2.29,stone))],
        [x,-1.91,.28,.28,25.86,0]])]],
    [manifest.ponte,[[.15,-7.42,10.3,14.84,4.1,...gable(2.4,0x595656)],
      [-1.59,-17.5,6.2,5.34,3.5,...gable(1.8,0x595656)],[0,0,.2,.2,7.76,0]]],
    [manifest.rodovia.find(s=>s.part==='pavilion'),[[0,0,24.2,16.2,3.713,0]]],
    ...manifest.sete.map(site=>[site,waterHouse]),
    [manifest.theatro,[[0,-24.3,32.1,46.6,13.34]]],
    [manifest.santaCruz,[[0,-24.6,18.1,49.2,18],...[-7,7].map(x=>[x,-2,4.2,4.3,28.5])]],
    [manifest.saoMarcos,[[0,-13.3,14.4,26.6,14],...[-1,1].flatMap(s=>[
      [s*5.45,-1.6,3.5,4,25.5],[s*14.7,-3.5,13,6,11]])]],
    [manifest.congregados,[[0,-13.7,19.3,27,21],[0,-32.5,14.9,11.7,18],
      ...[-9.9,9.9].map(x=>[x,-2.4,5.3,5.3,32.6])]],
    [modern,[[-1.1,-9.6,47,19.5,24.5,0]]],
    [old,[[0,0,60,10.6,7.2],[-.25,1.505,25.3,13.49,12.27]]]
  ].map(([site,masses])=>[site.building,{site,masses}]))
  const round=n=>Math.round(n*10)/10
  const keys=districtKeys()
  const [a,b]=keys[0].split(',').map(Number),[c,d]=keys.at(-1).split(',').map(Number)
  for(let i=a-4;i<=c+4;i++) for(let j=b-4;j<=d+4;j++){
    const key=i+','+j,{left,top}=bounds(key)
    tiles[key]=landscape(world,chunks?.get(key),left,top,grid&&i>=a&&i<=c&&j>=b&&j<=d,heightAt)
  }
  for(const [row,source] of world.allBuildings.entries()){
    const b=heritageHost(source)
    if(!b) continue
    const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2
    const tile=tiles[cell(x,z).join(',')]
    if(!tile||b.height<2||railShed(b)) continue
    const p=b.rings[0]
    let length=0,c=1,s=0
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      const dx=p[i]-p[j],dz=p[i+1]-p[j+1],l=Math.hypot(dx,dz)
      if(l>length){length=l;c=dx/l;s=dz/l}
    }
    const u=[],v=[]
    for(let i=0;i<p.length;i+=2){
      u.push(p[i]*c+p[i+1]*s)
      v.push(p[i+1]*c-p[i]*s)
    }
    const box=[]
    for(const [a,b] of [[Math.min(...u),Math.min(...v)],[Math.min(...u),Math.max(...v)],
      [Math.max(...u),Math.max(...v)],[Math.max(...u),Math.min(...v)]])
      box.push(round(a*c-b*s),round(b*c+a*s))
    const built=chunks?.get(cell(x,z).join(','))?.buildings?.find(v=>v.row===row)
    const y=built?.base??heightAt(x,z)
    const model=b.id===manifest.paco.building&&b!==source?court:models.get(landmarkKey(b))
    if(model){
      // Share the plan with the map but switch the entire distant silhouette
      // off when any intersecting cell supplies the detailed building.
      const {x,z,angle}=model.site,c=Math.cos(angle),s=Math.sin(angle)
      const base=model===court?y:grid?grade(grid,x,z):world.height(x,z)
      const masses=typeof model.masses==='function'?model.masses(model.site,p):model.masses
      for(const [u,v,w,d,h=b.height,roof=1,...profile] of masses){
        const ring=[]
        for(const [i,j] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
          const a=u+i*w/2,t=v+j*d/2
          ring.push(round(x+a*c-t*s),round(z+a*s+t*c))
        }
        const block=[...ring,round(base+h),round(base-5),roof]
        if(model!==court) block.push(b.id,...profile)
        const wallTint=model===court?(b.exterior?.colour||wallPlaster[(row*13)%wallPlaster.length]):(b.exterior?.colour||0xe4cba7)
        const roofTint=model===court?buildingRoofTint(b,!!roof):(roof?0xb96c51:0xc2b6a1)
        const floors=model===court&&b.floors>=1&&h>=2.8?storeys(h,b.floors):0
        pushBlock(tile,block,wallTint,roofTint,floors,h)
      }
    }else{
      const key=landmarkKey(b)
      const hasOverride=b.id===manifest.idolo.building||b.id===manifest.biscainhos.building||
        b.id===manifest.gnration.building||b.id===manifest.memorial.building||
        b.id===manifest.salvador.building||key===-manifest.theatro.wingSeed||
        b.id===manifest.misericordia.building||b.id===manifest.seTower.building||b.id===manifest.seAnnex.building
      const height=b.id===manifest.idolo.building?5.445:b.id===manifest.biscainhos.building?10.596:
        b.id===manifest.gnration.building?11.79:b.id===manifest.memorial.building?2.65:
        b.id===manifest.salvador.building?13.43:key===-manifest.theatro.wingSeed?12.23:b.id===manifest.misericordia.building?13:b.id===manifest.seTower.building?10.43:
        b.id===manifest.seAnnex.building?8.52:
        (key!==undefined&&!hasOverride&&grid?bakedLandmarkHeight(b,y,built?.low??y,row,grid):b.height)
      const pitched=!!b.roof&&b.id!==manifest.idolo.building&&b.id!==manifest.gnration.building&&b.id!==manifest.memorial.building&&b.exterior?.shape!=='flat'
      const roofCode=b.id===manifest.idolo.building||b.id===manifest.gnration.building||b.id===manifest.memorial.building?0:roofCodeOf(b,pitched)
      const wallTint=built?.exterior?.colour||b.exterior?.colour||wallPlaster[(row*13)%wallPlaster.length]
      const roofTint=buildingRoofTint(b,pitched)
      const floors=key!==undefined||b.type===4||b.type===7||!(b.floors>=1)||height<2.8?0:storeys(height,b.floors)
      const polyArea=ringArea(p)
      const obbArea=(Math.max(...u)-Math.min(...u))*(Math.max(...v)-Math.min(...v))
      const ratio=obbArea>0?polyArea/obbArea:1
      const simpOuter=simplifyRing(p,0.45,4)
      const hasHoles=b.rings.length>1
      const usePoly=hasHoles||(simpOuter.length/2>4&&(ratio<0.90||key!==undefined))||roofCode>1
      if(usePoly){
        const rings=[simpOuter]
        for(let hi=1;hi<b.rings.length;hi++){
          const hole=simplifyRing(b.rings[hi],0.45,3)
          if(hole.length>=6&&ringArea(hole)>1) rings.push(hole)
        }
        pushPoly(tile,rings,round(y+height),round(Math.min(y-5,built?.low??y)),roofCode,wallTint,roofTint,floors,height,key)
      }else{
        const block=[...box,round(y+height),round(Math.min(y-5,built?.low??y)),Number(pitched)]
        if(key!==undefined) block.push(key)
        pushBlock(tile,block,wallTint,roofTint,floors,height)
      }
    }
  }
  return tiles
}
