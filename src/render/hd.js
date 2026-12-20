import {layerUploads} from './context.js';
import * as T from 'three';

const hd=typeof BRAGA_HD!=='undefined'&&BRAGA_HD;

// Decode embedded maps offline. Pack roughness into the normal layer's alpha
// to stay within the texture unit budget alongside shadows and reflections.
export async function terrainDetail(anisotropy){
  if(!hd)return null;
  const n=1024,canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.translate(0,n);ctx.scale(1,-1);
  const bytes=n*n*4,layers=hd.length/3*2,data=new Uint8Array(bytes*layers);
  for(let i=0;i<hd.length;i++){
    const image=new Image();
    image.src='data:image/jpeg;base64,'+hd[i];
    await image.decode();
    ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,n,n).data;
    const start=Math.floor(i/3)*2*bytes;
    if(i%3===2){
      for(let j=0;j<bytes;j+=4)data[start+bytes+j+3]=pixels[j];
    }else data.set(pixels,start+(i%3)*bytes);
  }
  const tex=new T.DataArrayTexture(data,n,n,layers);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.anisotropy=Math.min(8,anisotropy);tex.generateMipmaps=true;tex.needsUpdate=true;
  return layerUploads(tex);
}
