import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadWorld} from '../../tools/snapshot.mjs'
import {cellSize} from '../dist/cells.js'
import {columns,rows,step,west,north} from '../dist/terrain.js'

// Fonte: Direção-Geral do Território (DGT), PRR RE-C08-i02, CC BY 4.0.
// The build reads the local, resampled MDT. Neither the raster nor the
// preparation tools are needed by the browser. See world/terrain.md.
export const surveyFile='world/braga-mdt.bin.gz'
export const datum=185
export function readSurvey(file=new URL('../'+surveyFile,import.meta.url),world=loadWorld()){
  const data=gunzipSync(readFileSync(file))
  const left=data.readInt32LE(4),top=data.readInt32LE(8),pitch=data.readUInt32LE(12)
  const width=data.readUInt32LE(16),height=data.readUInt32LE(20)
  if(data.toString('ascii',0,4)!=='MDT1'||pitch!==step||data.length!==24+2*width*height||
    left!==-1824||top!==-2976||width!==2401||height!==1729)
    throw Error('Check DGT terrain coverage and spacing')
  const values=new Float32Array(width*height)
  for(let j=0,k=0;j<height;j++){
    let cm=0
    for(let i=0;i<width;i++,k++){
      cm=(cm+data.readUInt16LE(24+2*k))&65535
      if(!cm||cm===65535) throw Error('Missing DGT terrain at '+[left+i*step,top+j*step])
      values[k]=cm/100-datum
    }
  }
  // Keep the entire original district at survey resolution. Across the
  // apron, blend into the game's 24 m DEM in the same vertical datum.
  // Both sources are resampled before filtering, road grading and baking.
  const margin=4*cellSize/step,w=columns+2*margin,h=rows+2*margin
  const x0=west-margin*step,z0=north-margin*step,merged=new Float32Array(w*h)
  for(let j=0,k=0;j<h;j++){
    const z=z0+j*step,v=(z-top)/step
    for(let i=0;i<w;i++,k++){
      const x=x0+i*step,u=(x-left)/step
      const d=Math.min(u,v,width-1-u,height-1-v)
      if(d<=0) merged[k]=world.height(x,z)
      else if(d>=margin) merged[k]=values[u+width*v]
      else{
        const t=d/margin,y=world.height(x,z)
        merged[k]=y+(values[u+width*v]-y)*t*t*(3-2*t)
      }
    }
  }
  return {values:merged,width:w,height:h,left:x0,top:z0}
}

export function districtSamples({width,left,top,values}){
  const grid=new Float32Array(columns*rows)
  for(let j=0;j<rows;j++){
    const from=(west-left)/step+((north-top)/step+j)*width
    grid.set(values.subarray(from,from+columns),j*columns)
  }
  return grid
}

// Two separable binomial passes integrate sub-grid detail. Work on the
// extended sheet so the playable grid and its distant neighbours agree.
export function filteredSurvey(sheet){
  const {width:w,values:src}=sheet
  const tmp=new Float32Array(src.length),values=src.slice()
  for(let pass=0;pass<2;pass++){
    for(let k=0;k<values.length;k+=w){
      tmp[k]=values[k]
      for(let i=k+1;i<k+w-1;i++) tmp[i]=(values[i-1]+2*values[i]+values[i+1])*.25
      tmp[k+w-1]=values[k+w-1]
    }
    for(let i=w;i<values.length-w;i++) values[i]=(tmp[i-w]+2*tmp[i]+tmp[i+w])*.25
  }
  return {...sheet,values}
}

export function outsideHeight({width,height,left,top,values},x,z){
  const u=Math.min(width-1,Math.max(0,(x-left)/step)),v=Math.min(height-1,Math.max(0,(z-top)/step))
  const i=Math.min(width-2,Math.floor(u)),j=Math.min(height-2,Math.floor(v))
  const k=i+j*width,a=u-i,b=v-j
  return values[k]*(1-Math.max(a,b))+values[k+width+1]*Math.min(a,b)
    +(a>b?values[k+1]*(a-b):values[k+width]*(b-a))
}
