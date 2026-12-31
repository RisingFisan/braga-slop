import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {existsSync,readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {build} from 'esbuild'
import {decode,encode,identity,canEdge,fitsPavement,ownerKey,propCells} from './dist/authoring.js'
import {units} from './dist/malls.js'
import {landmarkKey,world} from './dist/world.js'
import {frontageEdge} from './dist/cafe.js'
import {importCity} from './compiler/import-city.mjs'
import {surveyFile} from './compiler/terrainSurvey.mjs'
import {cell,cellSize,windowAt} from './dist/cells.js'
import {columns,rows} from './dist/terrain.js'

const cache='../.cache/remake/import'
const text=path=>readFileSync(path,'utf8')
const hash=value=>createHash('sha256').update(value).digest('hex')
function save(path,value){
  const tmp=path+'.'+process.pid+'.tmp'
  writeFileSync(tmp,value)
  renameSync(tmp,path)
}

// Track the entire transitive importer, including original game adapters.
async function fingerprint(){
  const {metafile}=await build({entryPoints:['compiler/import-city.mjs'],bundle:true,platform:'node',format:'esm',
    packages:'external',write:false,metafile:true})
  const files=[...Object.keys(metafile.inputs),'world-compiler.mjs','dist/authoring.js','dist/malls.js','world/malls.json',
    'dist/houseCatalog.js','world/house-kit.json',
    '../assets/city.json.gz','../assets/elevation.bin',surveyFile,'../package-lock.json']
  return hash(JSON.stringify(files.sort().map(file=>[file,hash(readFileSync(file))])))
}

export function spatialIndex(chunks){
  const index=new Map(),seen=new Map()
  for(const [key,tile] of chunks){
    for(const feature of [...tile.buildings,...tile.roads]){
      const id=identity(feature)
      if(!index.has(id)){
        // Keep only the exterior, once per source. Never bind a reviewed
        // façade to a courtyard or to the starting vertex of a snapshot ring.
        const source='rings' in feature
          ?landmarkKey(feature)!==undefined?{landmark:true}:{editable:!!feature.venue,ring:feature.rings[0]}
          :{editable:canEdge(feature),kind:feature.kind,width:feature.width}
        index.set(id,{cells:[],...source})
      }
      const entry=index.get(id)
      if(seen.has(id)&&seen.get(id)!==feature) entry.ambiguous=true
      seen.set(id,feature)
      entry.cells.push(key)
    }
  }
  for(const [id,unit] of units){
    const owner=index.get('building/'+unit.building)
    if(owner) index.set(id,{store:true,cells:owner.cells,ambiguous:owner.ambiguous})
  }
  return Object.fromEntries(index)
}

function incompatibility(owner,edit){
  if(owner.store||edit.kind==='store') return owner.store&&edit.kind==='store'?undefined:'expected a store unit'
  if(edit.kind==='house'){
    // A kit house replaces the generic baker inside the snapshot ring, so the
    // owner must be a plain building exterior. Landmarks keep their replacement
    // models and walk-in venues keep the envelope their interior fit checks bind to.
    if(owner.landmark) return 'landmark uses a replacement model'
    if(!owner.ring) return 'missing building exterior'
    if(owner.editable) return 'walk-in venue keeps its interior fit'
    // Geometry is driven exclusively by the record's explicit directed front
    // edge (front.angleRad is review metadata only). The edge may run in
    // either ring direction — the baker honours the record's direction — but
    // it must match one exterior edge exactly, copied from the snapshot ring.
    const edge=edit.front?.edge
    if(!Array.isArray(edge)||edge.length!==4||!edge.every(Number.isFinite))
      return 'house record requires an explicit directed front edge [x, z, u, v]'
    const ring=owner.ring
    let matched=false
    for(let i=0;i<ring.length;i+=2){
      const j=(i+2)%ring.length
      if((ring[i]===edge[0]&&ring[i+1]===edge[1]&&ring[j]===edge[2]&&ring[j+1]===edge[3])||
        (ring[i]===edge[2]&&ring[i+1]===edge[3]&&ring[j]===edge[0]&&ring[j+1]===edge[1])){matched=true;break}
    }
    if(!matched) return 'front edge must match one exterior edge ['+edge.join(', ')+']'
    return
  }
  if(edit.kind!=='facade'){
    if(owner.ring||!owner.editable||(edit.pavement&&!fitsPavement(owner,edit.pavement))) return 'unsupported road profile'
    return
  }
  if(owner.landmark) return 'landmark uses a replacement model'
  if(!owner.ring) return 'missing building exterior'
  if(!owner.editable&&(edit.door!==undefined||edit.offset!==undefined||edit.steps!==undefined))
    return 'entrance requires a walk-in venue'
  for(const key of ['secondFront','frontage']){
    if(edit[key]===undefined) continue
    if(owner.editable) return key+' conflicts with the walk-in venue'
    const front=edit[key]?.front
    if(!Array.isArray(front)||front.length!==4||!front.every(Number.isFinite)) return 'invalid '+key+' edge'
    try{frontageEdge({front,name:key},owner.ring)}
    catch{return key+' must match one directed exterior edge ['+front.join(', ')+']'}
  }
}

export function compatible(owner,edit){
  return !incompatibility(owner,edit)
}

// A boundary record belongs to every intersected cell. Adjacent cells also
// need the edit when resolving junctions at the edge of a resident window.
export function distribute(index,keys,edits){
  const result=new Map(keys.map(key=>[key,{}]))
  // House-wins precedence: a house record owns its source's whole exterior, so
  // a facade record on the same source must not also bake. Collect the owned
  // sources first, then drop any rival facade record loudly instead of silently
  // applying both. Reviewers see the warning here and a reconcile issue.
  const housed=new Map()
  for(const [id,edit] of edits){
    if(edit.kind!=='house') continue
    const owner=index[ownerKey(id)]
    if(owner&&!owner.ambiguous) housed.set(ownerKey(id),id)
  }
  for(const [id,edit] of edits){
    if(edit.kind==='prop'){
      // Legacy furniture keeps its exact centre cell. Garden props with a
      // footprint (walls, gates, pools, sheds) reach exactly the cells their
      // footprint touches, matching the viewer's residency test one-for-one
      // through the shared propCells, so a prop is live exactly when its
      // record is available and survives eviction/reload of any single cell.
      if(!result.has(cell(edit.x,edit.z).join(','))) throw Error('Outside district '+id)
      for(const key of propCells(edit)) if(result.has(key)) result.get(key)[id]=edit
      continue
    }
    const owner=index[ownerKey(id)]
    if(!owner||owner.ambiguous) throw Error('Review missing or ambiguous source '+id)
    const issue=incompatibility(owner,edit)
    if(issue) throw Error('Incompatible edit '+id+' · '+issue)
    if(edit.kind==='facade'&&housed.has(ownerKey(id))){
      console.warn('House edit '+housed.get(ownerKey(id))+' wins on '+ownerKey(id)+
        ': facade record '+id+' is not distributed; remove it at review.')
      continue
    }
    for(const key of owner.cells){
      const [x,z]=key.split(',').map(Number)
      for(const near of windowAt(x*cellSize,z*cellSize)){
        const records=result.get(near)
        if(records) records[id]=edit
      }
    }
  }
  return result
}

export function packageCells(root,base,edits,clean=false){
  const byCell=distribute(base.index,base.keys,edits)
  const files={}
  let rebuilt=0
  mkdirSync(root+'/cells',{recursive:true})
  for(const [key,records] of byCell){
    const reviewed=JSON.stringify(records)
    const version=hash(base.hashes[key]+reviewed).slice(0,20)
    const file='cells/'+key+'.'+version+'.js'
    files[key]=file
    if(!clean&&existsSync(root+'/'+file)) continue
    const raw=text(base.directory+'/'+key+'.json')
    if(hash(raw)!==base.hashes[key]) throw Error('Damaged import cache. Run with --clean.')
    // Classic scripts work from file URLs. The payload is a quoted JSON
    // string so detailed records are parsed only by the worker.
    save(root+'/'+file,'document.currentScript.receive('+JSON.stringify(key)+','+JSON.stringify(raw)+','+reviewed+')')
    rebuilt++
  }
  return {files,rebuilt}
}

export async function loadImport(clean=false){
  const revision=await fingerprint()
  const directory=cache+'/'+revision
  const path=directory+'/index.json'
  let base
  if(!clean&&existsSync(path)) base=JSON.parse(text(path))
  if(!base||!existsSync(directory+'/metadata.json')||base.keys.some(key=>!existsSync(directory+'/'+key+'.json'))){
    const {metadata,chunks,segments,buildingCount}=importCity()
    mkdirSync(directory,{recursive:true})
    const hashes={}
    for(const [key,tile] of chunks){
      const raw=JSON.stringify(tile)
      hashes[key]=hash(raw)
      save(directory+'/'+key+'.json',raw)
    }
    save(directory+'/metadata.json',JSON.stringify(metadata))
    base={index:spatialIndex(chunks),keys:[...chunks.keys()],hashes,segments,buildingCount}
    save(path,JSON.stringify(base))
  }
  return {base,directory,revision}
}

export function packGrid(grid,cols=columns,rowCount=rows){
  const n=cols*rowCount
  if(grid.length!==n) throw Error(`Unexpected terrain grid length: ${grid.length} !== ${n}`)
  const mm=new Int32Array(n)
  for(let i=0;i<n;i++) mm[i]=Math.round(grid[i]*1000)
  const res=new Int16Array(n),overflow=[]
  for(let j=0;j<rowCount;j++){
    const row=j*cols
    for(let i=0;i<cols;i++){
      const k=row+i
      const pred=(i?mm[k-1]:0)+(j?mm[k-cols]:0)-(i&&j?mm[k-cols-1]:0)
      const d=mm[k]-pred
      if(d<=-32768||d>32767){res[k]=-32768;overflow.push(k,mm[k])}
      else res[k]=d
    }
  }
  return {cols,rows:rowCount,data:gzipSync(Buffer.from(res.buffer),{level:6}).toString('base64'),overflow}
}

// The portable build still receives the complete in-memory manifest.
// Keep all landmark owners available for the global distant silhouette pass.
export function splitManifest(manifest,write){
  const {overview,footprints,landcover,streetNames,routing,skyline,...base}=manifest
  const packages={span:16,sectors:{},map:write('map',{overview,footprints,landcover,streetNames,routing})}
  const global={},sectors=new Map()
  for(const [key,tile] of Object.entries(skyline)){
    if(tile.blocks.some(b=>b[11]!=null)||tile.polys?.some(p=>p[7]!=null)){
      global[key]=tile
      continue
    }
    const sector=key.split(',').map(n=>Math.floor(Number(n)/packages.span)).join(',')
    if(!sectors.has(sector)) sectors.set(sector,{})
    sectors.get(sector)[key]=tile
  }
  for(const [key,tiles] of sectors) packages.sectors[key]=write('sky-'+key,tiles)
  return {...base,skyline:global,packages}
}

export async function compileWorld({root='dist/world',authored='world/authored/city.json',clean=process.argv.includes('--clean'),incoming}={}){
  const {base,directory,revision}=await loadImport(clean)
  const edits=decode(text(authored))
  if(incoming) for(const [id,edit] of decode(text(incoming))) edits.set(id,edit)
  const sorted=new Map([...edits].sort(([a],[b])=>a<b?-1:a>b?1:0))
  const {files,rebuilt}=packageCells(root,{...base,directory},sorted,clean)
  const packedMetaPath=directory+'/manifest-meta.json'
  if(clean||!existsSync(packedMetaPath)){
    const {grid,...rest}=JSON.parse(text(directory+'/metadata.json'))
    save(packedMetaPath,JSON.stringify({...rest,gridData:packGrid(grid)}))
  }
  const metadata=JSON.parse(text(packedMetaPath))
  const manifest={version:1,world,revision,files,...metadata,venueEdits:Object.fromEntries(
    Object.values(metadata.venues).map(site=>[site.id,sorted.get('building/'+site.building)]))}
  const boot=splitManifest(manifest,(name,data)=>{
    const script='document.currentScript.receive('+JSON.stringify(data)+')'
    const file=name+'.'+hash(script).slice(0,20)+'.js'
    if(clean||!existsSync(root+'/'+file)) save(root+'/'+file,script)
    return file
  })
  const output=root+'/manifest.js',payload='window.fixture='+JSON.stringify(boot)
  if(!existsSync(output)||text(output)!==payload) save(output,payload)
  if(incoming) save(authored,encode(sorted)+'\n')
  console.log(base.keys.length,'cells ·',rebuilt,'compiled ·',base.segments,'segments ·',base.buildingCount,'buildings ·',sorted.size,'reviewed edits')
  return manifest
}
