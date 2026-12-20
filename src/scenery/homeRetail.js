import {S} from '../render/surfaces.js';
import {retailProfile} from './retailAssets.js';
import {shelf} from './merchandise.js';

const sides=[-1,1],white=0xf9f6ec,steel=0xa7adb0,black=0x20232b,oak=0xc4925e,
  birch=0xe0bb89,blue=0x205486,orange=0xe87629,light=0xffecc4;
const fabrics=[0x597878,0x354965,0xb36a48,0xb3985d,0x82926c,0xa99e95];

// A common appliance line for kitchen displays and electrical departments.
export function appliance(b,type,color=white){
  const fridge=type==='fridge',h=fridge?2.03:.91;
  b.box(0,h/2,0,.688,h,.64,color);
  b.box(0,.046,0,.659,.089,.656,black);
  if(fridge){
    b.box(0,.736,.322,.68,.034,.022,black);
    b.box(-.25,1.138,.356,.037,.58,.047,steel);
    b.panel(.136,1.49,.326,.207,.273,black);
    b.panel(.136,1.536,.332,.157,.038,0x77d6e5,S.lamp);
    return;
  }
  b.panel(0,.805,.325,.644,.137,steel);
  b.panel(.127,.808,.333,.206,.083,black);
  b.panel(.131,.819,.338,.156,.033,0x6abbd3,S.lamp);
  b.ell(-.155,.806,.342,.051,.051,.023,black,8,4);
  if(type==='washer'){
    b.ell(0,.416,.324,.263,.263,.042,steel,14,6);
    b.ell(0,.416,.352,.215,.215,.051,0x28353e,14,6);
    b.ell(.043,.431,.384,.119,.152,.025,0x516472,9,5);
  }else{
    b.panel(0,.392,.326,.606,.609,black);
    b.panel(0,.351,.333,.505,.36,0x3f454a);
    b.box(0,.646,.363,.574,.039,.056,steel);
    b.box(0,.92,0,.672,.024,.62,black);
    for(const k of sides)for(const j of sides)b.cyl(k*.152,.937,j*.145,.111,.111,.011,0x505054,10);
  }
}
function television(b,width){
  const h=width*.5625;
  b.box(0,h/2+.116,0,width,h,.077,black);
  for(const k of sides){
    b.panel(0,h/2+.116,k*.041,width-.052,h-.052,white,S.display);
    b.box(k*width*.31,.06,0,.053,.12,.231,black);
  }
}
export function electronics(b,w,d,range,rand){
  const broad=range==='tv',devices=range==='devices';
  const base=broad?.58:devices?.94:.14;
  b.box(0,(base-.048)/2,0,w,base-.048,d,devices?birch:black);
  b.box(0,base-.024,0,w,.048,d,white);
  if(broad){
    const count=Math.max(1,Math.floor(d/1.1)),width=Math.min(1.43,d/count-.06);
    for(let i=0;i<count;i++)b.in(0,base,((i+.5)/count-.5)*d,Math.PI/2,()=>television(b,width));
    return;
  }
  const count=Math.max(1,Math.floor(d/(devices?.58:.76)));
  if(!devices&&w<1.46){
    for(let i=0;i<count;i++)b.in(0,base,d*((i+.5)/count-.5),i%2?Math.PI/2:-Math.PI/2,()=>{
      appliance(b,range,rand()>.56?steel:white);
      b.box(0,.034,w/2-.022,.173,.06,.021,0xbb1723);
    });
    return;
  }
  for(const k of sides)for(let i=0;i<count;i++){
    const z=d*((i+.5)/count-.5);
    b.in(-k*w*.23,base,z,k*Math.PI/2,()=>{
      if(devices)shelf(b,0,0,0,retailProfile('Worten'),blue,i+1);
      else appliance(b,range,rand()>.56?steel:white);
      b.box(0,.034,w*.255,.173,.06,.021,0xbb1723);
    });
  }
}

function cabinet(b,x,z,w,h,color){
  b.box(x,h/2,z,w,h,.592,color);
  for(const k of sides){
    b.box(x+k*w*.25,h/2,z+.309,w*.5-.021,h-.025,.035,color);
    b.box(x+k*.064,h*.58,z+.349,.024,.151,.044,black);
  }
}
function table(b,x,z,w,d,h,c){
  b.box(x,h-.044,z,w,.088,d,c);
  for(const k of sides)for(const j of sides)b.box(x+k*(w/2-.078),h/2,z+j*(d/2-.078),.086,h,.086,c);
}
function chair(b,x,z,a,color){
  b.in(x,0,z,a,()=>{
    table(b,0,0,.493,.494,.49,birch);
    b.box(0,.491,0,.49,.065,.49,color);
    b.box(0,.74,-.204,.484,.53,.085,color);
  });
}
function lamp(b,x,y,z,c){
  b.cyl(x,y+.027,z,.15,.15,.052,black,8);
  b.cyl(x,y+.26,z,.027,.027,.47,steel,6);
  b.cyl(x,y+.538,z,.129,.232,.264,c,10,S.lamp);
}
function plant(b,x,y,z){
  b.cyl(x,y+.175,z,.225,.153,.35,white,9);
  for(let i=0;i<5;i++)b.in(x,y+.32,z,i*2.4,()=>{
    const h=.412+.113*(i%3);
    b.beam([0,0,0],[.23,h,0],.086,.16,i%2?0x547934:0x386043);
  });
}
function bookcase(b,x,z,color){
  b.box(x,1.1,z-.18,1.28,2.2,.06,color);
  for(const k of sides)b.box(x+k*.62,1.1,z,.05,2.2,.4,color);
  for(let i=0;i<=5;i++){
    const y=.058+.422*i;
    b.box(x,y,z,1.2,.042,.39,color);
    if(i===5)break;
    if(i%2)b.box(x-.28,y+.171,z,.49,.3,.34,0x939da4);
    else for(let j=0;j<5;j++)b.box(x-.49+j*.109,y+.178,z,.094,.315,.29,fabrics[(i+j)%6]);
    b.cyl(x+.33,y+.161,z,.112,.14,.278,white,8);
  }
}
export function homeWindow(b,w,i){
  b.box(0,1.98,-.377,w,3.28,.092,i%2?0xd4c4a8:0xa1b4b1);
  b.box(0,3.49,0,w,.055,.61,light,S.lamp);
  b.in(0,.353,0,0,()=>{
    if(i%3===0)bookcase(b,0,0,birch);
    else if(i%3===1){
      cabinet(b,0,0,w-.16,.89,white);
      lamp(b,-.39,.9,0,light);plant(b,.39,.9,0);
    }else{
      table(b,0,0,w-.12,.62,.75,oak);
      b.in(0,.75,0,0,()=>television(b,1.36));
    }
  });
}
function warehouse(b){
  for(const k of sides)for(const j of sides)b.box(k*2.35,2.393,j*2.86,.125,4.786,.115,blue);
  for(const k of sides)for(let i=0;i<3;i++)
    b.beam([k*2.35,.2+i*1.48,i%2?2.8:-2.8],[k*2.35,1.68+i*1.48,i%2?-2.8:2.8],.069,.069,steel);
  for(let j=0;j<4;j++){
    const y=.2+j*1.22;
    b.box(0,y,0,4.74,.117,5.7,steel);
    for(const k of sides){
      b.box(0,y,k*2.86,4.72,.173,.119,orange);
      for(let i=-1;i<=1;i++){
        const x=i*1.48;
        b.box(x,y+.124,k*1.402,1.39,.117,2.72,oak);
        for(let l=0;l<3;l++){
          const h=y+.336+l*.292;
          b.box(x,h,k*1.41,1.34,.276,2.635,(i+j)%2?0xc99c6b:0xd9b78c);
          b.box(x+.36,h,k*2.734,.298,.137,.011,white);
          b.box(x-.32,h,k*2.734,.046,.277,.011,0x906f4a);
        }
      }
    }
  }
}

export function showroom(b,range,rand){
  if(range==='warehouse')return warehouse(b);
  const c=fabrics[Math.floor(rand()*fabrics.length)];
  b.box(0,.044,0,4.956,.065,5.922,birch,S.woodDeck);
  b.box(0,1.565,-2.889,4.96,3.13,.124,range==='kitchen'?0xe0e4df:0xc2b7a4);
  b.box(0,.089,.49,3.67,.019,3.42,c);
  b.box(0,4.412,.18,.029,1.996,.029,black);
  b.cyl(0,3.36,.18,.187,.417,.327,light,12,S.lamp);
  b.in(0,.08,0,0,()=>{
    if(['living','bedroom','dining'].includes(range)){
      for(const k of sides){
        b.box(k*.67,2.104,-2.788,1.211,1.063,.059,oak);
        b.panel(k*.67,2.104,-2.751,1.12,.961,white,S.display,.5,1,k<0?0:.5,0);
      }
    }
    if(range==='kitchen'){
      applianceWall(b,c);
      cabinet(b,-.637,.33,1.26,.909,white);
      cabinet(b,.637,.33,1.26,.909,white);
      b.box(0,.939,.33,2.68,.083,.9,oak);
      for(const k of sides)chair(b,k*.72,1.26,Math.PI,c);
      plant(b,1.895,0,1.89);
    }else if(range==='bedroom'){
      b.box(0,.299,.074,2.16,.52,2.49,oak);
      b.box(0,.72,-1.16,2.19,1.36,.126,c);
      b.box(0,.62,.13,2.098,.298,2.32,white);
      b.box(0,.784,.503,2.09,.136,1.56,c);
      b.box(0,.862,1.004,2.107,.046,.421,white);
      for(const k of sides){
        b.box(k*.51,.836,-.67,.903,.202,.43,white);
        cabinet(b,k*1.52,-.81,.649,.57,birch);
        lamp(b,k*1.52,.588,-.81,light);
      }
    }else if(range==='dining'){
      table(b,0,.38,2.48,1.14,.794,oak);
      for(const k of sides)for(const j of sides){
        chair(b,k*.72,.38+j*.976,j>0?Math.PI:0,c);
        b.cyl(k*.72,.81,.38+j*.354,.171,.172,.028,white,10);
      }
      cabinet(b,0,-2.427,3.09,.856,white);
      plant(b,0,.867,-2.42);
    }else if(range==='office'){
      bookcase(b,-1.63,-2.51,birch);
      bookcase(b,1.63,-2.51,birch);
      table(b,0,0,2.43,.918,.811,birch);
      chair(b,0,.897,Math.PI,c);
      lamp(b,-.865,.818,.041,light);
      b.in(0,.812,-.224,0,()=>television(b,.885));
      b.box(0,.847,.195,.586,.04,.172,black);
    }else if(range==='storage'){
      for(const k of sides)cabinet(b,k*1.49,-2.388,1.38,2.59,white);
      bookcase(b,0,-2.5,oak);
      for(const k of sides)cabinet(b,k*.81,.82,1.6,.849,birch);
      plant(b,-.8,.877,.82);
    }else{
      b.box(0,.289,-.73,3.32,.48,1.138,c);
      b.box(0,.765,-1.22,3.32,.886,.29,c);
      for(const k of sides){
        b.box(k*1.545,.549,-.708,.245,.643,1.142,c);
        b.box(k*.708,.523,-.637,1.386,.241,.88,white);
        b.box(k*1.064,.884,-.933,.503,.49,.184,birch);
      }
      table(b,0,.906,1.861,.792,.47,birch);
      plant(b,1.998,0,-.743);
      cabinet(b,-1.925,.941,.647,.61,oak);
      lamp(b,-1.925,.62,.941,light);
    }
  });
}

function applianceWall(b,c){
  b.in(-1.833,0,-2.415,0,()=>appliance(b,'fridge',steel));
  b.in(.01,0,-2.415,0,()=>appliance(b,'oven'));
  for(const k of sides){
    cabinet(b,k*.927,-2.43,1.125,.92,c);
    b.box(k*.927,.945,-2.43,1.159,.062,.742,white);
    b.in(k*.927,1.534,-2.479,0,()=>cabinet(b,0,0,1.125,.84,white));
    b.box(k*.927,1.52,-2.287,1.067,.03,.127,light,S.lamp);
  }
  b.box(0,1.91,-2.47,.74,.176,.686,steel);
  b.box(0,2.455,-2.61,.326,1.02,.332,steel);
}

// A wall-mounted phone and case display for branches without floor islands.
export function mobileWall(b,width){
  const profile={type:'phone'};
  b.box(0,1.705,0,width,2.41,.054,0xf2eeea);
  b.box(0,2.879,.075,width,.08,.165,0xbe1e2d);
  b.box(0,2.83,.078,width,.024,.149,light,S.lamp);
  const n=Math.floor(width/.62);
  for(let i=0;i<4;i++){
    const y=.659+i*.533;
    b.box(0,y,.09,width,.045,.171,steel);
    for(let j=0;j<n;j++)
      shelf(b,((j+.5)/n-.5)*width,y+.023,.104,i%2?{type:'cases'}:profile,fabrics[(i+j)%6],i);
  }
}
