import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {TAU,choose,rng,frame,mix} from '../core/math.js';
import {plaque,both,label,iron,white,stone} from '../scenery/architecture.js';
import {orangeTree,planter,bollard,bench} from '../scenery/props.js';
import {building,frontage,horizontal,curtain,curvedCanopy,roofServices,slidingDoors,letters,railing,streetLight,glass,metal,black,concrete} from '../scenery/modernkit.js';

const steel=0x594e4d,champagne=0xc6a77a,lit=0xffdca1;
const puzzle=[0xc0ad9c,0x829e8c,0xaab777,0x726885,0xcac1b2,0xa198b7,0xa3aec1,0x737d87,0xdec991,0x6a5967,0xa7beb8,0x503f55];

function mosaic(b,w,base,top,rand){
  const n=Math.max(1,Math.round(w/1.94)),width=w/n;
  for(let i=0;i<n;i++){
    const u=(i+.5)*width-w*.5;
    let h=base;
    while(h<top-.01){
      const size=Math.min(top-h,2.1+rand()*5.13);
      const color=choose(rand,puzzle);
      b.panel(u,h+size*.5,.047+rand()*.026,width-.023,size-.022,color);
      h+=size;
    }
  }
}

function nova(b,w){
  const signBlue=0x22b4f1;
  const rand=rng(73172),y=w.height(-434.1,-3225.7),high=20.12;
  // The mall and the south-west anchor occupy separate curved footprints.
  building(b,w,827832125,y,high,steel,{roof:0x938f86,trim:0x3f3b3e,face:(width,i,x,z,a,inner,low)=>{
    if(i===0)return;
    const h=w.height(x,z)-y;
    if(i<=4||i>=23&&i<42){
      mosaic(b,width,Math.max(h+2,low),high-.21,rand);
      b.box(0,high-.15,.063,width+.12,.31,.429,black);
      b.panel(0,h+1,.03,width,2.374,0x353942,S.glass);
    }else{
      const n=Math.ceil(width/.69);
      for(let j=0;j<n;j++){
        const u=(j+.5)*width/n-width*.5;
        b.panel(u,(high+low)*.5,.024,width/n-.033,high-low-.13,tint(steel,.94+rand()*.117));
      }
      if(i<10){
        curtain(b,0,-1.34,.081,width,16.73,Math.ceil(width/1.57),5,black,0x896449);
        for(let H of [4.21,8.74,13.43])b.box(0,H,.253,width+.166,.48,.532,0x766153);
      }
    }
    if(i>10&&i<18){
      b.box(0,high-.375,.343,width+.16,.629,.861,0x474549);
      for(let j=-1;j<2;j++)b.box(j*width*.34,high-.628,.804,.481,.163,.25,lit,S.lamp);
    }
    if(i%3===0&&width>5&&i>=23&&i<=45){
      b.box(0,h+.84,.081,2.89,3.8,.222,black);
      b.panel(0,h+1.23,.211,2.48,2.414,0x929895,S.door);
    }
  }});
  building(b,w,827832124,y,14.61,0x555052,{roof:0x848786,trim:0x333949,face:(width,i,x,z,a,inner,low)=>{
    if(i===27)return;
    const h=w.height(x,z)-y;
    if(i>=16){
      mosaic(b,width,3.022,14.46,rand);
      curtain(b,0,low,.115,width,3.09-low,Math.ceil(width/1.72),2,black,0x776b59);
      b.box(0,3.211,.638,width+.59,.369,1.36,0x655a54);
      for(let j=-1;j<=1;j++){
        const t=j*width/3;
        b.box(t,.193,.34,.31,6.12,.731,0xe2ddd5);
        b.box(t,2.944,1.058,1.284,.092,.13,lit,S.lamp);
      }
    }else{
      b.panel(0,(h+14.48)*.5,.069,width,14.48-h,0x174c97);
      b.panel(0,h+1.63,.081,width+.025,2.966,0x253448);
      for(let k=0;k<Math.floor(width/3.5);k++)b.box(-width/2+1.754+3.46*k,h+1.23,.21,.426,4.24,.531,concrete);
      if(i===1||i===11){
        letters(b,0,h+6.01,.176,Math.min(width,17.94),4.13,52,0xffd322);
      }
    }
  }});
  building(b,w,827832126,y,7.521,0xb6aea1,{roof:0x817973});
  building(b,w,827832129,y,12.12,0xc6bca9);
  // Upper skylight and a thin folded cap above the concourse.
  const crown=w.byId.get(827832127).rings;
  horizontal(b,crown,y+high+.861,0x706963,S.stone,5);
  frontage(b,crown,y,(d,i)=>{
    b.box(0,high+.452,0,d+.165,.827,.248,0x655e5b);
    if(i>44)b.box(0,high+.82,.087,d+.153,.13,.224,0x847970);
  });
  b.cyl(-411.81,y+high+.909,-3165.69,13.186,14.3,1.786,black,28,S.glass);
  b.ell(-411.81,y+high+1.179,-3165.69,13.28,3.19,13.32,0x628596,30,8);
  roofServices(b,-367,y+high+.896,-3257,.87,6);
  roofServices(b,-328,y+high+.896,-3252,.87,6);
  roofServices(b,-534,y+14.67,-3124,1.14,4);
  const a=2.573,X=-434.1,Z=-3225.7;
  b.in(X,y,Z,a,()=>{
    b.in(-59.83,0,22.603,-.16,()=>{
      letters(b,2.364,12.58,.22,22.89,4.83,51,signBlue);
      for(let j=-1;j<=1;j++){
        const x=-12.364+j*1.272;
        const h=j?4.169:6.946;
        b.box(x,9.332+h*.5,.337,.578,h,.478,signBlue,S.lamp);
        b.beam([x,9.332+h,.337],[x+(j||1)*1.018,10.328+h,.337],.58,.478,signBlue,S.lamp);
      }
    });
    b.in(-30.1,0,12.15,-.434,()=>{
      letters(b,0,13.66,.301,22.46,3.31,53,0xff3448);
      for(let i=-4;i<=4;i++){
        b.box(i*2.236,10.471,.322,1.981,1.924,.33,i%2?0xf9eed5:0xb62138);
        for(let k=0;k<3;k++)b.box(i*2.236,10+k*.331,.498,1.45-k*.111,.133,.05,i%2?0x713234:white);
      }
    });
    b.in(91.658,0,12.572,-.026,()=>{
      b.box(0,10.057,0,25.342,6.807,.629,0x154988);
      letters(b,0,10.044,.349,19.442,5.673,52,0xffd42b);
    });
    // The entrance sits in the concave space between both wings.
    curvedCanopy(b,4.264,20.98,-4.24,29.52,18.091,1.36,0x4d4647);
    curvedCanopy(b,4.48,6.73,-3.84,20.35,12.427,.37,0xb89c75);
    for(let i=0;i<16;i++){
      const m=Math.PI*i/16,n=Math.PI*(i+1)/16;
      const p=t=>[4.17+16.9*Math.cos(t),-6.327+9.084*Math.sin(t)];
      const [x,z]=p(m),[u,v]=p(n);
      const angle=Math.atan2(z-v,x-u),d=Math.hypot(u-x,v-z);
      b.in((x+u)*.5,0,(z+v)*.5,angle,()=>{
        curtain(b,0,6.901,0,d+.058,13.746,2,4,0x453e39,i%3?0x745741:0x795b43);
        b.box(0,13.734,.029,.126,14.26,.162,champagne);
        b.box(0,7.132,.081,d+.149,.337,.289,0x887567);
      });
    }
    for(let i=-5;i<=5;i++){
      b.beam([4.3+i*2.471,6.41,-12],[4.3+i*2.471,6.695,5.432],.23,.181,0xa68f6b);
      b.box(4.3+i*2.471,6.441,3.678,.14,.118,2.091,lit,S.lamp);
    }
    for(let i of both){
      b.cyl(4.41+i*10.34,2.682,2.788,.228,.319,8.09,0x9c988e,10);
      planter(b,4.45+i*9.462,0,6.15,765+i,1.021);
      b.box(4.84+i*5.36,.196,3.61,.261,.459,8.817,champagne);
      railing(b,4.446+i*10.17,6.963,.71,5.3,.96,black);
    }
    slidingDoors(b,7.23,0,-20.71,5.14,3.61,champagne);
    b.box(7.23,4.314,-20.71,8.258,.87,.564,black);
    letters(b,7.23,4.293,-20.384,6,.86,84);
    {
      // NOVA ARCADA letters follow the curved glass wall instead of floating in front of it.
      const cx=4.17,cz=-6.327,rx=16.9,rz=9.084,width=10.19,height=1.393,left=4.87-width*.5,n=12;
      const p=t=>[cx+rx*Math.cos(t),cz+rz*Math.sin(t)];
      for(let i=0;i<n;i++){
        const f0=i/n,f1=(i+1)/n,x0=left+width*f0,x1=left+width*f1;
        const L=p(Math.acos((x0-cx)/rx)),R=p(Math.acos((x1-cx)/rx));
        const dx=R[0]-L[0],dz=R[1]-L[1],len=Math.hypot(dx,dz);
        b.in((L[0]+R[0])*.5,8.739,(L[1]+R[1])*.5,Math.atan2(dz,dx),()=>{
          b.panel(0,0,.04,len,height,lit,S.words,.987*(f1-f0),.121,.006+.987*f0,.502);
        });
      }
    }
  });
  const point=frame(X,Z,a);
  for(let u of [-6.9,6.9]){
    for(let v of [10.1,12.271,14.44,25.98,44.82,63.58]){
      const [x,z]=point(u,v);
      b.in(x,w.height(x,z),z,a,()=>{
        if(v>17){
          b.box(0,-.076,0,.574,.72,.74,0x9a8b7b,S.stone);
          b.box(0,.582,0,.157,.752,.264,0xffdf9a,S.lamp);
        }else bollard(b,0,0,0);
      });
    }
  }
  for(let u of [-45,12,56,107,146])for(let v of [25.56,44.59,64.237]){
    const [x,z]=point(u,v);
    if(w.blocked(x,z,.64)||w.nearestRoad(x,z,{maxKind:5,limit:2.9}))continue;
    streetLight(b,x,w.height(x,z),z,a,7.29);
  }
  for(let u of [-22.68,25.6,51,77,115,146]){
    const [x,z]=point(u,u>30?16.1:12.423);
    if(w.blocked(x,z,.81))continue;
    planter(b,x,w.height(x,z),z,817+u,1.024);
  }
}

export function registerShopping(w,site,remove){
  remove(827832125,827832124,827832126,827832127,827832129,1330426024);
  site(-423,-3194,548,nova);
  remove(1415223190);
  site(1614,-866,522,bragaParque);
}


function parqueSign(b,x,y,z,scale){
  // Separate faces and returns give the two lines relief against the recess.
  for(let i=0;i<2;i++)for(let d=0;d<4;d++){
    const c=i?0xfa4651:0xffbd21;
    letters(b,x+scale*(i*.613+.013*d),y+scale*(.95-i*1.905+d*.015),z+d*.081,
      scale*(i?9.47:8.247),scale*2.559,96+i,d===3?c:tint(c,.49+d*.101));
  }
}
function bragaParque(b,w){
  const pale=0xe7ded4,shadow=0x26262b,frame=0x494447;
  const y=w.height(1518.76,-803.7),high=19.32;
  // Limestone panels follow the surveyed footprint, including its stepped
  // loading bays and setbacks at the eastern and northern ends.
  building(b,w,1415223190,y,high,pale,{roof:0xbab9b2,tex:S.marble,trim:0x9c948b,wall:false,face:(width,i,x,z,a,inner,bottom)=>{
    if(i===0)return;
    const floor=w.height(x,z)-y;
    b.panel(0,(high+bottom)*.5,0,width+.042,high-bottom,pale,S.ashlar,width/6.78,(high-bottom)/5.18);
    b.box(0,high-1.11,.079,width+.091,.32,.322,0xccc6bd);
    if(width>12){
      const windows=i>23||i===7||i===9||i===11;
      if(windows)for(let f=floor+5;f<high-2.7;f+=3.7){
        b.panel(0,f,.057,width-.92,1.56,0x272d32);
        b.box(0,f-.822,.07,width-.89,.212,.31,0xb7b2aa);
        for(let j=0;j<Math.ceil((width-1.8)/6.43);j++)b.box(-width*.5+1.314+j*6.43,f,.132,.344,1.771,.281,0xaca8a2);
      }
      if(i===9||i===22){
        b.box(0,floor+3.983,.24,15.389,9.689,.522,pale,S.stone,6.54);
        curtain(b,0,floor-.98,.695,14.861,6.16,9,3,shadow,0x6d6458);
        slidingDoors(b,0,floor,.851,6.735,3.456,frame);
        b.box(0,floor+5.046,1.62,16.934,.304,3.4,0x827974);
        parqueSign(b,0,floor+7.13,.862,.645);
      }
      if(i>23&&width>22||i===2){
        b.panel(0,floor+2.348,.14,9.765,4.963,0x242a2c);
        b.box(0,floor+4.712,.237,10.837,.48,1.353,concrete);
        for(let k of both){
          b.box(4.945*k,floor+2.292,.235,.367,4.818,.418,metal);
          for(let j=0;j<5;j++)b.box(4.945*k,floor+.26+j*.53,.472,.346,.225,.089,j%2?0x232523:0xf2bc36);
        }
        letters(b,0,floor+5.831,.153,9.461,1.076,80,0x3c545d);
      }
    }
  }});
  b.in(1518.76,y,-803.7,1.48624,()=>{
    const facing=(u,v,base,top)=>{
      const d=v-u;
      b.panel((u+v)/2,(base+top)/2,.033,d+.013,top-base,pale,S.marble,d/5.46,(top-base)/5.46);
      for(let j=base+.01;j<top;j+=1.36)b.panel((u+v)*.5,j,.046,d,.038,0xbdb7b2);
      const n=Math.ceil(d/2.5);
      for(let j=0;j<=n;j++)b.panel(u+d*j/n,(top+base)*.5,.048,.028,top-base,0xbeb9b1);
    };
    facing(-71.819,-11.7,-8.16,high);
    facing(11.7,81.038,-8.16,high);
    facing(-11.72,11.72,10.88,high);
    for(let i=-1;i<=1;i++)b.box(0,high-.17-i*.28,.134,152.92,.17,.496,pale);
    for(let side of both){
      const x=side*11.731;
      b.box(x,4.631,-2.712,.159,12.479,5.63,shadow);
      b.box(x,5.411,.064,.11,10.974,.173,0x352f32);
      for(let j=0;j<3;j++)b.box(x-side*.13,3.23,-.76-j*1.867,.041,.976,.25,0xffedb6,S.lamp);
      if(side===-1){
        b.panel(-43.26,12.734,.119,46.122,3.339,0x28272a);
        b.box(-43.26,11.092,.217,46.341,.179,.519,concrete);
        for(let j=0;j<28;j++)b.box(-65.401+j*1.623,12.697,.147,.147,3.32,.196,frame);
      }else{
        b.panel(48.28,7.99,.11,58.4,6.657,0x747777);
        for(let j=0;j<17;j++)b.box(48.36,5.021+j*.383,.248,58.418,.194,.55,0xd4d3cc);
      }
      b.box(side*10.135,.632,-1.16,.71,1.39,.326,iron);
      b.box(side*10.135,1.027,-.96,.622,.319,.12,0x61676d);
    }
    b.box(0,7.521,-2.761,23.635,6.725,5.674,shadow);
    b.box(0,10.864,.214,23.914,.114,.421,0x353639);
    for(let i=0;i<8;i++)b.cyl(-10.241+i*2.925,4.127,-.731,.064,.107,.079,lit,8,S.lamp);
    curtain(b,0,-.941,-5.641,23.48,5.23,16,2,black,0x806344);
    for(let k of both){
      slidingDoors(b,k*3.85,.031,-5.483,5.973,3.319,0x46494c);
      b.box(k*3.85,3.676,-5.301,5.987,.614,.123,k>0?0x2669a6:0xab3e38);
      letters(b,k*3.85,3.677,-5.209,3.318,.463,k>0?84:85);
    }
    parqueSign(b,-6.727,8.059,.28,1.029);
    // Bridge landing with the service doors facing the covered walkway.
    b.box(-40.96,5.731,.231,11.36,9.476,.68,0x36393b);
    curtain(b,-40.93,2.351,.716,10.738,6.581,8,2,frame);
    b.box(-40.46,9.248,.917,12.33,.337,2.478,concrete);
    for(let i=-1;i<=1;i++)b.box(-40.391+i*2.34,8.973,1.163,1.872,.129,.367,lit,S.lamp);
    for(let u of [-16.24,15.53]){
      planter(b,u,.07,3.66,407+u,1.381);
      orangeTree(b,u,.2,3.66,766+u,.958);
      bench(b,u+Math.sign(u)*2.823,.04,3.392,0);
    }
    for(let u of [-9,-7.16,7.16,9])bollard(b,u,.012,4.86);
  });
  for(let i=0;i<5;i++)roofServices(b,1554+i*21,y+high,-868,-.082,4);
  for(let i=0;i<3;i++){
    b.box(1583.86,y+high+.646,-799-i*10,74.62,1.32,7.29,0x506671,S.glass);
    for(let k=0;k<23;k++)b.box(1547.437+k*3.33,y+high+1.327,-799-i*10,.224,.183,7.456,metal);
  }
}

