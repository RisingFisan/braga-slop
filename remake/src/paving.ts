import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,RGFormat,RGBAFormat,SRGBColorSpace} from 'three'

// One repeat covers four metres. Distances below are texels (about 8 mm).
const size=512

// Periodic bilinear noise. All spans divide the repeat exactly, including
// the fields used to displace the joints on opposite sides of the texture.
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

// Vary the cuts while closing each course on a full stone. The lookup
// tables allow a displaced texel to find its stone without a spatial search.
function cuts<T>(count:number,random:()=>number,make:(start:number,end:number)=>T){
  const line=new Array<T>(size)
  let start=0
  for(let i=1;i<=count;i++){
    const end=i===count?size:Math.round((i+.16*random())*size/count)
    line.fill(make(start,end),start,end)
    start=end
  }
  return line
}

export function paving(calcada=false){
  let seed=calcada?817:349
  // Signed, deterministic samples. Keep each bake independent of load order.
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
  // Inferred sizes: roughly 12 cm setts or 45 by 57 cm plaza slabs.
  const courses=cuts(calcada?32:9,random,(top,bottom)=>{
    const shift=256+240*random()
    const stones=cuts(calcada?32+Math.round(random()*2):7+Math.round(random()),random,(left,right)=>{
      const grey=calcada&&random()<-.85
      return {left,right,shade:(grey?136:calcada?205:194)+random()*(grey?15:11),
        warmth:(grey?0:calcada?7:6)+random()*4,level:200+random()*15,rough:184+random()*12,
        corner:1.9+random()*1.4}
    })
    return {top,bottom,shift,stones}
  })
  const driftX=field(64,random),driftY=field(64,random)
  const cutX=field(8,random),cutY=field(8,random)
  const cloud=field(32,random),crystal=field(4,random),flake=field(2,random)
  const colour=new Uint8ClampedArray(size*size*4),relief=new Uint8ClampedArray(size*size*2)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    // Warp the entire bond so adjacent stones share a cut. Offset both
    // axes so the repeat passes through stones as well as joints.
    const v=(y+23.5+driftY(x,y)*(calcada?5:.85)+cutY(x,y)*(calcada?1.35:.28))%size
    const row=courses[v|0]!
    const u=(x+.5+row.shift+driftX(x,y)*(calcada?4:.7)+cutX(x,y)*(calcada?1.5:.32))%size
    const stone=row.stones[u|0]!
    const a=Math.min(u-stone.left,stone.right-u),b=Math.min(v-row.top,row.bottom-v)
    const m=cloud(x,y),c=crystal(x,y),f=flake(x,y),grain=random()
    // Knock off the corners and occasional small chips along each edge.
    // A rounded bevel carries through albedo, height and roughness together.
    const chip=Math.max(0,c+f*.55-.49)*2.1
    const edge=Math.min(a,b,(a+b-stone.corner)*.707)+f*.34+grain*.14-chip
    const t=Math.max(0,Math.min(1,(edge-.12)/(calcada?1.65:2.1)))
    const face=t*(2-t)
    const cover=Math.max(0,Math.min(1,edge/(calcada?1:1.25)))
    const fleck=f*7+grain*9+(grain<-.92?-19:grain>.94?13:0)
    const mineral=m*9+c*8+fleck
    const joint=124+m*9+grain*8
    const tone=joint+(stone.shade+mineral-joint)*cover-16*(1-face)*cover
    const warmth=6+(stone.warmth-6)*cover+c*1.6
    const i=y*size+x
    const h=52+grain*6+(stone.level-52+c*8+fleck*.55)*face
    colour[4*i]=tone+warmth
    colour[4*i+1]=tone
    colour[4*i+2]=tone-warmth*1.55-2
    colour[4*i+3]=h
    relief[2*i]=h
    relief[2*i+1]=239+grain*5+(stone.rough-239-m*6-fleck*.5)*face
  }
  // Three samples bump from red and roughness from green. Both materials
  // can therefore use one two-channel linear texture alongside sRGB colour.
  function wrap(data:Uint8ClampedArray,srgb:boolean){
    const texture=new DataTexture(new Uint8Array(data.buffer),size,size,srgb?RGBAFormat:RGFormat)
    if(srgb) texture.colorSpace=SRGBColorSpace
    texture.wrapS=texture.wrapT=RepeatWrapping
    texture.magFilter=LinearFilter
    texture.minFilter=LinearMipmapLinearFilter
    texture.generateMipmaps=true
    texture.anisotropy=4
    texture.needsUpdate=true
    return texture
  }
  const bumpMap=wrap(relief,false)
  return {map:wrap(colour,true),bumpMap,roughnessMap:bumpMap}
}
