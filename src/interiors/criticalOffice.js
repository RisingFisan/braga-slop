import {meetingDeck,meetingStair,meetingRails,meetingWalls} from '../world/sites/criticalMeetings.js';
import {linkFloors,linkStair,linkFraction,recreation,linkDoors,groundWalls,upperWalls,bridgeSides} from '../world/sites/criticalLink.js';
import {wing} from '../world/sites/genesisOffice.js';
import * as T from 'three';
import {rng,TAU} from '../core/math.js';
import {Walker} from '../game/actors.js';
import {lowerWalls,lowerBanks,meetings,trainingParts,officeParts,officeX,officeZ,diningTables,stools,waitingChairs,chairZ,
  chairMid,deskZ,officeDoor,sofa,sofaReturn,waitingWall} from '../world/sites/criticalOffice.js';
import {tint} from '../render/geometry.js';
import {criticalWordmark} from '../landmarks/critical.js';
import {angle,xy} from '../world/sites/tecmaia.js';
import {bathroom,criticalFrame,criticalLocal,criticalAngle,stairFoot,trainingOffsets,trainingZ,receptionLevel,kitchenLevel,kitchenTreads,flights,lowerDrop,downTreads,
  gardenOffice,longRooms,kitchenWindows,shopBays,vestibule,entranceDoors,officeWindows,rearLink,
  officeWallPanels,officeRoof,gardenRoof,gardenCeiling,trainingRoom} from '../world/sites/critical.js';
import {grade} from '../world/sites/tecmaiaTerrain.js';
import {S} from '../render/surfaces.js';
import {regular,words} from '../render/lettering.js';
import {Fittings,potPlant,frame} from './interiorObjects.js';

const white=0xf5f4ed,oak=0xd6a064,iron=0x252c32,silver=0xb6bfc1,blue=0x44597e,orange=0xe85a2c;
const pearl=0xeaeae5,steel=0x829298;
const quarter=Math.PI/2,both=[-1,1];
const timber=(b,x,y,z,w,h,d)=>b.box(x,y,z,w,h,d,oak);
export function parquet(b,x,z,w,d,wood=0xc49364){
  const n=Math.ceil(d/.185),r=rng(278);
  b.box(x,-.032,z,w,.1,d,0xb57a4e);
  for(let i=0;i<n;i++){
    const row=z+(i+.5)*d/n-d/2;
    for(let start=0;start<w;){
      const step=Math.min(w-start,1.3+r()*1.7);
      // Only the top faces are visible. Vary the grain down the board
      // without submitting six faces per plank to every shadow pass.
      const a=x-w/2+start+.001,c=a+step-.002,h=d/n/2-.001;
      const tone=tint(wood,.91+r()*.17),mid=row+(.5-r())*h;
      for(const [u,v,k] of [[row-h,mid,1],[mid,row+h,.975]]){
        const col=tint(tone,k);
        b.face([a,.021,v],[c,.021,v],[c,.021,u],[a,.021,u],
          [col,tint(col,1.036),col,tint(col,.953)]);
      }
      start+=step;
    }
  }
}
function fixture(b,x,y,z,reach){
  (b.indoorLights??=[]).push([...b.xyz(x,y-.05,z),reach]);
}
export function lamp(b,x,y,z,w,d){
  b.box(x,y,z,w,.034,d,0xfffcf1,S.lamp);
  // Sample long continuous strips at intervals. Smaller spots and pendants
  // light only their own area, including the floor below the dining hall.
  const n=Math.ceil(w/4);
  for(let i=0;i<n;i++)fixture(b,x+w*((i+.5)/n-.5),y,z,Math.max(w,d)>1?5.2:3.85);
}

function glazing(b,width,height){
  b.pane(0,height/2,0,width,height);
  const n=Math.ceil(width/1.6);
  for(let i=0;i<=n;i++)b.box(width*(i/n-.5),height/2,0,.052,height,.083,silver);
  for(const y of [.05,height-.05])b.box(0,y,0,width,.1,.09,silver);
  for(const y of [1.32,1.37,1.81])b.box(0,y,0,width,.017,.024,white);
}

function roofLights(b,{x,r,peak,rise,lights},left,right,back,front,height){
  b.in(-officeX,0,-officeZ,0,()=>{
    const panel=(l,h,a,c)=>{
      if(h>l&&c>a)b.box((l+h)/2,height+.07,(a+c)/2,h-l,.14,c-a,white);
    };
    let cursor=back;
    for(const [a,c,t] of lights){
      const top=peak-receptionLevel+.048,edge=top-rise*t;
      const l=Math.max(left,x-r*t),h=x+r*t;
      panel(left,right,cursor,a);
      panel(left,l,a,c);
      panel(h,right,a,c);
      for(const s of both){
        const u=x+s*r*t;
        b.glass.face(b.xyz(x,top,a),b.xyz(x,top,c),b.xyz(u,edge,c),b.xyz(u,edge,a),white);
      }
      // Plaster returns enclose the gap between the pitched roof and
      // the suspended ceiling. Adjacent strips share their open edge.
      for(const u of [l,h]){
        const y=top-rise*Math.abs(x-u)/r;
        b.box(u,(height+y)/2,(a+c)/2,.057,y-height,c-a,white);
      }
      for(const z of [a,c]){
        const next=lights.find(v=>v[0]===z&&z===c||v[1]===z&&z===a);
        const span=next?r*next[2]:0;
        for(const [u,v] of [[l,x-span],[x+span,h]]){
          if(v<=u)continue;
          b.box((u+v)/2,(height+edge)/2,z,v-u,edge-height,.051,white);
        }
      }
      cursor=c;
    }
    panel(left,right,cursor,front);
  });
}

function shell(b){
  // Give the room side of the façade the indoor material. The linings
  // share exactly the same cut-outs as the exterior masonry.
  for(const [left,right,z] of [[12.03,29.6,20.2],[9.2,16.8,-12.6],[18.03,29.6,-12.6],[2.4,9.2,-12.6]]){
    const side=Math.sign(z);
    for(const [x,y,v,w,h] of officeWallPanels(left,right,z,side,7.21))
      b.box(x-officeX,y-receptionLevel,v-officeZ-side*.081,w,h,.014,white);
  }
  for(const {x,y,z,w,h} of officeWindows){
    b.in(x-officeX,y-receptionLevel,z-officeZ,z<0?Math.PI:0,()=>{
      b.pane(0,0,.012,w,h);
      frame(b,0,0,0,w,h,silver,.053,.34);
    });
  }
  b.box(3.78,.006,-.4,20.4,.012,32.8,0x939397,S.asphalt,1.3);
  roofLights(b,officeRoof,9.2,29.6,-12.6,20.2,4.89);
  for(const roof of hallRoofs)roofLights(b,roof,roof.x-roof.r,roof.x+roof.r,gardenOffice.back,gardenOffice.front,gardenCeiling);
  b.in(-11.82,0,7.44,0,()=>glazing(b,2.8,3));
  b.in(-7.62,0,7.44,0,()=>glazing(b,2.4,3.35));
  b.box(-9.62,2.44,7.44,1.66,.08,.096,silver);
  b.pane(-9.62,2.91,7.44,1.6,.89);
  for(const [x,w] of [[-11.82,2.8],[-9.62,1.6],[-7.62,2.4]]){
    b.box(x,2.904,7.521,w,.127,.106,pearl);
    b.box(x,2.77,7.511,w-.046,.154,.023,0xdedbd0);
    b.box(x,2.691,7.511,w-.042,.023,.032,silver);
    b.box(x-w/2+.065,2.352,7.583,.009,1.085,.009,pearl);
  }
  for(const s of both){
    b.box(-9.62+s*.87,1.11,7.52,.04,.62,.045,silver);
    b.box(-9.62+s*.87,1.11,7.36,.04,.62,.045,silver);
  }
  b.in(-6.39,0,-.45,quarter,()=>glazing(b,15.7,3.37));
  for(let z=-15;z<16;z+=3){
    if(z>=-4.55&&z<=.94)continue;
    b.box(3.78,4.76,z,20.4,.24,.14,white);
    b.box(3.78,4.12,z,20.4,.1,.12,white);
    for(let x=-6;x<13;x+=2)for(const s of both)b.beam([x+1,4.15,z],[x+1+s,4.79,z],.069,.069,white);
  }
  for(const x of [-5,0,5,10]){
    for(const [a,c] of [[-16,-5.27],[1.68,15.8]])
      b.tube([[x,3.83,a],[x,3.83,c]],[.218,.218],silver,16);
    for(const z of [-14,-10,-6,3.65,7.65,11.65,15.65]){
      b.tube([[x,3.83,z],[x,3.83,z+.084]],[.235,.235],white,16);
      if(z===-6||z>15)continue;
      for(const s of both)b.box(x+1.15,4.09,z+s*1.41,.016,1.6,.016,silver);
      b.box(x+1.15,3.33,z,.15,.11,3.63,white);
      lamp(b,x+1.15,3.26,z,.114,3.57);
    }
  }
  for(let i=-1;i<=2;i++)b.in(13.98,0,i*6.07-.4,quarter,()=>{
    b.pane(0,1.71,0,5.32,3.22);
    for(let j=-2;j<=2;j++)b.box(j*1.33,1.71,.053,.058,3.22,.093,silver);
    b.box(0,1.46,.053,5.32,.055,.093,silver);
  });
}

function monitor(b,x,y,z,w,variant){
  const h=w*.59;
  b.box(x,y+.017,z,.24,.033,.17,iron);
  b.box(x,y+.2,z,.046,.37,.036,iron);
  b.box(x,y+.37,z,w,h,.042,iron);
  if(variant<0)return;
  b.panel(x,y+.37,z+.023,w-.031,h-.033,variant?0x243546:0xd9e1e4);
  b.panel(x,y+.37+h*.385,z+.025,w-.038,.027,0x356389);
  b.panel(x-w*.35,y+.366,z+.025,w*.187,h-.083,variant?0x152330:0x9babbb);
  for(let i=0;i<6;i++){
    const length=w*(.12+((i*3+variant)%7)*.048);
    b.panel(x-w*.206+length/2,y+.37+h*(.23-i*.096),z+.025,length,.009,i%2?0x7897ad:variant?0xd4ac76:0x637284);
  }
}

function entrance(b){
  const {x,z,side,opening,ceiling}=vestibule;
  b.box(x-officeX,ceiling-.004,z-officeZ,side,.012,side,white);
  b.box(x-officeX-side/2+.088,ceiling/2,22.1-officeZ,.014,ceiling,1.2,white);
  b.box(x-officeX,.012,z-officeZ,side,.004,side,0x414347,S.asphalt,1.3);
  lamp(b,x-officeX,ceiling-.02,z-officeZ,.133,.133);
  b.pane(x-officeX,ceiling/2,z+side/2-officeZ,side,ceiling);
  for(const door of entranceDoors)b.in(door.x-officeX,0,door.z-officeZ,door.a,()=>{
    for(const s of both)b.box(0,2.61,s*.098,side,.42,.009,white);
    for(const s of both)b.pane(s*(side+opening)/4,1.2,0,(side-opening)/2,2.4);
  });
  // The umbrella holders sit against the blind side of the square,
  // leaving the turn at the two glass doors entirely clear.
  const stand=officeParts.find(p=>p.kind==='umbrellaStand');
  for(let i=0;i<4;i++){
    const x=stand.x+(i-1.5)*.294,z=stand.z;
    b.cyl(x,.255,z,.15,.092,.454,pearl,10);
    b.cyl(x,.484,z,.136,.136,.004,steel,10);
    for(let j=0;j<(i===2?3:1);j++){
      const dx=(j-1)*.067;
      b.beam([x,.481,z],[x+dx,.704,z+dx],.074,.095,iron);
      b.cyl(x+dx,.758,z+dx,.014,.014,.134,iron,7);
    }
  }
  const {x:jamb,left,right,height}=officeDoor;
  for(const p of officeParts){
    if(p.kind==='deskWall'||p.kind==='wall'){
      b.box(p.x,p.h/2,p.z,p.w,p.h,p.d,white);
      b.box(p.x,.068,p.z,p.w+.02,.097,p.d+.02,pearl);
    }
    if(p.kind==='leaf'){
      b.box(p.x,height/2,p.z,p.w,height,.058,pearl);
      b.box(p.x-p.w*.38,1.01,p.z,.125,.032,.139,silver);
    }
  }
  b.box(jamb,(3+height)/2,(right+left)/2,.24,3-height,right-left,white);
  b.box(jamb,height,(right+left)/2,.27,.046,right-left,silver);
  const hose=officeParts.find(p=>p.kind==='fireCabinet');
  b.in(hose.x,0,hose.z,0,()=>{
    b.box(0,1.43,0,.81,.8,.17,0x99362c);
    b.panel(0,1.43,.09,.75,.73,0xb24737);
    b.box(-.25,1.43,.105,.053,.16,.044,iron);
    b.cyl(-.28,.958,0,.048,.048,.16,0x9a3023,10);
  });
  b.in(jamb-.12,0,deskZ,quarter,()=>{
    for(const s of both)poster(b,s*.453,1.806,.023,s>0?0xe8b246:0xd74768);
    for(const x of [-1.02,1.34]){
      b.box(x,1.453,.034,.174,.159,.05,x>0?iron:0xad2921);
      b.panel(x,1.476,.061,.116,.039,x>0?0x7b98ba:white);
      b.panel(x,1.649,.009,.147,.115,0x9e2217);
    }
    b.cyl(1.69,1.053,.237,.013,.013,2.07,iron,7);
    b.cyl(1.69,2.101,.237,.141,.032,.105,white,12);
    fixture(b,1.69,2.173,.237,2.3);
  });
  for(const z of [deskZ-1.09,deskZ,deskZ+1.09]){
    b.cyl(-2.51,2.849,z,.006,.006,.302,white,6);
    b.cyl(-2.51,2.413,z,.022,.022,.574,white,9);
    b.cyl(-2.51,2.119,z,.023,.023,.017,white,9,S.lamp);
    fixture(b,-2.51,2.119,z,2.7);
  }
}

function poster(b,x,y,z,tone){
  b.box(x,y,z,.681,.977,.034,iron);
  b.panel(x,y,z+.019,.644,.943,pearl);
  b.panel(x,y+.019,z+.022,.604,.867,tone);
  // Colour blocks, pin and shoe silhouettes. Leave the fine copy blank.
  b.panel(x-.228,y+.381,z+.026,.078,.073,white);
  b.panel(x-.228,y+.381,z+.03,.062,.057,tone);
  b.panel(x+.018,y-.086,z+.026,.315,.056,0x253d56);
  if(tone===0xd74768){
    b.disc(x+.213,y-.072,z+.031,.053,0xf5c245);
    b.disc(x+.213,y-.072,z+.034,.023,tone);
    b.tri([x+.168,y-.095,z+.032],[x+.213,y-.168,z+.032],[x+.258,y-.095,z+.032],0xf5c245);
  }else if(tone===0xe8b246){
    b.beam([x-.236,y-.144,z+.031],[x+.144,y-.248,z+.031],.025,.009,iron);
    b.beam([x+.144,y-.248,z+.031],[x+.245,y-.143,z+.031],.022,.009,iron);
    b.beam([x+.211,y-.169,z+.032],[x+.281,y-.395,z+.032],.044,.009,orange);
  }
  for(let i=0;i<3;i++)b.panel(x-.191,y-.307-i*.034,z+.03,.143-i*.016,.017,i?iron:white);
}
function waitingPlant(b,x,z,tall){
  // The two lobby planters are tapered square tubs with stone mulch.
  const r=rng(tall?88:13);
  b.in(x,0,z,0,()=>{
    b.cyl(0,.274,0,.341,.254,.513,iron,4,0,quarter/2);
    b.box(0,.532,0,.434,.014,.434,0xd7c3a2);
    for(let i=0;i<35;i++)b.cyl(r()*.372-.186,.543,r()*.372-.186,.027,.039,.025,i%2?white:0xb8a897,5);
    for(const [u,y,v] of tall?[[0,1.96,0],[.095,1.625,-.06],[-.079,1.46,.045]]:[[0,2.1,0]]){
      b.tube([[0,.54,0],[0,y*.84,0],[u,y,v]],[.045,.036,.022],0x725335,7);
      for(let j=0;j<24;j++){
        const a=j*2.4,reach=.187+r()*.396,lift=.055+r()*.358;
        const point=(d,h,w)=>[u+Math.sin(a)*d+Math.cos(a)*w,y+h,v+Math.cos(a)*d-Math.sin(a)*w];
        const base=point(0,-.055,0),tip=point(reach,lift-(tall?.17:.52),0);
        const mid=point(reach*.56,lift,0),tone=[0x47612c,0x597330,0x305128,0x7d9132][j%4];
        for(const s of both){
          const edge=point(reach*.51,lift-.028,s*.038);
          b.tri(base,edge,mid,tone);
          b.tri(edge,tip,mid,tone);
          b.tri(mid,edge,base,tint(tone,.92));
          b.tri(mid,tip,edge,tint(tone,.92));
        }
      }
    }
  });
}
function waitingArea(b){
  const amber=0xe6a13a;
  b.box(7.305-officeX,.066,waitingWall,4.11,.089,.028,pearl);
  const wall=officeParts.find(p=>p.kind==='return');
  b.box(wall.x,1.5,wall.z,.17,3,wall.d,white);
  b.box(wall.x,.068,wall.z,.19,.096,wall.d,pearl);
  b.in(sofa.x,0,sofa.z,0,()=>{
    b.box(0,.191,0,sofa.w,.272,.823,0xd88e25);
    b.box(1.41,.389,0,.17,.644,sofa.d,amber);
    for(let i=0;i<3;i++){
      const x=-1.025+i*.94;
      b.box(x,.392,-.048,.935,.137,.706,0xedab46);
      b.beam([x,.462,.197],[x,.862,.316],.935,.19,amber);
    }
    b.box(-1.394,.616,-.024,.19,.484,.791,amber);
  });
  b.in(sofaReturn.x,0,sofaReturn.z,quarter,()=>{
    b.box(0,.191,0,sofaReturn.w,.272,.823,0xd88e25);
    b.box(-1.205,.389,0,.17,.644,sofa.d,amber);
    for(const s of both){
      b.in(0,0,sofaReturn.x-wall.x-.09,Math.PI,()=>poster(b,s*.537,1.796,.018,s<0?0x388998:0x736996));
      const x=.085+s*.602;
      b.box(x,.392,-.048,1.199,.137,.706,0xedab46);
      b.beam([x,.462,.197],[x,.862,.316],1.198,.19,amber);
    }
  });
  const table=officeParts.find(p=>p.kind==='glassTable');
  b.in(table.x,0,table.z,quarter,()=>{
    for(const s of both){
      for(const end of both)b.box(s*.645,.211,end*.265,.018,.366,.018,silver);
      b.box(s*.645,.031,0,.018,.018,.55,silver);
    }
    b.box(0,.406,0,table.w,.032,table.d,iron);
    for(let i=0;i<3;i++)b.in(-.49+.46*i,.434,0,.216*i,()=>{
      b.box(0,0,0,.236,.026,.267,white);
      b.box(0,.015,0,.22,.004,.25,i===1?0x637b99:0x3b4146);
      b.box(.061,.019,0,.048,.005,.215,i===2?orange:pearl);
      b.box(-.037,.019,.04,.081,.005,.118,i===0?silver:0xc9a87a);
    });
  });
  b.cyl(chairMid,.456,chairZ,.29,.29,.052,pearl,20);
  b.box(chairMid,.499,chairZ,.203,.032,.148,0xb87a4a);
  for(const s of both)for(const t of both)timber(b,chairMid+s*.175,.221,chairZ+t*.128,.036,.44,.036);
  for(const [x,z,r] of [[sofaReturn.x+1.23,sofaReturn.z,.474],[chairMid,chairZ,.374]]){
    fixture(b,x,2.273,z,3.8);
    const p=(a,y)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
    for(let i=0;i<36;i++){
      const a=i*TAU/36,c=a+TAU/36;
      b.beam(p(a,2.32),p(c,2.32),.072,.081,white);
      b.beam(p(a,2.273),p(c,2.273),.069,.016,0xffefd7,S.lamp);
      if(i%12===0)b.beam(p(a,2.36),p(a,3),.008,.008,silver);
    }
  }
}

function reception(b){
  parquet(b,-9.82,9.725,6.8,4.65);
  parquet(b,7.225-officeX,18-officeZ,3.95,3.5);
  parquet(b,-3.446,12.58,5.948,6.84);
  b.box(-9.82,3.11,12.375,6.8,.22,9.95,white);
  b.box(-13.22,3.32,13.6,.18,.64,4.4,white);
  b.box(-3.42,3.11,11.7,6,.22,8.6,white);
  b.box(-3.42,3.41,7.44,6,.84,.093,white);
  for(const x of [-11,-8,-5,-2])for(const z of [9,12,15])lamp(b,x,2.997,z,.095,.095);

  b.box(-5,2.964,15.92,2.84,.288,.16,white);
  b.in(-2.44,0,deskZ,quarter,()=>{
    b.box(0,.089,0,3.61,.136,.773,0x96602e);
    b.box(0,.628,.29,3.68,1.004,.21,0xb67432);
    b.box(0,.385,.414,3.57,.412,.037,0xc8873f);
    for(const y of [.137,1.125])b.box(0,y,0,3.72,.082,.96,0xc28b47);
    for(const s of both)b.box(s*1.817,.629,0,.086,.91,.96,0xc28b47);
    words(b,0,.779,.401,2.18,.349,'CRITICAL',0x6a3914,1);
    words(b,-.012,.795,.445,2.18,.349,'CRITICAL',0xad6b25,1);
    words(b,0,.394,.435,2.22,.138,'MANUFACTURING',0x603411,regular,9);
    timber(b,0,.762,-.184,3.6,.045,.696);
    for(const x of [-.072,.512])b.in(x,.784,-.52,Math.PI,()=>monitor(b,0,0,0,.57,0));
    b.box(.22,.463,-1.15,.531,.104,.523,iron);
    b.box(.22,.901,-1.389,.506,.841,.101,iron);
    b.cyl(.22,.231,-1.15,.047,.047,.421,steel,8);
    for(const [i,tone] of [0xa45231,0x38b3c9,0xc73a44,0x294e82].entries())
      b.ell(-1.56+i*.095,1.214,-.364,.036,.051,.036,tone,8,4);
  });
  const kiosk=officeParts.find(p=>p.kind==='kiosk');
  b.in(kiosk.x,0,kiosk.z,kiosk.a,()=>{
    b.box(0,.032,0,.93,.056,.67,iron);
    b.beam([0,.045,-.216],[0,.91,.134],.67,.132,iron);
    const tile=(x,y,w,h,d,c)=>{
      const p=(s,t)=>[x+s*w/2,1.111+Math.SQRT1_2*(y+t*h/2+d),-.044+Math.SQRT1_2*(d-y-t*h/2)];
      b.face(p(-1,-1),p(1,-1),p(1,1),p(-1,1),c);
    };
    b.beam([0,.86,.207],[0,1.362,-.295],1.08,.105,iron);
    tile(0,0,.998,.64,.056,0x197eaf);
    tile(-.106,0,.726,.536,.06,0x94d1e8);
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)
      tile(-.36+i*.125,.153-j*.153,.074,.11,.064,i===j?0x357284:0x629eb9);
    tile(.365,0,.174,.537,.06,0x24639a);
  });
  for(const x of waitingChairs){
    timber(b,x,.384,chairZ,.72,.059,.67);
    b.box(x,.434,chairZ,.705,.066,.647,0x194350);
    b.beam([x,.431,chairZ-.272],[x,.941,chairZ-.376],.691,.083,0x194350);
    for(const s of both){
      timber(b,x+s*.36,.626,chairZ,.049,.043,.66);
      for(const t of both)b.beam([x+s*.383,.021,chairZ+t*.392],[x+s*.36,.611,chairZ+t*.283],.038,.041,oak);
    }
  }
  entrance(b);
  waitingArea(b);
}

export function workstation(b){
  b.box(0,.745,0,4.76,.062,1.52,white);
  b.box(0,.956,0,4.72,.396,.043,0xc0c7ca);
  for(const x of [-2.26,0,2.26])b.box(x,.385,0,.085,.73,1.33,white);
  for(const s of both)for(let i=-1;i<=1;i++)b.in(i*1.56,0,0,s===1?0:Math.PI,()=>{
    monitor(b,-.24,.78,.26,.66,i);
    b.in(.387,.78,.304,-.193,()=>monitor(b,0,0,0,.56,s<0?i+1:1-i));
    b.box(0,.796,.589,.43,.031,.15,iron);
    b.ell(.33,.808,.59,.041,.027,.059,iron,8,4);
    b.cyl(-.56,.84,.55,.043,.039,.127,i?white:blue,9);
    b.cyl(-.56,.907,.55,.038,.038,.008,0x4c3128,9);
    b.box(.59,.362,.49,.358,.672,.49,0xdedfdc);
    for(let j=0;j<3;j++)b.box(.59,.207+j*.18,.741,.147,.025,.018,silver);
    b.box(0,.46,1.119,.53,.106,.5,iron);
    b.beam([0,.484,1.302],[0,1.114,1.39],.503,.07,iron);
    b.beam([0,.574,1.355],[0,1.061,1.428],.424,.031,0x384148);
    b.box(0,1.119,1.397,.062,.197,.058,iron);
    b.ell(0,1.199,1.396,.207,.09,.078,iron,10,5);
    for(const k of both){
      b.box(k*.282,.567,1.15,.036,.258,.047,iron);
      b.box(k*.282,.681,1.15,.065,.044,.276,iron);
    }
    b.cyl(0,.266,1.12,.044,.046,.38,silver,8);
    for(let j=0;j<5;j++)b.in(0,0,1.12,TAU*j/5,()=>{
      b.box(.147,.104,0,.3,.034,.044,silver);
      b.cyl(.285,.061,0,.045,.045,.084,iron,7);
    });
  });
}

function pod(b,round){
  if(round){
    for(const s of both)timber(b,s*1.555,1.425,0,.69,2.85,1.05);
    // Four pieces around a true circular aperture, lined in padded segments.
    for(let j=0;j<4;j++){
      const points=[],a=quarter*j;
      const edge=(t,r)=>[r*Math.cos(t),1.425+r*Math.sin(t)];
      for(let i=0;i<=12;i++)points.push(edge(a+quarter*i/12,.896));
      const corners=[[1.21,1.425],[0,2.85],[-1.21,1.425],[0,0]];
      points.push(corners[(j+1)%4],[j===0||j===3?1.21:-1.21,j<2?2.85:0],corners[j]);
      b.poly(points,0,1.05,0xb09273);
    }
    // Radial cushions in the through-seat with the light in the crown.
    const count=24,step=TAU/count;
    b.arc(0,1.425,0,.858,.041,1.043,0x783626,48,.858,0,TAU);
    for(let j=0;j<count;j++){
      const a=j*step;
      b.arc(0,1.425,0,.791,.101,1.067,j%2?0xd85035:0xda573d,3,.791,a+.009,a+step-.009);
      b.arc(0,1.425,0,.782,.018,1.034,0xe26648,2,.782,a+.025,a+step-.025);
    }
    b.box(0,2.214,0,.083,.045,.969,silver);
    lamp(b,0,2.187,0,.061,.935);
    return;
  }
  timber(b,0,1.425,-1.19,3.2,2.85,.14);
  timber(b,0,2.706,0,3.2,.288,2.52);
  for(const s of both){
    timber(b,1.497*s,1.33,0,.206,2.66,2.52);
    b.box(1.31*s,1.36,0,.164,2.37,2.22,orange);
    b.box(1.032*s,.479,0,.642,.117,2.21,orange);
    b.box(1.032*s,.36,0,.642,.12,2.21,white);
  }
  timber(b,0,.784,0,1.03,.08,1.75);
  b.box(0,.394,0,.097,.78,1.37,silver);
  lamp(b,0,2.535,0,1.36,.157);
  for(const s of both)b.pane(1.33*s,1.29,1.247,.14,2.58);
  frame(b,0,1.29,1.247,2.8,2.58,silver);
}

function meetingRooms(b){
  const h=meetingDeck-.18;
  for(const p of officeParts)if(p.kind==='partition')b.in(p.x,0,p.z,p.a,()=>{
    if(!p.a)glazing(b,p.w,h);
    else{
      b.box(0,h/2,0,p.w,h,.17,white);
      b.box(0,.069,0,p.w,.138,.19,pearl);
    }
  });
  for(const [x,z,a] of meetings){
    const l=x<20?9.25:22.25,r=x<20?16.75:29.6;
    b.box((l+r)/2-officeX,h+.09,2.375-officeZ,r-l,.18,5.25,white);
    for(const floor of [0,meetingDeck]){
      const head=floor?4.89-meetingDeck:h;
      b.box(x-officeX+Math.sign(a)*2.93,floor+head/2,z-officeZ,.16,head,2.82,white);
      b.in(x-officeX,floor,z-officeZ,a,()=>b.in(3.06,0,13.65,0,()=>meetingFurniture(b,head,floor>0)));
    }
  }
  b.in(-officeX,0,-officeZ,0,()=>meetingFlight(b));
}

function meetingFlight(b){
  const {x,half,start,end,count}=meetingStair;
  const depth=(end-start)/count,step=meetingDeck/count,height=4.89-meetingDeck;
  const landing=(end+5)/2;
  b.box(x,meetingDeck-.09,landing,5.5,.18,5-end,white);
  b.box(x,meetingDeck+.006,landing,5.5,.012,5-end,0x939397,S.asphalt);
  for(const u of [17.42,19.5,21.58])lamp(b,u,meetingDeck-.21,landing,.12,.12);
  for(let i=0;i<count;i++){
    const z=start+depth*(i+.5),y=(i+1)*step;
    b.box(x,y-.033,z,half*2,.066,depth+.019,white);
    b.box(x,y-.018,z-depth/2,half*2,.026,.023,pearl);
  }
  for(const s of both){
    const u=x+s*half;
    b.beam([u,.03,start],[u,meetingDeck-.06,end],.09,.22,white);
    b.beam([u,1.08,start],[u,meetingDeck+1.01,end],.044,.052,silver);
    b.box(u,.56,start,.042,1.12,.054,silver);
    b.box(u,meetingDeck+.48,end,.046,1.09,.052,silver);
    for(let j=0;j<4;j++){
      const point=(k,y)=>b.xyz(u,y+meetingDeck*k/4,start+(end-start)*k/4);
      b.glass.face(point(j,.05),point(j+1,.05),point(j+1,1.03),point(j,1.03),white);
    }
  }
  for(const [u,v,w] of meetingRails){
    b.pane(u,meetingDeck+.5,v,w,1);
    b.box(u,meetingDeck+1,v,w,.043,.051,silver);
  }
  for(const [u,v,w,d] of meetingWalls)b.in(u,meetingDeck,v,d>w?quarter:0,()=>{
    if(d>w){
      b.box(0,height/2,0,d,height,.17,white);
    }else{
      const n=Math.ceil(w/1.82);
      b.pane(0,height/2,0,w,height);
      for(let j=0;j<=n;j++)b.box(w*(j/n-.5),height/2,0,.048,height,.086,pearl);
      b.box(0,.038,0,w,.076,.09,silver);
    }
  });
  for(const u of [16.75,22.25])for(const v of [3.2,4.4])
    b.box(u,meetingDeck+height/2,v,.226,height,.061,silver);
  for(const u of [13,26]){
    b.box(u,meetingDeck-.075,-.29,7.36,.22,.11,pearl);
    for(const s of both)b.box(u+s*2.7,3.72,-1.62,.012,1.7,.012,steel);
    b.box(u,2.865,-1.62,6.83,.045,.052,pearl);
    lamp(b,u,2.836,-1.62,6.8,.044);
  }
  // Transverse air supply with round radial outlets above the glass wall.
  for(const v of [-1.07,5.88]){
    b.tube([[9.23,3.83,v],[29.56,3.83,v]],[.224,.224],silver,20);
    for(let u=10.4;u<29;u+=2.68){
      b.tube([[u,3.83,v],[u+.065,3.83,v]],[.24,.24],pearl,20);
      b.cyl(u+.5,3.566,v,.108,.108,.246,silver,14);
      b.cyl(u+.5,3.435,v,.216,.216,.066,silver,18);
      for(let j=0;j<12;j++)b.in(u+.5,3.399,v,j*Math.PI/12,()=>b.box(.125,0,0,.129,.006,.02,iron));
    }
  }
}

function meetingFurniture(b,head,upper){
  b.box(-3.06,.782,-13.65,1.2,.066,3.77,white);
  for(const s of both){
    b.box(-3.06,.39,-13.65+s*1.57,.96,.78,.071,white);
    for(const z of [-14.8,-13.65,-12.5]){
      b.box(-3.06+s*.89,.48,z,.51,.085,.53,iron);
      b.box(-3.06+s*1.137,.75,z,.079,.593,.53,upper?iron:white);
      b.cyl(-3.06+s*.89,.24,z,.061,.061,.48,silver);
      for(const t of both){
        b.box(-3.06+s*.92,.588,z+t*.266,.038,.226,.029,silver);
        b.box(-3.06+s*.94,.7,z+t*.266,.37,.036,.035,silver);
        b.box(-3.06+s*.89,.06,z+t*.182,.49,.032,.04,steel);
      }
    }
  }
  b.box(-3.06,1.393,-16.46,2.42,1.39,.112,iron);
  b.panel(-3.06,1.393,-16.39,2.32,1.29,upper?0x18202a:0x85bee2);
  for(const s of both)b.box(-3.06+s*.061,head-.096,-13.6,.01,.192,.01,silver);
  b.box(-3.06,head-.192,-13.6,.151,.078,2.84,white);
  lamp(b,-3.06,head-.245,-13.6,.121,2.74);
  for(const s of both){
    b.in(-3.06+s*.36,.82,-13.65+s*.53,-s*quarter,()=>{
      b.box(0,.022,0,.43,.026,.29,silver);
      b.box(0,.151,-.139,.43,.282,.022,iron);
      b.panel(0,.151,-.126,.396,.251,0x75b4cc);
      b.box(0,.039,0,.36,.011,.158,iron);
    });
  }
}

const hallRoofs=[2,1,0].map(i=>({...gardenRoof,x:gardenRoof.x-2*i*gardenRoof.r}));
function hallServices(b){
  // Exposed white trusses span the three gables above the workstation rows.
  const {left,right,back,front}=gardenOffice;
  const span=right-left;
  for(let z=back+2.6;z<front;z+=5.05){
    b.box((left+right)/2,4.59,z,span,.17,.13,white);
    b.box((left+right)/2,3.98,z,span,.12,.12,white);
    for(let i=0;i<15;i++)for(const s of both){
      const x=left+(i+.5)*span/15;
      b.beam([x,4,z],[x+s*span/30,4.6,z],.061,.066,white);
    }
  }
  for(const roof of hallRoofs){
    const x=roof.x+1.6;
    b.tube([[x,3.74,back],[x,3.74,front]],[.204,.204],silver,14);
    for(let z=back+1;z<front;z+=3.2){
      b.tube([[x,3.74,z],[x,3.74,z+.064]],[.222,.222],white,14);
      for(const s of both){
        const u=roof.x+s*2.52;
        if(z>7.05&&u<-6)continue;
        b.box(u,3.366,z,.135,.112,3.094,pearl);
        for(const t of both)b.box(u,3.99,z+t*1.35,.014,1.15,.014,steel);
        lamp(b,u,3.298,z,.11,3.028);
      }
    }
  }
  // Returns above the low teaching suites, glazed court and server room.
  b.box(-17,3.9,13.6,21.8,1.82,.19,white);
  b.box(-1.83,3.9,13.6,8.46,1.82,.19,white);
  b.box(2.32,3.9,.5,.16,1.82,26.2,white);
  b.box(-27.82,3.9,11.06,.16,1.82,5.08,white);
}
function washroom(b){
  const {left,right,front,back,door,opening}=bathroom;
  const mid=(front+back)/2;
  b.box((left+2.4)/2,3.075,mid,2.4-left,.15,front-back,white);
  b.box((left+2.4)/2,kitchenLevel/2,front,2.4-left,kitchenLevel,.18,white);
  b.box((left+right)/2,.016,mid,right-left,.012,front-back,0xb7b9b8,S.graniteFloor);
  lamp(b,-1,2.98,mid,.39,.39);
  lamp(b,1.29,2.98,mid,.14,.14);
  b.box(right,2.61,door,.2,.78,opening,0xb6b5b2);
  for(const s of both)b.box(right,1.11,door+s*opening/2,.24,2.22,.056,white);
  b.box(right,2.2,door,.24,.055,opening,white);
  for(const p of officeParts){
    const x=p.x+officeX,z=p.z+officeZ;
    if(p.kind==='bathWall')b.box(x,1.5,z,p.w,3,p.d,0xb6b5b2);
    if(p.kind==='bathLeaf'){
      b.box(x,p.h/2,z,p.w,p.h,p.d,0xa7a6a4);
      b.box(x-.32,1.02,z,.165,.034,.195,steel);
    }
    if(p.kind==='basin'){
      b.box(x,.46,z,.72,.74,.43,pearl);
      b.box(x,.84,z,p.w,.1,p.d,white);
      b.ell(x,.89,z+.037,.28,.009,.15,0xc0caca,18,4);
      b.cyl(x,.972,z-.166,.024,.024,.165,steel);
      b.box(x,1.05,z-.1,.048,.036,.151,silver);
      b.box(x,1.54,back+.128,.75,.86,.036,0x97b1bc);
      lamp(b,x,2.03,back+.16,.69,.07);
    }
    if(p.kind==='toilet'){
      b.box(x-.236,.438,z,.19,.79,.446,white);
      b.cyl(x+.087,.215,z,.19,.149,.408,pearl,14);
      b.ell(x+.075,.39,z,.324,.09,.221,white,16,6);
      b.ell(x+.075,.464,z,.228,.018,.138,0xb7c4c6,16,4);
    }
  }
}

function gardenWorkspaces(b){
  b.in(-officeX,0,-officeZ,0,()=>{
    const {left,back,front}=gardenOffice;
    for(const [x,z,w,d] of [[(left+2.4)/2,(front+back)/2,2.4-left,front-back],
      [5.8,(rearLink.front+rearLink.back)/2,6.8,rearLink.front-rearLink.back]]){
      b.box(x,-.036,z,w,.097,d,0x939397,S.asphalt,1.3);
      if(x>2.4)b.box(x,3.075,z,w,.15,d,white);
      if(x>2.4)for(let v=z-d/2+1.4;v<z+d/2;v+=3.2)lamp(b,x,2.975,v,w-.74,.102);
    }
    hallServices(b);
    b.box(-31.45,-.036,11.07,7.1,.097,5.06,0x939397,S.asphalt);
    b.box(-31.45,3.075,11.07,7.1,.15,5.06,white);
    b.box(-31.45,1.5,13.6,7.1,3,.18,white);
    b.box(left+.16,2.39,-10.63,.02,4.78,38.34,white);
    b.box(-12.75,2.39,back+.16,30.3,4.78,.02,white);
    b.box(2.24,2.39,-21.2,.02,4.78,17.2,white);
    for(let i=0;i<5;i++){
      const u=3.46+i*1.14;
      b.box(u,1.08,-7.05,.94,2.16,1.05,iron);
      for(let j=0;j<12;j++){
        b.box(u,.21+j*.15,-6.52,.83,.116,.03,steel);
        b.box(u+.32,.21+j*.15,-6.5,.04,.021,.01,0x74c999,S.lamp);
      }
    }
    b.in(2.4,0,3.75,quarter,()=>glazing(b,15.7,3));
    b.in(5.8,0,-4.1,0,()=>glazing(b,6.8,3));
    b.box(2.4,2.827,3.75,.152,.358,15.7,white);
    washroom(b);
  });
}

// Floor and soffit use the same cuts. Nothing spans the two flights.
function trainingPartition(b){
  const {front,back,right,windows,door}=trainingRoom;
  const r=.675,y=1.498;
  // Split each reveal at the diagonals so the aperture stays open on
  // both faces. The glass sits in the middle of the white return.
  b.in(right,0,0,quarter,()=>{
    const fill=(a,c)=>b.box((a+c)/2,1.5,0,c-a,3,.161,white);
    let start=front;
    for(const z of windows){
      fill(start,z-r);
      start=z+r;
      for(const s of both){
        const edge=s>0?3:0;
        const points=[[z-r,edge],[z+r,edge]];
        for(let i=0;i<=24;i++){
          const a=Math.PI*i/24;
          points.push([z+r*Math.cos(a),y+s*r*Math.sin(a)]);
        }
        b.poly(points,0,.161,white);
      }
      b.arc(z,y,0,r-.021,.026,.172,0xd5d5cf,48,r-.021,0,TAU);
      b.glass.in(...b.xyz(z,y,0),Math.atan2(b.sn,b.cs),g=>g.disc(0,0,0,r-.013,white,48));
    }
    fill(start,door[0]);
    fill(door[1],back);
    const width=door[1]-door[0],x=(door[0]+door[1])/2;
    b.box(x,2.66,0,width,.68,.161,white);
    b.box(x,2.313,0,width,.046,.202,silver);
    for(const u of door)b.box(u,1.156,0,.045,2.314,.202,silver);
  });
}

function trainingChair(b){
  b.box(0,.419,0,.484,.048,.482,white);
  b.box(0,.45,0,.46,.026,.452,0xc84837);
  b.beam([0,.438,-.215],[0,.878,-.259],.472,.036,pearl);
  for(const s of both)for(const t of both)
    b.beam([s*.224,.024,t*.222],[s*.175,.41,t*.162],.022,.022,silver);
}

function trainingTable(b){
  b.box(0,.742,0,.613,.052,1.477,white);
  for(const s of both){
    b.box(0,.399,s*.572,.068,.636,.076,pearl);
    b.box(0,.086,s*.572,.586,.051,.062,white);
    for(const k of both)b.cyl(k*.255,.046,s*.572,.034,.034,.052,iron,7);
  }
}

function workshop(b){
  const {left,right,front,back,rise,tread,platform}=trainingRoom;
  const x=(left+right)/2,w=right-left,stage=2*rise,carpet=0x57595b;
  for(const p of trainingParts){
    if(p.kind==='trainingWall')b.box(p.x,1.5,p.z,p.w,3,.16,white);
    if(p.kind==='trainingTable'){
      b.copy(p.kind,p.x,0,p.z,0,trainingTable);
      b.in(p.x,.769,p.z,p.x<x?quarter:-quarter,()=>{
        b.box(.346,.011,.035,.272,.019,.195,pearl);
        b.box(.346,.026,.067,.152,.014,.014,blue);
        b.box(.276,.024,-.024,.071,.008,.072,0xf7d13e);
        b.cyl(.084,.071,-.154,.043,.033,.137,white,10);
        b.cyl(.084,.139,-.154,.039,.039,.005,0x76513a,10);
        b.box(-.34,.012,0,.344,.024,.237,steel);
        b.box(-.34,.026,-.036,.319,.006,.132,iron);
        b.beam([-.34,.017,-.114],[-.34,.23,-.15],.349,.014,iron);
      });
    }
    if(p.kind==='trainingChair')b.copy(p.kind,p.x,0,p.z,p.a,trainingChair);
    if(p.kind==='lectern')b.in(p.x,stage,p.z,0,()=>{
      b.box(0,.489,0,p.w,.883,p.d,pearl);
      b.box(0,.044,0,p.w-.12,.086,p.d-.09,iron);
      b.box(0,.501,.345,1.068,.359,.032,0xe3f6ff,S.lamp);
      b.box(0,.501,.37,1.022,.318,.04,0x163154);
      criticalWordmark(b,0,.501,.392,.202,white);
      b.box(.29,.952,0,.385,.026,.242,steel);
      b.beam([.29,.963,.109],[.29,1.201,.147],.383,.018,steel);
      b.box(-.281,.994,.09,.43,.115,.214,silver);
      b.disc(-.281,.994,.2,.031,iron);
    });
  }
  {
    trainingPartition(b);
    b.box(x,3.075,(front+back)/2,w,.15,back-front,white);
    b.box(x,.013,(front+back)/2,w,.017,back-front,0x777878,S.asphalt,1.3);
    for(const [end,h] of [[platform,stage],[platform+tread,rise]]){
      const start=h===stage?front:platform;
      b.box(x,h/2,(start+end)/2,w,h,end-start,carpet);
      b.box(x,h+.002,end-.012,w,.008,.024,steel);
    }
    // Projection and writing surfaces are blank between sessions.
    b.box(x,1.958,front+.092,2.657,1.486,.013,0xc0d9da);
    b.box(x,2.731,front+.121,2.804,.057,.085,pearl);
    b.box(left+.03,1.479,6.51,.059,1.434,3.54,0xcbd6d1);
    for(const s of both)b.box(left+.061,1.479+s*.701,6.51,.02,.026,3.54,silver);
    for(const u of [left+.025,right-.142])b.box(u,2.619,6.37,.054,.428,7.23,pearl);
    const random=rng(521);
    for(const u of [left+.025,right-.112])for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const z=8.24+i*.297,y=1.437+j*.253;
      b.box(u,y,z,.011,.245,.281,0xe6e5e0);
      for(let k=0;k<3;k++)b.box(u+Math.sign(x-u)*(.01+k*.003),y+random()*.151-.076,
        z+random()*.211-.105,.002,.078,.073,k===0?0xf8dd44:0xe7d332);
    }
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      const u=x+(i-3.5)*.331,y=1.329+j*.296;
      b.box(u,y,back-.089,.317,.279,.009,pearl);
      for(let k=0;k<3;k++)b.box(u+random()*.23-.115,y+random()*.205-.102,
        back-.098-k*.003,.067,.067,.002,k===1?0xe2d43c:0xf1df63);
    }
    for(const z of [3.39,6.42,9.45]){
      for(const s of both)b.box(x+s*2.08,2.955,z,.454,.085,.116,steel);
      b.box(x,2.938,z,w-.182,.082,.064,pearl);
      b.box(x,2.876,z+.55,w-.41,.118,.128,pearl);
      lamp(b,x,2.81,z+.55,w-.452,.094);
      b.box(x,2.95,z-.58,.805,.083,.792,pearl);
      for(const s of both)b.box(x+s*.311,2.901,z-.58,.056,.016,.539,steel);
      for(let j=-4;j<=4;j++)b.box(x,2.904,z-.58+j*.054,.49,.014,.026,silver);
    }
  }
}

function upperSlabs(draw){
  const {left,back,front,right}=longRooms;
  for(const [l,r,a,c] of [[left,right,back,front],[right,5.25,16.25,18.8],[right,2.5,15.05,16.25]])
    draw((l+r)/2,(a+c)/2,r-l,c-a);
}

function kitchenWall(b,left,right,front){
  // The outside face projects over the shops. Line the deep openings all
  // the way back to the kitchen, with a square sash at the room side.
  const sill=1.276,head=2.416,mid=(sill+head)/2;
  const pier=(l,r)=>b.box((l+r)/2,mid,front+.321,r-l,head-sill,.972,white);
  b.box((left+right)/2,(head+2.96)/2,front+.321,right-left,2.96-head,.972,white);
  b.box((left+right)/2,1.168,front+.321,right-left,.216,.972,white);
  b.box((left+flights.well)/2,.532,front-.124,flights.well-left,1.065,.08,white);
  b.box((left+flights.well)/2,.065,front-.18,flights.well-left,.093,.037,0xcac1ae);

  let start=left;
  for(const u of kitchenWindows){
    pier(start,u-.538);
    start=u+.538;
    b.pane(u,2.04,front+.946,1.046,1.5);
    frame(b,u,mid,front-.078,1.038,1.097,0xd3d1c9,.047,.094);
    frame(b,u,mid,front-.045,.959,1.016,silver,.033,.052);
    b.box(u,sill,front+.282,1.184,.035,1.102,pearl);
    b.box(u-.482,mid,front-.147,.019,.131,.045,iron);
  }
  pier(start,right);
  b.box(-12.75,2.041,front-.19,.676,.598,.045,iron);
  b.box(-12.75,2.041,front-.218,.627,.55,.013,0xbfbeb6);
  b.box(-12.75,2.041,front-.23,.521,.447,.014,0x939998);
}

function plantedPanel(b,u,i){
  b.box(u,1.381,13.913,2.68,2.686,.189,0x324924);
  const r=rng(245+i);
  // Folded blades give the hanging leaves a silhouette at grazing angles.
  for(let j=0;j<320;j++){
    const x=u-1.19+r()*2.38,y=.365+r()*2.236;
    const tone=[0x47612a,0x668338,0x367144,0x285235,0x8c9f49][j%5];
    for(let k=-1;k<=1;k++){
      const dx=k*(.045+r()*.119),v=14.078+r()*.11;
      const base=[x,y,14.01],tip=[x+dx,y-.152-r()*.182,v];
      const rib=[x+dx*.6,y-.129,v+.046];
      b.face(base,[rib[0]-.065,y-.109,v],tip,rib,tone);
      b.face(base,rib,tip,[rib[0]+.064,y-.141,v],tint(tone,.81));
    }
  }
}

function diningHall(b){
  const {left,right,front,back}=longRooms,x=(left+right)/2,z=(front+back)/2,w=right-left,d=front-back;
  upperSlabs((x,z,w,d)=>parquet(b,x,z,w,d));
  b.box(x,3.002,z,w,.084,d,white);
  b.box(x,1.48,back,w,2.96,.21,white);
  kitchenWall(b,left,right,front);
  for(const [v,y,width,h] of [[14.8,1.225,1.24,2.45],[18.14,1.738,1.44,1.413]]){
    b.in(left+.108,y,v,-quarter,()=>{
      b.pane(0,0,0,width,h);
      frame(b,0,0,.026,width,h,silver,.062,.157);
    });
  }
  // Continuous window counter, black stools and the staggered oak tables.
  const counter=officeParts.find(p=>p.kind==='counter');
  const wood=0xb47c43;
  b.box(counter.x+officeX,1.061,counter.z+officeZ,counter.w,.073,counter.d,wood);
  for(let i=0;i<9;i++)b.box(-26.91+i*2.88,.512,19.57,.066,1.03,.58,wood);
  for(let i=0;i<8;i++){
    const u=-4.17-.456*i;
    b.box(u,1.16,19.502,.392,.12,.282,0x9a632e);
    for(let k=0;k<3;k++)b.box(u,1.13+k*.043,19.502,.401,.014,.291,0xc3945e);
    for(let k=0;k<4;k++)b.box(u+(k-1.5)*.084,1.233,19.496,.07,.046+k*.014,.117,k%2?white:0xb25b35);
  }
  for(const u of [-3.04,-3.61]){
    b.box(u,1.269,19.567,.26,.337,.157,iron);
    b.box(u,1.121,19.486,.26,.044,.312,iron);
    b.ell(u,1.427,19.477,.134,.112,.156,iron,10,6);
    b.cyl(u,1.279,19.381,.031,.023,.085,silver,10);
    b.cyl(u,1.19,19.389,.044,.036,.091,pearl,10);
  }
  for(const u of [-8.19,-8.403,-8.602])for(let i=0;i<6;i++)
    b.cyl(u,1.109+.025*i,19.51,.086,.073,.022,i%2?white:0xc2cec9,10);
  for(const u of stools){
    b.cyl(u,.697,18.97,.192,.192,.058,iron,14);
    for(const s of both)for(const t of both){
      b.beam([u+.162*s,.016,18.97+t*.162],[u+.09*s,.678,18.97+t*.09],.025,.025,iron);
      b.box(u+.132*s,.249,18.97,.021,.022,.29,iron);
    }
  }
  for(const [u,v] of diningTables){
    b.box(u,.801,v,3.86,.085,1.014,0xd29554);
    b.box(u,.4,v,3.44,.78,.484,0x955f34);
    b.box(u+2.18,.434,v+.474,.52,.085,1.359,wood);
    b.box(u+2.134,.222,v+.474,.336,.414,1.076,0x975e2f);
    for(const s of both){
      b.box(u+s*1.878,.391,v,.088,.742,1.014,wood);
      b.box(u,.441,v+s*.91,3.784,.085,.49,0xc88d50);
      b.box(u,.229,v+s*.91,3.764,.341,.481,wood);
      b.box(u,.049,v+s*.91,3.641,.071,.413,0x734728);
      b.box(u,.524,v+s*.247,.151,.078,.018,pearl);
      for(const k of both)b.box(u+k*.037,.524,v+s*.258,.032,.034,.007,steel);
      b.cyl(u+s*1.077,.932,v+.174*s,.069,.069,.184,white,11);
      b.cyl(u+s*1.077,1.027,v+.174*s,.028,.028,.004,0x917860,9);
    }
  }
  b.box(-26.18,1.37,16.93,.103,.773,1.39,iron);
  b.box(-26.18,.543,16.93,.058,1.05,.075,silver);
  b.box(-26.18,.056,16.93,.443,.068,.715,iron);
  for(const v of [15.66,17.11]){
    b.box(-24.76,.417,v,.741,.101,.767,0xc13534);
    b.box(-24.414,.629,v,.093,.426,.774,0xc13534);
    for(const s of both)for(const t of both)b.box(-24.76+s*.288,.203,v+t*.317,.025,.401,.025,steel);
  }
  for(let i=0;i<8;i++){
    const u=-3.47-i*2.79;
    b.box(u,1.415,13.756,2.79,2.83,.142,wood);
    b.box(u+1.363,1.415,13.953,.092,2.83,.51,wood);
    b.box(u,2.804,13.953,2.79,.084,.51,wood);
    lamp(b,u,2.743,14.078,.087,.085);
    if(i===0||i===5){
      plantedPanel(b,u,i);
    }else if(i===4){
      for(let j=0;j<7;j++)for(let k=0;k<5;k++)b.box(u+(j-3)*.321,1.039+k*.241,13.85,.274,.197,.043,pearl);
    }else if(i%2){
      b.box(u,1.54,13.85,1.82,1.1,.053,pearl);
      for(const s of both)for(const t of both)b.disc(u+s*.862,1.54+t*.498,13.881,.015,steel);
    }
  }
  lamp(b,-13.21,2.901,13.975,22.58,.096);
  for(const u of [-4.26,-13.1,-22.51]){
    b.box(u,2.922,z,1.155,.076,1.155,pearl);
    for(const s of both){
      b.box(u+s*.47,2.876,z,.087,.025,.876,iron);
      b.box(u,2.876,z+s*.47,.876,.025,.087,iron);
    }
    for(let i=-6;i<=6;i++)b.box(u+i*.058,2.877,z,.018,.02,.71,silver);
  }
  b.box(-10.95,2.874,16.585,.31,.169,.103,white);
  b.box(-10.95,2.854,16.585,.279,.107,.116,0x368040);
  for(const u of [-5.4,-14.21,-23.61])b.cyl(u,2.936,17.1,.063,.052,.049,pearl,12);
  for(let i=0;i<13;i++)for(const v of [14.92,17.67,19.34]){
    b.cyl(1.37-i*2.33,2.942,v,.058,.058,.028,silver,9);
    b.cyl(1.37-i*2.33,2.926,v,.041,.041,.011,white,9,S.lamp);
    fixture(b,1.37-i*2.33,2.933,v,3.8);
  }
}

function kitchenAppliances(b){
  // The stainless double doors and two dark drinks cabinets occupy
  // the oak bays immediately beside the red tiled splashback.
  const {x,z,w,d,h,a}=officeParts.find(p=>p.kind==='appliances');
  b.in(x,0,z,a,()=>{
    for(const a of [-.922,-.471,-.012,.922])timber(b,a,h/2,0,.052,h,d);
    timber(b,0,h-.028,0,w,.056,d);
    timber(b,0,1.374,-.346,w,2.731,.103);
    for(const a of [.226,.683]){
      b.box(a,1.043,.044,.447,2.016,.715,0x849294);
      b.box(a,1.04,.398,.442,1.98,.016,silver);
      b.box(a+Math.sign(.45-a)*.168,1.011,.441,.024,.733,.072,iron);
    }
    for(const [i,a] of [-.693,-.244].entries()){
      b.box(a,.965,.042,.394,1.89,.726,iron);
      b.panel(a,1.341,.407,.332,.681,i?0x53636b:0x354752);
      if(i){
        b.panel(a,1.481,.412,.194,.103,0x77b8c2);
        b.panel(a,1.166,.413,.225,.264,iron);
        b.box(a,1.028,.45,.238,.027,.093,steel);
      }else{
        for(let j=0;j<4;j++)for(let k=-1;k<=1;k++)
          b.box(a+k*.093,1.108+j*.149,.418,.061,.116,.017,[orange,pearl,blue][(j+k+1)%3]);
      }
      b.panel(a,.341,.408,.275,.149,0x11171b);
    }
  });
}

function kitchen(b){
  const {back,upFront}=flights;
  for(const {x,h} of kitchenTreads){
    const z=(back+upFront)/2-officeZ;
    b.box(x-officeX,h/2,z,.36,h+.04,upFront-back,oak);
    b.box(x-officeX+.16,h+.021,z,.037,.005,upFront-back,0xa17646);
  }
  b.in(0,kitchenLevel,0,0,()=>{
    kitchenAppliances(b);
    const table=officeParts.find(p=>p.kind==='smallTable');
    timber(b,table.x,.76,table.z,table.w,.08,table.d);
    for(const s of both)b.box(table.x+.71*s,.38,table.z,.06,.76,.62,iron);
    const sink=officeParts.find(p=>p.kind==='kitchen');
    b.in(sink.x,0,sink.z,sink.a,()=>{
      timber(b,0,.46,0,sink.w,.92,.91);
      b.box(0,.94,0,sink.w,.067,sink.d,iron);
      b.box(0,1.877,-.39,sink.w,1.81,.054,0xf5c1a8);
      for(let i=0;i<12;i++)for(let j=0;j<9;j++)
        b.panel((i-5.5)*.198,1.081+j*.199,-.361,.193,.194,j%2?0xb92925:0xc9332d);
      for(let i=-2;i<=2;i++){
        b.box(i*.467,.48,.461,.014,.844,.017,0x9b6634);
        b.box(i*.467+.054,.837,.48,.02,.094,.035,steel);
      }
      for(const x of [-.055,.687]){
        b.box(x,.98,0,.626,.015,.48,silver);
        b.box(x,.989,0,.569,.006,.418,steel);
        b.tube([[x,.97,-.24],[x,1.31,-.24],[x,1.31,.02],[x,1.23,.02]],[.019,.019,.019,.019],silver);
      }
      b.box(-.779,1.006,0,.548,.052,.376,steel);
      for(let i=0;i<7;i++)b.in(-.98+i*.066,1.111,0,quarter,()=>b.disc(0,0,0,.116,pearl,14));
      for(const s of both)b.box(-.779,1.081,s*.181,.544,.012,.013,silver);
      b.cyl(.311,1.072,.107,.041,.052,.188,0x519880,8);
      b.cyl(.311,1.189,.107,.019,.018,.052,pearl,8);
    });
    const cabinet=officeParts.find(p=>p.kind==='cabinet');
    b.in(cabinet.x,0,cabinet.z,cabinet.a,()=>{
      const {w,d,h}=cabinet;
      b.box(0,.067,0,w-.12,.13,d-.13,0x96643d);
      timber(b,0,h/2+.033,0,w-.034,h-.174,d-.08);
      timber(b,0,h-.032,0,w,.064,d);
      for(const i of [-1,0,1]){
        const x=i*w/3;
        b.box(x,.774,d/2-.025,w/3-.016,1.27,.039,0xc58f58);
        b.box(x+.26,.88,d/2,.021,.245,.031,silver);
      }
    });
  });
}

function lowerRoom(b){
  b.in(-officeX,-lowerDrop,-officeZ,0,()=>{
    const slab=lowerDrop+kitchenLevel;
    const {start,downEnd,well,divider,front}=flights,z=(front+divider)/2;
    upperSlabs((x,z,w,d)=>b.box(x,slab-.061,z,w,.079,d,white));
    for(const [x,z,w,d] of lowerWalls)if(z!==longRooms.front)b.box(x,slab/2,z,w,slab,d,white);
    b.box((start+well)/2,-.03,z,start-well,.08,front-divider,0x939397,S.asphalt);
    b.box(3.825,-.03,19.275,2.85,.08,.95,0x939397,S.asphalt);
    lamp(b,3.85,slab+2.28,z,1.67,.12);
    for(const {x,h} of downTreads){
      const rise=lowerDrop+h;
      b.box(x,rise/2,z,.34,rise+.04,front-divider,oak);
      b.box(x+.15,rise+.022,z,.032,.006,front-divider,iron);
    }
    for(const s of both){
      const v=z+s*((front-divider)/2-.16);
      b.beam([downEnd,.93,v],[start,lowerDrop+.93,v],.05,.05,silver);
      for(const t of [.05,.5,.95])b.box(downEnd+t*(start-downEnd),.93+t*lowerDrop,v+s*.048,.045,.045,.14,iron);
    }
    b.box(-12.75,-.03,16.8,30.3,.08,6.4,0x939397,S.asphalt);
    for(const [x,z] of lowerBanks)b.copy('bank',x,0,z,0,workstation);
    for(const x of shopBays){
      if(x<well)for(const z of [15.16,18.78])lamp(b,x,slab-.12,z,3.91,.132);
      b.pane(x,1.09,20.05,3.97,2.13);
    }
  });
}

function lounge(b){
  parquet(b,-2-officeX,-1.76-officeZ,6.8,6.4);
  b.box(-2.57-officeX,.031,-1.76-officeZ,2.594,.02,6.46,0xdbd6c9);
  for(const p of officeParts.filter(q=>q.kind==='lounge'))b.in(p.x,0,p.z,p.a,()=>{
    for(let i=0;i<5;i++){
      const x=p.w*((i+.5)/5-.5);
      const width=p.w/5-.018;
      b.box(x,.204,0,width,.346,1,0x1f5378);
      b.box(x,.419,-.097,width,.119,.808,0x256994);
      for(let j=0;j<4;j++)b.box(x,.535+j*.124,.244+j*.029,width,.12,.324,0x255f85);
    }
  });
  const coffee=officeParts.find(p=>p.kind==='coffee');
  b.in(coffee.x,0,coffee.z,coffee.a,()=>{
    for(const y of [.107,.481]){
      for(const s of both){
        b.box(0,y,s*.386,1.36,.022,.021,iron);
        b.box(s*.669,y,0,.022,.022,.79,iron);
      }
    }
    for(const s of both)for(const t of both)b.box(s*.669,.259,t*.386,.022,.462,.022,iron);
    b.box(0,.111,0,1.321,.015,.755,0x223342);
    b.pane(0,.482,0,1.322,.011,.758);
    b.box(.22,.501,.061,.26,.025,.201,white);
    b.box(.22,.517,.061,.26,.007,.201,blue);
  });
  const screen=officeParts.find(p=>p.kind==='screen');
  b.in(screen.x,0,screen.z,screen.a,()=>{
    for(const s of both){
      b.box(s*.49,.105,0,.088,.054,.62,iron);
      b.box(s*.263,.767,0,.069,1.32,.08,silver);
      for(const t of both)b.cyl(s*.49,.064,t*.273,.053,.053,.089,iron,8);
    }
    b.box(0,.143,0,1.04,.061,.107,iron);
    b.box(0,.672,.036,.84,.042,.383,iron);
    b.box(0,1.394,0,2.01,1.13,.098,iron);
    b.panel(0,1.394,.054,1.94,1.06,0x659449);
    frame(b,0,1.394,.06,1.8,.93,white,.014,.009);
    b.arc(0,1.394,.065,.19,.014,.01,white,20,.19,0,TAU);
    b.panel(0,1.394,.073,.014,.93,white);
  });
}

// The same finishes and openings repeat one storey down, at Génesis level.
function corridor(b){
  const drop=grade(...stairFoot)+receptionLevel-grade(wing.x,wing.z);
  const [x,z]=criticalLocal(0,0);
  const {left,split,right,start,turn,end,count}=linkStair;
  for(const side of bridgeSides)b.in(side.x-officeX,0,side.z-officeZ,0,()=>{
    b.pane(0,1.74,0,side.width,1.76);
    b.box(0,.866,0,side.width,.053,.27,silver);
    b.box(0,1.15,0,side.width,.037,.13,silver);
  });
  lamp(b,17.35,2.965,-14.971,4.35,.13);
  b.in(x-officeX,0,z-officeZ,-criticalAngle,()=>{
    for(const upper of [false,true])b.in(0,upper?0:-drop,0,0,()=>{
      const h=upper?3:drop-.18;
      for(const [u,v,w,d] of upper?upperWalls:groundWalls){
        if(upper&&v===start){
          b.box(u,.53,v,w,1.06,d,white);
          timber(b,u,1.09,v,w,.06,d+.03);
          continue;
        }
        b.box(u,h/2,v,w,h,d,white);
        b.box(u,.077,v,w+.028,.154,d+.028,steel);
        if(w<1&&d>3)b.box(u,1.02,v,w+.042,.083,d,oak);
      }
      for(const [l,r,a,c] of upper?[...linkFloors,recreation]:[[81.5,92,52.5,95.1]]){
        const u=(l+r)/2,v=(a+c)/2;
        if(!upper||a!==52.5)b.box(u,-.09,v,r-l,.18,c-a,0xb7b8b6,S.slabs);
        else{
          b.box((right+r)/2,-.09,v,r-right,.18,c-a,0xb7b8b6,S.slabs);
          for(const [j,k] of [[a,start],[end,c]])b.box((l+right)/2,-.09,(j+k)/2,right-l,.18,k-j,0xb7b8b6,S.slabs);
        }
        if(upper)b.box(u,3.085,v,r-l,.17,c-a,pearl);
        for(let i=l+2.55;i<r;i+=5.2)for(let j=a+2;j<c;j+=4){
          if(!upper&&i<right&&j<end+1.42)continue;
          lamp(b,i,h-.057,j,.135,2.82);
        }
      }
      if(upper)for(const v of linkDoors)b.in(92,0,v,quarter,()=>{
        b.box(0,(h+2.42)/2,0,2,h-2.42,.24,white);
        for(const s of both)b.box(s*.982,1.21,0,.074,2.42,.28,blue);
        b.box(0,2.426,0,2,.08,.28,blue);
        b.box(.93,1.185,-.464,.066,2.37,.91,oak);
        b.box(.874,1.04,-.812,.066,.048,.155,iron);
      });
      // Recessed inlaid strip marks the length of the corridor.
      b.box(88.85,.004,74.1,2.94,.008,41.8,0x829398,S.asphalt);
      for(const v of [66,71,79,85,92]){
        b.box(81.67,1.59,v,.08,1.6,2.83,oak);
        for(let j=0;j<9;j++)b.box(81.73,1.59,v+(j-4)*.31,.074,1.59,.04,0xa36d45);
      }
    });
    b.box(95,-drop/2-.09,84.05,6,drop-.18,22.1,pearl,S.stucco,3);
    b.box(104.4,-drop/2-.09,99.55,19,drop-.18,8.9,pearl,S.stucco,3);
    b.box(94.9,2.72,99.5,.24,.56,2.2,white);
    for(const s of both)b.box(94.9,1.22,99.5+s*1.07,.27,2.44,.062,blue);
    const depth=(turn-start)/count;
    for(const [l,r] of [[left,split],[split,right]]){
      const u=(l+r)/2;
      for(let i=0;i<count;i++){
        const v=start+(i+.5)*depth,h=drop*linkFraction(u,v);
        b.box(u,h/2-drop,v,r-l,h,depth,0xb8b4a9);
        b.box(u,h-drop+.004,v+Math.sign(split-u)*(depth/2-.033),r-l,.008,.055,iron);
      }
      const foot=u<split?0:-drop;
      for(const x of [l+.19,r-.19]){
        b.beam([x,foot+.96,start],[x,.96-drop/2,turn],.06,.06,steel);
        for(let j=0;j<=4;j++){
          const y=foot*(1-j/4)-drop*j/8;
          b.box(x,y+.46,start+j*(turn-start)/4,.042,1.04,.042,steel);
        }
      }
    }
    b.box(split,-drop/4+.48,(start+turn)/2,.18,drop/2+.96,turn-start,white);
    timber(b,split,.986,(start+turn)/2,.205,.052,turn-start);
    b.box(split,-drop*.75,(end+turn)/2,right-left,drop*.5,end-turn,0xb8b4a9,S.slabs);
    b.box(split,-.09,end,right-left,.18,.24,white);
    b.box(right,-.09,(end+start)/2,.24,.18,end-start,white);
    lamp(b,split,2.93,60.1,3.08,.14);
    lamp(b,84.6,-.26,53.42,1.72,.14);
  });
}

export function officeFittings(){
  const b=new Fittings();
  shell(b);
  reception(b);
  meetingRooms(b);
  corridor(b);
  kitchen(b);
  gardenWorkspaces(b);
  for(const offset of trainingOffsets)b.in(offset-officeX,0,trainingZ-officeZ,-quarter,()=>workshop(b));
  b.in(-officeX,kitchenLevel,-officeZ,0,()=>diningHall(b));
  lowerRoom(b);
  lounge(b);
  for(const p of officeParts){
    if(p.kind==='plant'){
      if(p.x< -6&&p.z>9)waitingPlant(b,p.x,p.z,p.z>13);
      else potPlant(b,p.x,0,p.z,1.32,iron);
    }
    if(p.kind==='work')b.copy('bank',p.x,0,p.z,0,workstation);
    if(p.kind==='booth'||p.kind==='porthole')b.in(p.x,0,p.z,p.a,()=>pod(b,p.kind==='porthole'));
  }
  // Closed desk and chair solids, with screen panels backed by monitor cases.
  b.copies.get('bank').front=true;
  return b;
}

export function criticalOffice(scene,material,sites){
  const root=new T.Group(),b=officeFittings(),people=[];
  const [x,z]=xy(...criticalFrame(officeX,officeZ));
  root.position.set(x,grade(...stairFoot)+.055+receptionLevel,z);
  root.rotation.y=-angle-criticalAngle;
  scene.add(root);
  for(const p of officeParts){
    if(p.kind==='staff'){
      const actor=new Walker(material,false,352+people.length*37,{headwear:0,cut:[12,5,0,2][people.length],bag:1,legwear:1});
      actor.place(p.x,.02,p.z,p.a+Math.PI);
      root.add(actor.root);
      people.push(actor);
    }
  }
  b.finish(root,material);
  const indoorLights=b.indoorLights.map(([u,h,v,reach])=>{
    const [X,Z]=xy(...criticalFrame(officeX+u,officeZ+v));
    return [X,root.position.y+h,Z,reach];
  });
  // Soft daylight follows the openings around the court and the hall.
  // Keep the two floors of the long wing on separate height bands.
  const aperture=(u,h,v,r)=>{
    const [X,Z]=xy(...criticalFrame(u,v));
    indoorLights.push([X,root.position.y+h,Z,-r]);
  };
  for(const window of officeWindows)aperture(window.x,window.y-receptionLevel,window.z,5.3);
  for(const roof of [officeRoof,...hallRoofs])for(const [a,c] of roof.lights){
    // Sample the diffuse light at the lower end of the ceiling reveals.
    const n=Math.ceil((c-a)/4);
    for(let i=0;i<n;i++)aperture(roof.x,2.7,a+(i+.5)*(c-a)/n,5.3);
  }
  for(const v of [14.8,18.14])aperture(longRooms.left,kitchenLevel+1.6,v,4.2);
  for(let i=-1;i<=2;i++)aperture(29.6,1.78,3.8+i*6.07,6.6);
  for(const u of [2.4,9.2])for(const v of [-2,3.75,9.5])aperture(u,1.82,v,5.8);
  for(const v of [-4.1,11.6])aperture(5.8,1.82,v,6.3);
  for(const u of shopBays){
    aperture(u,kitchenLevel+1.93,longRooms.front,5.5);
    aperture(u,1.23-lowerDrop,longRooms.front,3.8);
  }
  aperture(vestibule.x,1.67,vestibule.z,4.5);
  sites.push({mesh:root,indoorLights,indoor:true});
  return (px,pz,dt)=>{
    root.visible=Math.hypot(px-x,pz-z)<95;
    if(!root.visible)return;
    for(const actor of people)actor.pose(dt,0);
  };
}
