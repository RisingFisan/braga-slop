import * as T from 'three';
import {layerUploads} from './context.js';

// Keep each mipmapped sRGB array within the size stress-tested on the
// RX 6900 XT. A single 97-layer array can crash the Windows AMD driver.
export const SURFACE_SPLIT=49;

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
