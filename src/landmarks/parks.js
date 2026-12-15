import {picoto,picotoRails} from '../world/sites/picoto.js';
import {groveNorth,groveEast,groveIsland,groveSouth,groveWest,groveWestShore,groveRiver,grovePicoto,dirtAreas,fences,inClearing} from '../world/sites/parque.js';
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame,inside} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';
import {plaque,label} from '../scenery/architecture.js';
import {curtain,slidingDoors,building,railing,localFloor} from '../scenery/modernkit.js';
import {bed,fountain,jet} from './squares.js';
import {flatSlab} from './forum.js';
import {cypress,tree} from '../scenery/props.js';
const wood=0xb89062,moss=0x5d782d,bronze=0x416057;
const shrubs=[0xe33457,0xffecdf,0xe68c47,0xd5597a,0xe4b638,0x985e9f];
const planted=(b,w,x,z,i=1,pine=false)=>b.in(x,w.height(x,z),z,i*.79,()=>pine?cypress(b):tree(b,i));
function panorama(b,w){
  litter(b,w,grovePicoto);
  const y=w.height(901.8,1348);
  b.in(picoto.x,y,picoto.z,picoto.a,()=>{
    b.box(0,-.354,0,21.85,.739,16.229,0x805939);
    for(let i=0;i<60;i++){
      const v=-8.043+i*.271;
      b.box(0,.042,v,21.824,.092,.257,tint(wood,1-.028*(i%4)),S.stone,5.271);
    }
    const railing=(x,z,X,Z,n)=>{
      let last;
      for(let j=0;j<=n;j++){
        let u=mix(x,X,j/n),v=mix(z,Z,j/n);
        b.box(u,.521,v,.163,1.496,.165,0x815b36);
        if(last){
          for(let h of [.449,1.205])b.beam([u,h,v],[last[0],h,last[1]],.167,.137,wood);
        }
        last=[u,v];
      }
    };
    for(const span of picotoRails)railing(...span);
    for(let i of both){
      bench(b,i*9.739,.103,2.095,i*Math.PI/2);
    }
    const rock=0xa98b69;
    b.in(3.342,.026,.642,.128,()=>{
      b.box(0,.273,0,2.566,.493,2.4,rock,S.ashlar);
      b.box(0,.701,0,1.857,.417,1.804,stone,S.granite);
      b.box(0,1.194,0,.679,.744,.663,granite,S.stone);
      b.box(0,3.825,0,.166,5.094,.181,0x283932);
      b.box(0,5.25,0,2.63,.163,.189,iron);
      b.arc(0,5.241,.093,.48,.054,.083,bronze,22,.48,0,TAU);
      for(let k=0;k<8;k++)b.box(0,2.031+k*.243,.097,.192,.058,.094,k%2?0xa57a55:0xd19a68);
    });
    plaque(b,-5.924,.076,4.608,-.32,34);
    for(let k of both)parkLamp(b,k*5.378,0,8.487,Math.PI);
  });
}
const granite=0xb8a58d;
function binoculars(b,x,y,z,a) {
  b.in(x,y,z,a,()=>{
    b.prop?.('binoculars',0,0,0);
    b.cyl(0,.087,0,.34,.401,.23,iron,10);
    b.cyl(0,.828,0,.14,.192,1.322,iron,8);
    b.cyl(0,1.397,0,.346,.28,.177,0x717572,10);
    b.ell(0,1.542,0,.229,.234,.226,iron);
    b.beam([0,1.693,-.306],[0,1.857,.597],.239,.241,0x40525c);
    b.beam([0,1.847,.477],[0,1.888,.66],.311,.312,metal);
  });
}
const metal=0x828687;
function bomView(b,w){
  for(let s of both){
    let x=3934.31+s*1.13,z=-515.406+7.631*s;
    binoculars(b,x,w.height(x,z),z,1.422);
  }
  // Equestrian statue of São Longuinho alongside the upper terrace.
  b.in(3925.1,w.height(3925.1,-536.6),-536.6,.956,()=>{
    b.box(0,.503,0,2.466,1.236,1.546,stone,S.granite);
    b.box(0,1.459,0,2.214,.818,1.283,dark,S.ashlar);
    cap(b,0,1.899,0,2.865,1.53,light);
    b.ell(0,3.333,0,1.343,.551,.454,dark,12,6);
    b.beam([.772,3.211,0],[1.13,4.032,0],.49,.491,stone);
    b.ell(1.241,4.167,0,.501,.262,.275,stone,9,5);
    for(let s of both)for(let k of both)b.beam([s*.843,3.171,k*.233],[s*(1.021+.211*k),2.111,k*.26],.14,.161,dark);
    b.beam([-1.137,3.551,0],[-1.54,2.382,0],.156,.116,dark);
    statue(b,-.13,3.302,.041,1.046,stone);
    b.beam([.073,3.923,.223],[.248,5.613,.289],.054,.058,iron);
  });
}
function musicStand(b,w,x=246.752,z=-181.794,a=-.11,park=false){
  const y=w.height(x,z);
  const steel=park?0x383c3a:0x465754,coat=park?0x566148:0xa6a498,n=8;
  b.in(x,y,z,a,()=>{
    b.cyl(0,.843,0,4.183,4.227,2.243,white,n,S.stucco,Math.PI/8);
    b.cyl(0,.184,0,4.295,4.331,.448,granite,n,S.granite,Math.PI/8);
    b.cyl(0,1.988,0,4.51,4.438,.249,stone,n,S.stone,Math.PI/8);
    b.cyl(0,2.158,0,4.36,4.483,.116,0x9e866c,n,0,Math.PI/8);
    b.cyl(0,6.939,0,1.229,5.326,1.314,park?0x5c776a:0x859391,n,0,Math.PI/8);
    b.cyl(0,6.263,0,5.386,5.298,.164,steel,n,0,Math.PI/8);
    b.cyl(0,7.546,0,.181,1.25,.236,slate,n);
    finial(b,0,7.613,0,.634,steel);
    for(let i=0;i<n;i++){
      b.in(0,0,0,i*TAU/n,()=>{
        b.box(1.612,1.047,3.873,.188,2.19,.166,stone,S.granite);
        b.lathe(1.612,2.169,3.873,[[0,.113],[.677,.113],[.738,.147],[.891,.093],[3.36,.063],[3.52,.144],[3.675,.097],[4.09,.184]],steel,8);
        b.beam([1.62,5.268,3.879],[.622,6.252,3.879],.067,.073,steel);
        b.beam([-1.62,5.268,3.879],[-.622,6.252,3.879],.067,.073,steel);
        for(let j=0;j<14;j++){
          let u=-1.477+j*.228;
          b.box(u,5.998,4.834,.047,.459-.146*(j%2),.052,steel);
          if(i!==0){
            b.box(u,2.681,3.872,.037,.981,.041,steel);
            b.arc(u,2.757,3.877,.086,.013,.024,steel,7,.21,0,TAU);
          }
        }
        if(i!==0)for(let h of [2.351,2.593,3.211])b.box(0,h,3.872,3.259,.062,.049,steel);
        b.box(0,6.129,4.791,3.969,.109,.338,coat);
        b.beam([2.023,6.327,4.818],[.201,7.71,.441],.069,.098,light);
        orb(b,2.023,6.311,4.818,.327,iron);
      });
    }
    for(let i=0;i<12;i++){
      const v=4.11+i*.32,y=2.201-i*.186;
      b.box(0,y-.103,v,2.185,.201,.328,stone,S.granite);
      for(let s of both)b.box(1.108*s,y+.408,v,.051,1.087,.039,steel);
    }
    for(let s of both){
      b.beam([s*1.127,3.139,4.038],[s*1.127,1.066,7.77],.089,.094,steel);
      b.beam([s*1.218,2.097,4.031],[s*1.218,.031,7.77],.262,.193,stone);
    }
  });
}
// The park coreto is smaller and lower than the Avenida Central bandstand:
// an 8 m stone plinth (OSM way 1190012855) with a rocky skirt, white
// scrollwork railing on dark-green columns and a two-tier teal roof,
// measured from the July 2024 panoramas at the coreto itself.
function parkCoreto(b,w){
  const x=491.8,z=937.3,y=w.height(x,z),a=-.131;
  const green=0x24473c,roof=0x4d968b,roofTop=0x3f8578,trim=0xd8dcd4;
  b.in(x,y,z,a,()=>{
    b.cyl(0,.42,0,4.0,4.12,.84,0x9a8d76,8,S.ashlar,Math.PI/8);
    b.cyl(0,.88,0,4.18,4.22,.14,0xb3a58c,8,S.stone,Math.PI/8);
    b.cyl(0,.97,0,3.85,3.9,.1,0xa89a82,8,S.stone,Math.PI/8);
    const r=rng(6931);
    for(let i=0;i<30;i++){
      const t=i/30*TAU+r()*.12;
      if(Math.sin(t)>.86&&Math.abs(Math.cos(t))<.3)continue;
      const u=Math.cos(t)*(4.22+r()*.3),v=Math.sin(t)*(4.22+r()*.3);
      b.ell(u,.16+r()*.14,v,.3+r()*.28,.22+r()*.18,.3+r()*.26,choose(r,[0x8d8271,0x77694f,0x9c8f76]),7,4);
    }
    for(let i=0;i<8;i++){
      const t=i*TAU/8+Math.PI/8,u=Math.cos(t)*4.02,v=Math.sin(t)*4.02;
      b.box(u,.5,v,.34,.95,.3,0x8d8271,S.ashlar);
    }
    b.box(0,.45,4.18,1.3,.5,.07,0x2f5d4a);
    for(let i=0;i<3;i++)b.box(0,.66-i*.23,4.32+i*.42,2.2,.24,.46,stone,S.granite);
    const cols=[];
    for(let i=0;i<8;i++){
      const t=i*TAU/8+Math.PI/8,u=Math.cos(t)*3.55,v=Math.sin(t)*3.55;
      cols.push([u,v]);
      b.cyl(u,2.25,v,.065,.085,2.6,green,8);
      b.cyl(u,1.02,v,.13,.16,.18,green,8);
    }
    for(let i=0;i<8;i++){
      const [ax,az]=cols[i],[bx,bz]=cols[(i+1)%8];
      const mx=(ax+bx)/2,mz=(az+bz)/2;
      if(mz>2.4&&Math.abs(mx)<1.3)continue;
      b.beam([ax,1.82,az],[bx,1.82,bz],.055,.09,trim);
      b.beam([ax,1.38,az],[bx,1.38,bz],.04,.06,trim);
      for(let j=1;j<7;j++){
        const u=mix(ax,bx,j/7),v=mix(az,bz,j/7);
        b.cyl(u,1.42,v,.022,.022,.78,trim,5);
      }
    }
    b.cyl(0,3.58,0,3.92,3.92,.12,green,8,0,Math.PI/8);
    for(let i=0;i<48;i++){
      const t=i*TAU/48;
      b.in(Math.sin(t)*4.92,3.42,Math.cos(t)*4.92,-t,()=>b.box(0,0,0,.19,.24,.05,trim));
    }
    b.cyl(0,4.2,0,1.15,4.95,1.3,roof,8,0,Math.PI/8);
    b.cyl(0,4.92,0,1.12,1.18,.22,roofTop,8,0,Math.PI/8);
    b.cyl(0,5.22,0,.16,1.06,.5,roof,8,0,Math.PI/8);
    finial(b,0,5.42,0,.46,green);
    cross(b,0,5.72,0,.72,green);
  });
}
// Leaf-litter ground under the groves and bare dirt on the clearings,
// traced from the orthophoto canopy and the July 2024 panoramas (the
// packed park polygon is lawn everywhere, which reads far too green
// under the real canopy).
const litterCols=[0x6e5636,0x5f4c30,0x7a6540,0x54432c];
function scatterGround(b,w,ring,seed,cols,density,step=3.4,skipClearings=false){
  const r=rng(seed);
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
  for(let i=0;i<ring.length;i+=2){
    minX=Math.min(minX,ring[i]);maxX=Math.max(maxX,ring[i]);
    minZ=Math.min(minZ,ring[i+1]);maxZ=Math.max(maxZ,ring[i+1]);
  }
  for(let x=minX;x<=maxX;x+=step)for(let z=minZ;z<=maxZ;z+=step){
    const u=x+r()*step*.8,v=z+r()*step*.8;
    if(!inside(u,v,[ring])||r()>density||(skipClearings&&inClearing(u,v)))continue;
    if(w.water(u,v)||w.blocked(u,v,1.1))continue;
    const road=w.nearestRoad(u,v,{maxKind:11,limit:9});
    if(road&&road.dist<road.road.width*.5+2.4)continue;
    b.ell(u,w.height(u,v)+.03,v,1.5+r()*2.0,.05+r()*.04,1.4+r()*1.9,choose(r,cols),10,2);
  }
}
function litter(b,w,grove){
  scatterGround(b,w,grove.ring,grove.seed*31+7,litterCols,grove.density?.4:.62,3.4,true);
}
function dirtPatch(b,w){
  for(const a of dirtAreas){
    const ring=Array.from({length:14},(_,i)=>{
      const t=i*TAU/14;
      return [a.x+Math.cos(t)*a.rx,a.z+Math.sin(t)*a.rz];
    }).flat();
    scatterGround(b,w,ring,(a.x*7+a.z)|0,[0x8d7757,0x847052,0x77664b],.82,3.2);
  }
}
// Boundary fences from world/sites/parque.js: coursed-stone wall following
// the grade, iron railings and stone pillars where the panoramas show them.
function parkFences(b,w){
  for(const f of fences){
    const wallH=f.type==='wall'?.95:f.type==='west'?1.75:.8;
    const wallCol=f.type==='west'?0x8f8a80:0x9a8d76;
    const pillarH=f.type==='wall'?1.35:1.9;
    for(const [px,pz] of f.pts){
      const py=w.height(px,pz);
      b.in(px,py,pz,0,()=>{
        b.box(0,pillarH/2-.15,0,.55,pillarH+.3,.55,wallCol,S.ashlar,1.4);
        b.cyl(0,pillarH+.16,0,.3,.42,.18,0xb3a58c,4,S.stone,Math.PI/4);
      });
    }
    for(let i=1;i<f.pts.length;i++){
      const [ax,az]=f.pts[i-1],[bx,bz]=f.pts[i];
      const len=Math.hypot(bx-ax,bz-az),ang=Math.atan2(bz-az,bx-ax);
      const steps=Math.max(1,Math.ceil(len/8));
      for(let s=0;s<steps;s++){
        const t0=s/steps,t1=(s+1)/steps;
        const x0=mix(ax,bx,t0),z0=mix(az,bz,t0),x1=mix(ax,bx,t1),z1=mix(az,bz,t1);
        const y0=w.height(x0,z0),y1=w.height(x1,z1),y=Math.min(y0,y1)-.12;
        const mx=(x0+x1)/2,mz=(z0+z1)/2,sl=Math.hypot(x1-x0,z1-z0)+.35;
        b.in(mx,y,mz,ang,()=>{
          b.box(0,wallH/2,0,sl,wallH+.25,.45,wallCol,S.ashlar,2.2);
          b.box(0,wallH+.06,0,sl,.1,.56,0xb3a58c,S.stone,2.2);
          if(f.type==='rail'){
            const railY=wallH+.55;
            b.box(0,railY+.32,0,sl,.07,.09,iron);
            b.box(0,railY,0,sl,.045,.06,iron);
            for(let u=-sl/2+.3;u<sl/2;u+=.55)b.box(u,railY+.16,0,.045,.72,.045,iron);
          }
        });
      }
    }
  }
}
function avenida(b,w){
  musicStand(b,w);
  const lawn=w.areas.query(333,-164,171,36).filter(a=>a.kind===3&&a.z<-130&&a.z>-188&&a.x>199&&a.x<524&&a.maxX-a.minX<68);
  for(let a of lawn){
    const W=a.maxX-a.minX,D=a.maxZ-a.minZ;
    const r=rng(Math.abs(a.x*47)|0);
    if(W<22||D<15||a.x>454)continue;
    const {x,z}=a;
    if(Math.abs(x-246.8)<11||Math.abs(x-405)<18)continue;
    const pts=Array.from({length:12},(_,k)=>{
      const angle=k*TAU/12;
      return [x+Math.cos(angle)*Math.min(7.85,W*.21),z+Math.sin(angle)*2.09];
    });
    bed(b,pts,Math.floor(x*19),choose(r,shrubs),.423,.245,w.height(x,z));
    for(let s of both){
      // The lawn beside McDonald's narrows at its eastern end. Keep
      // the tree and bench back from the curved glass dining room.
      const inset=x>230&&x<231&&s>0?3.72:0;
      const X=x+s*.313*W-inset;
      let Z=z+(z<-165?-1.927:1.04);
      planted(b,w,X,Z,Math.floor(43*X));
      bench(b,X+1.231,w.height(X+1.231,Z-3.023*s),Z-3.023*s,.081);
    }
  }
  // Totus Tuus on the eastern lawns.
  b.in(407.8,w.height(407.8,-173.6),-173.6,-.113,()=>{
    for(let i=0;i<3;i++)b.in(0,0,0,i*TAU/3,()=>{
      const u=i===1?.696:1.135;
      const tip=[0,10.1+i*.851,u];
      b.tri([-1.151,0,u],[1.151,0,u],tip,grey,S.stone);
      b.tri([1.151,0,u],[0,0,u+.761],tip,stone,S.granite);
      b.tri([-1.151,0,u],[0,0,u+.761],tip,dark,S.granite);
    });
  });
  b.in(477.5,w.height(477.5,-166.5),-166.5,.609,()=>{
    b.cyl(0,.233,0,2.451,2.773,.662,granite,8);
    b.box(0,1.743,0,2.264,2.32,2.259,stone,S.ashlar);
    b.lathe(0,2.817,0,[[0,1.67],[.29,1.68],[.5,1.293],[4.287,.63],[4.36,.843],[4.661,.846]],light,4);
    statue(b,0,7.465,0,1.256,bronze);
  });
  b.in(189.4,w.height(189.4,-182.4),-182.4,-.538,()=>{
    b.box(0,.787,0,.767,1.733,.737,granite,S.granite);
    b.ell(0,1.85,0,.329,.28,.223,bronze);
    b.ell(0,2.175,0,.183,.254,.189,bronze);
  });
}
const grey=0x958975;


function hortas(b,w){
  const x=-437.39,z=9.79,y=w.height(x,z);
  fountain(b,x,y,z,2.978,'hortas');
  b.in(x,y,z,-.361,()=>{
    b.lathe(0,4.265,0,[[0,.326],[.314,.476],[.433,.811],[.576,.869],[.677,.334],[.928,.253],[1.079,.407],[1.448,.354],[1.671,.151]],dark,16);
    finial(b,0,5.928,0,.718,dark);
    for(let i=0;i<8;i++){
      let a=i*TAU/8,s=Math.sin(a),c=Math.cos(a);
      if(i%2!==0){
        b.cyl(s*6.828,.658,c*6.828,.681,.742,1.411,moss,8,S.grass);
        b.ell(s*6.828,1.344,c*6.828,.696,.326,.681,0x557b29,7,4);
      }
      const p=Array.from({length:10},(_,k)=>{
        const t=k*TAU/10;
        return [s*(5.154+Math.cos(t)*1.473)+c*1.382*Math.sin(t),c*(5.154+Math.cos(t)*1.473)-s*1.382*Math.sin(t)];
      });
      bed(b,p,988+i,shrubs[i%6],1.389,.341);
    }
    for(let j of both){
      classicLamp(b,9.21*j,0,2.26);
      bench(b,j*9.347,0,-1.97,j*Math.PI/2);
    }
  });
  b.in(-406.35,w.height(-406,-4),-3.74,-.45,()=>{
    b.box(0,1.397,0,5.081,3.519,7.408,0x244136,S.stucco);
    hipRoof(b,0,3.121,0,5.83,8.278,1.276,0x7d8b72);
    for(let i of both){
      b.in(i*2.589,0,0,-i*Math.PI/2,()=>{
        b.panel(0,1.798,0,6.372,1.611,0xeddcca,S.shop);
        b.box(0,1.067,.096,6.948,.137,.706,wood);
        sign(b,0,2.869,.097,3.407,.467,4);
      });
    }
  });
  for(let i=0;i<3;i++){
    let u=-411.813-3.773*i,v=-.26-2.057*i;
    parasol(b,u,w.height(u,v),v,i===0?0xc84331:0xffe6bf,1.545);
  }
}
// Modern curved park lamp (the park uses these, not Victorian classics).
function parkLamp(b,x,y,z,a=0){
  if(b.prop?.('classicLamp',x,y,z)===false)return;
  (b.lights??=[]).push(b.xyz(x,y+4.35,z));
  b.in(x,y,z,a,()=>{
    b.cyl(0,.06,0,.16,.2,.14,0x454d4d,8);
    b.cyl(0,2.2,0,.055,.085,4.4,0x59524a,8);
    b.beam([0,4.35,0],[0,4.62,.55],.07,.07,0x59524a);
    b.beam([0,4.62,.55],[0,4.66,1.25],.065,.06,0x59524a);
    b.box(0,4.6,1.45,.52,.09,.9,0x3c4343);
    b.box(0,4.54,1.45,.42,.04,.8,0xffe6af,S.lamp);
  });
}
// Red metal drinking bubbler (the lathe 'fountains' previously drawn
// here were 3 m wide mushroom tables).
function bubbler(b,w,x,z){
  const y=w.height(x,z);
  b.in(x,y,z,0,()=>{
    b.cyl(0,.45,0,.07,.1,.9,0x8a3b2e,8);
    b.cyl(0,.92,0,.34,.26,.14,0x7a3529,12);
    b.cyl(0,1.02,0,.05,.05,.12,metal,8);
    b.box(0,.06,0,.5,.12,.5,0x6e6a62,S.stone);
  });
}
// Modern black slab bench used along the lake paths.
function blackBench(b,x,y,z,a){
  b.in(x,y,z,a,()=>{
    if(b.prop?.('bench',0,0,0)===false)return;
    (b.benches??=[]).push({x:b.oX,y:b.oY,z:b.oZ,c:b.cs,s:b.sn});
    b.box(0,.46,0,1.94,.12,.55,0x232323);
    b.box(0,.82,-.3,1.94,.5,.1,0x232323);
    for(let s of both)b.box(.85*s,.22,.05,.12,.44,.5,0x2e2e2e);
  });
}
// The pale-yellow pavilion east of the lake gate (unmapped in OSM):
// blind windows, a planter strip and grey service doors at the west end,
// from the July 2024 panoramas at the gate.
function yellowPavilion(b,w){
  const x=479,z=996,y=w.height(x,z);
  b.in(x,y,z,.12,()=>{
    b.box(2.1,1.3,0,9.6,2.6,5.2,0xe0be4e,S.stucco);
    b.box(-3.4,1.3,0,2.4,2.6,5.2,0xb9a894,S.ashlar);
    b.box(0,2.72,0,14.2,.26,5.8,0x5d5a52);
    b.box(0,2.9,0,13.8,.12,5.5,0x8f8c84);
    for(let i=0;i<2;i++){
      const u=1.1+i*4.3;
      b.panel(u,1.65,2.63,3.5,1.25,0xc9ccca,S.glass);
      for(let j=-4;j<=4;j++)b.box(u,1.65+j*.135,2.66,3.42,.045,.04,0xa8aba8);
      b.box(u,.95,2.63,3.6,.09,.08,0x8a7a63);
    }
    b.box(3.1,.5,2.85,8.8,.55,.6,0x8a7a63,S.stone);
    for(let i=0;i<9;i++)b.ell(-.9+i*1.0,.82,2.85,.5,.3,.42,choose(rng(880+i),[0x557c3d,0x648739]),7,4);
    b.in(-4.62,0,-1.2,-Math.PI/2,()=>b.box(0,1.1,0,1.5,2.2,.1,0x9aa0a2));
    b.in(-4.62,0,1.35,-Math.PI/2,()=>{
      b.panel(0,1.65,.07,2.1,1.25,0xc9ccca,S.glass);
      for(let j=-4;j<=4;j++)b.box(0,1.65+j*.135,.1,2.02,.045,.04,0xa8aba8);
      b.box(0,2.32,.08,2.3,.14,.08,0x8a7a63);
    });
    b.box(-4.62,2.3,0,.12,.16,3.6,0x6e7a7c);
    b.box(-5.6,2.52,0,2.4,.14,4.4,0x5d5a52);
    for(let s of both)b.box(-6.5,1.25,s*1.9,.14,2.5,.14,0x6e7a7c);
    b.box(-4.62,1.45,2.4,.7,2.9,.7,0xa89484,S.granite);
    b.ell(-4.62,2.05,2.78,.3,.34,.08,0x8d8271,8,5);
  });
  blackBench(b,492,w.height(492,1007),1007,3.0);
}
// Picnic tables on a cobbled pad at the north-east lake shore.
function picnicArea(b,w){
  const x=387,z=1001,y=w.height(x,z);
  b.cyl(x,y+.04,z,8.5,8.7,.14,0x9a8d76,18,S.stone,0,.76);
  for(const [u,v,a] of [[-3.4,-1.6,1.35],[.4,.6,1.5],[3.8,2.6,1.25]]){
    b.in(x+u,w.height(x+u,z+v),z+v,a,()=>{
      b.prop?.('picnicTable',0,0,0);
      b.box(0,.78,0,2.3,.1,1.0,0x8a5f3c);
      for(let s of both)b.box(0,.45,s*.85,2.2,.09,.34,0x8a5f3c);
      for(let s of both){
        b.box(s*.9,.38,0,.16,.76,.8,0x5d4a33);
        b.box(s*.9,.32,0,.12,.1,1.8,0x5d4a33);
      }
    });
  }
  blackBench(b,x-6.5,w.height(x-6.5,z+3),z+3,1.45);
}
// Duck house moored at the east lake shore.
function duckHouse(b,w,surface){
  b.in(407,surface,1014,.5,()=>{
    b.box(0,.08,0,2.5,.16,3.1,0xd8d5cc);
    b.box(0,.82,0,1.7,1.35,2.1,0x7a5240);
    hipRoof(b,0,1.42,0,2.15,2.55,.75,0xa44a38);
    b.box(0,.75,-1.08,.7,1.05,.06,0x2e2620);
    b.box(0,1.05,1.08,.55,.5,.06,0x2e2620);
  });
}
function pond(b,w){
  const water=w.areas.query(418,1005,34).find(o=>o.kind===1&&o.x>360);
  if(!water)return;
  const ring=water.rings[0],r=rng(692);
  const surface=w.hydro.surface(401,1011,w.height(401,1011));
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    let x=ring[j],z=ring[j+1],X=ring[i],Z=ring[i+1];
    let d=Math.hypot(X-x,Z-z);
    const y=w.height(x,z),Y=w.height(X,Z);
    b.beam([x,y+.03,z],[X,Y+.03,Z],.3,.45,0x93806a,S.granite);
    for(let l=0;l<=d;l+=1.9){
      let t=l/d,u=mix(x,X,t),v=mix(z,Z,t);
      b.ell(u,mix(y,Y,t)+.087,v,.512+r()*.24,.216+r()*.228,.551+r()*.21,choose(r,[stone,dark,deep,grey]),7,3);
      if(r()>.74)for(let k=0;k<4;k++){
        let P=u+r()*.51,V=v+r()*.51;
        b.beam([P,y,V],[P+r()*.451-.222,y+r()*.829+.391,V+r()*.323-.173],.056,.076,0x4a7729);
      }
    }
  }
  for(let [x,z] of [[419,987.7],[385.82,1032.71]]){
    const y=surface;
    b.in(x,y,z,0,()=>{
      b.cyl(0,.132,0,.661,.742,.229,iron,10);
      b.cyl(0,1.731,0,.079,.263,3.35,0xc3ebf2,8);
      for(let j=0;j<20;j++){
        let a=j*TAU/20,r=2.139+(j%3)*.624;
        jet(b,0,.177,0,r*Math.sin(a),r*Math.cos(a),1.275+j%3*.47,9);
        b.ell(r*Math.sin(a),.054,r*Math.cos(a),.44,.082,.46,0xb7e6ea,7,3);
      }
      b.ell(0,.077,0,1.26,.085,1.29,0xa6d7da,12,4);
    });
  }
  for(let i=0;i<5;i++){
    let x=425.398+i*1.92,z=981.93+i*.641;
    b.in(x,surface,z,-.633+i*.522,()=>{
      b.ell(0,.18,0,.16,.143,.279,0xe6e1d3,8,4);
      b.ell(0,.3,.2,.11,.142,.118,i%2?0x395a4d:0x805334,7,4);
      b.ell(0,.29,.324,.069,.044,.108,0xeb9f34,6,3);
    });
  }
  for(let [x,z,t] of [[430,997,.529],[408,999,1.43],[425,971,-1.9]]){
    b.in(x,surface,z,t,()=>{
      b.ell(0,.035,0,.94,.376,2.71,0xe6ebe5,11,5);
      b.ell(0,.237,0,.802,.196,2.043,0x497e8a,10,5);
      for(let s of both){
        b.box(0,.418,.81*s,1.528,.061,.347,wood);
        b.beam([s*.621,.452,.077],[s*1.436,.154,-1.515],.052,.066,wood);
      }
    });
  }
  for(let i=0;i<54;i++){
    const x=378+r()*98,z=944+r()*118;
    if(w.water(x,z)||w.blocked(x,z,1.5)||Math.hypot(x-447,z-983)<9||z<961||z>1047&&x<384)continue;
    if(w.nearestRoad(x,z,{limit:3.4}))continue;
    planted(b,w,x,z,i,i%5===1);
  }
  b.in(452.12,w.height(452,988),988.21,1.507,()=>{
    blackBench(b,0,0,0,.043);parkLamp(b,2.372,0,.076,1.5);
  });
  litter(b,w,groveEast);
  litter(b,w,groveIsland);
  yellowPavilion(b,w);
  picnicArea(b,w);
  duckHouse(b,w,surface);
}
export function registerParks(w,site,remove){
  remove(552449978);
  site(899,1347,308,panorama);
  site(3932,-514,215,bomView);
  site(332,-165,356,avenida);
  site(-436,11,223,hortas);
  remove(159210974,159859573,1190012852,159209216);
  site(411,1002,336,pond);
  site(432,975,283,gardenPonte);
  site(356,1060,248,lakeWalk);
}


function gazeboGarden(b,w) {
  parkCoreto(b,w);
  // Stone bench slabs on the chapel forecourt path (OSM way 1455833243).
  for(let [x,z] of [[501,884],[504,890]]){
    const y=w.height(x,z);
    b.in(x,y,z,1.11,()=>{
      b.box(0,.49,0,.54,.16,2.4,0x9a8d76,S.granite);
      for(let s of both)b.box(0,.2,.85*s,.44,.42,.3,0x8d8271,S.granite);
    });
  }
  // Young trees in the dirt clearing north of the coreto (no formal beds
  // or pennant strings are present outside the São João festival).
  planted(b,w,495,914,2);
  planted(b,w,483,908,3);
  planted(b,w,503,922,4);
  for(let i=0;i<12;i++){
    const a=TAU*i/12,x=491.8+Math.sin(a)*19,z=937.3+Math.cos(a)*19.5;
    if(w.blocked(x,z,.747)||w.nearestRoad(x,z,{limit:2.474}))continue;
    if(i%3===0)parkLamp(b,x,w.height(x,z),z,Math.PI-a);
    else if(i%3===1)bench(b,x,w.height(x,z),z,-a+Math.PI);
    else planted(b,w,x,z,i+561);
  }
}

function cafeTerrace(b,w) {
  const ID=159859573,y=w.height(421,951);
  building(b,w,ID,y,4.562,0xd8d2c4,{roof:0x8f8c84,trim:0x8a8478,face:(d,i,x,z)=>{
    if(d>2.116)curtain(b,0,w.height(x,z)-y+.484,.085,d-.277,3.396,Math.ceil(d/1.716),1,0xe8e2d4,0x5a6d66);
  }});
  b.in(421.304,y,951.396,-.088,()=>{
    b.box(0,4.35,-6.762,16.2,.3,16.4,0x8f8c84,S.stone);
    b.box(0,4.2,1.309,17.274,.34,3.948,0x6e6a62);
    slidingDoors(b,.025,.01,.916,4.284,3.456,0x5c4335);
    // Stagger the lake-facing side of the terrace with the surveyed bank.
    for(let i=-43;i<44;i++)b.box(i*.234,.057,3.065,.228,.209,4.612,tint(wood,1-.041*(i%3)));
    for(let s of both)railing(b,s*7.921,.071,5.376,4.489,.933,0xb9bcb4);
  });
  // Clipped hedge between the west-shore path and the café grounds.
  for(let i=0;i<13;i++){
    const u=mix(406,430,i/12),v=mix(963,958,i/12);
    b.ell(u,w.height(u,v)+.5,v,1.25,.55,.85,choose(rng(770+i),[0x4d6b35,0x557c3d,0x648739]),8,4);
  }
  // Platform and pedal boats to the southwest of the café.
  const level=w.hydro.surface(406,987,y);
  const x=402.11,z=981.941;
  b.in(x,level,z,-1.815,()=>{
    for(let j=0;j<31;j++)b.box((j-15)*.324,.168,0,.315,.13,3.074,tint(wood,1-j%3*.065));
    for(let u of [-4.805,4.793])for(let s of both)b.cyl(u,.081,s*1.342,.083,.129,1.192,0x614935,8);
    for(let j=-1;j<=1;j++){
      const u=j*2.849,seats=j===0?0xf94235:0xfbb344;
      b.in(u,0,3.524,j*.068,()=>{
        b.box(0,.104,0,1.828,.316,2.86,0xf0ede2);
        for(let s of both){
          b.ell(.792*s,.092,.271,.259,.296,1.757,seats,10,5);
          b.box(.392*s,.355,-.469,.61,.233,.786,seats);
          b.box(.392*s,.515,-.791,.669,.487,.125,seats);
          b.box(.382*s,.416,.524,.489,.156,.246,0x564f45);
        }
        b.box(0,.419,.849,1.779,.204,.502,seats);
      });
    }
  });
  const B=1190012852,base=w.height(380.05,968.95);
  building(b,w,B,base,4.117,0x4a4238,{roof:0x77726a,trim:0x3a352e,face:(d,i,x,z)=>{
    curtain(b,0,.875,.062,d-.65,2.496,5,1,0x2e2a24,0x4c5a54);
    if(z>970&&d>8.699)slidingDoors(b,0,w.height(x,z)-base,.211,2.814,2.928,0x3a352e);
  }});
}

function greenhouse(b,w){
  const x=458.3,z=1044.85,y=w.height(x,z),a=.161;
  b.in(x,y,z,a,()=>{
    b.box(0,.115,0,12.618,1.704,20.854,0xb0a18a,S.stone);
    for(let j=0;j<4;j++)b.in(0,0,0,j*Math.PI/2,()=>{
      const W=j%2?20.84:12.563,D=j%2?6.26:10.422;
      if(j%2){
        curtain(b,0,.886,D,W,3.294,14,2,0xf2eee3,0x93a89e);
        for(let k=0;k<=14;k++)b.box(W*(k/14-.5),2.447,D+.116,.097,3.542,.137,0xe8e5d6);
      }else{
        // Solid gable ends: cream walls with shutter windows and the
        // municipal crest relief below the apex (from the north path).
        b.box(0,2.3,D,W,3.4,.18,0xe6dfca,S.stucco,2.4);
        for(const u of [-4.2,-1.4,1.4,4.2]){
          b.box(u,2.35,D+.12,1.15,1.35,.08,0x8a8478);
          b.panel(u,2.35,D+.17,.95,1.15,0x3a3f3d,S.darkWindow);
          for(let v=-2;v<=2;v++)b.box(u,2.35+v*.24,D+.19,.95,.05,.04,0xb9bcb4);
        }
        b.ell(0,5.55,D+.14,.55,.68,.1,0x9a8d76,8,5);
        b.box(0,4.82,D+.12,1.3,.16,.1,0x9a8d76);
      }
      b.box(0,4.17,D+.069,W+.317,.197,.282,0xf7f0e3);
      if(j%2===0){
        b.tri([-W/2,4.223,D],[W/2,4.223,D],[0,6.691,D],0xe6dfca,S.stucco);
        b.beam([-W/2,4.19,D],[0,6.761,D],.167,.17,paleCream);
        b.beam([W/2,4.19,D],[0,6.761,D],.167,.17,paleCream);
        slidingDoors(b,0,.014,D+.249,3.678,3.372,0xd9d8d1);
        for(let s of both)planter(b,s*3.613,0,D+1.062,302+s,1.4);
      }
    });
    for(let s of both){
      b.face([0,6.746,-10.416],[6.278*s,4.185,-10.416],[6.278*s,4.185,10.416],[0,6.746,10.416],0xbcc2b4);
      for(let j=0;j<15;j++){
        const d=(j-7)*1.487;
        b.beam([0,6.777,d],[s*6.41,4.184,d],.084,.136,0xe6e1d7);
      }
      // Photovoltaic panel grid on the translucent roof slopes.
      const nx=.378*s,ny=.926;
      for(let rI=0;rI<4;rI++){
        const u0=.1+rI*.22,u1=u0+.17;
        const p=(u,z)=>[6.278*s*u+nx*.06,6.746-2.561*u+ny*.06,z];
        for(let cI=0;cI<8;cI++){
          const z0=-9.6+cI*2.45,z1=z0+2.15;
          b.face(p(u0,z0),p(u1,z0),p(u1,z1),p(u0,z1),0x46545e);
        }
      }
    }
  });
}
const paleCream=0xf5ede1;
// Pavilhao Flavio Sa Leite: handball hall south-east of the park — pale
// green walls, grey base, grid window band, banner panels (text illegible
// in the panoramas, drawn as blank colour blocks) and a weathered
// corrugated roof, from the July 2024 road panoramas and the orthophoto.
function pavilhao(b,w){
  const ring=[433,1117,490,1100,500,1134,442,1151];
  const y=flatSlab(b,w,ring,9.2,0xcdd6b8,0x96755c,(d,i,x,z,a,low)=>{
    b.box(0,.9,.07,d-.3,1.8,.16,0x8f8c84,S.stone,2.4);
    b.panel(0,3.4,.07,d-1.4,1.1,0x35424a,S.glass);
    for(let px=-d/2+1.1;px<d/2-.5;px+=1.15)b.box(px,3.4,.1,.1,1.1,.14,0xcdd6b8);
    for(let px=-d/2+2;px<d/2-1;px+=3.4)b.panel(px,6.1,.06,1.6,.75,0x35424a,S.glass);
    if(i===0||i===2){
      b.panel(-d*.08,7.7,.06,d*.55,1.7,0xe8e6da);
      b.box(-d*.28,7.7,.1,d*.16,1.3,.06,0xd2691e);
      b.box(d*.12,7.7,.1,d*.13,1.3,.06,0xa84a38);
      b.box(d*.3,3.4,.11,1.3,1.8,.1,0xa84a38);
    }
    if(i===3){
      b.box(-d*.22,5.6,.08,d*.3,2.6,.1,0x6a4a8a);
      b.box(d*.14,5.6,.08,d*.24,2.6,.1,0x3a6ea8);
      b.box(d*.38,5.6,.08,d*.16,2.6,.1,0xd2691e);
      slidingDoors(b,0,localFloor(b,w,0,.4),.14,3.4,2.8,0x5a5a54);
    }
    if(i===1)slidingDoors(b,0,localFloor(b,w,0,.4),.14,3.4,2.8,0x5a5a54);
  });
  b.in(467,y+9.2,1125,-.29,()=>{
    for(let s=-5;s<=5;s++)b.box(0,.07,s*3.1,58,.1,2.7,s%2?0x9a6a4e:0xd8d3c8);
  });
}
// Concrete pergola over the park's south-east gate junction, in the
// July 2024 panoramas on Avenida Doutor Viriato Amaral Nunes.
function sePergola(b,w){
  const x=490,z=1080,y=w.height(x,z);
  b.in(x,y,z,-.3,()=>{
    for(let s of both)for(let t of both)b.cyl(s*4,2.2,t*3,.42,.48,4.4,0x9a968e,10);
    for(let t of both)b.box(0,4.55,t*3,10.5,.55,.7,0x9a968e,S.stone);
    for(let s of both)b.box(s*4,4.85,0,.7,.45,7.5,0x9a968e,S.stone);
    for(let s of both)b.beam([s*4,4.5,-3],[s*2.2,4.9,0],.5,.6,0x9a968e);
  });
}
function gardenPonte(b,w) {
  gazeboGarden(b,w);cafeTerrace(b,w);greenhouse(b,w);pavilhao(b,w);sePergola(b,w);
  parkFences(b,w);
  litter(b,w,groveNorth);
  litter(b,w,groveRiver);
  dirtPatch(b,w);
  bubbler(b,w,339.7,1043.6);
  bubbler(b,w,448.8,985.5);
}


function amphitheatre(b,w){
  const y=w.height(328,1082);
  b.in(331.7,y,1076.55,.523,()=>{
    b.box(0,.222,0,12.76,.621,10.878,granite,S.stone);
    for(let i=0;i<45;i++)b.box((i-22)*.278,.577,0,.273,.114,10.167,tint(wood,.9+i%3*.03));
    for(let s of both){
      b.box(s*5.944,2.1,-4.212,.372,4.2,.447,0x676758);
      b.box(s*5.924,2.0,3.264,.287,4.0,.373,0x676758);
      for(let j=0;j<2;j++)b.box(6.245*s,.51-j*.189,3.401+j*.36,2.214,.239,.377,stone);
    }
    b.box(0,1.55,-4.751,11.754,2.6,.241,0x76513a);
    for(let i=-9;i<=9;i++)b.box(i*.614,1.62,-4.511,.129,2.4,.176,0x965b37);
    for(let i=0;i<5;i++){
      const d=9.229+i*1.216;
      for(let j=-10;j<=10;j++){
        if(j===0||Math.abs(j)===6)continue;
        b.in(Math.sin(j*.073)*d,0,Math.cos(j*.073)*d+1.153,-j*.073,()=>{
          const h=.492+i*.217;
          b.box(0,h/2,0,d*.074,h,.844,stone,S.granite);
          b.box(0,h+.033,0,d*.074,.076,.799,0xcec6b7);
        });
      }
    }
  });
}
function playArea(b,w,x,z,a,scale) {
  const pos=frame(x,z,a),y=w.height(x,z);
  b.in(x,y,z,a,()=>{
    for(let i=0;i<2;i++){
      const u=i*3.956;
      for(let s of both){
        b.beam([u,-1,s*1.535],[u,2.931,0],.139,.137,0x348b7c);
        b.beam([u,.842,s*1.064],[u,.841,-s*1.064],.091,.089,0x389280);
      }
    }
    b.box(1.979,2.903,0,4.437,.167,.189,0xf5c780);
    for(let i=0;i<2;i++){
      let u=1.003+i*1.884;
      for(let s of both)b.box(u+.265*s,1.768,.105,.024,2.168,.041,iron);
      b.box(u,.659,.141,.682,.075,.324,i===0?0xd33e2c:0x295a7e);
    }
    const u=-4.059,h=1.58*scale;
    for(let j of both)for(let k of both)b.box(u+.849*j,1.299,.849*k,.169,4.032,.169,wood);
    b.box(u,h,0,2.006,.183,2.032,0xd66a35);
    b.cyl(u,3.836,0,.078,1.917,1.129,0xe64624,4,0,Math.PI/4);
    for(let k=0;k<6;k++)b.box(u,h*k/6,-.958,.86,.077,.139,0xe9a235);
    b.beam([u,h+.087,.86],[u,.191,4.492],.916,.129,0x3e9ec6);
    for(let s of both)b.beam([u+.463*s,h+.249,.86],[u+.463*s,.32,4.492],.141,.267,0x3989b4);
  });
  const [u,v]=pos(0,7.513);
  bench(b,u,w.height(u,v),v,a+Math.PI);
}
// Rustic stone grotto in the south retaining wall: two dark arch mouths
// with twisted stone pillars, a hedge along the path in front.
function grotto(b,w){
  const x=366,z=1098,y=w.height(366,1091);
  b.in(x,y,z,0,()=>{
    for(let u=-20;u<29;u+=5){
      const wy=w.height(x+u+2.5,z+1.2)-y;
      b.box(u+2.5,wy-.35,1.2,5.2,2.2,.7,0x8d8474,S.ashlar,2.2);
      b.box(u+2.5,wy+.78,1.2,5.2,.16,.82,0x9a8d76,S.stone,2.2);
    }
    b.box(0,1.2,1.7,13,4.4,1.3,0x968b78,S.granite,2);
    for(const u of [-3.2,2.8]){
      b.box(u,1.07,.98,2.1,2.15,.5,0x1e1c18);
      b.ell(u,2.15,.98,1.05,.95,.25,0x1e1c18,10,5);
      b.box(u,.32,.72,1.7,.14,.3,0x8d8271,S.stone);
    }
    for(const u of [-5.4,-1.9,1.5,4.9])b.cyl(u,1.1,.95,.27,.35,2.2,0x9a8f7c,7);
    const r=rng(4451);
    for(let i=0;i<16;i++)b.ell(-6+i*.8+r()*.3,3.28+r()*.15,1.1,.55+r()*.3,.22,.6,choose(r,[0x557c3d,0x648739,0x4d6b35]),7,4);
    for(let i=0;i<24;i++){
      const u=-19+i*2.05+r()*.5;
      b.ell(u,.48,-1.9,.95+r()*.4,.5,.8,choose(r,[0x4d6b35,0x557c3d,0x648739]),7,4);
    }
    for(let s of both)b.beam([s*6.2,3.1,1.1],[s*6.2,3.35,2.2],.3,.3,0x8d8271,S.granite);
  });
  // Stone archway over the mapped south-west footway (span at its
  // midpoint, pillars either side of the path).
  const ay=w.height(358.5,1073.5);
  b.in(358.5,ay,1073.5,-.75,()=>{
    for(let s of both){
      b.box(s*2.2,1.7,0,1.05,3.6,.95,0xa89a82,S.ashlar,1.6);
      b.box(s*2.2,3.62,0,1.3,.3,1.15,0x9a8d76,S.stone);
      b.box(s*2.2,.25,0,1.3,.5,1.15,0x8d8271,S.granite);
    }
    archRim(b,0,2.1,0,1.675,.5,.95,0xa89a82,18);
    for(let s of both)b.box(s*2.45,3.55,0,1.15,1.7,.95,0xa89a82,S.ashlar,1.6);
    b.box(0,4.42,0,5.9,.35,1.05,0x9a8d76,S.stone);
  });
}
function lakeWalk(b,w){
  planted(b,w,375.316,1056.088,2134);
  planted(b,w,368.846,1054.557,133);
  b.in(375.112,w.height(375,1055),1053.595,-.731,()=>{
    bench(b,0,0,0,Math.PI);
    const p=Array.from({length:15},(_,j)=>[Math.cos(j*TAU/15)*2.276-2.187,Math.sin(j*TAU/15)*.846+.436]);
    bed(b,p,806,0xf3bd59,1.542,.21);
  });
  // Long rounded pool near the south walk.
  const y=w.height(387.6,1083.9);
  b.in(387.6,y,1083.9,-.317,()=>{
    b.box(0,.11,0,4.072,.452,8.269,light,S.stone);
    b.box(0,.298,0,3.713,.123,8.24,0x57898b,S.water);
    for(let s of both){
      b.cyl(0,.127,s*4.043,2.049,2.047,.376,light,25,S.stone);
      b.cyl(0,.287,s*4.044,1.824,1.834,.133,0x538580,25,S.water);
      b.box(1.952*s,.405,0,.25,.263,8.161,light);
      for(let n=0;n<16;n++){
        const a=n*Math.PI/16,u=(n+1)*Math.PI/16;
        b.beam([1.943*Math.cos(a),.432,(4.043+1.943*Math.sin(a))*s],[1.943*Math.cos(u),.432,(4.043+1.943*Math.sin(u))*s],.257,.234,light);
      }
      for(let j=0;j<3;j++)b.box(1.934*s,.453,-2.974+j*2.947,.335,.319,.181,granite);
    }
    for(let i=-1;i<=1;i++)jet(b,i*.916,.389,-3.493,.158,1.77,1.286,11);
  });
  amphitheatre(b,w);
  grotto(b,w);
  litter(b,w,groveSouth);
  litter(b,w,groveWest);
  litter(b,w,groveWestShore);
  blackBench(b,370,w.height(370,996),996,Math.PI/2);
  // The playground is the dark-surfaced area at the west park edge
  // (OSM leisure=playground 159207714); there is no equipment at the
  // north lake lawn or the south-east lawn.
  b.in(286,w.height(286,1038),1038,.18,()=>b.box(0,.05,0,32,.13,21,0x6e3a34));
  playArea(b,w,284,1036,.25,1.12);
  for(let i=0;i<4;i++){
    const u=351+i*2.331,v=1016+i*1.967;
    const h=w.height(u,v);
    for(let k of both)b.cyl(u+.71*k,h+1.093,v,.087,.089,2.792,wood,7);
    b.box(u,h+2.439,v,1.637,.078,.073,i%2?0xa13d28:0xcd9143);
  }
  for(let i=0;i<22;i++){
    const a=TAU*i/22,u=403+Math.cos(a)*39-Math.sin(a)*31,v=1010+Math.sin(a)*52+Math.cos(a)*12;
    if(w.hydro.at(u,v)||w.blocked(u,v,1))continue;
    const near=w.nearestRoad(u,v,{limit:8});
    if(!near||near.dist<1.6)continue;
    const h=w.height(u,v);
    if(i%4===0)parkLamp(b,u,h,v,near.segment.dir+Math.PI/2);
    else if(i%4===2)bench(b,u,h,v,near.segment.dir);
    else planted(b,w,u,v,i+96);
  }
}

