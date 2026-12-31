import {gzipSync} from 'node:zlib'
import {inside} from '../adapters/math.mjs'
import {west,east,north,south} from '../dist/district.js'
import {grade} from '../dist/terrain.js'
import {heritageHost,world as manifest} from '../dist/world.js'
import {railShed} from '../sites/railway.mjs'
import {plazaLightmapSources,stampRadialField} from './plaza-lightmap.mjs'

// Bake an 8-direction horizon sky-visibility map (R), ground elevation (G),
// plaza ground bounce (B) and monument uplight (A) across the district.
// Planar layout (all R, then G, B, A bytes) compresses cleanly with gzip.
export function bakeSkyAO(world,grid,options={}){
  const width=options.width??2048
  const height=options.height??2048
  const minY=options.minY??-170
  const maxY=options.maxY??400
  const dx=(east-west)/width
  const dz=(south-north)/height
  const groundAt=(x,z)=>grid&&x>=west&&x<=east&&z>=north&&z<=south?grade(grid,x,z):world.height(x,z)
  const count=width*height
  const roof=new Float32Array(count).fill(-1000)
  const blockW=Math.ceil(width/16)
  const blockH=Math.ceil(height/16)
  const occupied=new Uint8Array(blockW*blockH)
  for(const source of world.allBuildings){
    const b=heritageHost(source)
    if(!b||b.height<2.1||railShed(b)) continue
    const x0=Math.max(0,Math.floor((b.minX-west)/dx))
    const x1=Math.min(width-1,Math.floor((b.maxX-west)/dx))
    const z0=Math.max(0,Math.floor((b.minZ-north)/dz))
    const z1=Math.min(height-1,Math.floor((b.maxZ-north)/dz))
    if(x0>x1||z0>z1) continue
    for(let iz=z0;iz<=z1;iz++){
      const cz=north+(iz+.5)*dz
      const row=iz*width
      const bz=(iz>>4)*blockW
      for(let ix=x0;ix<=x1;ix++){
        const cx=west+(ix+.5)*dx
        if(!inside(cx,cz,b.rings)) continue
        const top=groundAt(cx,cz)+b.height
        const idx=row+ix
        if(top>roof[idx]) roof[idx]=top
        occupied[bz+(ix>>4)]=1
      }
    }
  }
  const nearBuilding=new Uint8Array(blockW*blockH)
  for(let bz=0;bz<blockH;bz++){
    for(let bx=0;bx<blockW;bx++){
      if(!occupied[bz*blockW+bx]) continue
      const zMin=Math.max(0,bz-1),zMax=Math.min(blockH-1,bz+1)
      const xMin=Math.max(0,bx-1),xMax=Math.min(blockW-1,bx+1)
      for(let nz=zMin;nz<=zMax;nz++){
        const row=nz*blockW
        for(let nx=xMin;nx<=xMax;nx++) nearBuilding[row+nx]=1
      }
    }
  }
  const defaults=options.plazas===undefined||options.monuments===undefined?plazaLightmapSources(manifest):null
  const plazaField=stampRadialField(options.plazas??defaults.plazas,width,height,west,east,north,south)
  const uplightField=stampRadialField(options.monuments??defaults.monuments,width,height,west,east,north,south)
  const planar=new Uint8Array(4*count)
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
  const dirDist=dirs.map(([di,dj])=>Math.hypot(di*dx,dj*dz))
  const steps=[1,2,3,5,8]
  const invRange=255/(maxY-minY)
  for(let iz=0;iz<height;iz++){
    const cz=north+(iz+.5)*dz
    const row=iz*width
    const bz=(iz>>4)*blockW
    for(let ix=0;ix<width;ix++){
      const idx=row+ix
      const bRaw=plazaField[idx]
      const aRaw=uplightField[idx]
      const checkHorizon=nearBuilding[bz+(ix>>4)]!==0
      if(!checkHorizon&&!(bRaw>.01)&&!(aRaw>.01)) continue
      const cx=west+(ix+.5)*dx
      const y=groundAt(cx,cz)
      let blocked=0
      if(checkHorizon){
        for(let d=0;d<8;d++){
          const [di,dj]=dirs[d]
          const dist=dirDist[d]
          let slope=0
          for(let s=0;s<steps.length;s++){
            const k=steps[s]
            const ni=ix+di*k,nj=iz+dj*k
            if(ni<0||ni>=width||nj<0||nj>=height) continue
            const rise=(roof[nj*width+ni]-y-1.5)/(k*dist)
            if(rise>slope) slope=rise
          }
          blocked+=slope*slope/(1+slope*slope)
        }
      }
      if(blocked>.01||bRaw>.01||aRaw>.01){
        // Always write groundY so open plazas where blocked === 0 never decode minY.
        planar[count+idx]=Math.min(255,Math.max(0,Math.round((y-minY)*invRange)))
        if(blocked>.01) planar[idx]=Math.round(63*blocked/8)*4
        if(bRaw>.01){
          const bVal=bRaw*(.55+.45*(1-blocked/8))
          planar[2*count+idx]=Math.min(252,Math.round(63*bVal)*4)
        }
        if(aRaw>.01) planar[3*count+idx]=Math.min(252,Math.round(63*aRaw)*4)
      }
    }
  }
  return {
    width,height,west,east,north,south,minY,maxY,channels:4,
    data:gzipSync(planar,{level:9}).toString('base64')
  }
}
