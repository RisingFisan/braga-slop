import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {TAU,frame,mix,rng,choose} from '../core/math.js';
import {tree,orangeTree,planter,bench,bollard} from '../scenery/props.js';
import {stone,light,iron,white,slate,both,plaque,label} from '../scenery/architecture.js';
import {building,curtain,letters,slidingDoors,roofServices,streetLight,railing,glass,metal,black,concrete} from '../scenery/modernkit.js';
import {jet} from './squares.js';

const red=0xce1e2f,wood=0x9b4332,granite=0x9b9284,lightStone=0xcdc6b8;
function campus(b,w){
  const y=w.height(2232,-991);
  b.in(2232.23,y,-991.46,-.04,()=>{
    b.box(0,.098,0,13.963,.262,1.204,0xe0dfd6);
    b.box(0,1.65,0,13.271,2.964,.429,red);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      b.beam([-4.991+Math.sin(a)*.336,1.687+Math.cos(a)*.336,.261],[-4.991+Math.sin(a)*1.12,1.687+Math.cos(a)*1.12,.261],.189,.093,black);
    }
    letters(b,1.403,2.356,.237,9.863,.919,100);
    letters(b,-1.02,1.587,.233,4.794,.525,102,0xffddb5);
    letters(b,-1.358,.81,.234,4.327,.537,101);
  });
  for(let i=0;i<3;i++){
    let x=2248.6+i*2.92,z=-1002.7-i*.78;
    b.cyl(x,w.height(x,z)+3.6,z,.055,.091,8.09,metal,7);
    b.panel(x+1,w.height(x,z)+6.67,z,2.016,1.353,i===1?0xfffdfb:i===0?red:0xfdfdfd,i===1?S.flag:S.plain);
  }
  for(let v of [-10.138,-8.32,8.33,10.16])bollard(b,2232+v,w.height(2232+v,-988),-988);
  const h=w.height(2218.8,-1016.2);
  b.in(2218.8,h,-1016.2,-.422,()=>{
    b.box(0,1.398,0,15.46,4.917,12.232,0xe2ddd1,S.stone,5.032);
    for(let k=0;k<4;k++)b.in(0,0,0,k*Math.PI/2,()=>{
      const W=k%2?12.23:15.49,D=k%2?7.722:6.144;
      curtain(b,0,.933,D+.018,W-.626,2.297,Math.round(W/1.557),1,0x353d40,0x435764);
    });
    b.box(0,3.911,0,17.33,.327,14.216,0xf5f2e8);
    b.box(.168,3.297,6.389,5.884,.727,.417,red);
    letters(b,.168,3.325,6.613,4.499,.581,107);
    slidingDoors(b,3.33,0,6.318,3.48,2.814);
  });
  for(let i=0;i<3;i++)streetLight(b,2251+i*3.1,w.height(2251+i*3.1,-1021-i*13),-1021-i*13,-.41,6.284);
}

function windows(b,w,h,top,n,c,accent,shade=0x3a576d){
  if(w<1.78)return;
  const count=Math.ceil(w/2.046);
  const d=w/count,f=(top-h)/n;
  for(let j=0;j<n;j++){
    const y=h+(j+.531)*f,height=f*.584;
    b.panel(0,y,.048,w-.204,height+.113,0x2d3034);
    for(let k=0;k<count;k++){
      const x=(k+.5)*d-w*.5;
      b.panel(x,y,.067,d-.139,height,tint(shade,(j*17+k)%5?.937:1.074),S.glass);
      if(d>1.17)b.panel(x,y,.098,.039,height,metal);
    }
    b.box(0,h+j*f+.634,.142,w+.11,.235,.384,c);
    b.box(0,h+(j+1)*f-.237,.175,w+.082,.556,.416,accent);
    if(w>6)for(let k=0;k<=count;k+=3)b.box(d*k-w*.5,y,.123,.19,f-.304,.297,c);
  }
}

function academicBlock(b,w,id,levels,design=0){
  const block=w.byId.get(id);
  if(!block)return;
  const y=block.ground;
  const top=levels*3.834+1.195;
  const color=[lightStone,0xe1dfd4,0x9e9488,0xd4cdc1][design],base=block.parts?5.37:0;
  const stripe=[wood,0xb7b9b5,0xa54d34,0x504f52][design];
  building(b,w,id,y,top,color,{tex:S.stone,roof:0x9e9891,trim:tint(color,.8),arcade:base||null,face:(width,i,x,z,a,inner)=>{
    if(width<2.463)return;
    const floor=base||w.height(x,z)-y;
    if(floor>top-3.1)return;
    const rows=Math.max(1,levels-(base?1:0));
    windows(b,width,floor,top-.69,rows,color,stripe);
    if(!inner&&width>28&&design===2){
      for(let j=-1;j<=1;j++){
        const u=j*(width/2-1.719);
        b.box(u,(top+floor)*.5,.268,1.498,top-floor,.923,granite,S.stone);
      }
    }
  }});
}

function library(b,w){
  const ID=464189772,y=w.height(2349,-1113.5);
  academicBlock(b,w,6854887,4,0);
  building(b,w,ID,y,16.498,0x97928a,{arcade:3.734,tex:S.stone,roof:0xaaa39a,trim:0x848682,face:(d,i,x,z,a,inner)=>{
    if(d>2.7&&z>-1109)windows(b,d,3.852,16.479,3,granite,0xb2a693);
  }});
  b.in(2346.9,y,-1113.884,2.9821,()=>{
    curtain(b,0,3.851,.468,39.225,12.226,24,4,0x4a565c,0x6792b0);
    for(let j=0;j<4;j++)b.box(0,4.062+j*3.027,.509,39.363,.144,.247,metal);
    for(let j=0;j<=12;j++)b.box(-19.634+j*3.269,9.509,.541,.102,13.426,.292,0x64757c);
    // Heavy exposed-concrete piers alternate with the glazed reading rooms.
    for(let j of [-19.299,-7.12,4.686,18.749]){
      const weight=j===-7.12?2.74:1.726;
      b.box(j,10.257,.788,weight,14.394,1.432,granite,S.stone,3.722);
      b.box(j,3.056,.26,weight*.762,6.323,1.012,tint(granite,.86),S.stone);
    }
    b.box(-13.363,15.089,.754,10.583,2.372,.863,0xaba498,S.stone);
    letters(b,-13.328,15.069,1.212,9.321,1.088,62,0xffd48c);
    b.box(12.63,15.143,.708,10.939,2.603,1.173,0xafa79b,S.stone);
    b.box(0,3.535,.971,40.431,.462,2.617,0xc0b5a8,S.stone);
    for(let i=0;i<19;i++)b.box((i-9)*2.037,3.252,1.232,.778,.078,.147,0xfff4dd,S.lamp);
    for(let u of [-12.792,7.877]){
      b.box(u,2.967,-2.886,6.361,.392,.177,0x41494b);
      letters(b,u,2.976,-2.752,5.173,.416,108);
    }
  });
  // Small circular basin in the garden between buildings 4 and 5.
  b.in(2343.076,w.height(2343,-1125.6),-1125.601,-.156,()=>{
    b.cyl(0,.064,0,4.629,4.635,.318,lightStone,40,S.stone);
    b.cyl(0,.241,0,4.175,4.178,.086,0x43838a,40,S.water);
    b.cyl(0,.433,0,.783,.972,.357,0x908679,16,S.granite);
    b.cyl(0,.941,0,.171,.437,.676,slate,12);
    for(let k=0;k<9;k++)jet(b,0,1.279,0,1.461*Math.sin(k*TAU/9),1.461*Math.cos(k*TAU/9),.586,8);
    for(let s of both){
      bench(b,s*7.153,0,1.626,s*Math.PI/2);
      bench(b,s*7.153,0,-1.626,s*Math.PI/2);
      planter(b,s*9.144,0,4.612,815+s,1.06);
    }
    for(let v of [-7.31,7.31])b.box(0,.182,v,28.087,.519,.384,lightStone,S.stone);
  });
  for(let i=0;i<3;i++){
    const x=2322+i*1.1,z=-1130+i*6.28;
    b.in(x,w.height(x,z),z,.384*i,()=>tree(b,214+i));
  }
  roofServices(b,2353,y+16.512,-1100,-.159,5);
}

function cp2(b,w){
  const id=463825513,block=w.byId.get(id),y=block.ground;
  building(b,w,id,y,11.67,0xdaded9,{trim:0xb8b7ae,tex:S.stone,face:(d,i,x,z)=>{
    const floor=w.height(x,z)-y;
    if(d<3.12)return;
    if(z>-1082){
      b.panel(0,(floor+5.88)*.5,.072,d,5.88-floor,0x595c5d,S.stone);
      b.panel(0,7.381,.074,d-.352,2.134,0x34434f,S.glass);
      const n=Math.max(1,Math.floor(d/2));
      for(let j=0;j<n;j++)b.box(-d/2+j*d/n,7.39,.175,.171,2.182,.216,concrete);
      if(d>5.47)slidingDoors(b,0,floor,.243,4.184,2.767,black);
    }else windows(b,d,floor,11.288,3,concrete,wood);
  }});
  b.in(2276.032,w.height(2276,-1059.5),-1059.51,-.445,()=>{
    b.box(0,4.259,1.286,15.556,.507,4.206,0xe5e4d8);
    letters(b,0,5.201,.944,12.218,1.19,89);
    for(let k of both)b.cyl(6.519*k,2.071,2.726,.146,.253,4.584,concrete,10);
  });
}


function medicine(b,w){
  const y=w.height(1916.5,-1538),h=19.32;
  building(b,w,11336430,y,h,0xd1d2c8,{tex:S.stone,face:(d,i,x,z,a,inner)=>{
    if(d<5)return;
    const floor=w.height(x,z)-y;
    if(floor>h-3)return;
    const n=Math.max(2,Math.round(d/3.168));
    for(let j=0;j<4;j++){
      const v=floor+(h-floor)*(.571+j)/4;
      b.panel(0,v,.067,d-.395,(h-floor)*.157,0x293d45,S.glass);
      b.box(0,v-(h-floor)*.083,.169,d+.048,.119,.486,metal);
      if(!inner)for(let k=0;k<n;k++){
        const u=(k+.5)*d/n-d/2;
        b.box(u,v,.191,.207,(h-floor)*.157,.316,0xbdb9ad);
      }
    }
  }});
  b.in(1916.5,y,-1538,1.3,()=>{
    b.box(0,5.232,1.896,21.851,.62,5.628,lightStone,S.stone);
    curtain(b,0,-1,.492,17.093,6.077,11,2,black);
    slidingDoors(b,0,.036,.659,5.715,3.54,metal);
    b.box(0,6.741,.601,19.656,2.569,.835,0xe5e2dc);
    letters(b,0,6.749,1.122,17.271,1.665,79,0x962939);
    for(let s of both)b.box(s*9.983,2.016,4.274,.362,6.371,.46,lightStone);
  });
  const a=-.269;
  b.in(1986.56,y,-1467.07,a,()=>{
    b.box(0,11.67,.33,33.639,14.14,1.329,0xeeece4,S.stone);
    letters(b,0,13.336,1.049,29.673,2.583,100,0x4c4946);
    letters(b,-2.548,10.185,1.067,24.361,2.093,79,0x982536);
  });
}
function west(b,w){
  for(let id of [6651308,6651307,447937172,447937171,447935420,448580564]){
    const block=w.byId.get(id);
    const h=id===448580564?22.183:id===6651307||id===6651308?15.036:13.12;
    const y=block.ground;
    building(b,w,id,y,h,0xe6e1d6,{trim:0xc2bdb2,arcade:4.71,face:(d,i,x,z,a,inner)=>{
      if(d<1.6)return;
      const base=block.parts?4.71:w.height(x,z)-y;
      const steps=h>20?6:h>14?4:base>4.5?2:3;
      const n=Math.max(1,Math.round(d/2.95));
      for(let j=0;j<steps;j++){
        const v=base+(.521+j)*(h-base)/steps;
        b.panel(0,v,.04,d-.292,(h-base)*.592/steps,0x626567);
        for(let l=0;l<n;l++)b.panel((l+.5)*d/n-d*.5,v,.077,d/n-.288,(h-base)*.522/steps,0x304550,S.glass);
        b.box(0,v-(h-base)*.311/steps,.062,d+.059,.166,.381,lightStone);
      }
    }});
  }
  b.in(2125,w.height(2125,-1050.9),-1050.9,-1.85,()=>{
    curtain(b,0,-1,.421,31,9.916,17,5,0xa9a292);
    b.box(0,4.235,2.121,35.824,.657,5.3,0xe6e3db);
    b.box(0,6.471,.65,24.345,3.913,.648,0xefefed);
    letters(b,1.46,6.516,1.071,19.699,1.593,100,0x443935);
    b.box(-9.57,6.746,1.128,1.928,1.925,.27,red);
    for(let j of both)slidingDoors(b,j*3.769,.062,.61,6.187,3.22,metal);
  });
  // Canted stone and bronze sculpture in the education forecourt.
  b.in(2141.55,w.height(2141.55,-1064.2),-1064.2,-1.843,()=>{
    b.box(0,.141,0,4.134,.344,3.094,granite,S.stone);
    b.poly([[-1.85,.211],[.65,.211],[2.671,8.48],[.348,8.48]],0,1.291,0xaaa18f,S.granite);
    b.beam([.492,8.013,.544],[1.271,8.69,1.139],.367,.416,0x436456);
    b.beam([1.267,8.658,1.137],[.563,7.931,1.576],.318,.302,0x456456);
    b.ell(.476,7.861,1.642,.189,.244,.193,0x3f584d,8,6);
  });
  plaque(b,2092.7,w.height(2092.7,-1166.3),-1166.3,-1.863,90,3.77);
}

export function registerUniversity(w,site,remove){
  const extra=[[11336308,4,0],[11336262,4,0],[463220716,4,2],[53267014,3,1],[451802765,4,2],
    [6694498,2,1],[53255110,3,3],[448741474,2,1],[448741478,2,1],[448741479,1,1],[53267013,2,1],[463605176,2,3],[53255112,2,1]];
  remove(464189772,6854887,463825513,11336430,6651308,6651307,447937172,447937171,447935420,448580564,...extra.map(a=>a[0]));
  for(let h of w.buildings.query(2218.8,-1016.2,1))if(!h.id)h.special=true;
  for(let [id,n,style] of extra){
    const block=w.byId.get(id);
    if(block)site(block.x,block.z,346,(b,w)=>academicBlock(b,w,id,n,style));
  }
  site(2233,-991,297,campus);
  site(2278,-1096,361,cp2);
  site(2348,-1129,363,library);
  site(2064,-1124,438,west);
  site(1973,-1516,417,medicine);
}

