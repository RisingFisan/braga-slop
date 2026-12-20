import earcut from 'earcut';
import {S} from '../../render/surfaces.js';
import {installBlock} from '../../scenery/blocks.js';
import {capRoof} from '../../scenery/houses.js';
import {clump,sprays} from '../../scenery/foliage.js';
import {stencil} from '../../scenery/roadpaint.js';
import {rng,hash,frame,TAU,clamp,dSegment2} from '../../core/math.js';
import {joseRoloRoads,medianBays,medianGaps,medianSites,roundaboutIsland} from '../../world/sites/celeiros/joseRolo.js';

const ONE_WAY=[7473,5346,5347,12598,5338,12599,5335,12600,3699,12602];
const kerbColor=0xc1bbab;
const paverBase=0xb6ad98;
const paverRib=0xd3c9b2;

// Transverse give-way dashed line on the approach to roundabout 5339/7105.
function giveWay(tile,r){
  const p=r.p,n=p.length;
  const x=p[n-2],z=p[n-1],dx=x-p[n-4],dz=z-p[n-3],L=Math.hypot(dx,dz);
  if(L<.2)return;
  const px=x-dx/L*1.8,pz=z-dz/L*1.8;
  if(px<tile.x||px>=tile.x+96||pz<tile.z||pz>=tile.z+96)return;
  const dir=Math.atan2(dx,-dz),half=r.width*.5-.3;
  const count=Math.max(3,Math.round(half*2/.62)),span=half*2/count;
  const m=stencil(tile,px,pz,dir,.031);
  for(let i=0;i<count;i++)m.rect(-half+(i+.5)*span,0,span*.56,.44,0xe8e3d4);
}

// Orthogonal frame fitted to a surveyed strip, keeping the original ring in
// local coordinates for clipping the paver ribs.
function stripFrame(ring){
  let cx=0,cz=0;
  for(const [x,z] of ring){cx+=x;cz+=z;}
  cx/=ring.length;cz/=ring.length;
  let sxx=0,sxz=0,szz=0;
  for(const [x,z] of ring){
    const dx=x-cx,dz=z-cz;
    sxx+=dx*dx;sxz+=dx*dz;szz+=dz*dz;
  }
  let angle=.5*Math.atan2(2*sxz,sxx-szz);
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  const at=(x,z,a)=>{
    const c=Math.cos(a),s=Math.sin(a),dx=x-cx,dz=z-cz;
    return [dx*c+dz*s,-dx*s+dz*c];
  };
  for(const [x,z] of ring){
    const [u,v]=at(x,z,angle);
    u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
  }
  let length=u1-u0,width=v1-v0;
  if(width>length){
    angle+=Math.PI/2;
    u0=Infinity;u1=-Infinity;v0=Infinity;v1=-Infinity;
    for(const [x,z] of ring){
      const [u,v]=at(x,z,angle);
      u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
    }
    length=u1-u0;width=v1-v0;
  }
  const uc=(u0+u1)*.5,vc=(v0+v1)*.5,c=Math.cos(angle),s=Math.sin(angle);
  const ox=cx+uc*c-vc*s,oz=cz+uc*s+vc*c;
  const local=ring.map(([x,z])=>{
    const [u,v]=at(x,z,angle);
    return [u-uc,v-vc];
  });
  return {x:ox,z:oz,angle,length,width,local};
}

// Intersections of a line with a simple polygon in local coordinates.
// axis 0: line u=value, returns v intervals. axis 1: line v=value, returns
// u intervals.
function clipLine(local,axis,value){
  const pts=[];
  for(let i=0;i<local.length;i++){
    const a=local[i],b=local[(i+1)%local.length];
    const A=axis===0?a[0]:a[1],B=axis===0?b[0]:b[1];
    const VA=axis===0?a[1]:a[0],VB=axis===0?b[1]:b[0];
    if((A<=value&&B>value)||(B<=value&&A>value)){
      const t=(value-A)/(B-A);
      pts.push(VA+(VB-VA)*t);
    }
  }
  pts.sort((a,b)=>a-b);
  const out=[];
  for(let i=0;i+1<pts.length;i+=2)if(pts[i+1]-pts[i]>.1)out.push([pts[i],pts[i+1]]);
  return out;
}

function bayFloor(w,x,z){
  // The packed CARPARK strip sits 0.049 m above terrain, while surveyed bay
  // corners can lie just outside a rasterised pixel. Clamp to that height so
  // base edges, ribs and kerbs stay level across the entire strip.
  return Math.max(w.floor(x,z,null),w.height(x,z)+.049);
}

function subdivideTri(tri,levels,sample,out){
  if(levels===0){out.push(tri);return;}
  const [a,b,c]=tri;
  const mid=(p,q)=>{
    const mx=(p[0]+q[0])*.5,mz=(p[2]+q[2])*.5;
    return [mx,sample(mx,mz),mz];
  };
  const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
  subdivideTri([a,ab,ca],levels-1,sample,out);
  subdivideTri([ab,b,bc],levels-1,sample,out);
  subdivideTri([ca,bc,c],levels-1,sample,out);
  subdivideTri([ab,bc,ca],levels-1,sample,out);
}

function makeBaseSampler(tris,fallback){
  return (x,z)=>{
    for(const [a,b,c] of tris){
      const v0x=c[0]-a[0],v0z=c[2]-a[2];
      const v1x=b[0]-a[0],v1z=b[2]-a[2];
      const v2x=x-a[0],v2z=z-a[2];
      const denom=v0x*v1z-v1x*v0z;
      if(Math.abs(denom)<1e-8)continue;
      const u=(v2x*v1z-v1x*v2z)/denom;
      const v=(v0x*v2z-v2x*v0z)/denom;
      if(u>=-1e-4&&v>=-1e-4&&u+v<=1+1e-4){
        return a[1]+u*(c[1]-a[1])+v*(b[1]-a[1]);
      }
    }
    return fallback(x,z);
  };
}

function groundQuad(b,at,sampleY,p0,p1,p2,p3,col,off){
  const P=[p0,p1,p2,p3].map(([u,v])=>{
    const [x,z]=at(u,v);
    return [x,sampleY(x,z)+off,z];
  });
  b.face(P[0],P[2],P[1],null,col);
  b.face(P[0],P[3],P[2],null,col);
}

function medianBayGeometry(b,w,bay){
  const frameData=stripFrame(bay.ring.map(([x,z])=>[x,z]));
  const {x:cx,z:cz,angle,length,width,local}=frameData;
  const at=frame(cx,cz,angle);
  const baseHeight=(x,z)=>bayFloor(w,x,z)+.066;
  // Beige permeable paving over the packed CARPARK strip. Uniform 1->4
  // subdivision hugs curved terrain without T-junctions.
  const flat=bay.ring.flat();
  const tris=earcut(flat,[]);
  const baseTris=[];
  for(let i=0;i<tris.length;i+=3){
    const a=bay.ring[tris[i]],c=bay.ring[tris[i+1]],d=bay.ring[tris[i+2]];
    const A=[a[0],baseHeight(a[0],a[1]),a[1]];
    let B=[c[0],baseHeight(c[0],c[1]),c[1]];
    let C=[d[0],baseHeight(d[0],d[1]),d[1]];
    const ay=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]);
    if(ay<0)[B,C]=[C,B];
    subdivideTri([A,B,C],2,baseHeight,baseTris);
  }
  for(const [A,B,C] of baseTris)b.tri(A,B,C,paverBase,S.plain);
  // Sample ribs directly from the triangulated base plane so they stay a
  // uniform 1 cm proud without sinking or floating across curved terrain.
  const sampleBase=makeBaseSampler(baseTris,baseHeight);
  // Grid ribs every 0.52 m, clipped to the surveyed outline.
  const uEnds=[-length*.5+.32,length*.5-.32];
  const vEnds=[-width*.5+.28,width*.5-.28];
  const rib=.062;
  for(let u=uEnds[0];u<=uEnds[1];u+=.52){
    for(const [v0,v1] of clipLine(local,0,u)){
      const a0=Math.max(v0+.1,-width*.5+.06),a1=Math.min(v1-.1,width*.5-.06);
      if(a1-a0<.2)continue;
      groundQuad(b,at,sampleBase,[u-rib*.5,a0],[u+rib*.5,a0],[u+rib*.5,a1],[u-rib*.5,a1],paverRib,.010);
    }
  }
  for(let v=vEnds[0];v<=vEnds[1];v+=.52){
    for(const [u0,u1] of clipLine(local,1,v)){
      const a0=Math.max(u0+.1,-length*.5+.06),a1=Math.min(u1-.1,length*.5-.06);
      if(a1-a0<.2)continue;
      const n=Math.max(1,Math.ceil((a1-a0)/3));
      for(let k=0;k<n;k++){
        const s=a0+(a1-a0)*k/n,e=a0+(a1-a0)*(k+1)/n;
        groundQuad(b,at,sampleBase,[s,v-rib*.5],[e,v-rib*.5],[e,v+rib*.5],[s,v+rib*.5],paverRib,.010);
      }
    }
  }
  // Low concrete kerb following the strip perimeter.
  const ring=bay.ring;
  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length];
    const L=Math.hypot(bx-ax,bz-az);
    if(L<.1)continue;
    const n=Math.max(1,Math.ceil(L/3.2)),part=L/n,ang=Math.atan2(bz-az,bx-ax);
    for(let k=0;k<n;k++){
      const t=(k+.5)/n;
      const x=ax+(bx-ax)*t,z=az+(bz-az)*t;
      const y=bayFloor(w,x,z)+.019;
      b.in(x,y,z,ang,()=>b.box(0,0,0,part+.16,.15,.19,kerbColor,S.plain));
    }
  }
}

function gapGeometry(b,w,[x,z,r],index){
  const y=w.height(x,z);
  const rnd=rng(hash(Math.round(x*10),Math.round(z*10)));
  b.ell(x,y+.045,z,r*.92,.07,r*.92,0x6d5e4b,10,3);
  const greens=[0x4c6634,0x476030,0x577240,0x3f572d];
  for(let i=0;i<2;i++){
    const a=rnd()*TAU,d=r*(.18+i*.18);
    const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
    const rad=r*(.42+rnd()*.16),h=.42+rnd()*.28;
    const col=greens[(index+i)%greens.length];
    const bx=w.height(u,v);
    clump(b,u,bx+h*.46,v,rad,h,rad,col,index*13+i+3,5,3);
    sprays(b,u,bx+h*.52,v,rad*1.04,h*1.05,rad*1.04,col,index*17+i+5,11);
  }
}

function medianSite(b,w,group){
  for(const bay of medianBays){
    const [bx,bz]=bay.ring[0];
    let best=0,bd=Infinity;
    for(let i=0;i<medianSites.length;i++){
      const d=Math.hypot(bx-medianSites[i].x,bz-medianSites[i].z);
      if(d<bd){bd=d;best=i;}
    }
    if(best===group)medianBayGeometry(b,w,bay);
  }
  for(let i=0;i<medianGaps.length;i++){
    const gap=medianGaps[i];
    let best=0,bd=Infinity;
    for(let g=0;g<medianSites.length;g++){
      const d=Math.hypot(gap[0]-medianSites[g].x,gap[1]-medianSites[g].z);
      if(d<bd){bd=d;best=g;}
    }
    if(best===group)gapGeometry(b,w,gap,i);
  }
}

// Roundabout 5339/7105: pale concrete kerb ring, soil bed and low centre plants.
function roundaboutSite(b,w){
  const {x,z,radius}=roundaboutIsland;
  const ground=w.height(x,z);
  b.cyl(x,ground+.075,z,radius,radius+.03,.2,0xcec8b8,40,0,0,1,true);
  const n=40,inner=radius-roundaboutIsland.kerb;
  const soil=(u,v)=>[x+u,ground+.185+Math.max(0,1-Math.hypot(u,v)/inner)*.02,z+v];
  const centre=soil(0,0);
  for(let i=0;i<n;i++){
    const a=i/n*TAU,c=(i+1)/n*TAU;
    const A=soil(Math.cos(a)*inner,Math.sin(a)*inner),C=soil(Math.cos(c)*inner,Math.sin(c)*inner);
    b.tri(centre,C,A,0x8d785f,S.plain);
  }
  const rnd=rng(hash(9617,3967));
  const greens=[0x4a6338,0x3d5630,0x566f42];
  for(let i=0;i<6;i++){
    const a=i/6*TAU+rnd()*.5,d=rnd()*1.15;
    const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d;
    const h=.34+rnd()*.26,rad=.38+rnd()*.22;
    clump(b,u,ground+.19+h*.46,v,rad,h,rad,greens[i%greens.length],441+i,5,3);
    sprays(b,u,ground+.19+h*.52,v,rad*1.05,h*1.05,rad*1.05,greens[(i+1)%greens.length],471+i,10);
  }
}

function solarRows(b,h,top,seed){
  const p=h.rings[0];
  let best=0,dx=0,dz=1;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const u=p[i]-p[j],v=p[i+1]-p[j+1],L=u*u+v*v;
    if(L>best){best=L;dx=u;dz=v;}
  }
  const L=Math.sqrt(best);
  if(L<6)return;
  dx/=L;dz/=L;
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity;
  for(let i=0;i<p.length;i+=2){
    const X=p[i]-h.x,Z=p[i+1]-h.z,u=X*dx+Z*dz,v=-X*dz+Z*dx;
    u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
  }
  const long=u1-u0,wide=v1-v0;
  if(long<7||wide<5)return;
  const rows=clamp(Math.floor(wide/3.1),1,7),cols=clamp(Math.round(long*.5/5),2,6);
  const span=long*.54,panelW=Math.min(1.55,wide/rows*.58),gap=.42;
  const uCenter=(u0+u1)*.5,vCenter=(v0+v1)*.5,ang=Math.atan2(dz,dx);
  b.in(h.x,top+.075,h.z,ang,()=>{
    for(let r=0;r<rows;r++){
      const v=vCenter+((r+.5)/rows-.5)*wide;
      for(let c=0;c<cols;c++){
        const u=uCenter+((c+.5)/cols-.5)*span;
        const pw=span/cols-gap;
        const col=(c+r+seed)%5===0?0x44566a:0x3a4c5e;
        b.box(u,0,v,pw,.13,panelW,col,S.solar,2.1);
      }
    }
  });
}

function warehouseModel(b,w,h,lod,low){
  const o=h.block,g=h.ground,top=g+h.height;
  const {wall,trim,roof}=o,seed=o.seed||0;
  capRoof(b,h,roof,S.ribbed,top);
  if(o.solar&&lod<3)solarRows(b,h,top,seed);
  if(lod===3){
    for(const ring of h.rings){
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
        const ax=ring[j],az=ring[j+1],bx=ring[i],bz=ring[i+1];
        const L=Math.hypot(bx-ax,bz-az);
        if(L<.2)continue;
        const ya=Math.min(g,w.height(ax,az))-.35,yb=Math.min(g,w.height(bx,bz))-.35;
        b.face([ax,ya,az],[bx,yb,bz],[bx,top,bz],[ax,top,az],wall,S.ribbed,
          [0,0,L/2.4,0,L/2.4,h.height/2.4,0,h.height/2.4]);
      }
    }
    return;
  }
  for(const ring of h.rings){
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const ax=ring[j],az=ring[j+1],bx=ring[i],bz=ring[i+1];
      const L=Math.hypot(bx-ax,bz-az);
      if(L<.2)continue;
      const x=(ax+bx)*.5,z=(az+bz)*.5,a=Math.atan2(bz-az,bx-ax);
      const r=rng(hash(seed,Math.round((ax+bx)*17+ (az+bz)*31)));
      b.in(x,g,z,a,()=>{
        const H=h.height,below=.55,clad=H-.26+below;
        b.panel(0,(H-.26-below)*.5,.02,L,clad,wall,S.ribbed,L/2.35,clad/2.35);
        b.panel(0,.17,.048,L+.02,.72,0x9a9d97,S.plain);
        b.panel(0,H-.16,.06,L+.04,.32,trim,S.plain);
        if(lod<2&&L>8){
          const bays=Math.max(1,Math.floor(L/13));
          for(let k=0;k<bays;k++){
            const u=-L/2+(k+.5)*L/bays;
            const kind=hash(seed+Math.round(x*7)+k*19,Math.round(z*11))%4;
            if(kind===0&&H>4.2){
              const dw=Math.min(3.5,L/bays-1.0),dh=Math.min(3.1,H-1.55);
              if(dw>1.8&&dh>2.1){
                b.panel(u,dh*.5+.2,.07,dw+.26,dh+.32,0x898d8b,S.plain);
                b.panel(u,dh*.5+.2,.09,dw,dh,r()>.5?0x4a6270:0x7c8180,S.ribbed,1.3,1.5);
              }
            }else if(kind===1&&H>4.4){
              const ww=Math.min(L/bays*.62,5.2);
              b.panel(u,H-1.34,.075,ww+.14,.7,0x9a9d99,S.plain);
              b.panel(u,H-1.34,.092,ww,.5,0x344852,S.glass);
            }else if(kind===2&&H>3.4){
              b.panel(u,Math.min(2.15,H*.48),.046,Math.min(1.1,L/bays*.36),.82,0x8f9491,S.plain);
            }
          }
        }
      });
    }
  }
}

function nearAvenue(w,x,z,radius){
  for(const s of w.segments.query(x,z,radius)){
    if(!joseRoloRoads.includes(s.road.index))continue;
    if(dSegment2(x,z,s.ax,s.az,s.bx,s.bz)<radius*radius)return true;
  }
  return false;
}

const SHED_HINTS=[
  [-2746,3898],[-2425,4195],[-2687,3854],[-2928,3785],[-2581,4080],
  [-2619,3918],[-2746,3969],[-2844,3872],[-2423,4051],[-2321,4162]
];
const walls=[0xe7e8e4,0xdfe1dc,0xd6dad7,0xcfd4d3,0xecece6];
const roofs=[0xc9ccc7,0xd8d9d4,0xb9bdb9,0xdededa];

function styleSheds(w){
  for(const h of w.allBuildings){
    if(h.special||h.store||h.parts||h.block)continue;
    const hinted=h.id===1194470515||SHED_HINTS.some(([x,z])=>Math.hypot(h.x-x,h.z-z)<4);
    const large=h.type===3&&h.size>=28&&nearAvenue(w,h.x,h.z,88);
    if(!hinted&&!large)continue;
    if(hinted&&!nearAvenue(w,h.x,h.z,150)&&h.id!==1194470515)continue;
    const seed=hash(Math.round(h.x*3),Math.round(h.z*5));
    const r=rng(seed);
    const height=clamp(h.type===3?h.height:Math.min(h.height,8.1),5.2,9.6);
    installBlock(w,h,{
      floors:1,base:height-.24,rise:3,parapet:.24,
      wall:walls[Math.floor(r()*walls.length)],
      trim:0x9aa19f,roof:roofs[Math.floor(r()*roofs.length)],
      tex:S.plain,model:warehouseModel,solar:r()<.72,seed
    });
  }
}

export function setup(w,sites){
  // The 2025 orthophoto shows unmarked single-lane carriageways along the
  // divided avenue (including bridges 5338/12599), with transverse give-way
  // lines only where 5335 and 12602 enter roundabout 5339/7105.
  for(const id of ONE_WAY){
    const road=w.roads[id];
    if(!road)continue;
    const give=id===5335||id===12602;
    road.laneMarkings=tile=>{
      if(give)giveWay(tile,road);
    };
  }
  for(let g=0;g<medianSites.length;g++){
    const anchor=medianSites[g];
    sites.push({x:anchor.x,z:anchor.z,r:anchor.r,fn:(b,world)=>medianSite(b,world,g)});
  }
  sites.push({x:roundaboutIsland.x,z:roundaboutIsland.z,r:85,fn:roundaboutSite});
  styleSheds(w);
}
