import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three'

// RG store relief and light through overlapping sprays of leaves. BA carry
// bark relief and tone. Keep the four channels in one repeatable linear map.
export function foliageMap(){
  const n=512,data=new Uint8ClampedArray(n*n*4)
  let seed=213487
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function noise(nx:number,ny:number){
    const grid=Float32Array.from({length:nx*ny},()=>rand()-.5)
    return (u:number,v:number)=>{
      let x=u*nx/n+nx,y=v*ny/n+ny
      const i=Math.floor(x),j=Math.floor(y),a=i%nx,b=(a+1)%nx,c=(j%ny)*nx,d=((j+1)%ny)*nx
      x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y)
      return (grid[c+a]!*(1-x)+grid[c+b]!*x)*(1-y)+(grid[d+a]!*(1-x)+grid[d+b]!*x)*y
    }
  }
  const warp=noise(8,4),rough=noise(23,16),grooves=noise(31,6),fine=noise(105,31),patch=noise(9,8)
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const i=4*(y*n+x),h=patch(x,y),u=x+34*warp(x,y)+7*rough(x,y)
    const furrow=grooves(u,y),fibre=fine(u,y),grain=rand()-.5
    const rift=Math.max(0,.19-Math.abs(furrow+.15+fibre*.21))
    const grainHeight=furrow*78+fibre*53+rough(x,y)*18-rift*300
    data[i]=73+h*18
    data[i+1]=67+h*16+grain*6
    data[i+2]=148+grainHeight+grain*20
    data[i+3]=133+grainHeight*.97+grain*43+h*45
  }
  function leaf(cx:number,cy:number,a:number,length:number,width:number,tone:number){
    const c=Math.cos(a),s=Math.sin(a),curve=(rand()-.5)*.49
    // Visit only the bounds of the tilted oval, including its curved midrib.
    const span=width*(1+Math.abs(curve))
    const w=Math.hypot(c*length,s*span),h=Math.hypot(s*length,c*span)
    const ux=c/length,uy=s/length,vx=-s/width,vy=c/width
    for(let y=Math.ceil(cy-h);y<=cy+h;y++) for(let x=Math.ceil(cx-w);x<=cx+w;x++){
      const dx=x-cx,dy=y-cy,u=dx*ux+dy*uy
      const v=dx*vx+dy*vy+curve*(1-u*u)
      const edge=1-u*u-.77*Math.abs(v)-.23*v*v
      if(edge<=0) continue
      const i=4*(((y+n)%n)*n+(x+n)%n),vein=Math.max(0,1-Math.abs(v)*8)
      data[i]=58+tone*.54+edge*36+vein*17+u*12
      data[i+1]=tone+16*edge+vein*22+(v>0?19:-19)+u*32
    }
  }
  // Scatter branches within staggered cells so a whole spray cannot be
  // missing. A dark inner layer shows through the gaps between sunlit tips.
  // At the shader's 3 m repeat, outer leaves are about 15–21 cm long.
  for(const [count,size,light] of [[19,12,72],[13,15,119]] as const){
    for(let row=0;row<count;row++) for(let col=0;col<count;col++){
      const x=(col+.73*rand()+.5*(row%2))*n/count,y=(row+.82*rand())*n/count
      const a=rand()*2*Math.PI,c=Math.cos(a),s=Math.sin(a)
      const tone=light+patch(x,y)*22+(rand()-.5)*31
      for(let j=0;j<5;j++){
        const f=a+(j===4?0:(j%2?1:-1)*(.72+rand()*.59))
        const d=(j-2)*size*.43,l=size*(.87+.34*rand())
        leaf(x+c*d+Math.cos(f)*l*.86,y+s*d+Math.sin(f)*l*.86,
          f,l,l*(.38+rand()*.19),tone+j*6+rand()*34-20)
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
