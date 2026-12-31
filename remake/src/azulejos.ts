import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'
import type {Packet} from './buildings.js'

// One linear texture, with independent channels for the cobalt motif, ochre
// diamonds, plain glaze and pale joints. No photographs are embedded.
export function glazeMap(){
  const size=256,n=32,pixels=new Uint8ClampedArray(size*size*4)
  let seed=147
  for(let j=0;j<size;j+=n) for(let i=0;i<size;i+=n){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const tone=125+(seed>>>28)-7
    for(let b=0;b<n;b++) for(let a=0;a<n;a++){
      const u=Math.abs((a+.5)*2/n-1),v=Math.abs((b+.5)*2/n-1)
      const dist=u+v,corner=Math.hypot(u-1,v-1),r=Math.hypot(u,v)
      const joint=a===0||b===0
      const flower=r<.15||Math.abs(r-.37-.135*Math.cos(4*Math.atan2(v,u)))<.064
      const k=4*((j+b)*size+i+a)
      pixels[k]=tone+(flower||Math.abs(corner-.47)<.08||Math.abs(dist-1)<.06?-77:27)
      pixels[k+1]=tone+(dist<.62?-43:dist<.78?43:Math.abs(dist-1)<.07?-21:12)
      pixels[k+2]=tone+(a===1||b===1?10:0)
      pixels[k+3]=joint?104:0
    }
  }
  const map=new DataTexture(new Uint8Array(pixels.buffer),size,size)
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.anisotropy=4
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

// Only the wall panel carries the attribute. Compute in the original facade
// plane so it cannot change phase during streaming or stretch on a diagonal.
export function tileCoords(target:Float32Array,offset:number,record:Packet){
  const p=record.positions
  for(const {start,pattern} of record.tiles??[]){
    const a=3*start,w=Math.hypot(p[a+3]!-p[a]!,p[a+5]!-p[a+2]!)
    for(let i=0;i<4;i++){
      const k=a+3*i
      target[offset+k]=i===1||i===2?w/1.12:0
      target[offset+k+1]=(p[k+1]!-record.source.base)/1.12
      target[offset+k+2]=pattern
    }
  }
}
