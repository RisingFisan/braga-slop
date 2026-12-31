import type {Mesh,Material,DataTexture} from 'three'

export function meshBytes(mesh:Mesh){
  const g=mesh.geometry
  let bytes=g.index?.array.byteLength??0
  for(const a of Object.values(g.attributes)) bytes+=a.array.byteLength
  if(mesh.userData.layer===0){
    const map=(mesh.material as Material&{map?:DataTexture}).map
    bytes+=map?.image?.data?.byteLength??0
  }
  return bytes
}

// Detached cell batches only. Geometry and unique ground pixels count
// against the budget. Shared finishes belong to the city, never this cache.
export function meshCache(retire:(mesh:Mesh)=>void,limit=80*1024*1024){
  const entries=new Map<string,{meshes:Mesh[];size:number}>()
  let bytes=0
  function take(key:string){
    const entry=entries.get(key)
    if(!entry) return
    entries.delete(key)
    bytes-=entry.size
    return entry.meshes
  }
  function drop(key:string){take(key)?.forEach(retire)}
  function store(key:string,meshes:Mesh[]){
    drop(key)
    const size=meshes.reduce((n,m)=>n+meshBytes(m),0)
    entries.set(key,{size,meshes})
    bytes+=size
    while(bytes>limit||entries.size>32) drop(entries.keys().next().value!)
  }
  return {take,store,has:(key:string)=>entries.has(key),
    clear(){for(const key of entries.keys()) drop(key)},
    get bytes(){return bytes}}
}
