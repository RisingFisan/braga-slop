import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three'

// The caller projects one repeat per six metres. Keep the packed data linear.
// R is height, G is brightness (128 = 1), B runs from green to straw, and A
// is independent soft noise for a second, larger weathering scale.
export function meadowMap(){
  const n=512,mask=n-1,data=new Uint8ClampedArray(n*n*4)
  let seed=2951
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296

  // Periodic value noise. Cache the smooth interpolation weights along each
  // axis and stagger the grids so their flat spots don't line up at the seam.
  function noise(size:number){
    const grid=new Float32Array(size*size)
    let sum=0
    for(let i=0;i<grid.length;i++){
      grid[i]=rand()*2-1
      sum+=grid[i]!
    }
    const mean=sum/grid.length,shift=Math.floor(rand()*n)
    const lo=new Uint16Array(n),hi=new Uint16Array(n),mix=new Float32Array(n)
    for(let i=0;i<n;i++){
      const u=((i+shift)&mask)*size/n,j=Math.floor(u),t=u-j
      lo[i]=j
      hi[i]=(j+1)%size
      mix[i]=t*t*(3-2*t)
    }
    return (x:number,y:number)=>{
      const a=lo[x]!,b=hi[x]!,u=mix[x]!,v=mix[y]!,s=lo[y]!*size,t=hi[y]!*size
      return (grid[s+a]!*(1-u)+grid[s+b]!*u)*(1-v)+(grid[t+a]!*(1-u)+grid[t+b]!*u)*v-mean
    }
  }
  // Rotate alternate grids by 45 degrees. Integer steps in both axes keep
  // them periodic. Depress and warm the soil where the grass thins out.
  const broad=noise(5),soft=noise(13),patch=noise(9),clumps=noise(25),leaves=noise(105)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=4*(y*n+x),u=(x+y)&mask,v=(x-y)&mask
    const p=patch(x,y),c=clumps(u,v),l=leaves(x,y),grain=rand()-.5
    const soil=Math.max(0,-.55-.55*p-.6*c-.36*l-.18*grain)
    data[k]=128+10*p+24*c+34*l+28*grain-64*soil
    data[k+1]=128+12*p+19*c+28*l+19*grain-18*soil
    data[k+2]=126+31*p+21*c+13*l+126*soil
    data[k+3]=128+59*broad(x,y)+28*soft(v,u)
  }

  // Blend each stroke into its four nearest texels, wrapping both axes.
  // Limit overlapping shadows so dense roots never turn black.
  function dab(x:number,y:number,w:number,r:number,g:number,b:number){
    const k=4*((y&mask)*n+(x&mask))
    const height=data[k]!,tone=data[k+1]!,hue=data[k+2]!
    data[k]=height+w*(r+.23*(128-height))
    data[k+1]=Math.max(32,Math.min(240,tone+w*(g+.3*(128-tone))))
    data[k+2]=hue+w*(b+.07*(128-hue))
  }
  // Each tuft shares a lean and colour. Curve the blades away from their
  // shaded roots, tapering and brightening them towards the tips.
  for(let i=0;i<7700;i++){
    const x=rand()*n,y=rand()*n,col=Math.floor(x),row=Math.floor(y)
    if(data[4*(row*n+col)]!<76&&rand()<.8) continue
    const lean=patch(col,row)*3.4+2.6*(rand()-.5)
    const colour=rand()-.5,length=5+rand()**2*11,count=2+Math.floor(rand()*4)
    for(let j=0;j<count;j++){
      const angle=lean+.96*(rand()-.5),dx=Math.cos(angle),dy=Math.sin(angle)
      const steps=Math.round(length*(.6+.8*rand())),bend=(rand()-.5)*steps*.28
      const x0=x+rand()*3-1.5,y0=y+rand()*3-1.5,light=colour*69+(rand()-.5)*79
      for(let s=0;s<steps;s++){
        const t=(s+.5)/steps,arc=4*bend*t*(1-t),w=1-.32*t
        const u=x0+dx*s-dy*arc,v=y0+dy*s+dx*arc
        const a=Math.floor(u),b=Math.floor(v),fx=u-a,fy=v-b
        const rise=w*((t-.47)*102+light*.43),tone=w*(light+44*(t-.47)),warm=w*(colour*63+24*(t-.46))
        dab(a,b,(1-fx)*(1-fy),rise,tone,warm)
        dab(a+1,b,fx*(1-fy),rise,tone,warm)
        dab(a,b+1,(1-fx)*fy,rise,tone,warm)
        dab(a+1,b+1,fx*fy,rise,tone,warm)
      }
    }
  }
  const map=new DataTexture(new Uint8Array(data.buffer),n,n)
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}
