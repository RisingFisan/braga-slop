import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {clump,stem,leafyCrown,LEAF_PALETTE} from '../scenery/foliage.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';

import {hillPoint} from '../world/sites/hills.js';
// Architectural profiles of the two pilgrimage churches on Braga's eastern ridge.
const grey=0xa7a093,pearl=0xfff9f1,ash=0x938a7e;
function tallWindow(b,x,y,z,w,h,col=stone,top=true){
  b.box(x,y+h/2,z,w+.435,h+.363,.254,col,S.stone);
  b.panel(x,y+h/2,z+.139,w,h,0x928779,S.darkWindow);
  b.box(x,y-.145,z+.07,w+.61,.17,.446,col);
  if(top)pediment(b,x,y+h+.28,z+.08,w+.75,w*.31,.366,col);
}
function stairApron(b,x,y,z,width,count=5){
  for(let i=0;i<count;i++){
    const u=count-1-i;
    b.box(x,y+(i+.5)*.136-.063,z+u*.36,width+u*.44,.19,.72,grey,S.stone);
  }
}
function tower(b,x,z,W,H,col,wall,style,clock=true){
  b.in(x,0,z,0,()=>{
    b.box(0,H/2-1.09,-W/2,W,H+2.18,W,wall,S.stucco,3);
    b.box(0,.1,-W/2,W+.23,1.96,W+.264,col,S.granite);
    for(let i=0;i<4;i++){
      b.in(0,0,-W/2,i*Math.PI/2,()=>{
        let f=W/2;
        for(let s of both){
          pillar(b,s*(f-.389),.8,f+.085,.624,H*.49-.73,col);
          pillar(b,s*(f-.389),H*.49+.11,f+.084,.618,H*.51-.13,col);
        }
        cap(b,0,H*.49,f,W+.37,.625,col);
        if(i!==2){
          if(clock&&i===0){
            circle(b,0,H*.771,f+.077,W*.231,pearl,24,S.clock);
            b.arc(0,H*.771,f+.122,W*.233,.229,.264,col,24,W*.233,0,TAU);
            b.arc(0,H*.771,f+.169,W*.224,.049,.166,gilt,24,W*.224,0,TAU);
          }else{
            tallWindow(b,0,H*.613,f+.02,W*.257,H*.26,col,false);
          }
          if(i===0)stoneDoor(b,0,.159,f+.02,W*.331,3.346,col);
          else tallWindow(b,0,2.38,f+.02,1.028,3.477,col,false);
        }
      });
    }
    belfry(b,0,H,-W/2,W-.17,col,style);
  });
}

function bomJesus(b,w){
  const x=3983.8,z=-523.1,y=w.height(x,z);
  b.in(x,y,z,1.422,()=>{
    b.box(0,5.62,-16.13,23.84,16.56,31.72,pearl,S.stucco,4);
    b.box(0,12.41,-18.512,12.4,9.237,34.41,pearl,S.stucco,4);
    b.box(0,6.53,-42.42,14.31,18.42,24.88,pearl,S.stucco);
    hipRoof(b,0,15.8,-42.4,14.77,25.25,4.031,0xc45d37);
    hipRoof(b,0,17.076,-18.53,13,35.6,3.52,0xc35b3a);
    b.box(0,6.84,-30.095,34.7,17.21,9.24,pearl,S.stucco);
    hipRoof(b,0,15.534,-30.095,35.39,9.98,3.32,0xd66e47);
    b.cyl(0,17.974,-30,6.74,6.74,3.917,light,16,S.granite);
    b.cyl(0,20.073,-30,7.179,7.065,.36,grey,16);
    dome(b,0,20.2,-30,6.9,5.28,0x9b6551);
    b.cyl(0,25.85,-30,1,1.327,1.25,stone,8);
    cross(b,0,26.42,-30,1.92);
    for(let s of both){
      hipRoof(b,s*9.15,13.982,-15.88,6.3,20.2,1.83);
      b.in(s*11.957,0,-16.253,-s*Math.PI/2,()=>{
        for(let i=-1;i<=1;i++){
          tallWindow(b,i*5.963,7.18,.117,2.14,3.87,grey);
          pillar(b,i*5.963+2.854,-.6,.01,.58,14.61,grey);
        }
        stoneDoor(b,0,.039,.127,2.2,4.05,grey);
        cap(b,0,13.866,.07,21.03,.984,grey);
      });
      b.in(s*17.442,0,-30.095,-s*Math.PI/2,()=>{
        windowArch(b,0,6.94,0,2.7,5.342,grey,.349);
        pediment(b,0,15.189,-.54,10.05,3,1.78,stone,true);
        for(let j of both)pillar(b,j*4.227,-.95,.15,.747,16.248,grey);
        stoneDoor(b,0,.047,.05,2.374,4.61,grey,true);
      });
      tower(b,s*9.336,.477,5.386,17.408,grey,white,'bom');
    }
    // Neoclassical portico and triangular pediment.
    b.box(0,7.63,-.44,13.744,17.36,1.557,white,S.stucco);
    b.box(0,.55,.41,13.9,1.344,.698,grey,S.granite);
    stairApron(b,0,0,1.409,13.923,5);
    for(let i of [-5.906,-2.16,2.16,5.906]){
      b.box(i,1.359,.819,1.082,1.866,1.03,ash,S.granite);
      pillar(b,i,2.219,1.01,.833,12.84,grey,true);
    }
    for(let i of [-4.02,0,4.02]){
      let h=i?4.252:5.552;
      stoneDoor(b,i,.746,.411,i?2.002:2.706,h,grey);
      pediment(b,i,h+1.246,.661,i?2.906:3.595,.94,.592,grey);
      if(i){
        windowArch(b,i,7.166,.379,1.713,3.478,grey,.199,false);
        statue(b,i,7.353,.743,1.728,light);
      }else tallWindow(b,0,8.118,.422,2.759,4.439,grey);
      b.box(i,13.49,.442,2.685,.641,.162,stone);
      b.panel(i,13.49,.532,2.51,.449,0x645e52);
    }
    cap(b,0,15.15,.751,13.708,2.006,ash);
    b.box(0,15.937,.643,13.839,1.092,2.41,stone,S.granite);
    for(let i=-9;i<=9;i++)b.box(i*.719,15.91,1.871,.305,.746,.116,grey);
    pediment(b,0,16.549,.679,14.099,3.796,2.605,grey,true);
    cross(b,0,20.431,1.399,2.335);
    for(let i of both){
      statue(b,i*6.395,17.252,1.496,1.352,light);
      for(let j=0;j<3;j++){
        const X=i*(9.63+j*.512),Z=10.4+j*10.375;
        b.box(X,.677,Z,1.305,1.834,1.217,grey,S.granite);
        cap(b,X,1.617,Z,1.666,1.517,grey);
        statue(b,X,1.909,Z,1.516,light);
      }
      classicLamp(b,i*5.52,0,13.706);
      classicLamp(b,i*6.771,0,30.183);
      for(let j=0;j<3;j++)bench(b,i*8.112,0,17.524+j*6.835,i*Math.PI/2);
    }
  });
}
function sameiro(b,w){
  const x=4601.4,z=905.3,y=w.height(x,z);
  b.in(x,y,z,1.744,()=>{
    // Octagonal crossing, drum with paired pilasters and white ribbed dome.
    const C=-32.7;
    b.cyl(0,7.47,C,20.239,20.239,20.56,pearl,8,S.stucco,Math.PI/8);
    b.cyl(0,17.924,C,20.793,20.608,.73,dark,8,S.granite,Math.PI/8);
    b.cyl(0,18.425,C,20.972,20.773,.245,light,8,0,Math.PI/8);
    for(let i=0;i<8;i++){
      b.in(0,0,C,i*TAU/8,()=>{
        b.in(0,0,18.777,0,()=>{
          for(let s of both){
            pillar(b,s*7.34,-.303,-.08,.738,18.083,grey);
            tallWindow(b,s*5.787,5.36,.018,1.256,5.67,ash,false);
            windowArch(b,s*2.35,12.346,.022,1.58,3.69,ash,.234);
          }
          tallWindow(b,0,6.432,.027,2.55,3.74,grey);
          if(i===4){
            stoneDoor(b,0,.607,.021,2.617,4.34,grey);
            balusters(b,0,6.13,.862,4.912,.94,grey);
            b.box(0,6.014,.482,5.507,.29,1.485,ash);
            stairApron(b,0,-.1,.589,4.492,5);
          }
          balusters(b,0,18.628,-.14,15.667,1.045,grey,.697);
          finial(b,7.73,19.584,-.117,1.236);
        });
      });
    }
    b.cyl(0,20.041,C,12.82,12.945,5.55,0xf7ece1,24,S.stucco);
    for(let i=0;i<16;i++){
      b.in(0,0,C,i*TAU/16,()=>{
        pillar(b,0,18.375,12.821,.841,4.671,ash);
        windowArch(b,2.352,19.067,12.692,1.532,3.38,stone,.258,false);
      });
    }
    for(let i=0;i<3;i++)b.cyl(0,22.932+i*.311,C,13.429+i*.283,13.284+i*.283,.337,i===1?dark:light,32);
    dome(b,0,23.638,C,13.246,13.966,pearl,32,8);
    for(let i=0;i<8;i++){
      b.in(0,0,C,(i+.5)*TAU/8,()=>{
        b.ell(0,31.3,11.077,1.055,1.123,.54,stone,10,5);
        b.ell(0,31.332,11.409,.69,.677,.392,0x383b38,10,5);
      });
    }
    b.lathe(0,37.42,C,[[0,2.87],[.43,2.646],[.678,2.337],[.901,2.295]],ash,16);
    for(let i=0;i<8;i++){
      let a=i*TAU/8;
      b.cyl(Math.sin(a)*1.954,39.414,C+Math.cos(a)*1.954,.195,.221,2.432,grey,8);
    }
    b.cyl(0,40.715,C,2.594,2.509,.364,ash,16);
    dome(b,0,40.902,C,2.392,2.702,slate,16,6);
    orb(b,0,43.32,C,.828,dark);
    cross(b,0,44.043,C,2.932);
    b.box(0,6.691,-9.407,19.534,18.616,18.878,pearl,S.stucco);
    hipRoof(b,0,16.028,-9.416,19.775,18.99,2.974);
    for(let s of both){
      tower(b,s*7.652,.303,4.434,16.762,ash,stone,'lantern',false);
      b.in(s*9.79,0,-9.179,-s*Math.PI/2,()=>{
        for(let j of both){
          tallWindow(b,j*2.79,5.93,.085,1.771,4.31,ash);
          pillar(b,j*5.426,-.07,0,.71,16.073,ash);
        }
        stoneDoor(b,0,.193,.258,1.581,3.82,ash);
        cap(b,0,15.914,0,14.09,.889,ash);
      });
    }
    b.box(0,8.317,-.441,10.889,18.156,1.936,pearl,S.stucco);
    for(let s of both){
      pillar(b,s*4.821,.693,.512,.886,16.862,ash);
      pillar(b,s*2.298,.768,.622,.377,12.573,grey);
    }
    stoneDoor(b,0,.839,.582,2.888,5.359,ash);
    cap(b,0,6.854,.716,5.572,1.013,grey);
    windowArch(b,0,7.245,.644,2.881,5.236,ash,.472);
    pediment(b,0,13.213,.667,5.449,1.521,.783,grey);
    pediment(b,0,17.401,.062,11.524,3.456,2.098,ash);
    cross(b,0,20.72,.123,2.526);
    stairApron(b,0,0,.718,11.395,6);
    for(let s of both){
      for(let i=0;i<3;i++)classicLamp(b,s*12.911,0,6.63+i*13.837);
      let X=s*7.293,Z=14.615;
      b.cyl(X,.078,Z,3.391,3.513,.211,stone,28);
      b.cyl(X,.223,Z,3.148,3.174,.122,pearl,28);
      b.lathe(X,.329,Z,[[0,1.294],[.336,1.231],[.877,.871],[1.144,1.038],[1.469,.894]],light,11);
      statue(b,X,1.764,Z,2.207,pearl);
      for(let j=0;j<20;j++){
        let a=j*TAU/20,t=a+TAU/20;
        const u=X+3.038*Math.cos(a),v=Z+3.038*Math.sin(a);
        b.cyl(u,.602,v,.036,.036,.773,iron,5);
        b.beam([u,1,v],[X+3.038*Math.cos(t),1,Z+3.038*Math.sin(t)],.051,.051,iron);
      }
    }
  });
}


const stepStone=0xa79d91,railStone=0x9d958c;
function sensesFountain(b,j,z,y) {
  b.in(0,y,z,0,()=>{
    b.box(0,2.351,0,3.456,4.89,.365,pearl,S.stucco);
    cap(b,0,4.743,0,3.584,.576,railStone);
    for(let s of both){
      pillar(b,s*1.638,0,.131,.218,4.795,railStone);
      orb(b,s*1.638,4.91,.132,.481,railStone);
      for(let f of [-1,1]){
        b.arc(s*(.712+f*.02),1.346+.595*f,.214,.328,.169,.413,stepStone,12,.391,0,TAU);
      }
    }
    b.poly([[-1.126,.113],[-.784,1.303],[-.801,2.203],[-1.18,2.832],[-.633,3.593],[0,4.514],[.633,3.593],[1.18,2.832],[.801,2.203],[.784,1.303],[1.126,.113]],.227,.553,grey,S.stone);
    windowArch(b,0,.193,.529,1.085,1.922,stone,.182,false);
    b.ell(0,1.772,.621,.244,.25,.183,light,9,6);
    b.cyl(0,.309,.765,.871,.752,.466,ash,10,0,.314,.565);
    b.cyl(0,.563,.765,.915,.901,.072,grey,10,0,.314,.59);
    b.cyl(0,.605,.765,.729,.785,.04,0x68b7c8,12,0,.262,.527);
    b.beam([0,1.682,.836],[0,.622,1.029],.042,.048,0xc0e5e3);
    if(j===0)herald(b,0,3.209,.562,1.43);
    else{
      b.arc(0,3.042,.53,.51,.144,.139,light,14,.741,0,TAU);
      statue(b,0,2.417,.704,.742,light);
    }
    orb(b,0,4.283,.457,.547,grey);
  });
}
function escadaria(b,w){
  const r=rng(141),y=179.075;
  b.in(3858,y,-504,1.4222,()=>{
    b.box(0,-.179,3.361,19.337,.333,6.859,light,S.calçada,2.49);
    b.box(0,20.894,-42,19.02,.246,14.735,white,S.calçada,2.72);
    b.box(0,33.372,-70.21,19.55,.47,.698,grey,S.stone);
    for(let half=0;half<16;half++){
      let k=half<10?half:half+4,front=-k*3.5,H=half*2.1,back=front-3.5;
      const inward=k%2===1,inner=H+(inward?2.1:0),outer=H+(inward?0:2.1);
      const n=15;
      b.box(0,inner-1.383,front-1.751,3.205,2.77,3.561,stepStone,S.graniteFloor,2.3);
      if(inward)sensesFountain(b,half>>1,front+.157,H-2.1);
      for(let s of both){
        b.box(s*8.944,outer-1.387,front-1.75,1.311,2.78,3.551,stepStone,S.graniteFloor);
        b.box(s*9.462,outer-.764,front-1.757,.404,3.46,3.532,pearl,S.stucco);
        b.box(s*9.464,outer+1.049,front-1.757,.498,.142,3.695,railStone);
        for(let i=0;i<n;i++){
          let x0=1.6+i*6.7/n,x1=x0+6.7/n,v=H+2.10*(inward?n-i:i+1)/n;
          // Individual stone treads, with a lightly projecting polished nose.
          b.box(s*(x0+x1)*.5,v-.89,front-1.752,(x1-x0)+.004,1.78,3.535,tint(stepStone,.945+r()*.092),S.stone,1.04);
          b.box(s*(x0+x1)*.5,v-.054,front-1.75,(x1-x0)+.044,.125,3.598,light,S.graniteFloor);
        }
        const start=s*1.6,end=s*8.3;
        const t=inward?inner+.787:inner+.89,v=outer+.89;
        if(half!==0&&half!==10){
          b.poly([[start,H-2.202],[end,H-2.202],[end,v],[start,t]],front,.31,pearl,S.stucco);
          b.beam([start,t+.039,front],[end,v+.039,front],.151,.426,railStone);
          for(let xn of [start,end]){
            const top=(xn===start?t:v);
            b.box(xn,(H-2.129+top)*.5,front+.029,.286,top-H+2.129,.439,railStone);
            b.box(xn,top+.018,front,.425,.19,.503,grey);
            if(xn===start&&inward)continue;
            if(xn===end&&inward){
              b.box(xn,top+.359,front,.699,.697,.671,grey,S.stone);
              cap(b,xn,top+.681,front,.778,.733,grey);
              statue(b,xn,top+.992,front,1.117,light);
            }else if(xn===end)finial(b,xn,top+.178,front,.619,grey);
            else orb(b,xn,top+.166,front,.575,grey);
          }
        }
        if(!inward){
          // Solid white wings frame the outer landings.
          b.box(s*9.152,H+.465,front-.124,1.906,5.264,.409,pearl,S.stucco);
          b.box(s*9.152,H+3.066,front-.122,2.041,.149,.494,railStone);
          b.box(s*9.93,H+.482,front-.119,.255,5.312,.563,railStone);
        }
      }
    }
    for(let s of both){
      for(let i=0;i<20;i++){
        let z=-(i+.55)*3.49,H=clamp(-z,0,35)*.6+clamp(-z-49,0,21)*.6;
        clump(b,s*11.41,H+1.24,z,2.0,1.65,2.0,i%4===0?LEAF_PALETTE.sanctuary[0]:LEAF_PALETTE.sanctuary[1],i*17+(s>0?1:3),6,4);
        if(i%2===0)clump(b,s*11.314,H+2.65,z,1.45,1.45,1.45,LEAF_PALETTE.sanctuary[2],i*23+(s>0?7:11),6,4);
        for(let k=0;k<8;k++){
          b.ell(s*(9.856+r()*.44),H+1.122+r()*.891,z+r()*1.739-.77,.175,.149,.136,choose(r,[0x8992eb,0xb0c3ff,0xd193d4,0xfffcfa]),5,3);
        }
      }
      for(let i=0;i<27;i++){
        let u=s*(14+r()*7.8),z=-r()*79,H=w.height(...hillPoint(u,-z))-179;
        let size=3.128+r()*3.117;
        const col=choose(r,[0x427342,0x557c34,0x748e36,0x267052]);
        const seed=i*97+(s>0?500:0),cy=H+2.2+size*.65;
        stem(b,[u,H-.2,z],[u,H+1.89+size*.32,z],.26,.11,0x67513a,6);
        leafyCrown(b,u,cy,z,size*.46,size*.52,size*.46,col,seed);
        clump(b,u-s*size*.24,cy-.18*size,z+size*.22,size*.42,size*.40,size*.42,tint(col,.92),seed+11,7,5);
        clump(b,u+s*size*.22,cy-.14*size,z-size*.22,size*.40,size*.44,size*.40,tint(col,1.08),seed+23,7,5);
      }
      for(let v of [35.685,46.992]){
        classicLamp(b,s*6.775,21,v*-1);
        planter(b,s*5.312,21,-v,47,.963);
      }
      b.box(s*8.922,20.781,-42,.6,2.139,14.455,pearl,S.stucco);
      b.box(s*8.923,21.892,-42,.676,.175,14.523,grey);
      classicLamp(b,s*8.024,0,4.693);
      b.in(s*5.93,33.56,-70.28,0,()=>{
        b.box(0,0,0,8.314,1.644,.36,pearl,S.stucco);
        cap(b,0,.847,0,8.445,.483,grey);
        for(let i of both)orb(b,i*3.883,1.047,0,.671,grey);
      });
    }
  });
}

export function registerSanctuaries(w,site,remove,dress){
  remove(146373021,146227475);
  site(4004,-530,1120,bomJesus);
  site(3890,-507,569,escadaria);
  site(4619,910,1530,sameiro);
}

