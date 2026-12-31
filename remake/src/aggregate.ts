import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three'

// Each linear channel carries tone and relief, centred at half grey. Gravel,
// sand and worn soil repeat every 3 m. The rock face in alpha repeats at 6 m.
export function aggregateMap(){
  const n=512,mask=n-1,data=new Uint8ClampedArray(n*n*4)
  let seed=29847
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  function noise(size:number){
    const grid=new Float32Array(size*size),span=n/size
    for(let i=0;i<grid.length;i++) grid[i]=2*rand()-1
    // Interpolate the lattice once per scanline. A field needs just one
    // row of scratch space, even when several surfaces share it.
    const line=new Float32Array(n),mix=new Float32Array(span),offset=new Uint16Array(size)
    const shift=Math.floor(rand()*n)
    // Stagger the columns so bright mica and tiny grains don't line up.
    for(let i=0;i<size;i++) offset[i]=Math.floor(rand()*span)
    for(let i=0;i<span;i++){
      const t=i/span
      mix[i]=t*t*(3-2*t)
    }
    return (y:number)=>{
      let left=0,x=n-shift
      for(let i=0;i<=size;i++){
        const k=i%size,row=(y+shift+offset[k]!)&mask,j=Math.floor(row/span),w=mix[row%span]!
        const right=grid[j*size+k]!*(1-w)+grid[((j+1)%size)*size+k]!*w
        if(i) for(let l=0;l<span;l++) line[x++&mask]=left+mix[l]!*(right-left)
        left=right
      }
      return line
    }
  }
  const swell=noise(4),patch=noise(8),dust=noise(16),coarse=noise(32)
  const flake=noise(64),grain=noise(128),grit=noise(256)

  // Warp a fractured surface at three scales. The difference in distance
  // to the two closest nuclei gives both a worn lip and a narrow dark core.
  const rock=new Float32Array(8*8*3)
  for(let i=0;i<rock.length;i+=3){
    rock[i]=.15+.7*rand()
    rock[i+1]=.15+.7*rand()
    rock[i+2]=rand()-.5
  }
  function outcrop(x:number,y:number,split:number){
    const u=x/64,v=y/64,i=Math.floor(u),j=Math.floor(v)
    let first=9,second=9,tone=0
    for(let b=j-1;b<=j+1;b++) for(let a=i-1;a<=i+1;a++){
      const k=3*((b&7)*8+(a&7)),dx=u-a-rock[k]!,dy=v-b-rock[k+1]!
      const d=dx*dx+dy*dy
      if(d<first){
        second=first
        first=d
        tone=rock[k+2]!*42+dx*12-dy*18
      }else if(d<second) second=d
    }
    const gap=Math.sqrt(second)-Math.sqrt(first)
    return tone*.52+split*(tone*.48-24*Math.max(0,1-4*gap)-72*Math.max(0,1-15*gap))
  }
  for(let y=0;y<n;y++){
    const wave=swell(y),patches=patch(y),soil=dust(y),lumps=coarse(y)
    const flakes=flake(y),grains=grain(y),grits=grit(y)
    for(let x=0;x<n;x++){
      const k=4*(y*n+x),p=patches[x]!,c=lumps[x]!,g=grains[x]!,f=grits[x]!
      data[k]=99+23*c+30*g+47*(rand()-.5)

      // Cross the tile an integer number of times. Coarse turbulence bends
      // the ripples, with sharper crests and occasional flat patches.
      const phase=(2*x+17*y)*(2*Math.PI/n)+4.8*wave[x]!+2.4*p+.46*c
      const ripple=Math.sin(phase)
      data[k+1]=127+(21+12*soil[(x+157)&mask]!)*(ripple+.34*(ripple*ripple-.5))+17*f+52*(rand()-.5)
      data[k+2]=127+27*soil[x]!+21*flakes[x]!+18*grits[(x+291)&mask]!+47*(rand()-.5)

      // Mineral bands cross the breaks. Some fissures taper off inside
      // a weathered patch, leaving larger exposures of continuous granite.
      const X=x+19*p+4.8*c+1.6*g,Y=y+20*soil[x]!+4*flakes[x]!+1.2*f
      const split=Math.min(1,Math.max(0,.58+1.08*patches[(x+217)&mask]!+.47*c+.23*g))
      const mica=grains[(X+91)&mask]!+.7*(rand()-.5)
      const crystal=mica>.74?43:mica<-.75?-38:0
      data[k+3]=134+outcrop(X,Y,split)+20*flakes[(x+43)&mask]!+17*mica+crystal+38*(rand()-.5)
    }
  }

  // Scatter chipped pebbles over finer scree. Clip each tilted oval with
  // two fracture planes and let the rim darken the layer directly below.
  function chips(channel:number,count:number,small:number,large:number){
    for(let i=0;i<count;i++){
      const x=rand()*n,y=rand()*n,r=small+rand()*(large-small),w=r*(.48+.51*rand())
      const a=rand()*Math.PI*2,c=Math.cos(a),s=Math.sin(a)
      const tone=122+79*(rand()-.5),cut=.65+.4*rand(),slope=32*(rand()-.5)
      for(let j=Math.ceil(y-r*1.1);j<=y+r*1.1;j++) for(let l=Math.ceil(x-r*1.1);l<=x+r*1.1;l++){
        const u=((l-x)*c+(j-y)*s)/r,v=((j-y)*c-(l-x)*s)/w
        const edge=Math.min(1-u*u-v*v,cut-.71*u-.72*v,.89+.35*u-.94*v)
        if(edge<-.19) continue
        const k=4*((j&mask)*n+(l&mask))+channel
        const base=data[k]!
        if(edge<0) data[k]=base*.83
        else data[k]=tone+Math.min(1,3*edge)*28+edge*17+slope*u-13*v+.16*(base-128)
      }
    }
  }
  chips(0,16300,.9,2.4)
  chips(0,4900,2.1,5.6)
  chips(2,3400,.65,2.15)
  const map=new DataTexture(new Uint8Array(data.buffer),n,n)
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}
