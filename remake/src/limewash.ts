import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three'

// Two pairs of height and tone in one linear texture. Stucco uses R/G,
// half-round clay pantiles use B/A. Both repeat every four metres.
export function limewashMap(){
  const size=512,pixels=new Uint8ClampedArray(size*size*4)
  let seed=8271
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const smooth=(x:number)=>x*x*(3-2*x)
  const noise=(w:number,h=w)=>{
    const grid=Float32Array.from({length:w*h},()=>rand()-.5)
    return (x:number,y:number)=>{
      const u=x*w/size,v=y*h/size,i=Math.floor(u),j=Math.floor(v)
      const a=smooth(u-i),b=smooth(v-j)
      const row=(k:number)=>grid[k*w+i]!*(1-a)+grid[k*w+(i+1)%w]!*a
      return row(j)*(1-b)+row((j+1)%h)*b
    }
  }
  const wash=noise(5),stroke=noise(28,9),grains=noise(125),pores=noise(239)
  const tint=Float32Array.from({length:16*12},()=>rand()-.5)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const k=4*(y*size+x),m=wash(x,y),s=stroke(x,y),f=grains(x,y),p=pores(x,y),g=rand()-.5
    const pit=Math.max(0,.14-Math.abs(p+.41))*Math.max(0,-f+.12)*430
    pixels[k]=148+p*48+f*39+g*24+s*20-pit
    pixels[k+1]=130+m*18+s*15+p*12+g*11+f*10-pit
    const u=x*16/size,j=Math.floor(u)
    const v=y*12/size+(j%3)*.016+s*.018+.03,b=Math.floor(v),t=v-b
    const arch=Math.pow(Math.abs(Math.cos((u-j)*Math.PI)),4)
    const overlap=Math.min(1,t*13,(1-t)*35)
    const shade=tint[(b%12)*16+j]!
    pixels[k+2]=56+arch*126+42*t+24*overlap+f*9
    pixels[k+3]=111+arch*38+shade*47+f*15+g*9+22*t-(1-overlap)*57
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
