import * as T from 'three';
import earcut from 'earcut';
import {mod,TAU,clamp} from '../core/math.js';

const palette=new Map();
const color=new T.Color();
export function tint(c,f=1){
  if(f===1)return c;
  const col=typeof c==='number'?c:color.set(c).getHex();
  return (Math.min(255,Math.round((col>>16)*f))<<16) |
    (Math.min(255,Math.round(((col>>8)&255)*f))<<8) |
    Math.min(255,Math.round((col&255)*f));
}
function rgb(c) {
  let v=palette.get(c);
  if(!v){
    color.set(c);
    v=[color.r,color.g,color.b];
    palette.set(c,v);
  }
  return v;
}
const defaultUV=[0,0,1,0,1,1,0,1];
/** A small indexed mesh builder. Local up is Y, local front is +Z.
 * All architecture in a scenery cell shares a draw call, including the trim.
 */
export class Batch {
  constructor() {
    this.p=[];this.n=[];this.c=[];this.uv=[];this.tex=[];this.index=[];
    this.oX=0;this.oY=0;this.oZ=0;this.cs=1;this.sn=0;
  }
  // Mark small scenery, using the spare high bit of the atlas index.
  // This keeps bushes, bus shelters and signposts in their usual batches.
  cutaway(start=0){
    for(let i=start;i<this.tex.length;i++)this.tex[i]|=128;
  }
  in(x,y,z,a,fn){
    const {oX,oY,oZ,cs,sn}=this;
    this.oX+=x*cs-z*sn;this.oZ+=x*sn+z*cs;this.oY+=y;
    if(a){
      let C=Math.cos(a),S=Math.sin(a);
      this.cs=cs*C-sn*S;this.sn=sn*C+cs*S;
    }
    fn(this);
    this.oX=oX;this.oY=oY;this.oZ=oZ;this.cs=cs;this.sn=sn;
  }
  xyz(x,y,z){
    return [this.oX+x*this.cs-z*this.sn,this.oY+y,this.oZ+x*this.sn+z*this.cs];
  }
  vert(x,y,z,nx,ny,nz,col,u,v,tex){
    const c=rgb(col);
    this.p.push(this.oX+x*this.cs-z*this.sn,this.oY+y,this.oZ+x*this.sn+z*this.cs);
    this.n.push((nx*this.cs-nz*this.sn)*127,ny*127,(nx*this.sn+nz*this.cs)*127);
    this.c.push(c[0],c[1],c[2]);
    this.uv.push(u,v);this.tex.push(tex);
  }
  face(a,b,c,d,col,tex=0,uv=defaultUV){
    const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2];
    const bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    const k=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    nx*=k;ny*=k;nz*=k;
    const i=this.tex.length;
    const mult=Array.isArray(col);
    this.vert(a[0],a[1],a[2],nx,ny,nz,mult?col[0]:col,uv[0],uv[1],tex);
    this.vert(b[0],b[1],b[2],nx,ny,nz,mult?col[1]:col,uv[2],uv[3],tex);
    this.vert(c[0],c[1],c[2],nx,ny,nz,mult?col[2]:col,uv[4],uv[5],tex);
    this.index.push(i,i+1,i+2);
    if(d){
      this.vert(d[0],d[1],d[2],nx,ny,nz,mult?col[3]:col,uv[6],uv[7],tex);
      this.index.push(i,i+2,i+3);
    }
  }
  tri(a,b,c,col,tex=0,uv=defaultUV){this.face(a,b,c,null,col,tex,uv)}
  // plane in local X/Y, facing +Z
  panel(x,y,z,w,h,c,t=0,u=1,v=1,ox=0,oy=0) {
    let a=x-w/2,b=x+w/2,j=y-h/2,k=y+h/2;
    this.face([a,j,z],[b,j,z],[b,k,z],[a,k,z],c,t,[ox,oy,ox+u,oy,ox+u,oy+v,ox,oy+v]);
  }
  box(x,y,z,w,h,d,col,tex=0,repeat=2) {
    let a=x-w/2,b=x+w/2,j=y-h/2,k=y+h/2,u=z-d/2,v=z+d/2;
    const v0=[a,j,u],v1=[b,j,u],v2=[b,j,v],v3=[a,j,v],
          v4=[a,k,u],v5=[b,k,u],v6=[b,k,v],v7=[a,k,v];
    const s=w/repeat,r=h/repeat,m=d/repeat;
    let ux=tex?[0,0,s,0,s,r,0,r]:defaultUV,uz=tex?[0,0,m,0,m,r,0,r]:defaultUV;
    this.face(v3,v2,v6,v7,col,tex,ux);
    this.face(v1,v0,v4,v5,col,tex,ux);
    this.face(v0,v3,v7,v4,col,tex,uz);
    this.face(v2,v1,v5,v6,col,tex,uz);
    this.face(v7,v6,v5,v4,col,tex,tex?[0,0,s,0,s,m,0,m]:defaultUV);
    this.face(v0,v1,v2,v3,tint(col,.87));
  }
  beam(a,b,w,d,col,tex=0) {
    let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    let len=Math.hypot(dx,dy,dz);
    if(len<.0001)return;
    dx/=len;dy/=len;dz/=len;
    let ux=-dy,uy=dx,uz=0,l=Math.hypot(ux,uy);
    if(l<1e-6){ux=1;uy=0;l=1}
    ux/=l;uy/=l;
    let vx=-dz*uy,vy=dz*ux,vz=dx*uy-dy*ux;
    const cap=(p,i,j)=>[p[0]+(ux*w*i+vx*d*j)/2,p[1]+(uy*w*i+vy*d*j)/2,p[2]+(uz*w*i+vz*d*j)/2];
    let A=cap(a,-1,-1),B=cap(a,1,-1),C=cap(a,1,1),D=cap(a,-1,1);
    let E=cap(b,-1,-1),F=cap(b,1,-1),G=cap(b,1,1),H=cap(b,-1,1);
    this.face(A,E,H,D,col,tex);this.face(B,C,G,F,col,tex);
    this.face(A,B,F,E,col,tex);this.face(D,H,G,C,col,tex);
    this.face(A,D,C,B,col);this.face(E,F,G,H,col);
  }
  cyl(x,y,z,rt,rb,h,col,n=12,t=0,angle=0,ratio=1,caps=true) {
    let py=y-h/2,qy=y+h/2;
    let lastX=Math.cos(angle),lastZ=Math.sin(angle)*ratio;
    for(let i=1;i<=n;i++){
      let a=angle+i*TAU/n,X=Math.cos(a),Z=Math.sin(a)*ratio;
      let p=[x+rb*lastX,py,z+rb*lastZ],q=[x+rb*X,py,z+rb*Z],
          r=[x+rt*X,qy,z+rt*Z],s=[x+rt*lastX,qy,z+rt*lastZ];
      this.face(p,s,r,q,col,t,[0,0,0,h*.5,(rt+rb)*1.57/n,h*.5,(rt+rb)*1.57/n,0]);
      if(caps&&rt>.0001)this.tri([x,qy,z],r,s,col);
      if(caps&&rb>.0001)this.tri([x,py,z],p,q,col);
      lastX=X;lastZ=Z;
    }
  }
  lathe(x,y,z,profile,col,n=12,ratio=1) {
    for(let i=1;i<profile.length;i++){
      const [a,r]=profile[i-1],[b,s]=profile[i];
      this.cyl(x,y+(a+b)*.5,z,s,r,b-a,col,n,0,Math.PI/n,ratio,i===1||i===profile.length-1);
    }
  }
  // Faceted ellipsoid. Slightly offset rings produce a softer silhouette.
  ell(x,y,z,w,h,d,col,n=10,m=6,twist=0) {
    let last;
    for(let j=0;j<=m;j++){
      const t=j/m*Math.PI,dy=-Math.cos(t),dr=Math.sin(t),q=[];
      for(let i=0;i<n;i++){
        const a=i*TAU/n+j*twist;
        q.push([x+Math.cos(a)*dr*w,y+dy*h,z+Math.sin(a)*dr*d]);
      }
      if(j){
        let color=typeof col==='function'?col(j):col;
        for(let i=0;i<n;i++){
          let k=(i+1)%n;
          if(j===1)this.tri(last[i],q[i],q[k],color);
          else if(j===m)this.tri(last[i],q[i],last[k],color);
          else this.face(last[i],q[i],q[k],last[k],color);
        }
      }
      last=q;
    }
  }
  poly(points,z,d,col,tex=0){
    let idx=earcut(points.flat()),front=points.map(([x,y])=>[x,y,z+d/2]),back=points.map(([x,y])=>[x,y,z-d/2]);
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      const uv=tex?[...points[a],...points[b],...points[c]]:defaultUV;
      this.tri(front[a],front[b],front[c],col,tex,uv);
      if(d>0)this.tri(back[c],back[b],back[a],col,tex,uv);
    }
    if(d>0)for(let i=0;i<front.length;i++){
      let j=(i+1)%front.length;
      this.face(front[i],back[i],back[j],front[j],col,tex);
    }
  }
  // Semicircular trim, with optional elliptical radius and start/end angles.
  arc(x,y,z,r,w,d,col,n=18,ry=r,a0=0,a1=Math.PI) {
    let last;
    for(let i=0;i<=n;i++){
      let t=a0+(a1-a0)*i/n,u=Math.cos(t),v=Math.sin(t);
      let a=x+u*r,b=y+v*ry,c=x+u*(r+w),e=y+v*(ry+w);
      const side=[[a,b,z+d/2],[c,e,z+d/2],[c,e,z-d/2],[a,b,z-d/2]];
      if(last)for(let j=0;j<4;j++)this.face(last[j],last[(j+1)%4],side[(j+1)%4],side[j],col);
      if(i===n||!i)this.face(...side,col);
      last=side;
    }
  }
  build(){
    const geo=new T.BufferGeometry();
    geo.setIndex(this.index);
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    geo.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    geo.setAttribute('surface',new T.Uint8BufferAttribute(this.tex,1));
    geo.computeBoundingSphere();
    return geo;
  }
  mesh(mat,cast=true,receive=true) {
    const m=new T.Mesh(this.build(),mat);
    m.castShadow=cast;m.receiveShadow=receive;
    return m;
  }
}
export function disposeObject(obj) {
  obj.removeFromParent();
  obj.traverse(o=>{
    if(o.isInstancedMesh)o.dispose();
    if(o.isMesh&&!o.userData.shared)o.geometry.dispose();
    if(o.userData.ownMat){
      if(o.material.map)o.material.map.dispose();
      o.material.dispose();
    }
  });
}

