import {DataTexture,LinearFilter,LinearMipmapLinearFilter,LinearSRGBColorSpace,RepeatWrapping} from 'three'

// 1.4 × 2.8 metres, along the grain in V. R is relief, G is linear
// reflectance (128 = 1), B is roughness and A is warmth (128 = neutral).
export function timberMap(){
  const n=512,data=new Uint8ClampedArray(n*n*4)
  let seed=873
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

  // Periodic value noise on power-of-two grids. Interpolate down to one
  // scanline before sampling across the grain, where the fibres bend.
  function field(width:number,height:number){
    const grid=new Float32Array(width*height)
    for(let i=0;i<grid.length;i++) grid[i]=rand()*2-1
    const line=new Float32Array(width),du=rand()*width,dv=rand()*height
    return (y:number)=>{
      const v=y*height/n+dv,j=Math.floor(v),t=v-j,b=t*t*(3-2*t)
      const lo=(j&(height-1))*width,hi=((j+1)&(height-1))*width
      for(let i=0;i<width;i++) line[i]=grid[lo+i]!*(1-b)+grid[hi+i]!*b
      return (x:number)=>{
        const u=x*width/n+du,i=Math.floor(u),s=u-i,a=s*s*(3-2*s)
        return line[i&(width-1)]!*(1-a)+line[(i+1)&(width-1)]!*a
      }
    }
  }
  const sweep=field(8,4),wave=field(32,8),arch=field(16,4)
  const heart=field(16,4),ribbon=field(64,8),thread=field(256,32),pits=field(512,128)

  // Pull the surrounding fibres around small tilted knots. Work in a
  // compact window, wrapped on both axes, including knots crossing a repeat.
  const knots=Array.from({length:10},()=>({
    cx:Math.floor(rand()*n),cy:Math.floor(rand()*n),r:2+rand()*4,tilt:rand()*.6-.3
  }))
  const bend=new Float32Array(n),knot=new Float32Array(n)
  for(let y=0;y<n;y++){
    bend.fill(0)
    knot.fill(0)
    for(const {cx,cy,r,tilt} of knots){
      const dy=((y-cy+n/2)&(n-1))-n/2
      if(Math.abs(dy)>=9*r) continue
      const v=dy/(1.5*r),span=Math.ceil(7*r)
      for(let dx=-span;dx<=span;dx++){
        const u=(dx+tilt*dy)/r,d=u*u+v*v
        if(d>=36) continue
        const x=(cx+dx)&(n-1),fall=1-d/36
        bend[x]=-r*(2.45*u-.38*v)*fall*fall/(1.3+d)
        const radius=Math.sqrt(d)+.12*u-.08*v+.09*(rand()-.5)
        knot[x]=Math.max(0,1-d)*.81+Math.max(0,1-Math.abs(radius-.9)*4)*.64
          -Math.max(0,1-Math.abs(radius-1.35)*2.5)*.24
      }
    }
    const drift=sweep(y),curl=wave(y),growth=arch(y),tone=heart(y)
    const streak=ribbon(y),fibre=thread(y),pore=pits(y)
    for(let x=0;x<n;x++){
      const k=y*n+x,z=x+11*drift(x)+2.6*curl(x)+bend[x]!
      const body=tone(z),ray=streak(z),strand=fibre(z),fleck=rand()-.5
      // A flat cut through the growth rings exposes broad arches, with
      // narrow porous earlywood beside the denser, warmer latewood.
      const age=z*46/n+growth(z)*2.35+body*.54+ray*.24+strand*.033
      const phase=age-Math.floor(age)
      const groove=Math.max(0,1-Math.abs(phase-.2)*5)
      const glint=Math.max(0,1-Math.abs(phase-.55)*3)
      const pit=Math.max(0,pore(z)+groove*.23-.55)*2,eye=knot[x]!
      data[4*k]=135+37*strand+8*ray-30*groove-47*pit-29*eye+7*fleck
      data[4*k+1]=132+25*body+18*ray+16*strand+22*glint-40*groove-45*pit-68*eye+6*fleck
      data[4*k+2]=Math.max(128,Math.min(217,170-15*body-9*ray-13*glint+20*groove+30*pit+17*eye))
      data[4*k+3]=127+19*body+10*ray+14*glint-13*groove-12*eye
    }
  }
  const map=new DataTexture(new Uint8Array(data.buffer),n,n)
  map.colorSpace=LinearSRGBColorSpace
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}
