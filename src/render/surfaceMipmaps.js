import * as T from 'three';
import {layerUploads} from './context.js';

// Keep each mipmapped sRGB array within the size stress-tested on the
// RX 6900 XT. A single 97-layer array can crash the Windows AMD driver.
export const SURFACE_SPLIT=49;

// Keep texture identity, layer updates and sampler bindings across context
// loss. Once both uploads finish the large shared pixel buffer can be freed.
export function releaseAfterUpload(textures,regenerate){
  for(const t of textures){
    const prepare=t.onUpdate;
    t.onUpdate=()=>{
      prepare();
      t.image.data=null;
    };
  }
  return ()=>{
    if(textures.every(t=>t.image.data))return;
    const fresh=regenerate();
    for(let i=0;i<textures.length;i++){
      textures[i].image.data=fresh[i].image.data;
      textures[i].needsUpdate=true;
    }
  };
}

export function surfaceArrays(data,size,count,anisotropy){
  if(count<=SURFACE_SPLIT||count>2*SURFACE_SPLIT||data.length!==size*size*4*count)
    throw Error('Surface atlas exceeds the tested two-array layout');
  const bytes=size*size*4;
  function array(first,end){
    const pixels=data.subarray(first*bytes,end*bytes);
    const t=new T.DataArrayTexture(pixels,size,size,end-first);
    t.colorSpace=T.SRGBColorSpace;
    t.magFilter=T.LinearFilter;
    t.minFilter=T.LinearMipmapLinearFilter;
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.generateMipmaps=true;
    t.anisotropy=anisotropy;
    t.needsUpdate=true;
    return layerUploads(t);
  }
  return {tiles:array(0,SURFACE_SPLIT),tilesHigh:array(SURFACE_SPLIT,count)};
}
