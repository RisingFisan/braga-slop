import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import {build} from 'esbuild'
import {decode,encode,identity,canEdge,fitsPavement} from './dist/authoring.js'
import {world} from './dist/world.js'
import {importCity} from './import-city.mjs'
import {cellSize,windowAt} from './dist/cells.js'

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
  const {metafile}=await build({entryPoints:['import-city.mjs'],bundle:true,platform:'node',format:'esm',
    packages:'external',write:false,metafile:true})
  const files=[...Object.keys(metafile.inputs),'world-compiler.mjs','dist/authoring.js',
    '../assets/city.json.gz','../assets/elevation.bin','../package-lock.json','package-lock.json']
  return hash(JSON.stringify(files.sort().map(file=>[file,hash(readFileSync(file))])))
}

export function spatialIndex(chunks){
  const index=new Map(),seen=new Map()
  for(const [key,tile] of chunks){
    for(const feature of [...tile.buildings,...tile.roads]){
      const id=identity(feature)
      if(!index.has(id)) index.set(id,{cells:[],...('rings' in feature?{editable:!!feature.venue}:{editable:canEdge(feature),kind:feature.kind,width:feature.width})})
      const entry=index.get(id)
      if(seen.has(id)&&seen.get(id)!==feature) entry.ambiguous=true
      seen.set(id,feature)
      entry.cells.push(key)
    }
  }
  return Object.fromEntries(index)
}

export function compatible(owner,edit){
  if(edit.kind==='facade') return owner.editable||(edit.door===undefined&&edit.offset===undefined&&edit.steps===undefined)
  return owner.editable&&(!edit.pavement||fitsPavement(owner,edit.pavement))
}

// A boundary record belongs to every intersected cell. Adjacent cells also
// need the edit when resolving junctions at the edge of a resident window.
export function distribute(index,keys,edits){
  const result=new Map(keys.map(key=>[key,{}]))
  for(const [id,edit] of edits){
    if(edit.kind==='prop'){
      const cells=windowAt(edit.x,edit.z)
      if(!result.has(cells[0])) throw Error('Outside district '+id)
      for(const key of cells) if(result.has(key)) result.get(key)[id]=edit
      continue
    }
    const owner=index[id]
    if(!owner||owner.ambiguous) throw Error('Review missing or ambiguous source '+id)
    if(!compatible(owner,edit)) throw Error('Incompatible edit '+id)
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

export async function compileWorld({root='dist/world',authored='world/authored/city.json',clean=process.argv.includes('--clean'),incoming}={}){
  const {base,directory,revision}=await loadImport(clean)
  const edits=decode(text(authored))
  if(incoming) for(const [id,edit] of decode(text(incoming))) edits.set(id,edit)
  const sorted=new Map([...edits].sort(([a],[b])=>a<b?-1:a>b?1:0))
  const {files,rebuilt}=packageCells(root,{...base,directory},sorted,clean)
  const metadata=JSON.parse(text(directory+'/metadata.json'))
  const manifest={version:1,world,revision,files,...metadata,venueEdits:Object.fromEntries(
    Object.values(metadata.venues).map(site=>[site.id,sorted.get('building/'+site.building)]))}
  const output=root+'/manifest.js',payload='window.fixture='+JSON.stringify(manifest)
  if(!existsSync(output)||text(output)!==payload) save(output,payload)
  if(incoming) save(authored,encode(sorted)+'\n')
  console.log(base.keys.length,'cells ·',rebuilt,'compiled ·',base.segments,'segments ·',base.buildingCount,'buildings ·',sorted.size,'reviewed edits')
  return manifest
}
