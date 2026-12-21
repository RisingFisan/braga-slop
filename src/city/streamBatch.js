// Scratch belongs to a single unfinished stream job, including across yields.
// Only recycle it after building independent, exact-length GPU attributes.
// Keep doubles until the usual tunnel clipping and roof winding corrections.
import * as T from 'three';
import {Batch} from '../render/geometry.js';

const free=[];
export class StreamBatch extends Batch{
  constructor(){
    super();
    this.capacity=0;
  }
  reserve(size){
    const old=this.storage;
    const data=this.storage=typeof size==='number'?new Float64Array(size*11):size;
    const n=this.capacity=data.length/11;
    this.p=data.subarray(0,n*3);
    this.n=data.subarray(n*3,n*6);
    this.c=data.subarray(n*6,n*9);
    this.uv=data.subarray(n*9);
    if(old){
      const k=old.length/11;
      this.p.set(old.subarray(0,k*3));
      this.n.set(old.subarray(k*3,k*6));
      this.c.set(old.subarray(k*6,k*9));
      this.uv.set(old.subarray(k*9));
    }
  }
  put(i,x,y,z,nx,ny,nz,c,u,v){
    if(i===this.capacity)this.reserve(i?i*2:free.pop()||1024);
    const k=i*3;
    this.p[k]=x;this.p[k+1]=y;this.p[k+2]=z;
    this.n[k]=nx;this.n[k+1]=ny;this.n[k+2]=nz;
    this.c[k]=c[0];this.c[k+1]=c[1];this.c[k+2]=c[2];
    this.uv[i*2]=u;this.uv[i*2+1]=v;
  }
  build(index=this.index){
    const geo=new T.BufferGeometry(),n=this.tex.length;
    if(!n)return super.build(index);
    geo.setIndex(index);
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p.subarray(0,n*3),3));
    geo.setAttribute('normal',new T.Int8BufferAttribute(this.n.subarray(0,n*3),3,true));
    const col=new Uint8Array(n*3);
    for(let i=0;i<col.length;i++)col[i]=Math.min(255,Math.fround(this.c[i])*255+.5);
    geo.setAttribute('color',new T.BufferAttribute(col,3,true));
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv.subarray(0,n*2),2));
    geo.setAttribute('surface',new T.Uint8BufferAttribute(this.tex,1));
    staticBounds(geo);
    if(this.capacity<=65536&&free.length<2)free.push(this.storage);
    this.storage=this.p=this.n=this.c=this.uv=null;
    return geo;
  }
}

// Stream meshes have contiguous, world-space Float32 positions and no morph
// targets. Compute the same box-centred sphere as Three without unpacking
// every vertex into Vector3s or scanning again for the visibility box.
export function staticBounds(geo){
  const pos=geo.attributes.position.array,box=geo.boundingBox=new T.Box3();
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(let i=0;i<pos.length;i+=3){
    x0=Math.min(x0,pos[i]);x1=Math.max(x1,pos[i]);
    y0=Math.min(y0,pos[i+1]);y1=Math.max(y1,pos[i+1]);
    z0=Math.min(z0,pos[i+2]);z1=Math.max(z1,pos[i+2]);
  }
  box.min.set(x0,y0,z0);box.max.set(x1,y1,z1);
  const sphere=geo.boundingSphere=new T.Sphere();
  const c=box.getCenter(sphere.center);
  let r2=0;
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i]-c.x,y=pos[i+1]-c.y,z=pos[i+2]-c.z;
    r2=Math.max(r2,x*x+y*y+z*z);
  }
  sphere.radius=Math.sqrt(r2);
}
