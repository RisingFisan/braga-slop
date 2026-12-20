import {gzipSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';
import {loadWorld} from './snapshot.mjs';
import {inside} from '../src/core/math.js';

// Street-level sky visibility. Trace the horizon in eight directions using
// actual footprints, holes and roof heights. Elevation allows a smooth
// transition back to open sky on roofs and in flight.
const w=loadWorld(),n=2048,metres=3;
const coord=x=>(x+.5-n*.5)*metres;
const cell=x=>Math.min(n-1,Math.max(0,Math.floor(x/metres+n*.5)));
const roof=new Float32Array(n*n).fill(-1000);
for(const b of w.allBuildings){
  if(b.height<2.1)continue;
  const x1=cell(b.maxX),z1=cell(b.maxZ);
  for(let z=cell(b.minZ);z<=z1;z++)for(let x=cell(b.minX);x<=x1;x++){
    if(!inside(coord(x),coord(z),b.rings))continue;
    const i=z*n+x;
    roof[i]=Math.max(roof[i],b.ground+b.height);
  }
}
const data=new Uint8Array(2*n*n);
const directions=[1,n,-1,-n,n+1,n-1,-n+1,-n-1];
for(let z=12;z<n-12;z++)for(let x=12;x<n-12;x++){
  const i=z*n+x,y=w.height(coord(x),coord(z));
  let blocked=0;
  for(let j=0;j<8;j++){
    const step=directions[j],scale=j<4?metres:metres*Math.SQRT2;
    let slope=0;
    for(const k of [1,2,3,5,8,12]){
      slope=Math.max(slope,(roof[i+step*k]-y-1.6)/(k*scale));
    }
    blocked+=slope*slope/(1+slope*slope);
  }
  if(blocked>.01){
    data[2*i]=Math.round(63*blocked/8)*4;
    data[2*i+1]=Math.min(255,Math.max(0,Math.round((y+160)/2)));
  }
}
const output=gzipSync(data,{level:9});
writeFileSync('assets/street-light.bin.gz',output);
console.log('Baked',w.allBuildings.length,'footprints into',output.length,'bytes');
