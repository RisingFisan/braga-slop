// The southern half of Rua Cidade do Porto runs beside the Minho line.
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {tint} from '../../render/geometry.js';
import {frame,hash,mix,clamp} from '../../core/math.js';
import {building,curtain,slidingDoors,roofServices,railing,streetLight,horizontal,frontage} from '../../scenery/modernkit.js';
import {installBlock,photoWindow,shopBay,apartmentDoor,snow,ivory,brick,concrete,quartz,anthracite,aluminium,dark,rail,sand,apartment,bronze} from '../../scenery/blocks.js';
import {orangeTree,bench,planter,bollard} from '../../scenery/props.js';
const both=[-1,1],wine=0xbc3e35,red=0xda292b,navy=0x143968,teal=0x187577,ochre=0xd6ac7d,
  china=0xdee0e1,limestone=0xd1beb1,pink=0xe0b595,graphite=0x46474a,
  clay=0xb76445,cavity=0x31383e,dove=0xcdc6ba,blue=0x205486,sage=0x859272,lemon=0xe5ca80;

import {circle,statue,hipRoof,finial} from '../../scenery/architecture.js';
import {PAVEMENT,KERB,CARPARK,PRECINCT,STEPS,SQUARE} from '../../world/paving.js';
import {parasol} from '../../scenery/props.js';

function bkTerrace(b,w){
  const x=-1086.436,z=1720.01,y=w.floor(x,z,null);
  const a=-.978;
  const start=b.tex.length;
  b.in(x,y,z,a,()=>{
    b.box(0,.026,1.129,12.76,.18,4.422,0xb6aaa0,S.slabs,3.8);
    for(const k of both){
      const X=k*2.83;
      b.box(X,3.032,1.249,5.51,.173,3.845,0x443832);
      b.box(X,2.944,3.087,5.435,.136,.185,0xf59726);
      for(const s of both){
        b.box(X+s*2.453,1.339,2.973,.099,3.367,.099,0x3f433f);
        const u=X+1.173*s;
        b.box(u,.827,1.172,.906,.098,1.137,0x735033);
        b.box(u,.471,1.172,.191,.668,.184,graphite);
        for(let l of both){
          b.box(u+l*.693,.501,1.172,.42,.127,.876,0xc17f4b);
          b.box(u+l*.723,.302,1.172,.091,.389,.681,graphite);
        }
      }
      railing(b,X,.071,3.167,4.948,.961,graphite);
    }
  });
  const X=-1075.137,Z=1693.9,g=w.height(X,Z);
  b.in(X,g,Z,-1.015,()=>{
    b.cyl(0,5.57,0,.191,.239,11.38,0x44484a,12);
    b.box(0,.177,0,.829,.704,.789,concrete,S.stone,2.18);
    for(let k=0;k<2;k++)b.in(0,0,k?-.151:.151,k*Math.PI,()=>{
      circle(b,0,10.965,.083,1.554,0xf9ead0,36);
      for(let j of both)for(let i=0;i<5;i++){
        b.panel(0,10.971+j*(.879+i*.105),.108,2.468-i*i*.063,.108,0xe68c28);
      }
      words(b,0,11.275,.141,2.653,.597,'BURGER',0xba2416,1,.927);
      words(b,0,10.618,.141,2.343,.669,'KING',0xba2416,1,.921);
      for(let j=0;j<2;j++){
        b.box(0,8.448-j*.951,.116,3.368,.77,.192,0x443331);
        words(b,0,8.454-j*.951,.221,3.004,.429,j?'Drive Thru':'24 horas',snow,0,1.17);
      }
    });
  });
  b.cutaway(start);
  streetLight(b,-1039.42,w.height(-1039.42,1703),1703,.587,9.546);
}

function ramo(b,w,h,d,L,i,X,Z,A){
  if(i!==4)return;
  // The return of the long terracotta-clad strip of shops, with a repeated
  // grid of three large balconies and recessed shop windows on the forecourt.
  for(let k=0;k<4;k++){
    const u=L*(k/4-.5);
    b.box(u+.652,5.166,.212,1.204,10.644,.347,0xc19a80,S.ceramic,2.049);
    if(d>1)continue;
    b.box(u+.662,3.528,.471,1.514,.317,.811,ivory);
  }
  b.box(0,3.741,.249,L+.053,.304,.945,quartz,S.stone,3.424);
  for(let k of both)b.panel(L*.254*k,3.114,.204,8.472,.644,k===1?0x813428:graphite);
}
function sequeira(w){
  installBlock(w,163833839,{floors:3,wall:0xe9dacc,tex:S.limestone,base:3.88,rise:3.204,
    podium:graphite,trim:quartz,rail:'iron',sash:snow,accent:0xb08573,
    faces:{0:'ww',1:'wwb',2:'wccwwwcfww',3:'wwb',4:'pwwbpwwbpwwbpwwb'},
    shop:[4],garage:[2,3],entry:{4:[11,207]},shopSpan:4.373,decorate:ramo,
    shops:{4:[[.218,5.716,'203',graphite,snow,0xba7653],[.415,6.797,'207',0x823222,snow,0xbc6c5a]]}});
  for(const [x,z,height] of [[-1070,1810,3.505],[-1107,1841,2.734]]){
    const h=w.allBuildings.find(h=>!h.id&&Math.abs(h.x-x)<1.17&&Math.abs(h.z-z)<1.28);
    if(h)installBlock(w,h,{floors:1,wall:ivory,trim:quartz,tex:S.stucco,base:height-.273,garage:[1,3,4],blank:[0],roof:0xc2bcb6});
  }
}

function gated(b,w,h,d,L,i,X,Z,A){
  if(i!==0||d>1)return;
  const n=Math.floor(L/1.53);
  b.box(0,3.031,.127,L+.123,.366,.263,0xd4cabb,S.granite,2.27);
  for(let k=0;k<n;k++){
    const x=(k+.5-n*.5)*L/n;
    b.box(x,3.111,.271,.131,.224,.205,0xe6e1d5);
  }
}
function southHouses(w){
  const locate=(x,z)=>w.allBuildings.find(h=>!h.id&&Math.abs(h.x-x)<1.11&&Math.abs(h.z-z)<1.19);
  const r=locate(-1208,2040);
  if(r)installBlock(w,r,{floors:2,wall:0xf1dfcd,podium:limestone,trim:dove,base:3.329,
    rail:'iron',sash:bronze,tex:S.stucco,angle:-.941,pitch:1.923,roof:0xa75a47,
    faces:{0:'wp',1:'wb',2:'wpf',3:'wwpfwwpwwffpwwwpwwfpw',4:'pww',5:'wbwwfb',7:'pwp',9:'wpwwpwpw'},
    entry:{3:5,5:4,9:1},shop:[4,5],garage:[9]});
  for(const [x,z,angle,wall,height] of [
    [-1180,1959,-1.03,ivory,2],[-1188,2003,-.89,snow,1],[-1275,1981,-.14,0xe1b4a1,2],
    [-1246,2097,-1.086,brick,2],[-1264,2112,-1.05,0xe9c69d,2],[-1270,2119,.833,ivory,1],
    [-1285,2144,-.78,limestone,2],[-1562,2201,.024,ivory,2]
  ]){
    const h=locate(x,z);
    if(!h)continue;
    installBlock(w,h,{floors:height,wall,trim:ivory,podium:dove,base:3.03,tex:S.stucco,
      pitch:1.524,angle,roof:x===-1246?0x7d8f8f:0xb6684d,sash:0x735946,entry:{0:1,2:0},faces:{0:'www',1:'fwf'}});
  }
  for(const [id,wall,angle] of [[1102575625,0xfffcf0,-.711],[1102575624,0xe3b676,-.697],[1102575623,0xe7dcbf,-.79],[1102575622,snow,.73]]){
    installBlock(w,id,{floors:2,wall,trim:ivory,tex:S.stucco,podium:limestone,base:3.077,rise:2.954,rail:'iron',balcony:concrete,sash:bronze,
      faces:{0:'wwf',1:'wwbw',2:'www',3:'bw'},entry:{0:1},pitch:1.47,angle,roof:0xb5643d,decorate:gated});
  }
  // The terraces by Maria Amélia Bastos Leite, facing Ferreiros station.
  const walls=[ivory,0xd8bc81,sand,0xd1beb1,snow,limestone,0xdfd5c9];
  for(let j=0;j<8;j++){
    const h=j===7?locate(-1475,2245):w.byId.get(529808481+j);
    if(!h)continue;
    const i=j===0?0:j===4?4:j===7?2:3;
    const opp=j===0||j===4?2:1;
    const roof=j===2||j===3?0xb86546:0x848582;
    installBlock(w,h,{floors:2,base:3.136,wall:walls[j]||china,trim:snow,
      podium:j%2?dove:limestone,tex:j===5?S.ceramic:S.stucco,rail:'iron',sash:j%3===0?bronze:snow,
      faces:{[i]:['wwb','bbp','pwp','pwb','wfw','bwwb','pbf','ww'][j],[opp]:'wfw'},pitch:1.364,angle:-.49,roof,
      entry:{[opp]:[0,j===0?184:null]},garage:[opp],blank:j===0?[3]:j===4?[1,3]:j===6?[0]:j===7?[]:[0,2]});
  }
}

function parishHall(b,w,h,d){
  const g=h.ground,H=h.height;
  building(b,w,h,g,H,0xe7e4dc,{trim:0x92867a,tex:S.stucco,face:(L,i,X,Z,A,inner,lo)=>{
    b.panel(0,(lo+.492)*.5,.034,L,.492-lo,0x9e9488,S.ashlar,L/3.2,(.492-lo)/3.2);
    b.box(0,H-.166,.071,L+.326,.201,.311,0xc3b9ab);
    for(const k of both)b.box(k*(L*.5-.147),H*.489,.046,.342,H*1.04,.174,0xb2a28f,S.stone,1.455);
    if(L<5)return;
    const entrance=i===7||i===10||i===11,front=i===5||entrance;
    const count=Math.max(1,Math.floor(L/3.825));
    for(let j=0;j<count;j++){
      const u=(j+.5-count/2)*(L-.75)/count;
      const y=w.height(X+Math.cos(A)*u,Z+Math.sin(A)*u)-g;
      const door=entrance&&j===0;
      const height=door?2.667:1.275,mid=y+(door?height*.5+.089:1.577);
      const width=door?2.433:1.301;
      b.panel(u,mid,.052,width+.398,height+.382,0x988875,S.stone,.944,1.23);
      b.panel(u,mid,.074,width,height,door?0x6a2c25:0x773229,door?S.door:S.window);
      b.panel(u,5.227,.031,1.762,2.144,0xa59278,S.stone);
      b.panel(u,5.223,.049,1.433,1.896,bronze);
      b.panel(u,5.223,.065,1.339,1.795,0x738281,S.glass);
      if(d<2){
        for(let k=-2;k<=2;k++)b.panel(u,5.237+k*.305,.084,1.336,.036,snow);
        for(let k=-1;k<=1;k++)b.panel(u+k*.338,5.227,.088,.038,1.817,snow);
        b.box(u,4.164,.106,1.859,.091,.19,dove);
      }
      if(door){
        b.box(u,mid,.089,.057,height,.099,0x502e25);
        b.box(u,3.583,.047,1.071,.725,.18,quartz,S.granite,1.35);
      }
    }
    if(i===7&&d<2){
      b.box(1.891,2.41,.148,4.54,.777,.081,0x384759);
      words(b,1.882,2.507,.194,4.15,.232,'JUNTA DE FREGUESIA',snow,1,1.14);
      words(b,1.882,2.227,.194,4.258,.147,'FERREIROS E GONDIZALVES',ivory,1);
    }
    if(front)b.panel(0,3.638,.144,L,.093,0x9c937e);
  }});
  b.in(-1375,g+H,2189,-.782,()=>{
    // Three abutting roof volumes matching the U-shaped footprint: central
    // nave, left aisle wing and the long right wing, meeting at valleys.
    hipRoof(b,-.9,0,-3.15,15.2,19.3,2.256,0xbb6847);
    hipRoof(b,-13.45,0,1.35,9.9,11.9,1.694,0xb65e40);
    hipRoof(b,11.6,0,-1.3,9.8,26.2,2.02,0xc26742);
    if(d<2)for(const k of both){
      for(const x of [-18.198,-5.015])finial(b,x,.131,1.214+5.687*k,.739,quartz);
    }
  });
}


function anjoDaGuarda(b,w){
  const init=b.tex.length;
  const x=-1365.717,z=2210.329;
  const y=w.height(x,z);
  b.in(x,y,z,-.69,()=>{
    b.box(0,.21,0,1.128,.48,1.112,0xa59c88,S.granite,1.808);
    b.box(0,1.131,0,.907,1.762,.918,0xcac0ad,S.granite,1.8);
    b.box(0,2.035,0,.999,.122,1.005,quartz,S.stone,1.45);
    b.box(0,1.387,.473,.497,.151,.033,bronze);
    for(let j=0;j<5;j++)b.panel(0,1.204-j*.079,.469,.611-j*.033,.027,graphite);
    b.in(0,2.089,0,Math.PI,()=>statue(b,0,0,0,1.079,0x446d5b));
  });
  const a=-.641,U=-1374.596,V=2222.662;
  for(let j=-2;j<=2;j++){
    const u=j*2.466;
    const px=U+Math.cos(a)*u,pz=V+Math.sin(a)*u,g=w.height(px,pz);
    b.in(px,g,pz,a,()=>{
      b.box(0,1.514,0,.349,3.346,.483,0x9c533e,S.brick,1.386);
      b.box(0,3.225,0,.407,.088,.528,0x5c423d);
      if(j<2){
        b.box(1.233,3.024,0,2.466,.071,.056,0x4c4943);
        b.box(1.233,2.904,0,2.466,.038,.053,0x4c4943);
      }
    });
  }
  for(const [x,z] of [[-1377.42,2227.81],[-1365.664,2217.824]]){
    const g=w.floor(x,z,null);
    b.cyl(x,g+1.94,z,.043,.074,3.931,graphite,8);
    b.cyl(x,g+3.99,z,.374,.076,.429,snow,12,S.lamp);
    b.cyl(x,g+4.25,z,.291,.421,.121,graphite,12);
  }
  b.cutaway(init);
}

export function portoFerreiros(w,sites){
  sequeira(w);
  southHouses(w);
  installBlock(w,529808467,{floors:2,base:3.471,rise:3.132,parapet:.208,wall:ivory,model:parishHall});
  sites.push({x:-1089,z:1713,r:252,fn:bkTerrace},{x:-1374,z:2219,r:193,fn:anjoDaGuarda});
}

