import {layerUploads} from './context.js';
import * as T from 'three';

export const SCAN_LAYERS=16;
export function scanLevels(bytes,n,chain=true){
  const levels=[];
  let offset=0;
  do{
    const length=SCAN_LAYERS*Math.max(4,n)**2;
    levels.push({data:bytes.subarray(offset,offset+length),width:n,height:n,depth:SCAN_LAYERS});
    offset+=length;
    n>>=1;
  }while(chain&&n);
  if(offset!==bytes.length)throw Error('Incomplete street material mip chain');
  return levels;
}

// Portable fallback for devices without S3TC. Decode just the 512 level,
// then let WebGL generate its smaller levels.
export function unpackScan({data,width:n,depth}){
  const dst=new Uint8Array(n*n*4*depth);
  const c=new Uint8Array(12),a=new Uint8Array(8);
  let o=0;
  for(let layer=0;layer<depth;layer++)for(let y=0;y<n;y+=4)for(let x=0;x<n;x+=4){
    a[0]=data[o];a[1]=data[o+1];
    const max=a[0]>a[1]?7:5;
    a[6]=0;a[7]=255;
    for(let i=1;i<max;i++)a[i+1]=Math.round((a[0]*(max-i)+a[1]*i)/max);
    for(let i=0;i<2;i++){
      const v=data[o+8+2*i]+256*data[o+9+2*i];
      c[i*3]=Math.round((v>>11)*255/31);c[i*3+1]=Math.round(((v>>5)&63)*255/63);c[i*3+2]=Math.round((v&31)*255/31);
    }
    for(let i=0;i<3;i++){
      c[6+i]=(2*c[i]+c[i+3])/3;
      c[9+i]=(c[i]+2*c[i+3])/3;
    }
    for(let j=0;j<4;j++)for(let k=0;k<4;k++){
      const i=j*4+k,off=4*((layer*n+y+j)*n+x+k),q=o+2+((3*i)>>3);
      const colour=3*((data[o+12+j]>>(k*2))&3);
      dst[off]=c[colour];dst[off+1]=c[colour+1];dst[off+2]=c[colour+2];
      dst[off+3]=a[((data[q]+data[q+1]*256)>>((3*i)&7))&7];
    }
    o+=16;
  }
  return dst;
}
export function decode(s){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);
  const str=atob(s),bytes=new Uint8Array(str.length);
  for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
  return bytes;
}
function extraLevel(n){
  // Local classic scripts also work on file://, where fetch of a sibling
  // binary is blocked. Hand the heavy decoding to a worker when possible.
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='hd/streets-'+n+'.js';
    script.onerror=()=>{script.remove();reject(Error('Missing HD layer '+n))};
    script.onload=()=>{
      const encoded=globalThis.bragaLevel;
      delete globalThis.bragaLevel;
      script.remove();
      if(typeof encoded!=='string'){reject(Error('Empty HD layer'));return}
      let worker,url;
      const done=()=>{worker?.terminate();if(url)URL.revokeObjectURL(url)};
      const fallback=()=>{done();try{resolve(decode(encoded))}catch(e){reject(e)}};
      try{
        const code='const unpack='+decode.toString()+';onmessage=e=>{const b=unpack(e.data);postMessage(b,[b.buffer])}';
        url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
        worker=new Worker(url);
        worker.onmessage=e=>{done();resolve(e.data)};
        worker.onerror=fallback;
        worker.postMessage(encoded);
      }catch{fallback()}
    };
    document.head.appendChild(script);
  });
}

export class StreetScans{
  constructor(renderer,uniform){
    this.uniform=uniform;
    this.supported=renderer.extensions.has('WEBGL_compressed_texture_s3tc');
    this.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    this.max=renderer.capabilities.maxTextureSize;
    this.chunks=new Map();
  }
  quality({textures}){
    this.goal=Math.min([0,512,1024,2048][textures],this.supported?this.max:512);
    if(!this.goal){
      this.uniform.value?.dispose();
      this.uniform.value=null;
      this.chunks.clear();
      return;
    }
    if(!this.chunks.size)this.chunks.set(512,scanLevels(decode(BRAGA_SCAN),512));
    for(const n of this.chunks.keys())if(n>this.goal)this.chunks.delete(n);
    this.install();
    if(!this.pending)this.pending=this.upgrade().catch(e=>console.warn(e.message)).finally(()=>{this.pending=null});
  }
  async upgrade(){
    while(this.uniform.value&&this.uniform.value.image.width<this.goal){
      const size=this.uniform.value.image.width*2;
      const data=await extraLevel(size);
      if(this.goal<size)return;
      this.chunks.set(size,scanLevels(data,size,false));
      this.install();
    }
  }
  install(){
    const mips=[...this.chunks.values()].reverse().flat(),n=mips[0].width;
    if(this.uniform.value?.image.width===n)return;
    const texture=this.supported?
      new T.CompressedArrayTexture(mips,n,n,SCAN_LAYERS,T.RGBA_S3TC_DXT5_Format):
      new T.DataArrayTexture(unpackScan(mips[0]),n,n,SCAN_LAYERS);
    texture.generateMipmaps=!this.supported;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.magFilter=T.LinearFilter;
    texture.minFilter=T.LinearMipmapLinearFilter;
    texture.anisotropy=this.anisotropy;
    texture.needsUpdate=true;
    this.uniform.value?.dispose();
    this.uniform.value=layerUploads(texture);
  }
}
