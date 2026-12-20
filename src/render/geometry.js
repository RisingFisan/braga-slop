import * as T from 'three';
import earcut from 'earcut';
import {mod,TAU,clamp} from '../core/math.js';
import {canonicalProp,propKey} from '../world/objects.js';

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
const sections=new Map();
// Unit ring. An exponent below 1 squares the ellipse into a rounded rectangle.
function section(n,e){
  const key=e===1?n:n+':'+e;
  let s=sections.get(key);
  if(!s){
    s=[];
    for(let i=0;i<n;i++){
      const a=TAU*(i+.5)/n,u=Math.sin(a),v=Math.cos(a);
      s.push(e===1?[u,v]:[Math.sign(u)*Math.abs(u)**e,Math.sign(v)*Math.abs(v)**e]);
    }
    sections.set(key,s);
  }
  return s;
}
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
  // Record physical street furniture while drawing it. The world consumes
  // these records when a batch is committed, so every authored bench, bin or
  // bollard gains a collider without duplicating the placement code. Returning
  // false lets a rebuild omit an object that was already destroyed.
  prop(kind,x,y,z,extra){
    const [X,Y,Z]=this.xyz(x,y,z);
    const canonical=canonicalProp(kind);
    const key=canonical?propKey(canonical,X,Z):null;
    if(key&&this.blockedProps?.has(key))return false;
    (this.props??=[]).push({key,kind,x:X,y:Y,z:Z,a:Math.atan2(this.sn,this.cs),...extra});
    return true;
  }
  vert(x,y,z,nx,ny,nz,col,u,v,tex){
    const c=rgb(col),cs=this.cs,sn=this.sn;
    this.p.push(this.oX+x*cs-z*sn,this.oY+y,this.oZ+x*sn+z*cs);
    this.n.push((nx*cs-nz*sn)*127,ny*127,(nx*sn+nz*cs)*127);
    this.c.push(c[0],c[1],c[2]);
    this.uv.push(u,v);this.tex.push(tex);
  }
  face(a,b,c,d,col,tex=0,uv=defaultUV){
    const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2];
    const bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    let len=Math.sqrt(nx*nx+ny*ny+nz*nz);
    if(len<1e-8&&d){
      const dx=d[0]-a[0],dy=d[1]-a[1],dz=d[2]-a[2];
      nx=by*dz-bz*dy;ny=bz*dx-bx*dz;nz=bx*dy-by*dx;
      len=Math.sqrt(nx*nx+ny*ny+nz*nz);
    }
    if(len<1e-8){nx=0;ny=1;nz=0;len=1;}
    const k=1/len;
    nx*=k;ny*=k;nz*=k;
    const cs=this.cs,sn=this.sn,oX=this.oX,oY=this.oY,oZ=this.oZ;
    const nnx=(nx*cs-nz*sn)*127,nny=ny*127,nnz=(nx*sn+nz*cs)*127;
    const P=this.p,N=this.n,C=this.c,UV=this.uv,T_=this.tex,I=this.index;
    const i=T_.length;
    const mult=Array.isArray(col);
    const c0=rgb(mult?col[0]:col),c1=mult?rgb(col[1]):c0,c2=mult?rgb(col[2]):c0;
    P.push(
      oX+a[0]*cs-a[2]*sn,oY+a[1],oZ+a[0]*sn+a[2]*cs,
      oX+b[0]*cs-b[2]*sn,oY+b[1],oZ+b[0]*sn+b[2]*cs,
      oX+c[0]*cs-c[2]*sn,oY+c[1],oZ+c[0]*sn+c[2]*cs
    );
    N.push(nnx,nny,nnz,nnx,nny,nnz,nnx,nny,nnz);
    C.push(c0[0],c0[1],c0[2],c1[0],c1[1],c1[2],c2[0],c2[1],c2[2]);
    UV.push(uv[0],uv[1],uv[2],uv[3],uv[4],uv[5]);
    T_.push(tex,tex,tex);
    if(d){
      const c3=mult?rgb(col[3]):c0;
      P.push(oX+d[0]*cs-d[2]*sn,oY+d[1],oZ+d[0]*sn+d[2]*cs);
      N.push(nnx,nny,nnz);
      C.push(c3[0],c3[1],c3[2]);
      UV.push(uv[6],uv[7]);
      T_.push(tex);
      I.push(i,i+1,i+2,i,i+2,i+3);
    }else I.push(i,i+1,i+2);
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
    if(n>=7&&!t&&h>0&&ratio>0){
      // Independent cap normals preserve the rim while the sides share
      // normals on tapered and elliptical columns, wheels and flowerpots.
      const start=this.tex.length,slope=(rb-rt)/h;
      const top=caps&&rt>.0001,bottom=caps&&rb>.0001;
      const stride=2+Number(top)+Number(bottom);
      for(let i=0;i<n;i++){
        const a=angle+i*TAU/n,X=Math.cos(a),Z=Math.sin(a);
        const k=1/Math.sqrt(X*X+slope*slope+Z*Z/(ratio*ratio));
        const lx=x+rb*X,lz=z+rb*Z*ratio,ux=x+rt*X,uz=z+rt*Z*ratio;
        this.vert(lx,py,lz,X*k,slope*k,Z*k/ratio,col,i/n,0,0);
        this.vert(ux,qy,uz,X*k,slope*k,Z*k/ratio,col,i/n,1,0);
        if(top)this.vert(ux,qy,uz,0,1,0,col,X*.5+.5,Z*.5+.5,0);
        if(bottom)this.vert(lx,py,lz,0,-1,0,col,X*.5+.5,Z*.5+.5,0);
        const j=start+i*stride,q=start+(i+1)%n*stride;
        if(rt)this.index.push(j,j+1,q+1);
        if(rb)this.index.push(j,q+1,q);
        if(i>0&&i<n-1){
          if(top)this.index.push(start+2,q+2,j+2);
          if(bottom)this.index.push(start+stride-1,j+stride-1,q+stride-1);
        }
      }
      return;
    }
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
  // The gradient of an ellipsoid is its normal. Share rings, including
  // a single vertex at each pole, for smooth silhouettes without mesh bloat.
  ell(x,y,z,w,h,d,col,n=10,m=6,twist=0) {
    const start=this.tex.length,idx=this.index;
    const shade=typeof col==='function'?col:()=>col;
    const base=shade(1);
    this.vert(x,y-h,z,0,-1,0,base,.5,0,0);
    for(let j=1;j<m;j++){
      const a=j/m*Math.PI,dy=-Math.cos(a),r=Math.sin(a);
      const c=j===1?base:shade(j),row=this.tex.length;
      for(let i=0;i<n;i++){
        const t=i*TAU/n+j*twist,u=Math.cos(t)*r,v=Math.sin(t)*r;
        const nx=u*h*d,ny=dy*w*d,nz=v*w*h,k=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
        this.vert(x+u*w,y+dy*h,z+v*d,nx*k,ny*k,nz*k,c,i/n,j/m,0);
        const left=row+i,right=row+(i+1)%n;
        if(j===1)idx.push(start,left,right);
        else idx.push(left-n,left,right,left-n,right,right-n);
      }
    }
    const top=this.tex.length;
    this.vert(x,y+h,z,0,1,0,shade(m),.5,1,0);
    for(let i=0;i<n;i++)idx.push(top-n+i,top,top-n+(i+1)%n);
  }
  // Extruded joinery with a small chamfer along each long edge. Width,
  // height and depth include the bevel, so sockets and collisions still fit.
  moulding(x,y,z,w,h,d,col,r=.012,tex=0){
    r=Math.min(r,h*.37,d*.37);
    const a=x-w*.5,b=x+w*.5,l=y-h*.5,t=y+h*.5,f=z+d*.5,k=z-d*.5;
    const ring=[[l,f-r],[l+r,f],[t-r,f],[t,f-r],[t,k+r],[t-r,k],[l+r,k],[l,k+r]];
    const start=this.tex.length;
    for(const [Y,Z] of ring){
      const ny=Y===l?-1:Y===t?1:0,nz=Z===f?1:Z===k?-1:0;
      this.vert(a,Y,Z,0,ny,nz,col,0,(Y-l+f-Z)*.5,tex);
      this.vert(b,Y,Z,0,ny,nz,col,w*.5,(Y-l+f-Z)*.5,tex);
    }
    for(let i=0;i<8;i++){
      const j=start+i*2,q=start+((i+1)%8)*2;
      this.index.push(j,j+1,q+1,j,q+1,q);
    }
    for(const end of [a,b]){
      const offset=this.tex.length;
      for(const [Y,Z] of ring)this.vert(end,Y,Z,end===a?-1:1,0,0,col,(Z-k)*.5,(Y-l)*.5,tex);
      for(let i=1;i<7;i++){
        const j=offset+i;
        if(end===a)this.index.push(offset,j,j+1);
        else this.index.push(offset,j+1,j);
      }
    }
  }
  // Lofted rings stacked along Y. Each row is [y, halfWidth, halfDepth,
  // zOffset, colour]. Faces point outwards whichever way the rows run, and
  // `skip(angle)` leaves gaps so a ring can open around a face.
  loft(rows,col,n=12,e=1,skip=null) {
    const unit=section(n,e),down=rows.length>1&&rows[1][0]<rows[0][0];
    let prev;
    for(let [y,w,d,z=0,c=col] of rows){
      const ring=[];
      for(let i=0;i<n;i++){const [u,v]=unit[i];ring.push([w*u,y,z+d*v])}
      if(prev)for(let i=0;i<n;i++){
        if(skip&&skip(TAU*(i+1)/n))continue;
        const j=(i+1)%n;
        if(down)this.face(prev[j],prev[i],ring[i],ring[j],c);
        else this.face(prev[i],prev[j],ring[j],ring[i],c);
      }
      prev=ring;
    }
  }
  // A round cord, or a flat strap when `squash` is below one, following a
  // polyline. `r` is one radius or one per point. `face` is the direction the
  // flattened side should turn to at the first point; the frame is then
  // carried along the path so the strap never twists.
  tube(points,r,col,n=8,face=null,squash=1,caps=true) {
    const radii=typeof r==='number'?points.map(()=>r):r;
    let nx=0,ny=0,nz=0;
    const rings=points.map((p,i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      let tx=b[0]-a[0],ty=b[1]-a[1],tz=b[2]-a[2];
      const len=Math.hypot(tx,ty,tz)||1;tx/=len;ty/=len;tz/=len;
      if(!i){
        if(face){[nx,ny,nz]=face}
        else if(Math.abs(ty)<.9){nx=0;ny=1;nz=0}else{nx=1;ny=0;nz=0}
      }
      // Parallel transport: keep the previous normal, less its tangent part.
      const dot=nx*tx+ny*ty+nz*tz;
      nx-=tx*dot;ny-=ty*dot;nz-=tz*dot;
      if((nx*nx+ny*ny+nz*nz)<1e-10){nx=Math.abs(ty)<.9?0:1;ny=Math.abs(ty)<.9?1:0;nz=0}
      const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
      const ux=ny*tz-nz*ty,uy=nz*tx-nx*tz,uz=nx*ty-ny*tx;
      const ring=[];
      for(let k=0;k<n;k++){
        const c=Math.cos(TAU*(k+.5)/n)*radii[i],s=Math.sin(TAU*(k+.5)/n)*radii[i]*squash;
        ring.push([p[0]+ux*c+nx*s,p[1]+uy*c+ny*s,p[2]+uz*c+nz*s]);
      }
      return ring;
    });
    for(let i=1;i<rings.length;i++)for(let k=0;k<n;k++){
      const j=(k+1)%n;
      this.face(rings[i-1][k],rings[i-1][j],rings[i][j],rings[i][k],col);
    }
    if(!caps)return;
    const first=rings[0],last=rings[rings.length-1],a=points[0],b=points[points.length-1];
    for(let k=0;k<n;k++){
      const j=(k+1)%n;
      this.tri(a,first[j],first[k],col);
      this.tri(b,last[k],last[j],col);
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
  // Planar fan in local X/Y, facing +Z (full disc or elliptical arc/fanlight).
  disc(x,y,z,rx,col,n=16,ry=rx,a0=0,a1=TAU,tex=0){
    const step=(a1-a0)/n;
    for(let i=0;i<n;i++){
      const a=a0+i*step,p=a+step,ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(p),sp=Math.sin(p);
      this.tri([x,y,z],[x+rx*ca,y+ry*sa,z],[x+rx*cp,y+ry*sp,z],col,tex,
        tex?[.5,.5,.5+.49*ca,.5+.49*sa,.5+.49*cp,.5+.49*sp]:defaultUV);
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
  build(index=this.index){
    const geo=new T.BufferGeometry();
    geo.setIndex(index);
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    geo.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    geo.setAttribute('surface',new T.Uint8BufferAttribute(this.tex,1));
    geo.computeBoundingSphere();
    return geo;
  }
  mesh(mat,cast=true,receive=true,front=false) {
    const sp=mat?._split;
    let geo,material=mat;
    if(sp&&this.index.length){
      const pool=(front&&sp.front)||sp.mats,fn=sp.fn,tex=this.tex,idx=this.index;
      // Merge identical target materials (e.g. far solid/rich) so single-shader
      // batches avoid creating geometry groups or extra draw calls.
      const uniq=[],slot=[0,0,0],counts=[0,0,0];
      for(let b=0;b<3;b++){
        let u=uniq.indexOf(pool[b]);
        if(u<0){u=uniq.length;uniq.push(pool[b]);}
        slot[b]=u;
      }
      const n=idx.length;
      for(let i=0;i<n;i+=3){
        const ta=tex[idx[i]],tb=tex[idx[i+1]],tc=tex[idx[i+2]];
        counts[slot[ta===tb&&tb===tc?fn(ta):Math.max(fn(ta),fn(tb),fn(tc))]]+=3;
      }
      let active=0,only=0;
      for(let u=0;u<uniq.length;u++)if(counts[u]){active++;only=u;}
      if(active===1){
        geo=this.build();
        material=uniq[only];
      }else{
        const sorted=tex.length>65535?new Uint32Array(n):new Uint16Array(n);
        const cursor=[0,0,0],used=[];
        let off=0;
        for(let u=0;u<uniq.length;u++){
          if(!counts[u])continue;
          cursor[u]=off;used.push(uniq[u]);off+=counts[u];
        }
        for(let i=0;i<n;i+=3){
          const a=idx[i],b=idx[i+1],c=idx[i+2],ta=tex[a],tb=tex[b],tc=tex[c];
          const u=slot[ta===tb&&tb===tc?fn(ta):Math.max(fn(ta),fn(tb),fn(tc))];
          const p=cursor[u];
          sorted[p]=a;sorted[p+1]=b;sorted[p+2]=c;
          cursor[u]=p+3;
        }
        geo=this.build(new T.BufferAttribute(sorted,1));
        off=0;
        let mi=0;
        for(let u=0;u<uniq.length;u++){
          if(!counts[u])continue;
          geo.addGroup(off,counts[u],mi++);
          off+=counts[u];
        }
        material=used;
      }
    }else geo=this.build();
    const m=new T.Mesh(geo,material);
    // Road surfaces, building batches and landmarks all pass through here.
    if(this.props)m.userData.props=this.props;
    m.castShadow=cast;m.receiveShadow=receive;
    return m;
  }
}
export function pivot(parent,x,y,z){
  const g=new T.Group();
  g.position.set(x,y,z);parent.add(g);return g;
}
export function disposeObject(obj) {
  obj.removeFromParent();
  obj.traverse(o=>{
    if(o.isInstancedMesh)o.dispose();
    if(o.isSkinnedMesh)o.skeleton?.dispose();
    if(o.isMesh&&!o.userData.shared){
      o.geometry.dispose();
      if(o.userData.compactGeometry&&o.userData.compactGeometry!==o.geometry)o.userData.compactGeometry.dispose();
    }
    if(o.userData.ownMat){
      if(o.material.map)o.material.map.dispose();
      o.material.dispose();
    }
  });
}

