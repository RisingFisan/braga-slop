import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {readFile, writeFile} from 'node:fs/promises'
import {loadWorld} from '../tools/snapshot.mjs'
import {cell,cellSize} from './dist/cells.js'
import {districtKeys} from './dist/district.js'
import {cafeSite,locateCafe} from './dist/cafe.js'
import {compileScenery,trafficData} from './scenery.mjs'
import {skyline} from './skyline.mjs'

import {sampleGrid,grade,step,west,north} from './dist/terrain.js'
const world = loadWorld()
const grid=sampleGrid((x,z)=>world.height(x,z))
const chunks = new Map(districtKeys().map(key=>[key,{buildings:[],roads:[]}]))
let buildingCount=0
let cafe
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
  if(b.id===cafeSite){
    if(cafe) throw Error('Ambiguous café host')
    building.cafe=cafe=locateCafe(b.rings[0],(x,z)=>grade(grid,x,z))
  }
  for (let x=a;x<=d;x++) for (let z=c;z<=e;z++)
    chunks.get(`${x},${z}`)?.buildings.push(building)
}
if(!cafe) throw Error('Missing café host')
let segments=0
const overview=[]
for (const road of world.roads) {
  const {p,width,kind,underground,index,info}=road
  if (underground||kind>9) continue
  // Preserve direction and access when a road is split across streaming cells.
  const excluded=road.gated||road.track||road.island||road.style===2||
    !!(info&128)||['private','no'].includes(road.meta?.[3])
  const activity=excluded?null:trafficData(road)
  for (let i=2;i<p.length;i+=2) {
    const [x,z,u,v] = p.slice(i-2,i+2)
    const pad=width/2+.24
    const [a,c]=cell(Math.min(x,u)-pad,Math.min(z,v)-pad)
    const [b,d]=cell(Math.max(x,u)+pad,Math.max(z,v)+pad)
    let added=false
    for(let i=a;i<=b;i++) for(let j=c;j<=d;j++){
      const chunk=chunks.get(i+','+j)
      if(!chunk) continue
      chunk.roads.push({x,z,u,v,width,kind,id:index,activity,name:road.name,way:road.meta?.[0]})
      added=true
    }
    if(added) segments++
    if(added&&kind<=4) overview.push([x,z,u,v,width])
  }
}
compileScenery(world,chunks)
async function bundle(name) {
  const result = await build({entryPoints:['src/'+name+'.ts'],bundle:true,alias:{'three/addons':fileURLToPath(new URL('./node_modules/three/examples/jsm',import.meta.url)),three:fileURLToPath(new URL("./node_modules/three/build/three.module.js",import.meta.url))},minify:true,write:false,format:'iife',legalComments:'inline'})
  if(!result.outputFiles[0].text.trim()) throw new Error('Empty browser bundle for '+name)
  return result.outputFiles[0].text
}
const data = {grid,cafe,skyline:skyline(world),overview,chunks:Object.fromEntries([...chunks].map(([key,list])=>[key,JSON.stringify(list)])),worker:await bundle('worker')}
const page = await readFile('index.html','utf8')
const script = 'window.fixture='+JSON.stringify(data)+';'+await bundle('viewer')
await writeFile('dist/index.html',page.replace('<!--app-->',()=>'<script>'+script.replaceAll('</script','<\\/script')+'</script>'))
console.log('Open remake/dist/index.html ·',chunks.size,'cells ·',segments,'road segments ·',buildingCount,'buildings')
