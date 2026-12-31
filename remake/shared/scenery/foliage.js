import {S} from '../render/surfaces.js';
import {TAU,rng,choose} from '../core/math.js';
import {tint} from '../render/geometry.js';

// One shared species palette for scenery, saplings, campuses and landmarks.
export const LEAF_PALETTE=Object.freeze({
  greens:Object.freeze([0x687d48,0x526c42,0x697f4e,0x88934f,0x4f704c,0x747f43]),
  planes:Object.freeze([0x6c824c,0x566d41,0x667c4b,0x838e51]),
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

// A cupped blossom has one centre and ten shared rim vertices. Smooth
// normals and a slight tilt avoid hard triangular highlights at street level.
export function blossom(b,x,y,z,r,color,phase){
  const first=b.tex.length;
  b.vert(x,y,z,0,1,0,tint(color,.7),0,0,0);
  for(let i=0;i<10;i++){
    const a=phase-i*TAU/10,c=Math.cos(a),s=Math.sin(a);
    const length=i%2?.84:1,tilt=.28*Math.cos(a-phase);
    const h=(i%2?.17:.28)+tilt*length;
    b.vert(x+c*r*length,y+h*r,z+s*r*length,-.28*c,.96,-.28*s,
      tint(color,i%2?.94:1.08),0,0,0);
    b.index.push(first,first+1+i,first+1+(i+1)%10);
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
      const reach=base?.447:1.025+.265*Math.sin(a*7.7)**2;
      const level=base?(hanging?.142:-.373):(hanging?-.696:side?.797:.562);
      const K=W*k*(base?.744:1);
      return [x+w*s*reach+c*K,y+h*level+tilt*K,z+d*c*reach-s*K];
    };
    const f=tint(color,(hanging?.844:1.07)+r()*.17);
    const root=tint(f,.65);
    b.face(at(true,-1),at(true,1),at(false,1),at(false,-1),[root,root,f,f],S.sprig);
  }
}

// Overlapping branch fans have open space between them. The outer leaves
// sit on drooping tips with softer normals pointing away from the stem.
// Each fan is four vertices, including on the distant instanced tree.
export function boughs(b,x,y,z,w,h,d,c,seed,count){
  const r=rng(seed*931+17);
  for(let i=0;i<count;i++){
    const a=2.399963*i+r()*.65,ca=Math.cos(a),sa=Math.sin(a);
    const v=(i+r())/count,slope=v*2.35-.96,span=.62+r()*.43;
    const spread=(.67+.55*Math.sin(v*Math.PI))*(.85+r()*.31);
    const dx=w*ca*spread,dz=d*sa*spread,dy=h*slope;
    const tilt=(r()-.5)*.84,roll=.16+r()*.23;
    const base=b.tex.length;
    for(const [u,t] of [[-1,0],[1,0],[1,1],[-1,1]]){
      const offset=span*u*(t?1:.72);
      const along=t?1.31:-.29;
      const ny=.36+slope*.71+tilt*u*.35;
      const nx=ca*.71-u*sa*.52,nz=sa*.71+u*ca*.52;
      const len=Math.hypot(nx,ny,nz);
      b.vert(x+dx*along-w*sa*offset,y+dy*along+h*(tilt*offset+(t?roll:-roll)),
        z+dz*along+d*ca*offset,nx/len,ny/len,nz/len,
        tint(c,(t?.95:.63)+.25*v+.09*r()),(u+1)*.5,t,S.sprig);
    }
    b.index.push(base,base+1,base+2,base,base+2,base+3);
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
  const bend=[fork[0]*.37+.072,H*.46,fork[2]*.5-.063];
  stem(b,base,bend,street?.242:.267,.167,trunk,9);
  stem(b,[bend[0],bend[1]-.052,bend[2]],fork,.17,street?.119:.136,trunk,8);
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
    stem(b,F,J,.126,.083,trunk,5);
    stem(b,J,L,.085,.029,trunk,5);
    boughs(b,L[0],h,L[2],R,height,R*.967,shade,seed*43+i,14);
    if(!detail)continue;
    const twig=rng(3173*seed+i*799+341);
    // Secondary forks and their own leaf sprays fade in together.
    for(const k of [-1,1]){
      const x=L[0]+v*k*.763+s*.323,z=L[2]-s*k*.763+v*.323;
      const y=h-.336+twig()*.996;
      stem(detail,J,[x,y,z],.081,.018,tint(trunk,.921),4);
      const highlight=tint(shade,1.119+twig()*.156);
      boughs(detail,x,y,z,1.025,1.031,.965,highlight,seed*37+i*3+k,15);
      for(let j=0;j<3;j++){
        const a=twig()*TAU;
        const tip=[x+.64*Math.cos(a),y+.74*twig()-.17,z+.64*Math.sin(a)];
        stem(detail,[x,y,z],tip,.027,.008,trunk,4);
        boughs(detail,...tip,.58,.67,.56,highlight,seed*419+j+k*71,5);
      }
    }
    sprays(detail,L[0],h,L[2],R,height,R,shade,seed*71+i,9);
    const a=[s*.047,.663,v*.047],p=[s*.267,.064,v*.267];
    stem(detail,p,a,.087,.033,tint(trunk,.856),4);
    stem(detail,[s*.426,-.068,v*.426],p,.073,.081,tint(trunk,.835),3);
  }
  const cap=H+3.455+r()*.486;
  stem(b,fork,[fork[0]-.227,cap,fork[2]+.334],.136,.032,tint(trunk,.938),5);
  boughs(b,fork[0],cap,fork[2],1.95,1.56,1.96,tint(c,1.11),seed*47+17,18);
  if(!detail)return;
  for(let k=0;k<4;k++){
    const a=phase+k*TAU/4+.574,u=Math.cos(a),v=Math.sin(a);
    const Y=cap-.561+.544*r();
    const col=tint(c,1.078+r()*.172);
    boughs(detail,u*1.367,Y,v*1.369,1.174,1.314,1.184,col,seed*173+k,14);
    sprays(detail,u*1.416,Y,v*1.38,1.291,1.391,1.311,col,seed*361+k,6);
  }
  sprays(detail,fork[0],cap,fork[2],2.204,1.861,2.155,tint(c,1.183),seed*411,11);
}

export function conifer(b,detail=b){
  stem(b,[0,-.213,0],[0,4.157,0],.18,.086,0x60493b,6);
  stem(b,[0,4.11,0],[0,9.33,0],.089,.018,0x675039,6);
  for(let i=0;i<9;i++){
    const r=1.22-i*.109;
    boughs(b,0,2.63+i*.766,0,r,.96,r,tint(0x466844,.81+i*.044),75+i,10);
  }
  if(!detail)return;
  for(let i=0;i<8;i++){
    const a=i*2.7,h=2.61+i*.783,r=1.072-.076*i;
    const x=r*Math.cos(a)*.59,z=r*Math.sin(a)*.59;
    const tone=tint(0x3d673b,.921+.039*i);
    boughs(detail,x,h,z,r*.706,r*1.416,r*.699,tone,i*961,10);
    sprays(detail,x,h,z,r*.731,r*1.568,r*.743,tone,i*19,6);
  }
}


export function leafyCrown(b,x,y,z,w,h,d,color,seed){
  boughs(b,x,y,z,w,h,d,color,seed,19);
  sprays(b,x,y,z,w*.948,h*.959,d*.948,color,seed,6);
}
