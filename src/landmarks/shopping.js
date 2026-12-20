import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {both,white} from '../scenery/architecture.js';
import {orangeTree,planter,bollard,bench} from '../scenery/props.js';
import {horizontal,curtain,roofServices,letters,metal,black,concrete} from '../scenery/modernkit.js';
import {words,italic} from '../render/lettering.js';
import {X,Z,A,base,rise,xy,local,perimeter,id,pylon} from '../world/sites/bragaParque.js';
import {parqueParking,parqueInterior,parqueShops,parqueCinema} from './bragaInterior.js';
import {registerNova} from './nova.js';

const lit=0xffdca1;

export function registerShopping(w,site,remove){
  registerNova(w,site,remove);
  remove(id);
  site(1614,-866,522,bragaParque);
  site(...xy(78,-58),292,parqueInterior,true);
  site(...xy(126,-5),235,parqueParking,true);
  site(...xy(180,-92),96,parqueCinema,true);
  for(const l of [0,1])for(const north of [true,false])
    site(...xy(75,north?-136:1),239,b=>parqueShops(b,l,north),true);
}


function parqueSign(b,x,y,z,scale){
  // Separate faces and returns give the two lines relief against the recess.
  for(let i=0;i<2;i++)for(let d=0;d<4;d++){
    const c=i?0xfa4651:0xffbd21;
    letters(b,x+scale*(i*.613+.013*d),y+scale*(.95-i*1.905+d*.015),z+d*.081,
      scale*(i?9.47:8.247),scale*2.559,96+i,d===3?c:tint(c,.49+d*.101));
  }
}
const pale=0xfff8ea,shadow=0x232329;
function arches(b,x,y,z,r){
  for(const k of both)for(let i=0;i<12;i++){
    const p=j=>[x+k*r*(.5+.49*Math.cos(Math.PI*j/12)),y+r*(1.55*Math.sin(Math.PI*j/12)-.76),z];
    b.beam(p(i),p(i+1),.18*r,.17*r,0xffcd38);
  }
}
function portal(b,north){
  const width=north?6:23.4;
  for(const k of both){
    const edge=north?1.24:4.3,d=width/2-edge;
    curtain(b,k*(edge+d/2),0,.06,d,3.8,north?1:5,2,black,0x354459);
    b.box(k*edge,1.9,.13,.1,3.8,.22,metal);
    if(!north){
      b.box(k*2.08,1.9,.08,.14,3.8,.21,metal);
      b.box(k*2.25,3.49,.12,4.35,.49,.21,k>0?0x28629c:0x88393c);
    }
  }
  b.box(0,3.9,0,width,.4,.6,black);
  b.box(0,.01,0,width,.06,2.9,0x595351);
}
function bragaParque(b,w){
  const high=18.4;
  const stone=(width,lo,hi)=>{
    b.panel(0,(hi+lo)/2,0,width+.048,hi-lo,pale,S.limestone,width/5.2,(hi-lo)/5.2,0,lo/5.2);
    b.box(0,hi-.11,0,width+.08,.22,.38,pale);
  };
  b.in(X,base,Z,A,()=>{
    perimeter(w,(u,v,d,a,i)=>b.in(u,0,v,a+Math.PI,()=>{
      const top=i>=19&&i<=31?13:high;
      if(i===30&&Math.abs(u-126)<1){
        stone(d,-1,top);
        b.box(0,-1.12,.6,d,.23,1.3,metal);
        b.box(0,-1.26,.75,d-.6,.06,.24,lit,S.lamp);
        return;
      }
      stone(d,-9,top);
      if((i>=2&&i<=9||i===14)&&d>15){
        b.panel(0,14,.08,d-.7,5,black);
        for(let j=0;j<10;j++)b.box(0,11.8+.49*j,.21,d-.46,.22,.65,metal);
      }
      if(i>=19&&d>21){
        const h=w.height(...xy(u,v))-base;
        b.panel(0,h+2.42,.09,d*.48,5,black);
        for(let j=0;j<8;j++)b.box(0,h+.34+j*.57,.13,d*.48,.065,.09,0x58626a);
      }
    }));
    horizontal(b,[[0,-71.8,19.5,-71.8,19.5,-121.5,12.2,-121.5,12.2,-153.8,.3,-153.8,
      .5,-197.9,110.6,-196.7,110.4,-151.4,148.4,-150.9,148.3,-111.4,204.4,-111.3,
      204.3,-72.7,89,-72.7,89,81.4,0,81]],high,0xb7afa4,S.stone,5);
    const r=w.byId.get(id).rings[0],annex=[89,-72.7];
    for(let i=38;i<=64;i+=2)annex.push(...local(r[i],r[i+1]));
    horizontal(b,[[...annex,89,81.4]],13,0x848887,S.ribbed,3);
    b.box(89,15.68,4.3,.26,5.47,154.5,pale);
    b.box(146.6,15.68,-72.7,115.5,5.47,.26,pale);
    b.in(0,0,0,Math.PI/2,()=>{
      stone(23.4,10.7,high);
      b.box(0,7.35,-4.24,23.5,6.7,2.78,shadow);
      b.box(0,10.74,-1.47,23.5,.15,3.04,shadow);
      b.box(0,4.1,-4.23,23.5,.21,2.86,shadow);
      for(const k of both)b.box(k*11.69,5.31,-2.8,.18,10.74,5.7,shadow);
      for(let i=-10;i<11;i+=2)b.cyl(i,3.99,-3.6,.095,.095,.05,lit,8,S.lamp);
      b.in(0,0,-5.6,0,()=>portal(b,false));
      parqueSign(b,-6.45,7.65,-2.74,.94);
      // Bridge slot, two deep black display recesses and the southern B.
      for(const [x,y,d,h] of [[-41,7.4,26,4.8],[-62,9,10,12],[32,9,12,10.6],[70,4,8.4,11.2]]){
        b.panel(x,y,.084,d,h,shadow);
        b.box(x,y-h/2,.13,d,.14,.44,0x9e9a95);
        b.panel(x,y+.3,.102,d-.75,h-.64,0x171a20);
      }
      for(let i=0;i<2;i++)b.box(69.7,7.9-i*1.75,.28,3.8+i*.5,1.75,.36,0xe33138);
      const strip=['ZARA','H&M','C&A','','','abreu','',''];
      for(const [i,name] of strip.entries()){
        const x=42+i*4.6;
        b.box(x,15.35,.17,4.59,3.04,.34,[0,1,5].includes(i)?white:0x192331);
        if(i===7)arches(b,x,15.35,.39,1.38);
        else if(i===3)for(let j=0;j<3;j++)b.beam([x-1.41+j*.92,14.7,.4],[x-.99+j*1.11,15.27+j*.51,.4],.5,.09,white);
        else words(b,x,15.35,.39,4,1.19,name,[0x16161b,0xc41d31,white,white,white,0x205d92][i],i===1?italic:2);
      }
      for(const u of [-16,16]){
        const y=w.height(...xy(-3.65,u))-base;
        planter(b,u,y,3.65,407+u,1.38);
        orangeTree(b,u,y+.13,3.65,766+u,.96);
        bench(b,u+Math.sign(u)*2.83,y,3.39,0);
      }
      for(const u of [-9,-7.16,7.16,9])bollard(b,u,-.11,4.86);
    });
    b.in(62,0,-197.3,Math.PI,()=>{
      stone(6.25,-8,rise);stone(6.25,rise+3.9,high);
      b.in(0,rise,0,0,()=>portal(b,true));
      b.box(0,rise+4.2,.9,12,.27,3.4,metal);
      parqueSign(b,0,15,.36,.78);
    });
    // Glazed ridge, louvred air plant, photovoltaic arrays and cinema fly tower.
    b.box(40,high+1,-1,35,2,114,0xb9bdbb);
    b.box(40,high+2.07,-1,21,.14,104,0x487592,S.glass);
    for(let j=-53;j<=51;j+=3)b.box(40,high+2.18,j,21,.12,.1,metal);
    for(let j=30;j<=50;j+=2)b.box(j,high+2.18,-1,.075,.12,104,metal);
    b.box(158,high+3,-92,91,6,36,0xb8b8b2,S.boardConcrete);
    for(const [u,v,y,d,h] of [[11,2,high,14,137],[70,-8,high,11,120],[40,68,high,53,18],
      [26,-1,high+2,6,111],[54,-1,high+2,6,111],[156,-92,high+6,82,28],[78,-174,high,51,31],[37,-145,high,22,83]]){
      for(let j=0;j<Math.floor(h/3);j++)b.box(u,y+.19,v-h/2+j*3+1.5,d,.31,2.69,0x355684,S.solar,3);
    }
    for(let j=0;j<8;j++)for(let k=0;k<9;k++)b.box(94+j*11,13.13,-67+k*16,2.9,.29,1.76,concrete);
    b.box(53,24,-80,5,12,5,concrete,S.boardConcrete);
    for(let i=0;i<4;i++)b.in(53,27,-80,i*Math.PI/2,()=>b.panel(0,0,2.53,3.54,3.54,white,S.clock));
    for(let j=0;j<10;j++){
      const v=-192+j*9.8,u=v< -154?5:v< -121?14:21;
      b.beam([u,high,v],[u,high+3,v],.32,.41,metal);
      b.beam([u,high+3,v],[49,high+.14,v+4],.42,.45,metal);
    }
    for(const [u,v,y] of [[64,57,high],[102,-23,13],[156,23,13],[54,-126,high]])roofServices(b,u,y,v,0,4);
    // Freestanding tapered pylon at the south approach.
    const y=w.height(...xy(...pylon))-base;
    b.in(pylon[0],y,pylon[1],0,()=>{
      b.cyl(0,12,0,1.81,.94,24,pale,18);
      b.box(0,26,0,6.8,5.3,6.8,black);
      for(let j=0;j<4;j++)b.in(0,26,0,j*Math.PI/2,()=>{
        b.panel(0,-1.98,3.42,6.8,.92,0x88af39);
        words(b,0,.49,3.44,6.02,.92,'pingo doce',white,italic);
      });
    });
  });
}

