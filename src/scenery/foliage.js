import {S} from '../render/surfaces.js';
import {TAU,rng,choose} from '../core/math.js';
import {tint} from '../render/geometry.js';

// One shared species palette for scenery, saplings, campuses and landmarks.
export const LEAF_PALETTE=Object.freeze({
  greens:Object.freeze([0x648739,0x557c3d,0x648442,0x799439,0x537d49,0x6d8b40]),
  planes:Object.freeze([0x66823b,0x517735,0x698745,0x76943b]),
  sapling:Object.freeze([0x5d8438,0x6e9443]),
  conifer:Object.freeze([0x386135,0x3e683d,0x477441]),
  sanctuary:Object.freeze([0x4d772c,0x389041,0x6da541]),
  scrub:Object.freeze([0x688132,0x50723b]),
  wood:0x6d513c,
});
const greens=LEAF_PALETTE.greens;
const planes=LEAF_PALETTE.planes;
const wood=LEAF_PALETTE.wood;

// Tapered limbs with the bark UVs in the negative half-space. The tangent
// frame is perpendicular to the actual limb, including near-horizontal forks.
export function stem(b,A,B,a,c,col,n=5){
  const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2];
  const L=Math.hypot(dx,dy,dz);
  if(L<.0001)return;
  const r=Math.hypot(dx,dz);
  const x=r>.0001?dz/r:1,z=r>.0001?-dx/r:0;
  const u=-z*dy/L,v=(z*dx-x*dz)/L,w=x*dy/L;
  const ring=i=>{
    const f=i*TAU/n,s=Math.sin(f),t=Math.cos(f);
    return [x*t+u*s,v*s,z*t+w*s];
  };
  const at=(p,h,q)=>[p[0]+h*q[0],p[1]+h*q[1],p[2]+h*q[2]];
  let left=ring(0);
  for(let i=1;i<=n;i++){
    const right=ring(i),X=(i-1)/n,U=i/n;
    b.face(at(A,a,left),at(B,c,left),at(B,c,right),at(A,a,right),col,S.leaves,
      [X,-13,X,-13+L*.538,U,-13+L*.538,U,-13]);
    left=right;
  }
}

// A mass of leaves is a closed irregular envelope, with a texture wrapping
// continuously around its circumference. Round normals and a darker base
// keep each branch readable without outlining every triangle in the crown.
export function clump(b,x,y,z,w,h,d,color,seed,n=5,m=3){
  const r=rng(seed*39471+19);
  const phase=r()*TAU,swirl=.197+r()*.366;
  const repeat=Math.max(1,Math.round((w+d)*1.12));
  const offset=r(),lift=r(),growth=r()*.252-.126;
  let previous=0;
  for(let j=0;j<=m;j++){
    const a=j*Math.PI/m,radius=Math.sin(a),dy=-Math.cos(a);
    const base=b.tex.length;
    const shade=tint(color,.647+.541*j/m);
    let first=0;
    for(let i=0;i<=n;i++){
      const angle=phase+(i%n)/n*TAU+swirl*j;
      const t=Math.cos(angle),s=Math.sin(angle);
      const variant=i===n?first:.86+r()*.26;
      if(!i)first=variant;
      const dx=t*radius,dz=s*radius;
      const Y=dy+radius*(variant-1)*.86;
      const ny=dy+.348;
      const k=1/Math.hypot(radius,ny);
      const lobe=.84+.28*(variant-.86)/.26;
      const vShade=tint(shade,lobe);
      b.vert(x+w*(dx*variant+growth*dy),y+Y*h,z+dz*d*variant,dx*k,ny*k,dz*k,
        vShade,offset+(i/n+swirl*j/TAU)*repeat,lift+j/m*(.34+h*.896),S.leaves);
      if(!i||!j)continue;
      if(j>1)b.index.push(previous+i-1,base+i-1,previous+i);
      if(j<m)b.index.push(previous+i,base+i-1,base+i);
    }
    previous=base;
  }
}

// Short, uneven, outward-facing sprays at branch tips. The stem of each
// spray starts inside the crown. The leaves at its tip can move in the wind.
export function sprays(b,x,y,z,w,h,d,color,seed,n=7){
  const r=rng(seed*21871+559),phase=r()*TAU;
  for(let i=0;i<n;i++){
    const a=phase+(i+r()*.312)*TAU/n;
    const s=Math.sin(a),c=Math.cos(a);
    const hanging=i%3===0,side=!!(i%2);
    const W=(w+d)*(.261+.113*r()),tilt=(r()-.5)*.873;
    const at=(base,k)=>{
      const reach=base?.447:1.168;
      const level=base?(hanging?.142:-.373):(hanging?-.696:side?.797:.562);
      const K=W*k*(base?.744:1);
      return [x+w*s*reach+c*K,y+h*level+tilt*K,z+d*c*reach-s*K];
    };
    const f=tint(color,(hanging?.844:1.07)+r()*.17);
    const root=tint(f,.65);
    b.face(at(true,-1),at(true,1),at(false,1),at(false,-1),[root,root,f,f],S.sprig);
  }
}

// The trunk, first forks and main crowns are shared by all viewing distances.
// Near branches grow out of the same forks. They never substitute a different
// species, height, colour, footprint or random orientation at a LOD boundary.
export function broadleaf(b,seed,street=false,detail=b){
  const r=rng(seed*13577+301);
  const c=street?planes[seed%planes.length]:choose(r,greens);
  const trunk=street?0x967c5c:wood;
  const H=street?3.11+.372*r():2.338+.421*r();
  const base=[0,-.268,0],fork=[(r()-.5)*.25,H,(r()-.5)*.23];
  stem(b,base,fork,street?.215:.234,street?.119:.136,trunk,7);
  const phase=r()*TAU;
  const spread=.88+.16*r();
  for(let i=0;i<4;i++){
    const angle=phase+(i+r()*.196)*TAU/4;
    const s=Math.sin(angle),v=Math.cos(angle),arm=(1.433+r()*.502)*spread;
    const F=[fork[0],H-.459+r()*.452,fork[2]];
    const J=[s*arm*.642,H+.482+r()*.284,v*arm*.642];
    const h=H+1.732+r()*.677;
    const L=[s*arm,h,v*arm],shade=tint(c,.87+.229*r());
    const R=1.416+r()*.29;
    const height=street?1.527:1.736;
    stem(b,F,L,.123,.039,trunk,3);
    clump(b,L[0],h,L[2],R,height,R*.967,shade,seed*43+i,6,4);
    if(!detail)continue;
    const twig=rng(3173*seed+i*799+341);
    stem(detail,F,J,.117,.084,tint(trunk,.967),5);
    for(const k of [-1,1]){
      const x=L[0]+v*k*.763+s*.323,z=L[2]-s*k*.763+v*.323;
      const y=h-.336+twig()*.996;
      stem(detail,J,[x,y,z],.081,.018,tint(trunk,.921),4);
      const highlight=tint(shade,1.119+twig()*.156);
      clump(detail,x,y,z,.977,1.086,.978,highlight,seed*37+i*3+k,6,4);
      sprays(detail,x,y,z,1.029,1.021,1.033,highlight,seed*31+i*3+k,6);
    }
    sprays(detail,L[0],h,L[2],R,height,R,shade,seed*71+i,9);
    const a=[s*.047,.663,v*.047],p=[s*.267,.064,v*.267];
    stem(detail,p,a,.087,.033,tint(trunk,.856),4);
    stem(detail,[s*.426,-.068,v*.426],p,.073,.081,tint(trunk,.835),3);
  }
  const cap=H+3.455+r()*.486;
  clump(b,fork[0],cap,fork[2],2.116,1.779,2.067,tint(c,1.193),seed*47+17,6,4);
  if(!detail)return;
  stem(detail,fork,[fork[0]-.227,cap,fork[2]+.334],.136,.032,tint(trunk,.938),5);
  for(let k=0;k<4;k++){
    const a=phase+k*TAU/4+.574,u=Math.cos(a),v=Math.sin(a);
    const Y=cap-.561+.544*r();
    const col=tint(c,1.078+r()*.172);
    clump(detail,u*1.367,Y,v*1.369,1.328,1.415,1.277,col,seed*173+k,6,4);
    sprays(detail,u*1.416,Y,v*1.38,1.291,1.391,1.311,col,seed*361+k,6);
  }
  sprays(detail,fork[0],cap,fork[2],2.204,1.861,2.155,tint(c,1.183),seed*411,11);
}

export function conifer(b,detail=b){
  stem(b,[0,-.213,0],[0,4.157,0],.18,.086,0x60493b,6);
  clump(b,0,3.713,0,1.288,2.428,1.217,0x386135,75,6,4);
  clump(b,0,6.108,0,.997,2.808,.935,0x3e683d,76,6,4);
  clump(b,0,8.162,0,.631,1.622,.641,0x477441,77,5,3);
  if(!detail)return;
  for(let i=0;i<8;i++){
    const a=i*2.7,h=2.61+i*.783,r=1.072-.076*i;
    const x=r*Math.cos(a)*.59,z=r*Math.sin(a)*.59;
    const tone=tint(0x3d673b,.921+.039*i);
    clump(detail,x,h,z,r*.706,r*1.416,r*.699,tone,i*961,5,3);
    sprays(detail,x,h,z,r*.731,r*1.568,r*.743,tone,i*19,6);
  }
}


export function leafyCrown(b,x,y,z,w,h,d,color,seed){
  clump(b,x,y,z,w,h,d,color,seed,7,5);
  sprays(b,x,y,z,w*.948,h*.959,d*.948,color,seed,6);
}
