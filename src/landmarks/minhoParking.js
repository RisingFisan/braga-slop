import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {horizontal} from '../scenery/modernkit.js';
import {X,Z,A,deckY,drop,ramp,walks,walkLength,walkWidth,walkSpeed,lobbyWalls,columns,bays} from '../world/sites/minhocenter.js';

const steel=0x5b6366,cement=0xa79e90,white=0xf5f3e7,yellow=0xf1ba39,red=0xc33532,
  blue=0x176194,anthracite=0x383538,light=0xfff8d7,orange=0xd56433;
const both=[-1,1],half=Math.PI/2;
function paint(b,x,z,w,d,c,y=.015){
  b.face([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],c);
}
function arrow(b,u,v,a,y=.018){
  b.in(u,y,v,a,()=>{
    paint(b,0,.4,.24,2.4,white,0);
    b.tri([-.86,0,-.8],[.86,0,-.8],[0,0,-2.1],white);
  });
}
function sign(b,u,h,v,a,width,txt,color=blue,size=.31){
  b.in(u,h,v,a,()=>{
    b.box(0,0,0,width,size*1.94,.118,color);
    words(b,0,0,.079,width-.25,size,txt,white,1);
  });
}
function hangingSign(b,u,h,v,a,width,txt,color,size){
  sign(b,u,h,v,a,width,txt,color,size);
  const half=size*1.94*.5,top=3.72,drop=top-(h+half);
  if(drop>0)b.in(u,h,v,a,()=>{
    for(const k of both)b.box(k*width*.41,half+drop*.5,0,.038,drop,.038,steel);
  });
}
function fence(b,x,z,a,length){
  b.in(x,0,z,a,()=>{
    b.box(0,.044,0,length,.26,.27,cement);
    for(let i=0;i<5;i++)b.box(0,.32+i*.207,0,length,.04,.042,i===4?white:steel);
    const n=Math.ceil(length/2.5);
    for(let j=0;j<=n;j++)b.box(length*(j/n-.5),.58,0,.091,1.14,.095,steel);
  });
}
function streetStairs(b){
  for(let i=0;i<30;i++){
    const h=(i+1)*drop/30;
    b.box(-34.8+i*.4,-drop+h/2,12.5,.4,h,4.14,0x897f76);
    b.box(-34.967+i*.4,-drop+h+.008,12.5,.064,.016,4.1,white);
  }
  for(const z of [10.42,14.58]){
    b.beam([-35,-drop, z],[-23,0,z],.41,.2,anthracite);
    for(let i=0;i<5;i++){
      const h=.29+i*.196;
      b.beam([-35,h-drop,z],[-23,h,z],.05,.049,0xb7bdbe);
    }
    for(let i=0;i<=6;i++)b.box(-35+2*i,.56-drop+i*drop/6,z,.067,1.12,.06,steel);
  }
}
function portal(b){
  // Carry the approach asphalt across the terrain cut to both thresholds.
  for(const z of [19.2,28.6]){
    const edge=(x,d,y)=>[x,-drop+y,z+d];
    b.face(edge(-34,-2.61,-.037),edge(-34,2.61,-.037),edge(-26,4.17,.003),edge(-26,-4.17,.003),
      0x686b72,S.asphalt,[0,0,0,1.7,2.68,2.3,2.68,0]);
    paint(b,-24.48,z,3.05,8.36,0x616268,-drop+.003);
  }
  b.box(-27.2,-drop+.028,23.8,8.72,.18,.84,0xc0b8a7);
  for(const k of both)paint(b,-27.2,23.8+k*.37,8.72,.084,yellow,-drop+.123);
  b.box(-23,-.592,62,.64,1.027,123.9,anthracite);
  for(const [a,d] of [[0,15],[23.4,24.2],[33,118],[118,124]]){
    b.box(-23,-2.55,(a+d)/2,.48,4,d-a,cement);
  }
  for(const z of [15,23.8,33]){
    b.box(-30.6,-drop+1.61,z,.145,3.33,.145,white);
    for(let i=0;i<6;i++)b.box(-30.6,-drop+.26+.55*i,z,.153,.232,.153,red);
  }
  for(const [z,text] of [[19.2,'Saída'],[28.5,'Bem-Vindo!']]){
    sign(b,-23.401,-.598,z,half,8.35,text,orange,.456);
    b.box(-30.6,-drop+3.19,z,.138,.143,8.84,white);
    b.box(-30.6,-drop+2.56,z,.107,.099,7.77,white);
    for(let i=-4;i<=4;i++)for(const h of [2.56,3.19])b.box(-30.6,-drop+h,z+i*.876,.154,.148,.394,red);
    for(const k of both)b.box(-30.6,-drop+2.87,z+3.34*k,.025,.66,.025,steel);
  }
  sign(b,-30.72,-drop+2.06,23.8,half,1.36,'2,5 m',red,.273);
  sign(b,-30.72,-drop+1.38,23.8,half,.85,'20',red,.306);
  for(let i=0;i<3;i++){
    const v=43+i*29;
    b.box(-23.3,-1.92,v,.19,2.74,5.08,steel);
    b.in(-23.42,-1.92,v,half,()=>b.panel(0,0,0,4.88,2.54,white,i%2?S.gallery:S.bakery));
  }
}

export function parkingDeck(b){
  const {u,half:w,top,end}=ramp,len=end-top;
  const ring=[[-23,0,147,0,147,121.95,134,122.4,134,124,-23,124],
    [u-w,top,u+w,top,u+w,end,u-w,end]];
  horizontal(b,ring,-.09,0x77797c,S.asphalt,3.12);
  // The concrete ramp is visible through a real opening from both ends.
  const point=(x,t,h=0)=>[x,-.09-(drop-.09)*t+h,top+t*len];
  b.face(point(u-w,0),point(u-w,1),point(u+w,1),point(u+w,0),0x898887,S.asphalt,[0,0,0,10,2.3,10,2.3,0]);
  for(const k of both){
    const x=u+w*k;
    b.box(x,-2.27,(top+end)/2,.29,4.5,len,0xa59f94,S.stone,4);
    fence(b,x,(top+end)/2,half,len);
    b.beam(point(x-.25*k,0,.065),point(x-.25*k,1,.065),.16,.135,yellow);
    for(let j=0;j<12;j++)b.box(x-.15*k,-.8-j*.286,end-1.6,.083,.15,1.45,j%2?anthracite:yellow);
  }
  b.box(u,-2.31,55.9,7.4,4.14,.35,cement);
  // Fascia below the upper ramp lip, viewed from the lower side.
  b.box(u,-2.41,58.93,7.11,4.3,.14,cement);
  for(let j=0;j<9;j++)b.beam(point(u,(j+.16)/9,.012),point(u,(j+.65)/9,.012),.109,.011,white);
  fence(b,u,end+.25,0,7.48);
  b.box(u,-.28,end+.19,w*2,.4,.39,cement);
  sign(b,u,.65,end+.52,0,4.2,'P  ·  -1',blue,.382);
  sign(b,u,.62,end-.03,Math.PI,4.89,'P  ·  Parque coberto',blue,.296);
  for(const k of both)b.box(u+k*w,1.57,top,.14,3.24,.14,steel);
  sign(b,u,2.994,top,Math.PI,7.2,'P  -1    ↓    Parque coberto    ·    2,5 m',blue,.353);
  sign(b,u,2.994,top+.13,0,7.2,'↑    Saída    ·    Parque exterior',0x256148,.353);
  for(const [x,z] of [[u-1.65,56],[u+1.65,55]])arrow(b,x,z,x<u?Math.PI:0,-.073);
  for(const [a,d] of [[0,10.4],[14.6,124]])fence(b,-22.96,(a+d)/2,half,d-a);
  fence(b,55.5,123.86,0,157);
  for(const x of [-21,18,57,96,133]){
    b.box(x,.45,123.82,.52,1.08,.52,cement);
    for(const k of both)b.box(x+k*.194,2.243,123.82,.074,2.52,.392,anthracite);
    b.box(x,3.51,123.82,.47,.105,.43,anthracite);
    b.cyl(x,3.16,123.82,.154,.134,.386,light,8,S.lamp);
  }
  streetStairs(b);
  portal(b);
}

function lobby(b,{base,door,v,hand}){
  const length=walkLength,back=v-walkWidth/2,front=v+walkWidth/2;
  b.box(door,-.149,back/2,6.4,.29,-back,0x787777,S.slabs);
  b.box(door,2.1,back,6.6,4.2,.24,cement);
  b.box(door+hand*3.2,2.1,(back+1)/2,.38,4.2,1-back,cement);
  b.box(base,2.1,(front+1)/2,.22,4.2,1-front,cement);
  b.box(door,4.11,back/2,6.4,.18,-back,cement);
  b.box(door,3.96,v,3.36,.09,.24,light,S.lamp);
  (b.indoorLights??=[]).push([...b.xyz(door,3.9,v),6]);
  sign(b,door,2.769,1.38,0,5.3,'↑  Minho Center',orange,.37);
  for(const k of both)b.box(door+k*2.35,3.55,1.38,.04,.94,.04,steel);
  for(const k of both){
    b.box(door+k*3,1.25,1.275,.68,2.5,.09,orange);
    b.box(door+k*3,1.29,1.34,.523,2.21,.06,light,S.lamp);
  }
  for(let j=0;j<9;j++)paint(b,door,3+j*1.25,3.47,.5,white);
  // Paired inclined trolley walks, with a split handrail. All coordinates
  // here are relative to the lower floor.
  b.in(base,0,v,-hand*half,()=>{
    const at=(u,t,y=0)=>[u,t*drop+y,-length*t];
    for(const k of both){
      // Signed texture coordinate in seconds keeps the tread joints in
      // sync with the passenger on each of the two opposing belts.
      const duration=k*length/walkSpeed;
      b.face(at(k*.05,0),at(k*1.94,0),at(k*1.94,1),at(k*.05,1),0x787c7e,S.ribbed,[0,0,1.5,0,1.5,duration,0,duration]);
      for(let j=0;j<2;j++)b.beam(at(k*(.15+j*1.67),0,.017),at(k*(.15+j*1.67),1,.017),.053,.02,yellow);
      b.box(k*walkWidth/2,drop/2,-length/2,.16,drop,length,0xe3dbce);
      for(const h of [.26,.63,1])b.box(k*2,drop+h,-length/2,.099,.063,length,steel);
      for(let j=0;j<=11;j++)b.box(k*2,drop+.54,-length*j/11,.098,1.14,.109,steel);
    }
    for(const k of both){
      const t=k>0?0:1;
      b.box(k,.018+t*drop,-length*t+k*.28,1.83,.038,.54,steel);
      b.in(k,.041+t*drop,-length*t+k*.28,t*Math.PI,()=>{
        for(const j of both)b.beam([0,0,-.139],[j*.38,0,.136],.072,.022,yellow);
      });
    }
    for(const u of [-1.92,0,1.92]){
      b.beam(at(u,0,.42),at(u,1,.42),.118,.84,0x93acac);
      b.beam(at(u,0,.894),at(u,1,.894),.159,.109,anthracite);
      b.beam(at(u,0,.094),at(u,1,.094),.16,.144,steel);
      b.beam(at(u,0,.774),at(u,1,.774),.148,.033,light,S.lamp);
    }
    b.box(0,drop-.21,.1,4,.41,.19,cement);
    b.in(0,drop,0,0,()=>fence(b,0,.1,0,4));
    sign(b,0,drop+2.94,-length-.43,Math.PI,4.8,'P  ↓  Parque coberto',blue,.266);
    words(b,0,drop+2.94,-length-.36,4.45,.298,'Minho Center',white,1);
    for(const k of both)b.box(k*2.03,drop+3.917,-length-.44,.035,1.724,.035,steel);
  });
}
function structure(b){
  b.box(58.5,-.149,59,163,.29,118,0x666569,S.asphalt,4);
  horizontal(b,[[-23,0,140,0,140,118,-23,118],
    [ramp.u-ramp.half,ramp.top,ramp.u+ramp.half,ramp.top,ramp.u+ramp.half,ramp.end,ramp.u-ramp.half,ramp.end]],
    drop-.48,0x605e58);
  b.box(140,2,59.5,.55,4,117.5,cement);
  b.box(58.5,2,118,163,4,.55,cement);
  for(const [l,r] of lobbyWalls){
    b.box((l+r)/2,2,1,r-l,4,.52,cement);
    b.box((l+r)/2,1.33,1.29,r-l,.221,.07,orange);
  }
  for(const [u,v] of columns){
    b.box(u,1.943,v,.62,3.92,.62,0xddd8c9);
    b.box(u,2.617,v,.64,.31,.64,0x434d52);
    b.box(u,.224,v,.68,.45,.68,0x757570);
    if(v===23||v===31||v===55){
      for(const k of both)b.in(u+k*.345,0,v,-k*half,()=>{
        b.box(0,1.445,0,.683,1.334,.069,anthracite);
        b.panel(0,1.447,.04,.631,1.261,white,(u+v)%3<1?S.bakery:S.cafe);
        b.panel(0,.962,.044,.63,.226,orange);
        words(b,0,.964,.049,.572,.085,'Minho Center',white,1);
      });
    }
    if((v-15)%24===0){
      const letter=String.fromCharCode(65+Math.round((u+7.5)/15));
      for(const k of both)sign(b,u+k*.34,1.78,v,-k*half,.641,letter,blue,.36);
    }
  }
  // Shorten the joists, red pipework and light strips at the ramp void.
  for(let z=2;z<118;z+=2){
    const spans=z>=58&&z<=92?[[-23,ramp.u-ramp.half],[ramp.u+ramp.half,140]]:[[-23,140]];
    for(const [a,d] of spans){
      const w=d-a,x=(a+d)/2;
      b.box(x,3.845,z,w,.36,.19,0x837f77);
      if(z%16===0)b.box(x,3.389,z,w,.087,.09,0x984038);
    }
  }
  for(let u=-15;u<140;u+=7.5){
    const spans=u===7.5?[[1,58],[92,118]]:[[1,118]];
    for(const [a,d] of spans)b.box(u,3.564,(a+d)/2,.344,.364,d-a,0x9b978f);
    for(let z=5;z<118;z+=8){
      if(u===7.5&&z>56&&z<94)continue;
      b.box(u,3.299,z,.32,.113,2.23,steel);
      b.box(u,3.225,z,.233,.056,2.164,light,S.lamp);
      (b.indoorLights??=[]).push([...b.xyz(u,3.18,z),6]);
    }
  }
  for(const {u,v,hand} of bays){
    paint(b,u,v-1.325,4.86,.089,white);
    paint(b,u-hand*2.39,v,.086,2.65,white);
    if(v>51&&v<54||v>86&&v<89||v>110)paint(b,u,v+1.325,4.86,.089,white);
  }
  for(const u of [0,30,60,90,120]){
    for(const v of [40,74,102])arrow(b,u,v,u%60?0:Math.PI);
    for(const k of both){
      hangingSign(b,u,2.854,28+k*.07,k>0?0:Math.PI,4.85,k>0?'←  Saída   ·   P':'P   ·   Saída  →',blue,.3);
      hangingSign(b,u,2.84,57+k*.07,k>0?0:Math.PI,4.8,'P  ·  Minho Center',orange,.248);
    }
  }
  for(const u of [0,30,60,90,120]){
    hangingSign(b,u,2.806,23,half,4.36,u<6?'←  Minho Center':'P   ↑   Parque',u<6?orange:blue,.268);
    hangingSign(b,u+.13,2.806,23,-half,4.36,'↑   Saída',0x256148,.304);
  }
  for(let i=0;i<7;i++)paint(b,-16,16+i,3.9,.45,white);
  arrow(b,-19,28,half);arrow(b,-20,19,-half);
  for(const walk of walks)lobby(b,walk);
}
export function coveredParking(b){
  b.in(X,deckY-drop,Z,A,()=>structure(b));
}
