import {tint} from '../../render/geometry.js';
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {painting} from './hotelArt.js';
import {bottle,cabinet,chrome,frame,ivory,pendant,potPlant,steel} from '../interiorObjects.js';
import {espresso} from '../interiorFood.js';
import {F,white,ink,stone,brass} from './hotelLayout.js';
import {cushion,light,cases,trolley,seat,teaTable,library,emblem} from './hotelFittings.js';

const PI=Math.PI,Q=PI/2;

export function roomParts(h,b,r){
  const q=h.style;
  for(const p of h.parts){
    if(p.kind==='wall'||p.kind==='service')continue;
    if(r?!(p.z<F&&p.x>r.left&&p.x<r.right):p.z<F)continue;
    b.in(p.x,0,p.z,p.a,()=>{
      switch(p.kind){
        case 'chair':
        case 'sofa':seat(b,q,p.w,r?.color||q.base);break;
        case 'coffee':teaTable(b,p,q);break;
        case 'console':library(b,q,p);break;
        case 'plant':potPlant(b,0,0,0,p.h/1.49,q.heritage?ivory:q.base);break;
        case 'luggage':trolley(b,q);break;
        case 'night':
        case 'bed':
        case 'writing':
        case 'stool':
        case 'wardrobe':
        case 'bench':furniture(b,h,r,p);break;
        case 'shower':
        case 'basin':
        case 'wc':bathroom(b,q,r,p);break;
      }
    });
  }
}

function headboardArt(b,h,r,w,z){
  const q=h.style,top=r.suite?2.846:2.179;
  if(r.suite&&q.heritage){
    b.panel(0,1.835,z,w-.252,1.9,white,S.blue,1.489,1.496);
    painting(b,0,1.972,z+.013,w-.406,.907,q,q.park?0:4);
    return;
  }
  if(r.twin){
    const c=r.color;
    b.box(0,top,z,.873,.806,.063,q.wood);
    b.panel(0,top,z+.034,.786,.72,ivory);
    b.panel(0,top,z+.04,.671,.622,0xefd498);
    b.ell(.034,top+.064,z+.057,.176,.177,.009,c,17,5);
    for(let i=0;i<5;i++){
      const y=top-.158-i*.028;
      b.panel(0,y,z+.064,.671,.012,i%2?c:q.trim);
    }
    return;
  }
  painting(b,0,r.suite?2.136:top,z,w-.145,r.suite?.892:1.021,{...q,tile:!r.suite},r.suite?2:0);
}

function madeBed(b,h,r,p){
  const {w,d}=p,q=h.style,c=r.color,span=w+.109;
  const z=-d*.5;
  const canopy=r.suite&&q.heritage;
  for(const s of [-1,1])for(const a of [-1,1]){
    const x=s*(w*.5-.093),Z=a*(d*.5-.127);
    b.cyl(x,.093,Z,.051,.041,.186,q.trim,8);
    if(canopy){
      b.cyl(x,1.344,Z,.035,.044,2.597,q.wood,10);
      b.cyl(x,2.416,Z,.053,.054,.096,brass,9);
      b.ell(x,2.71,Z,.061,.084,.061,brass,9,5);
    }
  }
  if(canopy){
    for(const s of [-1,1]){
      b.box(s*(w*.5-.093),2.579,0,.088,.137,d-.148,q.wood);
      b.box(0,2.579,s*(d*.5-.127),w-.117,.137,.093,q.wood);
      b.box(0,2.528,s*(d*.5-.12),w-.107,.018,.102,brass);
      for(let j=0;j<4;j++){
        const X=s*(w*.5-.052+j*.019),u=z+.069+j*.066;
        b.face([X,.305,u-.052],[X,.305,u+.041],[X-.05*s,2.54,u+.163],
          [X-.05*s,2.54,u+.051],j%2?0xdfd1b3:ivory);
      }
    }
  }
  const thick=tint(c,.847);
  b.box(0,.801,z+.062,span,1.458,.104,q.wood);
  cushion(b,0,1.025,z+.149,w-.046,.889,.163,thick,.079);
  b.box(0,1.538,z+.066,span+.039,.057,.168,q.metal);
  const n=r.twin?4:7;
  for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*(w-.116);
    cushion(b,x,1.033,z+.238,(w-.116)/n-.013,.744,.077,c);
    for(const y of [.968,1.225])b.ell(x,y,z+.281,.014,.014,.009,thick,7,3);
  }
  headboardArt(b,h,r,w,z+.061);
  cushion(b,0,.226,.018,w-.132,.277,d-.143,q.trim,.084);
  cushion(b,0,.427,.051,w-.064,.245,d-.195,0xe5ddd0,.108);
  cushion(b,0,.566,.296,w+.024,.183,d-.651,white,.098);
  // A folded edge catches the light at the top of the duvet.
  cushion(b,0,.675,z+.775,w+.042,.083,.281,0xf4ebda,.05);
  b.box(0,.714,z+.886,w-.027,.013,.024,0xcfc0a7);
  const runner=d*.5-.529;
  cushion(b,0,.668,runner,w+.057,.053,.574,c,.022);
  for(const s of [-1,1]){
    const x=s*(w*.5+.013);
    b.box(x,.45,runner,.037,.454,.558,c);
    b.box(x,.253,runner,.04,.016,.557,q.accent);
    for(const a of [-1,1]){
      b.box(x,.45,runner+a*.207,.041,.437,.018,q.accent);
      b.box(0,.706,runner+a*.207,w+.043,.012,.017,q.accent);
    }
  }
  for(let i=0;i<(r.twin?4:7);i++){
    const x=(i-(r.twin?1.5:3))*.264;
    b.face([x-.087,.707,runner],[x,.707,runner-.092],[x+.087,.707,runner],
      [x,.707,runner+.092],q.metal);
    b.face([x-.046,.708,runner],[x,.708,runner-.051],[x+.046,.708,runner],
      [x,.708,runner+.051],thick);
  }
  const pillows=r.twin?1:2;
  for(let i=0;i<pillows;i++){
    const x=(i-.5*(pillows-1))*w*.473,u=z+.469;
    const W=r.twin?.858:w*.437;
    b.in(x,0,u,(i-.5)*.064,()=>{
      cushion(b,0,.717,0,W,.412,.268,0xe7dccc,.118);
      cushion(b,.009,.687,.143,W*.95,.301,.186,white,.104);
      cushion(b,0,.803,.284,W*.633,.327,.137,i===1?q.accent:c,.066);
      frame(b,0,.808,.358,W*.558,.256,i===1?q.trim:ivory,.012,.011);
      b.panel(0,.813,.361,W*.453,.205,0xfffcf5,r.twin?S.rust:S.blue,.442,.222);
    });
  }
  if(r.suite||!r.twin){
    for(let i=0;i<2;i++){
      const x=w*.219,y=.752+i*.078;
      cushion(b,x,y,.484,.369-i*.04,.082,.281-i*.027,ivory,.034);
      b.box(x,y+.051,.484,.044,.014,.276-i*.022,c);
    }
  }
}

function writingDesk(b,r,p,q){
  const w=p.w;
  for(const s of [-1,1]){
    const x=s*(w*.5-.083);
    b.box(x,.398,0,.107,.727,.601,q.trim);
    b.box(x,.067,0,.111,.077,.61,q.metal);
  }
  b.box(0,.633,0,w,.182,.658,q.wood);
  b.box(0,.756,0,w+.047,.071,.697,q.wood);
  for(let i=-1;i<=1;i++)cabinet(b,i*w*.277,.626,.319,w*.266,.161,.044,q.wood,q.metal);
  const y=.795;
  light(b,w*.37,y,-.073,q,.905);
  espresso(b,w*.211,y,.106,.42);
  // A writing pad, envelope and a pen lie alongside the tea tray.
  b.in(-.022,y,.079,-.139,()=>{
    b.box(0,.014,0,.38,.032,.282,r.color);
    b.box(0,.034,0,.342,.011,.251,ivory);
    b.box(0,.043,-.063,.191,.004,.014,q.base);
    b.box(.172,.048,.042,.013,.012,.14,q.metal);
  });
  const x=-w*.329;
  b.box(x,y+.016,0,.452,.033,.316,q.trim);
  b.cyl(x-.073,y+.169,-.022,.069,.089,.256,chrome,13);
  b.cyl(x-.073,y+.299,-.022,.071,.077,.031,ink,12);
  b.box(x-.174,y+.172,-.022,.035,.169,.034,ink);
  bottle(b,x+.107,y+.028,-.066,7,.891);
  b.cyl(x+.112,y+.081,.069,.039,.037,.103,white,9);
  // A hotel welcome screen with a dark bezel, warm monogram and name.
  const W=1.531,H=.861;
  b.box(0,1.759,-.279,W,H,.094,ink);
  b.panel(0,1.759,-.227,W-.067,H-.066,r.color);
  b.panel(0,1.584,-.218,W-.067,.446,q.base);
  emblem(b,0,1.979,-.193,.116,q.accent,q);
  words(b,0,1.698,-.189,1.181,.097,'BEM-VINDO',white,1,4.132);
  words(b,0,1.513,-.187,1.187,.063,q.name,q.accent,q.font);
  b.box(.548,1.345,-.232,.026,.008,.01,0x8bc4a6,S.lamp);
}

function furniture(b,h,r,p){
  const q=h.style,c=r.color;
  if(p.kind==='bed')madeBed(b,h,r,p);
  else if(p.kind==='writing')writingDesk(b,r,p,q);
  else if(p.kind==='wardrobe'){
    const {w}=p;
    b.box(0,1.218,-.036,w,2.384,.647,q.trim);
    for(const s of [-1,1]){
      const x=s*w*.249;
      b.box(x,1.222,.288,w*.487,2.294,.099,q.wood);
      frame(b,x,1.253,.341,w*.413,2.05,tint(q.wood,1.163),.026,.018);
      if(q.heritage){
        b.panel(x,1.212,.344,w*.371,1.938,0x9a663b);
        for(let i=0;i<10;i++)b.box(x,1.821+i*.034,.354,w*.348,.017,.019,q.trim);
      }else{
        b.panel(x,1.418,.346,w*.398,1.562,0x84949a);
        b.panel(x,1.412,.348,w*.37,1.509,0xb1c3c6);
        b.face([x-.217,.79,.351],[x-.072,.79,.351],[x+.227,2.007,.351],[x+.086,2.007,.351],0xc6d4d7);
      }
      b.box(s*.068,1.179,.369,.031,.424,.057,q.metal);
    }
    b.box(0,2.444,0,w+.073,.083,.728,q.wood);
  }else if(p.kind==='night'){
    const w=p.w;
    b.box(0,.321,-.024,w-.043,.561,.519,q.trim);
    b.box(0,.612,-.021,w,.068,.59,q.wood);
    b.box(0,.645,-.019,w,.012,.594,ivory,S.marble);
    for(const y of [.218,.444])cabinet(b,0,y,.244,w-.063,.215,.041,q.wood,q.metal);
    light(b,0,.655,-.057,q,r.twin?.832:.938);
    if(!r.twin){
      b.box(-.084,.677,.174,.196,.051,.097,ink);
      b.panel(-.084,.678,.227,.157,.028,0xa0d4c9,S.lamp);
    }
  }else if(p.kind==='stool'){
    cushion(b,0,.441,0,.553,.172,.519,c);
    for(const s of [-1,1])for(const t of [-1,1])b.cyl(s*.206,.196,t*.194,.028,.021,.394,q.trim,8);
    cushion(b,0,.676,.204,.512,.457,.089,c);
  }else if(p.kind==='bench'){
    for(const s of [-1,1])for(const t of [-1,1])b.cyl(s*p.w*.431,.189,t*.202,.032,.024,.378,q.trim,8);
    b.box(0,.306,0,p.w,.127,p.d,q.wood);
    cushion(b,0,.394,0,p.w,.129,p.d,c);
    cases(b,-.118,.465,0,.712,.397,.262,0x6a4832);
  }
}

function enSuite(b,h,r){
  const q=h.style,center=r.u(1.348),z=-2.905;
  const tile=w=>{
    b.panel(0,1.28,0,w,2.528,0xf7f5eb,S.marble,w*.88,2.19);
    b.panel(0,1.91,.006,w,.349,white,S.blue,w/.96,.364);
    b.box(0,2.103,.011,w,.039,.023,q.metal);
    b.box(0,.117,.012,w,.196,.026,stone);
  };
  b.in(center,0,-4.158,0,()=>tile(2.544));
  b.in(center,0,F-.113,PI,()=>{
    tile(2.539);
    b.box(0,1.582,.094,.712,.026,.037,chrome);
    for(const s of [-1,1]){
      b.box(s*.17,1.344,.121,.241,.494,.029,s>0?white:0xd9d4c6);
      b.box(s*.17,1.186,.142,.239,.027,.014,r.color);
    }
  });
  b.in(r.u(.126),0,z,r.face,()=>tile(2.49));
  // Slim return and lintel make the alcove feel separate from the bedroom.
  b.box(r.u(2.612),h.height*.5+1.292,-2.337,.148,h.height-2.584,1.394,q.wall);
  for(const vz of [-1.712,-2.995])b.box(r.u(2.614),1.301,vz,.183,2.602,.064,q.trim);
  b.box(r.u(2.613),2.594,-2.357,.183,.081,1.361,q.trim);
  b.cyl(center,h.height-.073,z,.211,.211,.147,q.metal,14);
  b.cyl(center,h.height-.159,z,.177,.177,.032,0xffefcd,14,S.lamp);
  b.in(center,0,-4.324,PI,()=>painting(b,0,1.738,.035,1.857,1.082,{...q,tile:true},r.suite?3:r.twin?1:2));
}

function bathroom(b,q,r,p){
  if(p.kind==='basin'){
    cabinet(b,0,.485,-.062,1.039,.591,.521,q.wood,q.metal);
    b.box(0,.796,-.021,1.127,.067,.622,ivory,S.marble);
    b.cyl(0,.897,.076,.241,.153,.143,white,16,0,0,.719);
    b.cyl(0,.97,.076,.209,.209,.007,0xd1dde0,16,0,0,.719);
    b.cyl(-.041,1.001,-.127,.019,.021,.363,chrome,10);
    b.box(-.041,1.172,-.071,.029,.031,.146,chrome);
    b.cyl(-.041,1.151,0,.016,.018,.036,chrome,8);
    b.box(0,1.624,-.214,.767,.871,.056,chrome);
    b.panel(0,1.624,-.181,.701,.804,0xb5c6cf);
    b.face([-.264,1.296,-.173],[-.157,1.296,-.173],[.146,1.978,-.173],[.032,1.978,-.173],0xc5d7da);
    for(const s of [-1,1])b.box(s*.443,1.625,-.181,.057,.69,.059,ivory,S.lamp);
    for(let i=0;i<3;i++){
      const x=-.467+i*.071,h=.119+.029*i;
      b.cyl(x,.833+h*.5,-.047,.027,.029,h,i%2?white:0x528269,8);
      b.cyl(x,.847+h,-.047,.017,.017,.035,brass,7);
    }
    for(let i=0;i<3;i++)cushion(b,.352,.864+.062*i,.071,.241,.062,.243,0xe9e5d7,.029);
  }else if(p.kind==='wc'){
    b.ell(0,.223,.05,.227,.221,.319,white,14,6);
    b.cyl(0,.409,.084,.219,.211,.077,0xf3eee1,14,0,0,1.29);
    b.cyl(0,.459,.084,.214,.22,.022,white,16,0,0,1.299);
    cushion(b,0,.543,-.246,.447,.586,.189,white,.039);
    b.cyl(0,.844,-.234,.034,.033,.011,chrome,10);
  }else{
    b.box(0,.062,0,1.037,.123,1.139,ivory);
    b.box(0,.125,0,.91,.032,1.039,0xbdb7a7);
    b.cyl(0,.147,-.129,.073,.073,.011,chrome,10);
    for(const s of [-1,1])b.box(s*.495,1.151,.544,.037,2.102,.047,chrome);
    b.box(0,2.204,.546,1.039,.045,.054,chrome);
    b.box(0,1.245,.551,.991,.113,.009,0xc0d0ce);
    b.box(0,1.362,.551,.991,.032,.009,0xccd6d3);
    b.box(.237,1.213,.603,.023,.34,.074,steel);
    for(const y of [1.052,1.376])b.box(.237,y,.588,.074,.022,.081,chrome);
    b.pane(0,1.166,.549,.941,2.059);
    b.in(-r.side*.5,0,0,-r.side*Q,()=>{
      b.pane(0,1.166,0,1.084,2.059);
      b.box(0,2.204,0,1.105,.043,.052,chrome);
    });
    b.cyl(.156,1.615,-.444,.021,.021,1.181,chrome,8);
    b.box(.156,2.186,-.246,.036,.035,.43,chrome);
    b.cyl(.155,2.144,-.036,.1,.152,.083,chrome,12);
    b.cyl(.155,2.106,-.036,.14,.14,.016,steel,12);
    for(const s of [-1,1])b.ell(.157+s*.097,1.081,-.427,.059,.059,.051,chrome,8,4);
  }
}

export function bedroom(h,b,r){
  const q=h.style,H=h.height;
  enSuite(b,h,r);
  const mid=(r.right+r.left)*.5;
  // Indirect lights in the ceiling and the return beside the entrance.
  for(const s of [-1,1]){
    const x=mid+s*(r.w*.5-.203);
    b.box(x,H-.069,-5.623,.209,.137,7.953,q.wood);
    b.box(x-s*.137,H-.046,-5.623,.068,.084,7.946,0xffecbb,S.lamp);
  }
  pendant(b,r.x,r.z+1.343,H,2.462,q);
  if(r.suite){
    b.in(r.u(.131),0,-5.916,r.face,()=>{
      b.box(0,1.805,.048,1.487,1.146,.089,q.wood);
      b.panel(0,1.805,.097,1.407,1.047,ivory);
      for(const s of [-1,1]){
        b.panel(s*.32,1.801,.107,.547,.872,s>0?r.color:q.base);
        b.arc(s*.32,1.768,.119,.162,.026,.008,q.accent,13,.198,0,2*PI);
        b.ell(s*.32,1.807,.126,.089,.098,.007,q.accent,12,4);
      }
    });
  }
  b.in(r.door.x,0,F-.126,PI,()=>{
    b.box(0,2.752,.031,1.433,.262,.064,q.base);
    words(b,0,2.756,.069,1.273,.106,'RECEÇÃO',ivory,1,6.21);
  });
  roomParts(h,b,r);
}
