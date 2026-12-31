import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,RGFormat,RGBAFormat,SRGBColorSpace} from 'three'

// One repeat covers four metres. Periodic bilinear noise keeps both edges seamless.
const size=512

function field(span:number,random:()=>number){
  const n=size/span,mask=n-1
  const grid=new Float32Array(n*n)
  for(let i=0;i<grid.length;i++) grid[i]=random()
  return (x:number,y:number)=>{
    const u=x/span,v=y/span,i=u|0,j=v|0
    const a=j*n,b=((j+1)&mask)*n,k=(i+1)&mask
    const top=grid[a+i]!+(grid[a+k]!-grid[a+i]!)*(u-i)
    const bottom=grid[b+i]!+(grid[b+k]!-grid[b+i]!)*(u-i)
    return top+(bottom-top)*(v-j)
  }
}

export function asphalt(cycle=false){
  let seed=cycle?193:87
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
  const broad=field(64,random)
  const medium=field(16,random)
  const chips=field(4,random)
  const grit=field(2,random)
  const data=new Uint8ClampedArray(size*size*4)
  const relief=new Uint8ClampedArray(size*size*2)
  const twoPi=Math.PI*2/size
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const b=broad(x,y),m=medium(x,y),c=chips(x,y),g=grit(x,y),fine=random()
    // Periodic subtle wheel-track polishing bands (zero mean so colour balance stays calibrated).
    const wear=Math.sin(x*twoPi*2)*.5+.5
    const speck=fine>.92?18:fine<-.92?-12:0
    const aggregate=c*11+g*8+speck
    const toneDelta=b*5+m*5+aggregate-wear*2
    const i=y*size+x
    if(cycle){
      const base=162+toneDelta
      data[4*i]=base+14
      data[4*i+1]=base-73-m*3
      data[4*i+2]=base-85-m*4
    }else{
      // Keep mean red channel near 104 to preserve groundDetail.ts calibration.
      const base=104+toneDelta
      data[4*i]=base
      data[4*i+1]=base+3-wear
      data[4*i+2]=base+7-wear*2
    }
    data[4*i+3]=255
    const height=156+b*10+m*14+c*30+g*20+fine*14+(fine>.92?28:0)
    const rough=214-wear*18-b*6+m*8-c*14+fine*8
    relief[2*i]=height
    relief[2*i+1]=Math.max(155,Math.min(246,rough))
  }
  const make=(pixels:Uint8ClampedArray,srgb:boolean)=>{
    const texture=new DataTexture(new Uint8Array(pixels.buffer),size,size,srgb?RGBAFormat:RGFormat)
    texture.wrapS=texture.wrapT=RepeatWrapping
    if(srgb) texture.colorSpace=SRGBColorSpace
    texture.magFilter=LinearFilter
    texture.minFilter=LinearMipmapLinearFilter
    texture.anisotropy=4
    texture.generateMipmaps=true
    texture.needsUpdate=true
    return texture
  }
  const bumpMap=make(relief,false)
  return {map:make(data,true),bumpMap,roughnessMap:bumpMap}
}
