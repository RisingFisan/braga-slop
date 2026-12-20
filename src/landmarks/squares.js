import {words} from '../render/lettering.js';
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {blossom,clump} from '../scenery/foliage.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';

import {pointInRing} from '../core/math.js';
import {fountain as arcadaFountain} from '../world/sites/republica.js';
const water=0x5ebbcf,foam=0xd4f3f4;
const rose=0xe94376,violet=0x9c5ace,yellow=0xf6c244,azure=0x738dd8;

export function basin(b,x,y,z,r,h=.55,n=8){
  b.in(x,y,z,0,()=>{
    b.cyl(0,.035,0,r+.39,r+.482,.176,stone,n,S.granite,Math.PI/n);
    b.cyl(0,h*.633,0,r+.152,r+.264,h*.87,dark,n,S.stone,Math.PI/n);
    b.cyl(0,h+.075,0,r+.31,r+.25,.13,light,n,0,Math.PI/n);
    b.cyl(0,h+.143,0,r,r,.021,water,n,0,Math.PI/n);
    for(let i=0;i<n;i++){
      let a=(i+.5)*TAU/n,z=(i+1.5)*TAU/n;
      b.tri([0,h+.157,0],[r*Math.cos(z),h+.157,r*Math.sin(z)],[r*Math.cos(a),h+.157,r*Math.sin(a)],water,S.water,[0,0,r*Math.cos(z)*.4,r*Math.sin(z)*.4,r*Math.cos(a)*.4,r*Math.sin(a)*.4]);
    }
  });
}
export function jet(b,x,y,z,X,Z,h,n=10){
  (b.jets??=[]).push([b.xyz(x,y,z),b.xyz(X,y,Z),h]);
  let p=[x,y,z];
  for(let i=1;i<=n;i++){
    let t=i/n,q=[mix(x,X,t),y+4*h*t*(1-t),mix(z,Z,t)];
    b.beam(p,q,.023+.015*t,.028,i%3?foam:0x9fe0ee);p=q;
  }
}
export function fountain(b,x,y,z,r,style){
  b.in(x,y,z,0,()=>{
    basin(b,0,0,0,r,.575,style==='paco'?12:8);
    b.lathe(0,.727,0,[[0,.451],[.21,.478],[.364,.335],[.602,.318],[.698,.235],[1.098,.253],[1.212,.352],[1.27,.552],[1.498,1.083],[1.584,1.189],[1.653,1.161]],stone,14);
    b.cyl(0,2.4,0,1.012,1.097,.037,water,16);
    for(let i=0;i<6;i++)b.in(0,0,0,i*TAU/6,()=>{
      b.ell(0,2.102,.77,.111,.117,.164,dark,7,4);
      b.beam([0,2.06,.856],[0,.743,1.41],.027,.023,foam);
    });
    if(style==='garden'){
      b.lathe(0,2.38,0,[[0,.38],[.182,.465],[.432,.294],[.833,.271],[.936,.352],[1.22,.402]],stone,12);
      statue(b,0,3.575,0,.958,light);
      b.cyl(.224,4.413,.141,.029,.035,1.837,deep,6);
      b.box(-.204,4.436,.175,.172,.31,.16,light);
    }else if(style==='paco'){
      // Crowning armillary sphere on the eighteenth-century fountain.
      b.lathe(0,2.388,0,[[0,.349],[.634,.23],[.961,.277],[1.18,.773],[1.304,.784],[1.387,.285],[1.769,.171],[1.922,.315]],dark,12);
      for(let j=0;j<6;j++){
        b.in(0,4.688,0,j*Math.PI/6,()=>b.arc(0,0,0,.53,.06,.068,gilt,15,.53,0,TAU));
      }
      b.cyl(0,4.701,0,.614,.599,.063,gilt,15);
      cross(b,0,5.161,0,.71);
    }else{
      b.lathe(0,2.397,0,[[0,.39],[.764,.227],[.953,.276],[1.164,.736],[1.278,.781],[1.317,.222],[1.805,.126]],stone,14);
      orb(b,0,4.124,0,.521,stone);
      for(let j=0;j<5;j++)b.in(0,0,0,j*TAU/5,()=>jet(b,0,.735,.851,0,r-.16,1.059,9));
    }
  });
}
function jets(b,w){
  const {x,z,inner,outer,segments:n,rim,water}=arcadaFountain,rand=rng(159155);
  b.in(x,w.height(x,z)+water,z,0,()=>{
    // Leave the opening clear for the animated water surface.
    const edge=outer-.02,lip=rim-water;
    b.cyl(0,-.53,0,edge,edge,.94,0xcac1b2,n,0,0,1,false);
    b.cyl(0,lip-.045,0,outer,outer,.09,0x393e40,n,0,0,1,false);
    for(let i=0;i<n;i++){
      const a=i*TAU/n,c=(i+1)*TAU/n;
      const point=(angle,r,y)=>[r*Math.cos(angle),y,r*Math.sin(angle)];
      const p=point(a,inner,lip),q=point(c,inner,lip);
      b.face(p,q,point(c,outer,lip),point(a,outer,lip),0x393e40);
      b.face(p,point(a,inner,-.38),point(c,inner,-.38),q,0x393e40);
      b.in(0,0,0,a,()=>b.box(0,-.26,edge,.014,.44,.012,0x756f68));
    }

    // The thin rising streams form one canopy. Let the moving droplets
    // carry the broken crests and falling water instead of drawing solid ribs.
    const spray=(from,to,height,density)=>{
      (b.jets??=[]).push([b.xyz(0,.026,from),b.xyz(0,.026,to),height,density]);
    };
    const nozzle=0x343638;
    for(let i=0;i<48;i++)b.in(0,0,0,i*TAU/48,()=>{
      const radius=5.1,h=6.45+.32*rand(),landing=.45+rand()*.65;
      b.cyl(0,.094,radius,.024,.052,.15,nozzle,6);
      spray(radius,landing,h,3);
      let p=[0,.16,radius];
      for(let j=1;j<=4;j++){
        const t=j*.05,q=[0,.026+4*h*t*(1-t),mix(radius,landing,t)];
        b.beam(p,q,.014,.014,foam);
        p=q;
      }
      if(i%4===0){
        b.cyl(0,.035,5.75,.22,.23,.04,0x575958,10);
        for(let k=-1;k<=1;k++)b.cyl(.116*k,.093,5.75,.023,.039,.096,nozzle,6);
      }
    });
    // Frothy central plume and the low collar of spray at its foot.
    for(let i=0;i<24;i++)b.in(0,0,0,i*TAU/24,()=>{
      spray(.13,.4+rand()*.86,4.8+rand()*1.25,3);
      spray(1.45,3.45,.42+rand()*.32,3);
      b.ell(0,.033,.85,.23,.065,.66,0xd1e7df,6,3);
    });
  });
}
function ferro(b,x,y,z,width,height,c=iron) {
  b.box(x,y,z,width+.18,.176,.816,stone,S.stone);
  b.box(x,y+height,z+.348,width,.065,.075,c);
  let n=Math.round(width/.196);
  for(let j=0;j<=n;j++)b.box(x-width/2+width*j/n,y+height*.5,z+.343,.036,height,.036,c);
}
function arcade(b,w){
  const x=126.27,z=-165.35,A=-2.172;
  b.in(x,w.height(x,z),z,A,()=>{
    const wall=0xfff0d7;
    // The Café Vianna frontage and the central Lapa church face the fountain.
    b.box(0,4.38,-9.538,56.647,11.114,11.339,wall,S.stucco);
    b.box(0,8.094,-7.411,56.72,4.488,14.971,0xb7ad9e,S.granite);
    hipRoof(b,0,10.447,-7.807,57.361,16.79,3.721);
    b.box(0,5.187,-14.301,40.392,10.438,12.531,wall,S.stucco);
    hipRoof(b,0,10.506,-14.835,40.921,12.564,2.757);
    for(let s of both){
      b.in(s*16.38,0,0,0,()=>{
        const step=2.997;
        for(let i=-4;i<4;i++){
          let u=(i+.5)*step;
          b.panel(u,2.093,-3.839,2.758,4.184,0x6d8182,S.shop);
          b.box(u,4.617,-3.767,2.966,.574,.246,0x234d41);
          if(i===2)words(b,u,4.614,-3.61,2.692,.237,s<0?'CAFÉ VIANNA':'CAFÉ ASTÓRIA',0xffe6a5,2);
          spandrel(b,u,3.462,-.311,1.204,6.097,.853,stone,13);
          b.arc(u,3.462,.151,1.194,.272,.218,light,14);
          b.arc(u,3.462,.204,1.194,.049,.255,dark,14);
          b.box(u,4.807,.127,.459,.586,.42,light);
          b.box(u,7.955,.11,1.847,3.153,.4,stone,S.stone);
          b.panel(u,7.924,.33,1.435,2.763,white,S.window);
          b.box(u,9.567,.13,2.216,.198,.59,light);
          b.box(u,9.776,.143,1.998,.149,.531,stone);
          ferro(b,u,6.51,.578,3.014,.839);
          if(i%2!==0)planter(b,u,6.58,.565,i+53,.43);
        }
        for(let i=0;i<=8;i++){
          let u=(i-4)*step;
          b.box(u,2.996,-.346,.627,6.187,.934,stone,S.granite);
          cap(b,u,3.231,-.298,.746,1.16,light);
          b.box(u,.385,-.329,.83,.793,1.217,dark,S.granite);
          b.box(u,.883,-.292,.876,.155,1.19,light);
        }
        cap(b,0,5.917,-.035,23.935,.92,light);
        cap(b,0,10.168,-.067,24.375,.944,stone);
      });
    }
    b.box(0,6.329,-6.262,9.21,14.371,8.36,stone,S.granite);
    b.box(0,9.351,-.907,9.317,7.636,2.914,stone,S.granite);
    for(let i of [-4.308,-1.558,1.558,4.308]){
      b.box(i,2.861,-.365,.663,6.121,2.157,stone,S.granite);
      pillar(b,i,-.102,.734,.528,5.892,light);
      pillar(b,i,5.906,.662,.463,7.373,light);
      finial(b,i,13.49+(4.308-Math.abs(i))*.957,.766,.941,stone);
    }
    for(let i of [-1,0,1]){
      const U=i*2.932,R=i?1.063:1.227;
      spandrel(b,U,3.544,-.378,R,5.892,2.196,stone,13);
      b.arc(U,3.544,.789,R,.183,.253,light,17);
      stoneDoor(b,U,.082,-2.047,i?1.53:2.016,3.798,dark,true);
      windowArch(b,U,6.455,.631,i?1.513:1.741,4.365,light,.203);
      for(let j=-2;j<=2;j++)b.box(U+.236*j,8.555,.72,.036,4.113,.042,white);
      for(let j=0;j<10;j++)b.box(U,6.583+j*.389,.73,1.527,.036,.042,white);
    }
    cap(b,0,5.75,.652,9.417,.842);
    b.box(0,12.716,.517,9.586,.399,1.516,light);
    pediment(b,0,13.084,.294,9.964,3.712,1.566,stone,true);
    cross(b,0,16.793,.533,1.622);
    b.box(6.57,13.376,-7.723,5.594,6.065,5.509,white,S.stucco);
    for(let i=0;i<4;i++)b.in(6.57,0,-7.723,i*Math.PI/2,()=>{
      for(let s of both)b.box(s*2.417,13.141,2.794,.609,6.416,.512,dark,S.granite);
    });
    belfry(b,6.57,16.387,-7.723,5.464,stone);
    for(let i of both){
      for(let j=0;j<5;j++){
        const X=i*(7.647+j*4.276);
        parasol(b,X,0,3.962,j%3?0xffeed3:0x8e3832,2.029);
        if(j%2)planter(b,X+1.891,0,6.751,28+j,.841);
      }
      flag(b,i*6.055,7.349,.926,1.26);
      classicLamp(b,i*7.041,0,7.073);
      classicLamp(b,i*25.913,0,8.145);
    }
  });
}
function battlements(b,x,y,z,w,c,h=1.105){
  let n=Math.max(2,Math.round(w/1.49));
  b.box(x,y,z,w,.516,.63,c,S.ashlar);
  for(let i=0;i<n;i++){
    let u=x+(i+.5-n/2)*w/n;
    b.box(u,y+h*.515,z,.702,h,.67,c,S.granite);
    b.cyl(u,y+h+.13,z,.096,.512,.372,c,4,0,Math.PI/4);
  }
}
function keep(b,w){
  b.in(93,-.33+w.height(93,-149.6),-149.6,-.316,()=>{
    let c=0x93806d;
    b.box(0,12.151,0,9.446,28.311,9.468,c,S.granite,3.28);
    cap(b,0,25.852,0,9.866,9.854,dark);
    for(let i=0;i<4;i++)b.in(0,0,0,i*Math.PI/2,()=>{
      battlements(b,0,26.247,4.622,9.729,c,1.436);
      b.box(0,9.946,4.738,.224,2.057,.099,0x362f2b);
      b.box(0,15.911,4.739,.224,2.057,.099,0x362f2b);
      for(let s of both){
        windowArch(b,s*.371,20.394,4.755,.54,1.765,dark,.128,false);
        b.box(s*4.251,25.831,4.952,1.888,.92,1.042,dark,S.granite);
        for(let j=0;j<3;j++){
          b.box(s*(3.681+.49*j),25.171,4.782,.262,.63,.993,dark,S.stone);
          b.box(s*(3.681+.49*j),24.742,4.725,.262,.439,.455,c);
        }
      }
      if(i===1){
        stoneDoor(b,-1.7,3.41,4.78,1.053,2.169,dark,true);
        for(let j=0;j<17;j++)b.box(3.581-.323*j,.097*j,5.463,.348,.206*j+.07,1.492,dark,S.granite);
      }
    });
  });
}


// Small hand-clipped parterres. Beds share a single draw call with the hedge
// trims and flower clusters, even at the centre of Santa Bárbara.
export function bed(b,points,seed,col,density=1,hedge=.28,base=0){
  let r=rng(seed);
  const x=points.reduce((s,p)=>s+p[0],0)/points.length;
  const z=points.reduce((s,p)=>s+p[1],0)/points.length;
  for(let i=0;i<points.length;i++){
    let [u,v]=points[i],[X,Z]=points[(i+1)%points.length];
    const y=base+.166;
    const A=[u,y,v],B=[X,y,Z];
    b.tri([x,y,z],A,B,0x557729,S.grass,[x/2,z/2,u/2,v/2,X/2,Z/2]);
    // A band of lower blossoms inside each hedge.
    for(let j=0;j<2;j++){
      let narrow=j===1;
      let t=narrow?.54:.904;
      let p=[mix(x,u,t),y+.025+j*.016,mix(z,v,t)],q=[mix(x,X,t),y+.025+j*.016,mix(z,Z,t)];
      b.tri([x,p[1],z],p,q,narrow?col:0x75a236,S.grass,[x,z,p[0],p[2],q[0],q[2]]);
    }
    const l=Math.hypot(X-u,Z-v);
    b.in((u+X)*.5,base,(v+Z)*.5,Math.atan2(Z-v,X-u),()=>{
      b.moulding(0,hedge*.47,0,l+.095,hedge+.094,.304,0x526d32,.058,S.grass);
      // A dense clipped hedge keeps a level top, with small shoots escaping
      // along the silhouette. Use a separate seed to preserve flower layout.
      const leaves=rng(seed+i*97),segments=Math.ceil(l/.27);
      for(let j=0;j<segments;j++){
        const along=((j+.5)/segments-.5)*l;
        clump(b,along,hedge+.017,(leaves()-.5)*.045,.24,.103+leaves()*.045,.177,
          j%2?0x698346:0x5c773b,seed+j*79,6,3);
      }
    });
    let count=(Math.abs((u-x)*(Z-z)-(X-x)*(v-z))*2.2*density)|0;
    for(let k=0;k<count;k++){
      let t=Math.sqrt(r())*.91,f=r(),px=mix(x,mix(u,X,f),t),pz=mix(z,mix(v,Z,f),t);
      let color=t<.552?col:t>.795?0xf9de50:0xa7cf68;
      if(r()<.132)color=0xffeed9;
      let d=.055+r()*.071,h=y+.138+r()*.139;
      const phase=f*TAU;
      b.tri([px-d*.45,y,pz],[px,h,pz],[px+d*.45,y,pz+d*.25],[0x436127,0x829346,0x517431]);
      blossom(b,px,h,pz,d,color,phase);
    }
  }
}
function garden(b,w) {
  const x=-75.054,z=-152.28,y=w.height(x,z);
  b.in(x,y,z,-.216,()=>{
    b.box(0,-.116,0,49,.251,38.18,0xd7c8ac,S.graniteFloor,2.4);
    for(let s of both)for(let f of both){
      const shape=[[[1.27,5.29],[2.2,4.4],[8.65,8.64],[8.21,11.02],[2.01,15.843],[1.23,15.16]],
        [[3.848,3.015],[4.419,1.271],[21.03,1.268],[14.12,6.11],[10.082,6.078]],
        [[15.64,8.015],[22.08,3.066],[23.25,4.09],[23.25,15.18],[21.968,15.534],[15.481,10.815]],
        [[10.771,12.671],[14.168,12.334],[20.169,16.851],[4.314,16.869]]];
      for(let j=0;j<4;j++)bed(b,shape[j].map(([u,v])=>[s*u,f*v]),115+j*417, [rose,0xc53387,violet,0xeca42d][(j+(s===f?0:1))%4],1.14);
      let u=s*12.193,v=f*9.382;
      b.cyl(u,.145,v,2.729,2.765,.324,0x3c711f,20);
      b.cyl(u,.359,v,2.414,2.372,.158,0x94bd4e,20);
      b.cyl(u,.454,v,1.624,1.624,.113,violet,20);
      let r=rng(8783+s*561+f*21);
      for(let j=0;j<58;j++){
        let a=r()*TAU,d=.39+r()*1.97;
        blossom(b,u+d*Math.sin(a),.502+r()*.101,v+d*Math.cos(a),.183,d<1.6?(j%2?rose:0xe791ce):yellow,a);
      }
      clump(b,u,1.036,v,.423,.744,.423,0x41632e,Math.round(u*61+v*91),10,6);
      clump(b,u,1.722,v,.56,.56,.56,0x658d30,Math.round(u*17+v*31),7,5);
      for(let [U,V] of [[2.129,5.763],[5.304,1.895],[19.688,1.739],[21.914,14.148],[1.952,14.401]]){
        let X=s*U,Z=f*V;
        clump(b,X,.414,Z,.408,.568,.409,0x507332,Math.round(X*51+Z*17),9,5);
        clump(b,X,.905,Z,.35,.41,.36,0x456b2c,Math.round(X*13+Z*29),7,5);
        clump(b,X,1.213,Z,.20,.20,.20,0x648e34,Math.round(X*23+Z*17),7,5);
      }
      bench(b,s*5.858,0,f*17.479,f>0?Math.PI:0);
      classicLamp(b,s*23.805,0,f*17.649);
    }
    for(let i=0;i<3;i++)b.cyl(0,.067+.12*i,0,3.1-i*.372,3.121-i*.357,.134,stone,8,S.granite,Math.PI/8);
    fountain(b,0,.331,0,1.864,'garden');
    // Freestanding pointed arches of the unfinished palace wing.
    b.in(-27.324,0,.397,Math.PI*-.5,()=>{
      for(let i=-2;i<=2;i++){
        const X=i*5.422;
        pillar(b,X,-.412,0,.491,3.209,dark);
        b.box(X,.359,0,.813,.772,.847,stone,S.granite);
        if(i===2)continue;
        for(let side of both){
          let last;
          for(let k=0;k<=9;k++){
            let a=1.148*k/9;
            let u=2.711-4.58*(1-Math.cos(a));
            let q=[X+2.711+side*u,2.729+3.839*Math.sin(a),0];
            if(last)b.beam(last,q,.329,.568,tint(0x9b8e79,.861+.184*(k%2)),S.ashlar);
            if(last&&k%2===0)b.ell(q[0],q[1]-.02,0,.264,.216,.318,0x557738,6,4);
            last=q;
          }
        }
      }
    });
  });
}
function palace(b,w){
  const c=0x9b8a76;
  // The western Gothic wall, the projecting tower and the battlements.
  b.in(-131.418,w.height(-131,-140),-141.927,-1.942,()=>{
    b.box(0,5.242,-5.65,21.5,16.31,11.598,c,S.granite,3.195);
    cap(b,0,13.486,-5.653,21.931,11.879,dark);
    battlements(b,0,14.037,.021,21.987,c);
    for(let i=-2;i<=2;i++){
      for(let j of both)windowArch(b,i*4.014+.354*j,9.189,.216,.561,1.694,stone,.127);
      if(i%2===0)windowArch(b,i*4.014,.327,.218,1.141,4.162,dark,.182,false);
    }
    b.in(7.137,0,.283,0,()=>{
      b.box(0,6.945,0,8.395,19.928,7.81,c,S.granite,2.86);
      cap(b,0,16.952,0,8.682,8.3,dark);
      for(let i=0;i<4;i++)b.in(0,0,0,i*Math.PI/2,()=>{
        let d=i%2?4.219:3.942;
        battlements(b,0,17.392,d,8.258,c,1.206);
        windowArch(b,0,13.116,d,1.201,1.927,dark,.198,false);
        for(let j of both)windowArch(b,j*.391,8.262,d,.535,1.53,stone,.148);
      });
    });
  });
  const a=2.897;
  b.in(-113.51,w.height(-113,-121),-120.735,a,()=>{
    b.box(0,4.99,-1.521,44.812,15.563,3.39,c,S.granite,3.291);
    cap(b,0,12.839,-.045,45.051,.91,c);
    battlements(b,0,13.204,-.061,44.86,c,1.023);
    for(let i=-4;i<=4;i++){
      for(let j of both)windowArch(b,i*4.791+j*.377,8.354,.28,.616,1.957,stone,.158);
      if(i%2===0)windowArch(b,i*4.791,0,.28,1.222,3.556,dark,.216,false);
    }
  });
  b.in(-115.302,w.height(-115,-98),-98.151,-.276,()=>{
    b.box(0,5.025,-.967,36.809,14.841,2.266,0xb7a48a,S.granite,3.12);
    cap(b,0,12.558,-.261,37.391,1.577,light);
    hipRoof(b,0,12.896,-10.967,38.212,22.335,4.074);
    for(let i=-4;i<=4;i++){
      const X=i*3.989;
      if(Math.abs(i)>1){
        b.box(X,7.027,.179,1.955,3.818,.326,light,S.stone);
        b.panel(X,7.002,.363,1.513,3.277,white,S.window);
        ferro(b,X,5.353,.613,2.163,.876);
        pediment(b,X,9.141,.267,2.528,.773,.601,light);
        windowArch(b,X,.423,.361,1.414,3.039,dark,.199);
      }
    }
    for(let i of both){
      pillar(b,i*4.827,-.614,.216,.839,13.329,light);
      pillar(b,i*2.39,-.516,.426,.569,5.572,stone,true);
    }
    stoneDoor(b,0,.107,.253,3.668,4.581,light,true);
    cap(b,0,5.004,1.06,9.416,2.038,light);
    for(let i=-1;i<=1;i++)windowArch(b,i*2.76,5.337,.18,1.493,3.633,light,.253);
    balusters(b,0,5.284,1.845,9.137,.954,stone);
    pediment(b,0,12.019,.303,11.014,3.557,1.574,stone,true);
    flag(b,3.921,6.238,1.845,1.075);
  });
  fountain(b,-112,w.height(-112,-79),-79,2.218,'paco');
  fountain(b,-236,w.height(-236,-122),-122,2.812,'municipal');
  for(let x of [-130,-97])classicLamp(b,x,w.height(x,-82),-82);
}
export function registerSquares(w,site,remove,dress){
  remove(167193931,828265603);
  dress(20123877,11.43,2,0xe2ceb1,S.stucco);
  site(127,-165,435,arcade);site(159,-155,267,jets);
  site(93,-149,399,keep);
  site(-75,-152,221,garden);
  site(-130,-109,361,palace);
}

