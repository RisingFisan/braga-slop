import {S} from '../src/render/surfaces.js'
import {stone,light,dark,deep,hipRoof} from '../src/scenery/architecture.js'
import {bench} from '../src/scenery/props.js'
import {Color} from 'three'
import {Finish} from './finishes.mjs'

// Keep the source game's surface tags up to the point of batching. A
// separate wood, plaster or stone material per object would break batching.
// Reserve unused batch IDs in the adapter. Keep the original kit immutable.
export const loose=Object.freeze({gravel:121,sand:122,rock:123})
export const polished=Object.freeze({bragaparque:124,nova:125,minho:126,bragashopping:124})
export const clearPane=127
const tags=new Uint8Array(128)
for(const [finish,ids] of [
  [Finish.carved,[S.stone,S.limestone,S.graniteFloor,S.marble]],
  [Finish.ashlar,[S.granite,S.ashlar]],
  [Finish.plaster,[S.stucco]],[Finish.timber,[S.door]],[Finish.board,[S.woodDeck]],
  [Finish.roof,[S.roof]],[Finish.glass,[S.glass,S.window,S.darkWindow,S.mirrorGlass]],
  [Finish.slabs,[S.slabs]],[Finish.calcada,[S.calçada,S.sidewalk]],
  [Finish.water,[S.water]],[Finish.grass,[S.grass]],[Finish.earth,[S.earth]],
  [Finish.foliage,[S.leaves,S.sprig]],[Finish.metal,[S.rust]],
  [Finish.limestoneTile,[polished.bragaparque]],[Finish.graphiteTile,[polished.nova]],
  [Finish.travertineTile,[polished.minho]],[Finish.clearPane,[clearPane]],
  [Finish.sand,[loose.sand]],[Finish.gravel,[loose.gravel]],[Finish.rock,[loose.rock]]
]) for(const id of ids) tags[id]=finish

// Imported masonry carries a surface ID. Carved details and individually
// modelled blocks often only carry the kit's stone colour.
const trim=new Map()
for(const hex of [stone,light,dark,deep,0xe0d4be,0x998e81,
  0xc0ad92,0xb7a58d,0xa79172,0x927c64,0xa59585]){
  const {r,g,b}=new Color(hex)
  trim.set(r,[...(trim.get(r)??[]),[g,b]])
}
export function masonry(batch,extra=[]){
  const palette=extra.map(c=>new Color(c))
  return Uint8Array.from(batch.tex,(tag,i)=>{
    const id=tag&127
    if(id===S.leaves&&batch.uv[i*2+1]< -1) return Finish.bark
    if(id!==S.plain) return tags[id]
    const r=batch.c[i*3],g=batch.c[i*3+1],b=batch.c[i*3+2]
    return trim.get(r)?.some(([u,v])=>u===g&&v===b)||palette.some(c=>c.r===r&&c.g===g&&c.b===b)?1:0
  })
}

// The original Batch sometimes leaves caps, ends or undersides plain.
// Only fill unassigned surfaces, preserving other finishes in a mixed part.
export function finishPlain(b,tag,draw){
  const first=b.tex.length
  draw()
  for(let i=first;i<b.tex.length;i++) if(b.tex[i]===S.plain) b.tex[i]=tag
}

// The offline fallback for the original bench uses bare mouldings for the
// timber and bare boxes for the castings. Keep both in the shared draw.
const benchSlats=[0x945135,0x9c5739,0x8d4c32,0x975437].map(hex=>new Color(hex))
export function parkBench(b,...args){
  const first=b.tex.length
  bench(b,...args)
  for(let i=first;i<b.tex.length;i++) if(b.tex[i]===S.plain){
    const k=3*i
    const slat=benchSlats.some(c=>b.c[k]===c.r&&b.c[k+1]===c.g&&b.c[k+2]===c.b)
    b.tex[i]=slat?S.woodDeck:S.rust
  }
}

// The original hip roof tags only its slopes. Keep its ridge and eaves
// under the same clay finish when the complete roof is in view.
export function tiledHipRoof(b,...args){
  const start=b.tex.length
  hipRoof(b,...args)
  b.tex.fill(S.roof,start)
}

// Standard output for a landmark adapted from a source Batch. Preserve
// material identity before converting the original palette to remake light.
export function landmarkMesh(batch,blocks,{stones=[],gain=.68}={}){
  const mesh={positions:batch.p,colors:batch.c.map(v=>v*gain),masonry:masonry(batch,stones),indices:batch.index,blocks}
  if(batch.turns){
    // Retain the analytic normals generated in the same frame as the mesh.
    mesh.normals=new Float32Array(batch.n.length)
    for(let i=0;i<batch.n.length;i++) mesh.normals[i]=batch.n[i]/127
    mesh.turns=batch.turns
  }
  return mesh
}
