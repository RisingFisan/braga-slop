// Full source coverage for the storage/streaming test. This is intentionally
// separate from playable bounds and does not allocate city-wide terrain or GPU meshes.
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {launchBrowser} from '../tools/browser.mjs'
import {cell,cellSize} from '../dist/cells.js'

const dir='../.cache/remake/scale'
mkdirSync(dir+'/world',{recursive:true})
const source=loadWorld(),chunks=new Map()
function add(left,top,right,bottom,kind,item){
  const [a,b]=cell(left,top),[c,d]=cell(right,bottom)
  for(let i=a;i<=c;i++) for(let j=b;j<=d;j++){
    const key=i+','+j
    if(!chunks.has(key)) chunks.set(key,{buildings:[],roads:[]})
    chunks.get(key)[kind].push(item)
  }
}
for(const [row,b] of source.allBuildings.entries()){
  const {minX,minZ,maxX,maxZ,id,rings,height,floors,roof}=b
  const base=source.height(minX,minZ)
  add(minX,minZ,maxX,maxZ,'buildings',{row,id,rings,height,floors,roof,exterior:b.exterior,base,low:base})
}
let segments=0
for(const {index:id,p,width,kind,name} of source.roads){
  for(let i=2;i<p.length;i+=2){
    const [x,z,u,v]=p.slice(i-2,i+2),r=width/2+.24
    add(Math.min(x,u)-r,Math.min(z,v)-r,Math.max(x,u)+r,Math.max(z,v)+r,'roads',{id,x,z,u,v,width,kind,name})
    segments++
  }
}
const files={},keys=[...chunks.keys()].sort((a,b)=>chunks.get(b).buildings.length-chunks.get(a).buildings.length)
let bytes=0
for(const [key,chunk] of chunks){
  const file=key+'.js'
  files[key]=file
  const script='document.currentScript.receive('+JSON.stringify(key)+','+JSON.stringify(JSON.stringify(chunk))+',{})'
  bytes+=Buffer.byteLength(script)
  writeFileSync(dir+'/world/'+file,script)
}
const route=Array.from({length:24},(_,i)=>keys[Math.floor(i*keys.length/24)].split(',').map(n=>(Number(n)+.5)*cellSize))
route.push(route[0])
const bundle=async contents=>(await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,
  write:false,format:'iife',minify:true})).outputFiles[0].text
const worker=await bundle(`
  import {bake} from '../dist/buildings.js'
  self.onmessage=({data:{id,raw}})=>{
    const {buildings,roads}=JSON.parse(raw)
    const packets=buildings.map(source=>bake(source))
    self.postMessage({id,packets,roads},packets.flatMap(p=>[p.colors.buffer,p.positions.buffer]))
  }
`)
const client=await bundle(`
  import {readCell} from '../dist/cellLoader.js'
  import {Stream} from '../dist/cells.js'
  import {BakerQueue} from '../dist/bakerQueue.js'
  const stream=new Stream()
  const baker=new Worker(URL.createObjectURL(new Blob([window.worker],{type:'text/javascript'})))
  const queue=new BakerQueue((id,key)=>{
    if(!window.files[key]) return queue.complete(id,{packets:[],roads:[]})
    readCell(key,window.files[key],(_,raw)=>baker.postMessage({id,raw}),e=>queue.fail(e))
  })
  baker.onmessage=({data})=>queue.complete(data.id,data)
  baker.onerror=e=>queue.fail(new Error(e.message))
  window.visit=async ([x,z])=>{
    await stream.move(x,z,queue.load)
    const tiles=[...stream.resident.values()]
    const packets=tiles.flatMap(t=>t.packets)
    return {resident:tiles.length,buildings:packets.length,segments:tiles.reduce((n,t)=>n+t.roads.length,0),
      geometry:packets.reduce((n,p)=>n+p.positions.byteLength+p.colors.byteLength,0)}
  }
`)
writeFileSync(dir+'/scale.js','window.files='+JSON.stringify(files)+';window.worker='+JSON.stringify(worker)+';'+client)
writeFileSync(dir+'/index.html','<!doctype html><meta charset="utf-8"><script src="scale.js"></script>')
const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true})
  const cdp=await page.context().newCDPSession(page)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(dir+'/index.html').href)
  const samples=[]
  for(let lap=0;lap<3;lap++){
    samples.push({windows:[]})
    for(const [index,point] of route.entries()){
      const sample=await page.evaluate(p=>window.visit(p),point)
      assert.equal(sample.resident,9)
      if(lap) assert.deepEqual(sample,samples[lap-1].windows[index])
      samples[lap].windows.push(sample)
    }
    await cdp.send('HeapProfiler.collectGarbage')
    samples[lap].heap=await cdp.send('Runtime.getHeapUsage')
    assert.deepEqual(samples[lap].windows[0],samples[lap].windows.at(-1))
  }
  assert.deepEqual(errors,[])
  const report={buildings:source.allBuildings.length,roads:source.roads.length,segments,cells:keys.length,bytes,
    windows:route.length*samples.length,maxGeometry:Math.max(...samples[0].windows.map(w=>w.geometry)),
    retained:samples.map(s=>s.heap.usedSize),buffers:samples.map(s=>s.heap.backingStorageSize)}
  assert(report.maxGeometry>0)
  // Repeated visits to identical cells must not retain an extra window.
  const retained=s=>s.heap.usedSize+s.heap.backingStorageSize
  assert(retained(samples.at(-1))-retained(samples[0])<report.maxGeometry,'Retained a dense window after eviction')
  console.log(report)
  writeFileSync(dir+'/results.json',JSON.stringify({report,route,samples},null,2))
}finally{await browser.close()}
