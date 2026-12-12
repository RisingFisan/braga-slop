import {words} from './lettering.js';
import {S} from './surfaces.js';
import {tint} from './geometry.js';
import {flag,balcony,sign} from './houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from './props.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame} from './math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from './architecture.js';
import {plaque,label} from './architecture.js';
import {curtain,letters,slidingDoors,building,railing} from './modernkit.js';
import {bed,fountain,jet} from './squares.js';
import {cypress,tree} from './props.js';
const wood=0xb89062,moss=0x5d782d,bronze=0x416057;
const shrubs=[0xe33457,0xffecdf,0xe68c47,0xd5597a,0xe4b638,0x985e9f];
const planted=(b,w,x,z,i=1,pine=false)=>b.in(x,w.height(x,z),z,i*.79,()=>pine?cypress(b):tree(b,i));
function panorama(b,w){
  const y=w.height(901.8,1348);
  b.in(899.43,y,1348.57,-.562,()=>{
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
    railing(-10.842,-7.968,10.842,-7.968,10);
    for(let i of both){
      railing(i*10.842,-7.968,i*10.842,7.931,7);
      railing(i*10.842,7.931,i*4.479,7.931,3);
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
    for(let k of both)classicLamp(b,k*5.378,0,8.487);
  });
}
const granite=0xb8a58d;
function binoculars(b,x,y,z,a) {
  b.in(x,y,z,a,()=>{
    b.cyl(0,.087,0,.34,.401,.23,iron,10);
    b.cyl(0,.828,0,.14,.192,1.322,iron,8);
    b.cyl(0,1.397,0,.346,.28,.177,0x717572,10);
    b.ell(0,1.542,0,.229,.234,.226,iron);
    b.beam([0,1.693,.306],[0,1.857,-.597],.239,.241,0x40525c);
    b.beam([0,1.847,-.477],[0,1.888,-.66],.311,.312,metal);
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
      const X=x+s*.313*W;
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
function pond(b,w){
  const water=w.areas.query(418,1005,34).find(o=>o.kind===1&&o.x>360);
  if(!water)return;
  const ring=water.rings[0],r=rng(692);
  const surface=w.hydro.surface(401,1011,w.height(401,1011));
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    let x=ring[j],z=ring[j+1],X=ring[i],Z=ring[i+1];
    let d=Math.hypot(X-x,Z-z);
    const y=w.height(x,z),Y=w.height(X,Z);
    b.beam([x,y+.03,z],[X,Y+.03,Z],.444,.692,0x93806a,S.granite);
    for(let l=0;l<=d;l+=.962){
      let t=l/d,u=mix(x,X,t),v=mix(z,Z,t);
      b.ell(u,mix(y,Y,t)+.087,v,.512+r()*.24,.216+r()*.228,.551+r()*.21,choose(r,[stone,dark,deep,grey]),7,3);
      if(r()>.46)for(let k=0;k<4;k++){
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
    bench(b,0,0,0,.043);classicLamp(b,2.372,0,.076);
    plaque(b,-3.471,0,0,.033,33);
  });
}
export function registerParks(w,site,remove){
  remove(552449978);
  site(899,1347,308,panorama);
  site(3932,-514,215,bomView);
  site(332,-165,356,avenida);
  site(-436,11,223,hortas);
  remove(159210974,159859573,1190012852);
  site(411,1002,336,pond);
  site(432,975,283,gardenPonte);
  site(356,1060,248,lakeWalk);
}


function gazeboGarden(b,w) {
  musicStand(b,w,491.8,937.3,-.131,true);
  b.in(491.8,w.height(491.8,898.45),898.45,.31,()=>{
    b.cyl(0,.027,0,1.882,2.117,.341,deep,8,S.granite);
    b.cyl(0,.263,0,1.494,1.511,.146,stone,8,S.granite);
    b.lathe(0,.196,0,[[0,.864],[.35,.831],[.456,.628],[.568,.691],[1.274,.681],[1.521,.792],[1.698,.623],[1.81,.474],[2.22,.291],[5.415,.177],[5.646,.332],[5.794,.334],[5.854,.182]],granite,8);
    cross(b,0,5.992,0,1.77,granite);
  });
  const garden=frame(477.867,918.27,.313);
  for(let i=0;i<5;i++){
    const [x,z]=garden((i%2===0?-1:1)*4.498,-18.96+i*7.327);
    const y=w.height(x,z);
    b.in(x,y,z,.328,()=>{
      bed(b,Array.from({length:18},(_,j)=>[Math.cos(j*TAU/18)*1.8,Math.sin(j*TAU/18)*2.739]),177+i,shrubs[i],.645,.295);
      b.cyl(0,.117,0,.603,.774,1.03,moss,8,S.grass);
      b.ell(0,.862,0,.782,.686,.739,0x62872b,8,4);
    });
  }
  for(let i=0;i<21;i++){
    const a=TAU*i/21,x=491.8+Math.sin(a)*14.737,z=937.3+Math.cos(a)*15.41;
    if(w.blocked(x,z,.747)||w.nearestRoad(x,z,{limit:2.474}))continue;
    if(i%3===0)classicLamp(b,x,w.height(x,z),z);
    else if(i%3===1)bench(b,x,w.height(x,z),z,-a+Math.PI);
    else planted(b,w,x,z,i+561);
  }
  // Strings of paper pennants close to the São João chapel.
  for(let j=0;j<3;j++){
    const A=[477-j*3.202,916.31+j*6.617],B=[511.218-j*3.145,920.142+j*6.624];
    const y=w.height(...A)+8.117,Y=w.height(...B)+7.707;
    for(let [x,z,top] of [[...A,y],[...B,Y]])b.cyl(x,top-4.841,z,.062,.105,9.713,iron,7);
    function at(t){return [mix(A[0],B[0],t),mix(y,Y,t)-1.836*4*t*(1-t),mix(A[1],B[1],t)]}
    for(let i=0;i<42;i++){
      const p=at(i/42),q=at((i+1)/42),m=at((i+.53)/42);
      b.beam(p,q,.021,.022,0x595b51);
      b.tri(at((i+.163)/42),at((i+.827)/42),[m[0]+.145,m[1]-.633,m[2]+.216],[0xe44643,0xf5c345,0x3587b4,0xfff0d7,0x55a062][(j*2+i)%5]);
    }
  }
}

function cafeTerrace(b,w) {
  const ID=159859573,y=w.height(421,951);
  building(b,w,ID,y,4.562,0xd1bb93,{roof:0x93806a,trim:0x70655c,face:(d,i,x,z)=>{
    if(d>2.116)curtain(b,0,w.height(x,z)-y+.484,.085,d-.277,3.396,Math.ceil(d/1.716),1,0x734c35);
  }});
  b.in(421.304,y,951.396,-.088,()=>{
    b.box(0,4.253,1.309,17.274,.435,3.948,0x754331);
    hipRoof(b,0,4.69,-6.762,16.76,16.4,1.623,0xb46743);
    slidingDoors(b,.025,.01,.916,4.284,3.456,0x5c4335);
    words(b,0,4.29,3.332,6.927,.606,'CAFETARIA',0xffefcf,0,3.6);
    // Stagger the lake-facing side of the terrace with the surveyed bank.
    for(let i=-43;i<44;i++)b.box(i*.234,.057,3.065,.228,.209,4.612,tint(wood,1-.041*(i%3)));
    for(let s of both)railing(b,s*7.921,.071,5.376,4.489,.933,0x483a31);
    for(let i=-2;i<=2;i++){
      const u=i*3.974;
      if(i===0)continue;
      parasol(b,u,.167,3.284,i%2?0xb42c2b:0xde3631,2.112);
      b.cyl(u,.862,3.284,.654,.656,.077,0xe2c194,13);
      b.cyl(u,.5,3.284,.114,.126,.722,slate,6);
      for(let s of both){
        b.box(u+s*1.024,.613,3.256,.437,.086,.557,0xe5bd8d);
        b.box(u+s*1.242,.861,3.256,.066,.519,.553,0xb46a49);
        for(let v of both)b.box(u+s*1.008,.384,3.256+v*.214,.339,.421,.052,iron);
      }
    }
  });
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
  building(b,w,B,base,4.117,0xe7d9bb,{face:(d,i,x,z)=>{
    curtain(b,0,.875,.062,d-.65,2.496,5,1,0x614436);
    if(z>970&&d>8.699)slidingDoors(b,0,w.height(x,z)-base,.211,2.814,2.928,0x533c2a);
  }});
  b.in(379.95,base,968.95,.648,()=>hipRoof(b,0,4.228,0,10.974,12.531,1.898));
}

function greenhouse(b,w){
  const x=458.3,z=1044.85,y=w.height(x,z),a=.161;
  b.in(x,y,z,a,()=>{
    b.box(0,.115,0,12.618,1.704,20.854,0xb0a18a,S.stone);
    for(let j=0;j<4;j++)b.in(0,0,0,j*Math.PI/2,()=>{
      const W=j%2?20.84:12.563,D=j%2?6.26:10.422;
      curtain(b,0,.886,D,W,3.294,j%2?14:8,2,0xf2eee3,0x668686);
      for(let k=0;k<=(j%2?14:8);k++)b.box(W*(k/(j%2?14:8)-.5),2.447,D+.116,.097,3.542,.137,0xe8e5d6);
      b.box(0,4.17,D+.069,W+.317,.197,.282,0xf7f0e3);
      if(j%2===0){
        b.tri([-W/2,4.223,D],[W/2,4.223,D],[0,6.691,D],0x769297,S.glass);
        for(let k=-3;k<=3;k++){
          const h=2.49-.573*Math.abs(k);
          b.box(k*1.469,4.182+h*.5,D+.033,.079,h,.172,0xf2eddd);
        }
        b.beam([-W/2,4.19,D],[0,6.761,D],.167,.17,paleCream);
        b.beam([W/2,4.19,D],[0,6.761,D],.167,.17,paleCream);
        slidingDoors(b,0,.014,D+.249,3.678,3.372,0xd9d8d1);
        b.box(0,4.092,D+.359,6.057,.954,.359,0x397068);
        letters(b,0,4.096,D+.557,5.571,.723,72);
        for(let s of both)planter(b,s*3.613,0,D+1.062,302+s,1.4);
      }
    });
    for(let s of both){
      b.face([0,6.746,-10.416],[6.278*s,4.185,-10.416],[6.278*s,4.185,10.416],[0,6.746,10.416],0x78999b,S.glass);
      for(let j=0;j<15;j++){
        const d=(j-7)*1.487;
        b.beam([0,6.777,d],[s*6.41,4.184,d],.084,.136,0xe6e1d7);
      }
    }
  });
}
const paleCream=0xf5ede1;
function gardenPonte(b,w) {
  gazeboGarden(b,w);cafeTerrace(b,w);greenhouse(b,w);
  for(let [x,z] of [[339.7,1043.6],[448.8,985.5]]){
    const y=w.height(x,z);
    b.lathe(x,y,z,[[0,.315],[.08,.332],[.231,.194],[1.251,.152],[1.409,.281],[1.537,.231],[1.59,.131]],0x557268,10);
    b.cyl(x,1.014+y,z+.237,.174,.159,.079,metal,12);
    b.box(x,1.375+y,z+.231,.071,.061,.282,metal);
  }
}


function amphitheatre(b,w){
  const y=w.height(328,1082);
  b.in(331.7,y,1076.55,.523,()=>{
    b.box(0,.222,0,12.76,.621,10.878,granite,S.stone);
    for(let i=0;i<45;i++)b.box((i-22)*.278,.577,0,.273,.114,10.167,tint(wood,.9+i%3*.03));
    for(let s of both){
      b.box(s*5.944,3.519,-4.212,.372,7.416,.447,0x676758);
      b.box(s*5.924,3.382,3.264,.287,6.821,.373,0x676758);
      for(let j=0;j<2;j++)b.box(6.245*s,.51-j*.189,3.401+j*.36,2.214,.239,.377,stone);
    }
    b.box(0,3.132,-4.751,11.754,5.977,.241,0x76513a);
    for(let i=-9;i<=9;i++)b.box(i*.614,3.383,-4.511,.129,5.648,.176,0x965b37);
    for(let i=0;i<18;i++){
      const u=(i-8.5)*.823;
      b.beam([u,7.438,-5.192],[u,6.812,4.946],.809,.199,0xcac5b9);
      if(i%3===0)b.box(u,6.396,4.137,.38,.439,.548,slate);
    }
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
  playArea(b,w,365,989,-.573,1.068);
  playArea(b,w,435,1062,.274,.913);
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
    if(i%4===0)classicLamp(b,u,h,v);
    else if(i%4===2)bench(b,u,h,v,near.segment.dir);
    else planted(b,w,u,v,i+96);
  }
}

