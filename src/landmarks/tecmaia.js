import {stairFoot,receptionLevel} from '../world/sites/critical.js';
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {curtain,roofServices,slidingDoors,railing} from '../scenery/modernkit.js';
import {planter} from '../scenery/props.js';
import {clump,LEAF_PALETTE} from '../scenery/foliage.js';
import {grade,conferenceSteps,stepTop} from '../world/sites/tecmaiaTerrain.js';
import {matchpointBalls,matchpointFlags,conferenceGallery,conferenceDoor} from '../world/sites/tecmaia.js';
import {criticalHall} from './critical.js';
import {facades,suite,wing} from '../world/sites/genesisOffice.js';

const white=0xf2f1e9,pearl=0xdedfdc,steel=0x9ca9ad,ink=0x182329,black=0x10181e,
  red=0xcc2f38,teal=0x087d82,stone=0xc9beac,pi=Math.PI,both=[-1,1];

// Each wall faces out along its own +Z. This keeps the window rhythm
// continuous around corners, including the oblique Génesis wings.
function elevations(b,w,d,draw){
  for(let i=0;i<4;i++){
    const width=i%2?d:w,z=(i%2?w:d)/2;
    b.in(0,0,0,i*pi/2,()=>b.in(0,0,z,0,()=>draw(width,i)));
  }
}
function roof(b,w,h,d){
  b.box(0,h-.19,0,w+.18,.38,d+.18,pearl,S.stone,4);
  b.box(0,h+.012,0,w-.42,.05,d-.42,0x939999,S.graniteFloor,5);
  elevations(b,w,d,width=>{
    b.box(0,h+.165,0,width+.21,.33,.23,pearl);
    b.box(0,h+.35,0,width+.27,.061,.282,steel);
  });
}
// The long office roofs have a screened mechanical court down the centre.
// The aerial resolves the outlines but not the individual machines.
function plantCourt(b,height,length){
  b.in(0,height,0,0,()=>{
    b.box(0,.086,0,length,.117,10.28,0x737d80);
    for(const s of both){
      b.box(0,.711,s*5.08,length,1.31,.172,steel,S.ribbed,3);
      b.box(s*length/2,.711,0,.172,1.31,10.33,steel,S.ribbed,3);
      b.box(0,1.386,s*5.08,length+.19,.078,.26,pearl);
      b.box(s*length/2,1.386,0,.26,.078,10.33,pearl);
      b.box(0,.517,s*3.93,length-2,.67,.67,0xbec5c8);
      for(let x=2;x<length-1;x+=4)b.box(x-length/2,.517,s*3.93,.11,.744,.744,steel);
    }
    b.box(-length*.27,1.16,.41,length*.27,2.1,5.51,pearl,S.stone,5);
    roofServices(b,length*.173,.156,-.61,0,4);
  });
}
function bed(b,x,z,width,seed){
  b.box(x,-.16,z,width,1.31,1.05,stone,S.limestone);
  b.box(x,.50,z,width-.17,.04,.89,0x564633,S.earth);
  const n=Math.ceil(width/.95);
  for(let i=0;i<n;i++){
    const u=x+((i+.5)/n-.5)*(width-.35);
    clump(b,u,.78,z,.72,.44+Math.sin(i+seed)*.14,.6,i%2?LEAF_PALETTE.scrub[0]:LEAF_PALETTE.scrub[1],seed+i,6);
  }
}
function entrance(b,w,frame=ink,open=false){
  if(!open)slidingDoors(b,0,.07,.07,w,2.88,frame);
  b.box(0,3.32,1.12,w+2.2,.19,2.54,frame);
  b.box(0,3.22,1.77,w+.8,.038,.084,0xfff0cc,S.lamp);
  for(const s of both){
    b.beam([s*w*.49,4.07,0],[s*w*.49,3.41,2.15],.045,.045,steel);
    planter(b,s*(w/2+.94),.07,1.18,13+s,1.03);
  }
}
function stripes(b,x,y,z,h,c){
  for(let i=0;i<3;i++){
    const u=x+(i-1)*h*.51,t=(i+1)*h/3;
    b.face([u-h*.186,y,z],[u+h*.186,y,z],[u+h*.186-t*.577,y+t,z],[u-h*.186-t*.577,y+t,z],c);
  }
}

function matchpointGarden(b){
  // Coloured chevrons wrap the curved surface of the two football sculptures.
  for(const [x,z,r] of matchpointBalls)b.in(x,grade(x,z),z,0,()=>{
    b.cyl(0,.172,0,.81*r,.9*r,.522,ink,18);
    b.ell(0,.42+r,0,r,r,r,white,28,18);
    const palette=[0x158e87,ink,0x457dab,ink,0xd73078];
    for(let i=0;i<5;i++){
      const sign=i%2?1:-1;
      function point(j,k){
        const lat=k*.134;
        const a=i*pi*.4+.407*Math.abs(lat-.212*sign)+j*.086;
        const s=r*1.013*Math.cos(lat);
        return [s*Math.sin(a),.42+r+r*1.013*Math.sin(lat),s*Math.cos(a)];
      }
      for(let j=0;j<palette.length;j++)for(let k=-8;k<8;k++){
        b.face(point(j,k),point(j+1,k),point(j+1,k+1),point(j,k+1),palette[j]);
      }
    }
  });
  const colours=[white,0x293d81,red,0x167654,0xe9b726,0x1d7aac,white,red];
  for(const [i,[x,z]] of matchpointFlags.entries())b.in(x,grade(x,z),z,-.83,()=>{
    b.cyl(0,3.21,0,.032,.069,6.83,steel,7);
    b.cyl(0,.21,0,.167,.246,.45,pearl,8);
    const tip=t=>[t*1.72,6.46-.18*t,.18*Math.sin(t*7.4+i*.281)];
    for(let k=0;k<6;k++){
      const u=k/6,v=(k+1)/6,p=tip(u),q=tip(v);
      b.face([p[0],p[1]-1.13,p[2]],[q[0],q[1]-1.13,q[2]],q,p,colours[i],i?0:S.flag,[u,0,v,0,v,1,u,1]);
    }
  });
}

// Matchpoint: a white structural grid behind blue-green glass, with
// projecting black picture frames and graphics applied to the south panes.
function matchpoint(b,{width:w,depth:d,height:h}){
  b.box(0,h/2,0,w-.19,h,d-.19,ink);
  elevations(b,w,d,(width,side)=>{
    const front=!side,n=side%2?15:40,pitch=width/n;
    for(let row=0;row<4;row++){
      const base=row*3.86+.25,low=base+(row?0:.69);
      for(let j=0;j<n;j++){
        const x=(j-(n-1)/2)*pitch;
        const col=[0x479fac,0x428e9f,0x6da5b3,0x246e84,0x327993][(j+row*2+Math.floor(j/4))%5];
        const sill=low+(row?.13:.09),top=base+3.68;
        b.panel(x,(sill+top)/2,0,pitch-.027,top-sill,
          [tint(col,.56),tint(col,.56),tint(col,1.38),tint(col,1.38)],S.glass);
        b.panel(x,sill+.39,.013,pitch-.05,.05,steel);
        if(row&&(j+row)%4===0){
          const end=sill+1.43;
          for(const s of both)b.panel(x+s*pitch*.36,end-.53,.016,.045,1.06,steel);
          b.panel(x,end,.016,pitch*.74,.055,steel);
        }
        if((j+3*row)%11<2)b.panel(x,top-.458,.022,pitch-.07,.878,0x659399,S.blind);
        if(j%5===0)b.box(x-pitch/2,base+1.86,.049,.29,3.75,.148,pearl);
        else b.panel(x-pitch/2,base+1.84,.028,.041,3.68,steel);
      }
      const y=base+3.64;
      b.box(0,y,-.035,width+.39,.43,.63,black);
      // White brise-soleil slabs run along the long elevations only.
      // The short ends have three dark frames around the upper floors.
      const count=8;
      if(side%2)for(const s of both){
        b.box(s*width/6,base+1.79,.084,.54,3.7,.215,white);
        b.box(s*(width/2-.224),base+1.79,.119,.45,3.75,.41,row?black:white);
      }
      else for(let j=0;j<count;j++){
        const u=((j+.5)/count-.5)*width;
        b.box(u,y,.62,width/count-.37,.137,1.31,pearl,S.stone,3.6);
      }
    }
    b.box(0,.49,.041,width,.98,.17,white,S.stucco);
    for(const s of both)b.box(s*(width/2-.116),9.65,.145,.32,11.86,.37,black);
    if(front){
      // Only the last word of each line leans forward.
      const italic={panel(x,y,z,w,h,col,tex,u,v,p,q){
        const k=h*.084;
        b.face([x-w/2-k,y-h/2,z],[x+w/2-k,y-h/2,z],[x+w/2+k,y+h/2,z],[x-w/2+k,y+h/2,z],
          col,tex,[p,q,p+u,q,p+u,q+v,p,q+v]);
      }};
      for(const [i,left,right,w1,w2] of [[0,'THROUGH','SPORT',13.7,9.78],[1,'WE HAVE THE','POWER',21.16,10.48],[2,'TO CHANGE','LIVES',17.12,8.94]]){
        const y=13.54-i*3.86;
        words(b,-(w2+1.3)/2,y,.236,w1,2.95,left,white,0,2.8);
        words(italic,(w1+1.3)/2,y,.236,w2,2.95,right,white,0,2.8);
      }
      for(const s of both){
        b.box(s*19.33,1.11,.151,29.28,2.34,.31,white,S.stucco);
        for(let i=1;i<10;i++)b.panel(s*(4.71+i*2.92),1.116,.315,.017,2.27,steel);
      }
      stripes(b,7.53,1.36,.346,1.21,ink);
      words(b,7.33,.82,.348,2.62,.572,'adidas',ink,1,-1.4);
      b.box(0,1.85,.126,9.31,3.69,.25,black);
      curtain(b,0,.095,.284,8.93,3.27,8,1,steel,0x285365);
      b.in(0,0,.257,0,()=>entrance(b,4.02,white));
      b.box(0,3.87,1.313,7.1,.46,.085,ink);
      words(b,0,3.87,1.364,6.5,.29,'MATCHPOINT',white,1,10);
      for(const s of both){
        bed(b,11.6*s,2.53,11,30+s);
        railing(b,s*25.4,.15,2.6,14.4,1.01,steel);
      }
    }else if(side%2){
      b.box(0,1.08,.136,width,2.16,.33,white,S.stucco);
      b.box(0,2.19,.154,width,.1,.414,pearl);
    }
  });
  roof(b,w,h,d);
  plantCourt(b,h,51);
}

// Looking up the court from the avenue, a shaded gallery runs along
// the north wing. The auditorium opposite has vents below two window bands.
function gallery(b,w){
  const {width,depth,soffit}=conferenceGallery,pier=(w-width)/2;
  b.box(0,1.77,-1.23,w,3.54,2.4,0x535553);
  for(let i=0;i<8;i++){
    const u=(i-3.5)*4.65;
    curtain(b,u,.18,.015,4.55,3.08,3,1,ink,0x334745);
    b.box(u,soffit-.035,depth/2,1.7,.043,.12,0xfff6d8,S.lamp);
  }
  slidingDoors(b,0,.065,.09,3.36,3.15,steel,false);
  for(const s of both)b.box(s*(w-pier)/2,1.69,depth/2,pier,3.89,depth,white);
}
function conferenceEnd(b,width,h){
  const {depth,soffit,width:opening}=conferenceDoor;
  const side=(width-opening)/2,top=stepTop(conferenceSteps.at(-1))-b.oY;
  // Two real cavities, with the entrance landing beneath the high window.
  for(const s of both){
    const x=s*(opening+side)/2;
    b.box(x,h/2,-depth/2,side,h,depth,white);
    b.box(x,1.04,-depth/2,side,2.82,depth+.025,0xd1c9b9,S.limestone,4.6);
    for(let i=1;i<=3;i++)b.panel(x,i*.607,.016,side,.014,0xa9a397);
  }
  const sill=6.79,head=8.57;
  for(const [a,c] of [[soffit,sill],[head,h]])b.box(0,(a+c)/2,-depth/2,opening,c-a,depth,white);
  b.box(0,top-.52,-depth/2,opening,1.04,depth,stone,S.limestone);
  b.in(0,0,-depth,0,()=>{
    b.box(0,(soffit+top)/2,-.038,opening,soffit-top,.11,0x646660);
    slidingDoors(b,0,top,.048,3.21,2.97,steel,false);
    curtain(b,0,top+3.18,.056,3.38,soffit-top-3.19,3,1,steel,0x52636b);
    curtain(b,0,sill,.035,opening-.08,head-sill,3,1,steel,0x536571);
    b.box(0,soffit-.026,depth*.51,.47,.045,.13,white,S.lamp);
  });
  for(const t of conferenceSteps)b.box(0,stepTop(t)-b.oY-.55,t.x-conferenceDoor.x,t.depth,1.1,t.width,stone,S.limestone);
}
function auditoriumCourt(b,width){
  b.box(0,1.87,0,width,3.78,.11,stone,S.limestone,4);
  for(let j=0;j<7;j++){
    const x=(j-3)*(width-3)/7,len=(width-3)/7-1.42;
    if(j){
      b.box(x,1.79,.062,len,3.24,.078,0x404547);
      for(let i=0;i<18;i++)b.box(x,.31+i*.173,.121,len,.049,.112,0x747573);
    }
    for(const y of [5.92,10.36]){
      const height=j?1.54:1.13;
      b.box(x,y,.012,len+.15,height+.12,.14,0x858f90);
      for(const s of both)b.panel(x+s*len/4,y,.091,len/2-.055,height,
        j?(j+s)%3?0x476665:0x789592:0xa2b4b1,S.glass);
      b.box(x,y-height/2-.04,.122,len+.18,.07,.22,steel);
    }
  }
}
function evolutisEnd(b,width,h,east){
  for(let i=1;i<h;i++)b.panel(0,i,0,width,.018,0xcecec8);
  for(let i=0;i<28;i++)b.box((i+.5)*width/56,h/2,.095,.126,h,.42,white);
  if(!east)return;
  const u=-width/4,y=h-3.42;
  b.box(u,y,.06,5.95,5.76,.18,0xb78349);
  for(let i=-2;i<=2;i++)b.panel(u,y+i,.156,5.95,.021,0x946435);
  for(const s of both){
    b.box(u+s*.66,y+1.06,.21,.091,1.53,.129,ink);
    b.box(u,y+1.06+s*.85,.21,1.39,.092,.129,ink);
    b.box(u+.12,y+1.06+s*.422,.22,.85,.089,.129,ink);
  }
  b.box(u-.32,y+1.06,.22,.093,.919,.129,ink);
  b.box(u+.05,y+1.06,.22,.72,.093,.129,ink);
  words(b,u,y-.61,.19,4.13,.58,'EDIFÍCIO',ink,1);
  words(b,u,y-1.41,.19,4.17,.61,'EVOLUTIS',ink,1);
}
function officeFront(b,width,storey,blue){
  const edge=width/2;
  for(let row=0;row<4;row++){
    const y=row*storey,base=y+(blue?(row?.14:1.26):1.24);
    const height=blue?y+storey-base-.26:1.64;
    for(const s of both){
      const gap=row?0:3.58,len=edge-gap,x=s*(edge+gap)/2,n=Math.ceil(len/(blue?1.87:2.24));
      curtain(b,x,base,.116,len-.034,height,n,1,steel,blue?0x447fba:0x476879);
      if(blue){
        if(!row)b.box(x,.55,.128,len,1.43,.31,0xbfbeb6,S.stone,5);
        for(let i=1;i<n;i+=3){
          const u=x+len*((i+.5)/n-.5);
          for(const k of both)b.panel(u+k*.68,base+.69,.158,.041,1.33,pearl);
          b.panel(u,base+1.34,.158,1.39,.043,pearl);
        }
      }else{
        for(let i=0;i<3;i++)b.box(x,base+1.22+i*.187,.422,len,.061,.55,steel);
        for(let i=0;i<n;i++)b.box(x+len*(i/n-.5),base+1.41,.379,.052,.57,.642,steel);
      }
    }
    if(blue)b.box(0,y+storey-.134,.517,width+.33,.258,1.69,0xd1c8b7,S.stone,5);
  }
  // The door has a slatted return and sits beneath the floor slab.
  b.box(0,1.93,.11,7.16,3.87,.19,blue?0x6a6862:0x737975,S.ribbed,4);
  slidingDoors(b,0,.07,.217,blue?3.15:4.09,3.05,pearl,false);
  for(const s of both){
    b.box(s*3.48,1.92,.557,.2,3.86,1.19,blue?0xa4a198:white);
    b.box(s*2.445,.267,.941,.566,.52,.57,ink);
    clump(b,s*2.445,.827,.941,.47,.473,.44,0x627735,32+s,8);
    if(blue){
      b.box(s*18,.263,1.52,16,.516,1.05,pearl,S.ribbed,3.2);
      b.box(s*18,.545,1.52,16.12,.084,1.14,white);
    }else bed(b,s*18,1.52,16,81+s);
  }
}
function offices(b,{id,width:w,depth:d,height:h}){
  const rainbow=id==='evolutis',ribbon=id==='tecnologias',blue=id==='nonius';
  const floors=rainbow||ribbon||blue?4:id==='business'?3:2;
  const storey=h/floors,base=blue?0x93918c:white;
  if(id==='conference'){
    const {depth,soffit}=conferenceGallery;
    const inset=conferenceDoor.depth;
    b.box(-inset/2,h/2,-depth/2,w-inset-.08,h,d-depth-.08,base);
    b.box(0,(h+soffit)/2,(d-depth)/2-.05,w,h-soffit,depth+.1,base);
  }else b.box(0,h/2,0,w-.08,h,d-.08,base,rainbow||ribbon||id==='auditorium'?0:S.stucco,4);
  elevations(b,w,d,(width,side)=>{
    if((blue||ribbon)&&!side)return officeFront(b,width,storey,blue);
    if(id==='conference'&&side===0)return b.in(0,0,-conferenceGallery.depth,0,()=>gallery(b,width));
    if(id==='auditorium'&&side===2)return auditoriumCourt(b,width);
    if(id==='conference'&&side===3)return conferenceEnd(b,width,h);
    if(rainbow&&side%2)return evolutisEnd(b,width,h,side===3);
    const frontage=side===0,atrium=id==='business'||id==='conference',plain=id==='auditorium'&&side%2;
    if(plain||atrium)b.box(0,1.68,0,width,3.36,.12,stone,S.limestone,3.35);
    if(plain)return;
    if(id==='conference'&&side===2){
      for(const y of [5.12,8.35])curtain(b,-6,y,.061,10,1.14,5,1,steel,0x647777);
      return;
    }
    for(let j=0;j<floors;j++){
      const y=storey*j;
      if(!j&&atrium&&!frontage)continue;
      const full=blue||rainbow||(!j&&atrium);
      const dh=full?storey-.46:ribbon?1.64:1.55,span=width-(full?.65:ribbon&&side%2?5.1:2.1);
      const u=ribbon&&side%2?(side===1?1:-1)*2.53:0;
      curtain(b,u,y+(full?.19:1.24),.118,span,dh,Math.ceil(span/2.35),1,steel,blue?0x447fba:0x315665);
      if(ribbon&&side%2){
        b.box(u,y+2.93,.42,span,.093,.88,white);
        for(let i=0;i<10;i++)b.box(u+span*(i/10-.45),y+3.022,.42,.048,.095,.85,steel);
      }else b.box(0,y+storey-.14,.158,width+.09,.23,blue?1.61:.69,base);
      if(rainbow)for(let k=0;k<7;k++){
        const c=[0x2f89bb,0xb8ce54,0xe66a31,0xc0c6c8,0x188171,0x913e64,0xf0af32][(k+j*3)%7];
        const len=j?width:width/2-3.6;
        for(const s of j?[0]:both)b.box(s*(width-len)*.5,y+.51+k*.533,.5,len,.155,.295,c);
      }
    }
    if(frontage){
      if(rainbow)for(let i=-3;i<=3;i++)b.box(4.51*i,h/2,.27,.11,h,.24,ink);
      b.in(0,0,.22,0,()=>entrance(b,4.75));
    }
  });
  roof(b,w,h,d);
  if(blue||ribbon)plantCourt(b,h,blue?47:53);
  else roofServices(b,0,h,-2,0,3);
  if(id==='business')for(let i=0;i<5;i++)b.in(8.7,.06,28+i*2.51,pi*.5,()=>{
    b.cyl(0,4.83,0,.041,.077,9.66,steel,7);
    b.box(.74,8.96,0,1.49,1.05,.034,[0xc43835,0x254599,teal,white,0x358052][i],i?0:S.flag);
  });
}

// The return around the yard is the older stone and metal services block.
// The low wing across the south end meets the pitched production halls.
function yardWing(b,{id,x,z,width:w,depth:d,height:h}){
  const low=id==='rearWing',top=grade(...stairFoot)+.055+receptionLevel+3.16-grade(x,z);
  if(h>top)b.box(0,(h+top)/2,0,w,h-top,d,low?pearl:0xb3afaa,low?S.stucco:S.stone,4.7);
  elevations(b,w,d,(width,side)=>{
    if(id==='labReturn'&&(side===1||side===0)||id==='rearWing'&&(side%2||side===2)||id==='link'&&side%2===0)return;
    const n=Math.max(1,Math.floor(width/3.39)),span=(width-.98)/n;
    for(let i=0;i<n;i++){
      const x=span*(i-(n-1)/2);
      if(id==='link'&&side===3)continue;
      if(!low){
        b.box(x,4.961,.018,span-.42,5.296,.151,ink);
        for(let j=0;j<2;j++){
          const y=3.625+j*2.636;
          b.panel(x,y,.111,span-.615,2.38,0x537484,S.glass);
          b.panel(x,y-.533,.126,span-.582,.061,steel);
          b.box(x,y,.134,.063,2.45,.089,steel);
          if((i+j)%3===1)b.panel(x,y+.587,.153,span-.635,1.08,0x9ca6a4,S.blind);
        }
        b.box(x+span*.454,4.84,.138,.192,5.784,.397,0xa9a197,S.granite);
      }else{
        curtain(b,x,1.51,.112,span-.72,2.28,3,1,steel,0x415e6a);
        b.box(x,1.442,.151,span-.44,.167,.355,white);
      }
    }
    if(!low){
      b.box(0,7.833,.097,width+.371,.32,.502,pearl);
      b.panel(0,8.812,.029,width-.26,1.567,0x8c9398,S.ribbed,width/2,.72);
    }
    b.box(0,h-.107,.124,width+.472,.326,.388,steel);
  });
  b.box(0,h,0,w+.57,.123,d+.57,low?0x818f96:0xacb4b6,low?S.ribbed:S.slabs,3);
  if(!low){
    roofServices(b,0,h+.062,0,pi/2,id==='link'?3:1);
    b.box(1.82,h+.47,0,1.19,.816,d*.841,steel);
    b.box(1.82,h+.878,0,1.216,.061,d*.844,pearl);
    for(let x=-2;x<=2;x++)b.box(1.82,h+.485,x*d*.17,1.255,.877,.122,0x737f86);
  }
}

// Silver horizontal cladding, splayed window reveals and a recessed
// glazed entrance between the two wings on the parking side.
function infineon(b,{id,width:w,depth:d,height:h}){
  const main=id==='infineon',west=id==='infineonWest',annex=id==='annex';
  const aluminium=0xb1b9be,shadow=0x516069;
  b.box(0,h/2,0,w-.08,h,d-.08,aluminium);
  elevations(b,w,d,(width,side)=>{
    if(!main&&!annex&&side===2||annex&&side===3)return;
    for(let i=1;i<h/.27;i++)b.panel(0,i*.27,.001,width,.035,0x89969e);
    if(main&&!side){
      curtain(b,4.5,.1,.132,20.86,3.57,12,1,white,0x506770);
      slidingDoors(b,8,.072,.178,4.1,3.42,white,false);
      b.box(4.5,3.94,.39,21.04,.39,1.08,aluminium);
      return;
    }
    if(west&&!side){
      b.box(-6.34,7.23,.078,8.31,4.14,.136,white);
      words(b,-6.32,7.14,.181,5.69,1.25,'Infineon',0x15326b,1,.28);
      b.arc(-6.34,7.17,.169,2.95,.162,.024,red,34,1.52,1.59,6.11);
    }
    if(annex&&!side){
      slidingDoors(b,0,.07,.17,3.42,3.11,white,false);
      b.box(0,3.42,.51,5.2,.19,1.25,aluminium);
    }
    const groups=west&&!side?[4.22]:main&&side===1?[-10.5,3.2]:
      width>30?[-width*.32,0,width*.32]:width>=18?[-6,6]:width>10?[0]:[];
    for(const centre of groups)for(const y of annex?[2.98]:[2.71,6.8]){
      for(let j=-1;j<=1;j++){
        const x=centre+j*(annex?2.36:3.03),q=annex?1.12:1.46;
        b.panel(x,y,.026,2*q,1.52,shadow);
        b.panel(x,y,.038,2*q-.36,1.39,0x324952,S.glass);
        for(const s of both){
          const a=x+s*(q-.43),u=x+s*q;
          b.face([a,y-s*.77,.045],[u,y-s*.77,.452],[u,y+s*.77,.452],[a,y+s*.77,.045],pearl);
        }
        for(const s of both)b.box(x,y+s*.79,.213,2*q+.08,.087,.48,white);
      }
    }
  });
  if(main){
    roof(b,w,h,d);
    for(const x of [-18,-8,2,12,22])for(const z of [-11,-4]){
      for(const s of both)for(const t of both){
        b.box(x+s*1.27,h+.196,z+t*1.32,2.32,.37,2.39,steel);
        b.box(x+s*1.27,h+.39,z+t*1.32,2.01,.07,2.09,0xb2c6cd,S.glass);
      }
    }
    roofServices(b,-16,h,8,0,2);
  }else b.box(0,h+.053,0,w+.08,.13,d+.1,steel);
}

// The low workshops have a continuous overhang above the parking bays
// on Rua do Conhecimento and high horizontal groups of panes.
function workshops(b,{width:w,depth:d,height:h}){
  // The upstairs corridor wraps around the corner under this roof.
  b.box(-6.8,h/2,0,w-13.68,h,d-.08,white,S.stucco,4);
  b.box(29.2,h/2,4.1,13.6,h,d-8.28,white,S.stucco,4);
  elevations(b,w,d,(width,side)=>{
    if(!side)slidingDoors(b,0,.075,.09,3.18,3.2,white,false);
    const n=side%2?1:4;
    for(const s of both)for(let i=0;i<n;i++){
      const x=s*(i+.58)*width/(2*n);
      if(side===2&&x< -22.5||side===3&&x>0)continue;
      curtain(b,x,1.33,.102,side%2?7.4:6.42,1.53,4,1,white,0x526876);
      b.box(x,1.27,.14,side%2?7.68:6.71,.13,.38,pearl);
    }
    if(!side)for(let i=-4;i<=4;i++){
      const x=i*8.78;
      b.cyl(x,2.31,.153,.079,.079,4.71,pearl,7);
      b.beam([x,3.42,.16],[x,4.95,1.31],.091,.084,white);
    }
  });
  b.box(0,h-.116,0,w+2.7,.28,d+2.78,white);
  roof(b,w,h,d);
  roofServices(b,0,h,-2,0,3);
}

// The roof seams and rust pattern distinguish the two low structures
// at the wooded end of the car park. Wall finishes are inferred.
function shed(b,{id,width:w,depth:d,height:h}){
  if(id==='plantShed'||id==='redShed'||id==='yardShed'){
    b.box(0,h/2,0,w,h,d,0xcac9be,S.stucco,3.4);
    if(id==='redShed'){
      b.box(0,h+.075,0,w+.26,.15,d+.26,0xb96c5a,S.ribbed,1.22);
      for(let i=-4;i<=4;i++)b.box(i*.56,h+.161,0,.042,.034,d+.23,0xd19380);
    }else{
      roof(b,w,h,d);
      if(id==='plantShed'){
        b.box(0,h+.39,-2.83,w+.15,.17,9.99,white,S.ribbed,2.6);
        b.box(0,h+.28,4.83,6.76,.46,4.6,steel);
        for(let i=-3;i<=3;i++)b.box(i*.88,h+.54,4.83,.72,.096,3.94,0x596264,S.ribbed,1.07);
      }else{
        b.box(-w/2+2.6,h+.28,0,4.94,.48,d-.35,0x80888a,S.graniteFloor);
        b.box(-w/2+2,h+.68,-2.91,1.73,.41,1.32,pearl);
      }
    }
    return;
  }
  const narrow=id==='northShed',sheets=narrow?18:14,pitch=w/sheets;
  b.box(0,h/2-.44,0,w-.1,h+.88,d-.1,0xbebdb1,S.stucco,3.8);
  elevations(b,w,d,width=>{
    const bays=Math.round(width/5.1);
    b.box(0,.27,0,width,1.49,.16,0x96948b);
    b.box(0,h-.19,.06,width+.3,.23,.33,steel);
    for(let i=0;i<=bays;i++)b.box((i/bays-.5)*width,h/2-.13,.024,.18,h+.25,.22,0xddd9cb);
  });
  for(let i=0;i<sheets;i++){
    const x=(i+.5)*pitch-w/2;
    const oxide=narrow?(i%4!==1&&i!==6&&i!==7):i===4||i===11;
    const col=oxide?(narrow?0xb27558:0xb7a49a):i%3?0xc1c1bb:0xe1dfd5;
    b.box(x,h-.069,0,pitch,.132,d+.38,col,S.ribbed,1.84);
    b.box(x-pitch/2,h+.03,0,.112,.085,d+.41,0xe6e1d8);
  }
  if(!narrow)for(const s of both)b.box(0,h+.047,s*d/6,w+.11,.074,.116,0xddd9cf);
}
function genesisShell(b){
  const {width:w,depth:d,height:h}=wing,top=suite.ceiling+.055;
  b.box(0,(h+top)/2,0,w-.11,h-top,d-.11,pearl,S.stucco,3.22);
  b.box((suite.left-w/2)/2,top/2,0,w/2+suite.left-.11,top,d-.11,pearl,S.stucco,3.22);
  for(const {x,z,a,l,r,openings,north} of facades)b.in(x,0,z,a,()=>{
    const wall=(i,j,y,k)=>b.box((i+j)/2,(y+k)/2,0,j-i,k-y,.24,pearl,S.stucco,3.22);
    let start=l;
    for(const {u,w,low,top:head,door} of openings){
      const i=u-w/2,j=u+w/2;
      wall(start,i,0,top);
      if(low)wall(i,j,0,low);
      wall(i,j,head,top);
      start=j;
      const mid=(low+head)/2,h=head-low;
      for(const s of both){
        b.box(u+s*(w/2-.034),mid,0,.068,h,.28,steel);
        if(door)b.box(u+s,mid,0,.066,h,.21,steel);
      }
      b.box(u,head-.043,0,w,.086,.28,steel);
      if(!door){
        b.box(u,low+.031,0,w+.09,.08,.33,white);
        if(north)b.box(u,mid,0,.056,h,.17,steel);
        else b.box(u,mid-.31*h,0,w,.077,.14,steel);
      }
    }
    wall(start,r,0,top);
  });
}
function industrial(b,{id,width:w,depth:d,height:h}){
  const office=id===wing.id;
  if(office)b.in(0,0,0,-wing.a,()=>genesisShell(b));
  else b.box(0,h/2,0,w-.11,h,d-.11,pearl,S.stucco,3.22);
  elevations(b,w,d,(width,side)=>{
    b.box(0,h-.06,.46,width+.17,.21,1.02,steel);
    const drains=Math.ceil(width/15);
    for(let j=0;j<=drains;j++){
      const x=(j/drains-.5)*(width-.82);
      b.cyl(x,h*.47,.147,.061,.061,h*1.12,white,6);
      b.beam([x,h-.89,.17],[x,h-.16,.86],.082,.078,white);
    }
    const court=side===2&&(id==='labs'||id==='genesis');
    const n=Math.floor(width/4.7);
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*width/n;
      if(!side&&Math.abs(u)<4.2||office&&side===2&&u>25)continue;
      // The first wall immediately behind the bronze bust is blank.
      if(court&&id==='genesis'&&i<2)continue;
      const doorway=court&&(i===Math.floor(n/2)||id==='labs'&&i===n-3);
      if(doorway){
        const stoneDoor=id==='genesis';
        const span=stoneDoor?3.07:2.42;
        if(stoneDoor){
          for(const s of both)b.box(u+s*2.18,1.87,.161,1.01,4.35,.49,stone,S.limestone,4.5);
          b.box(u,3.81,.16,3.36,.74,.49,stone,S.limestone,4.5);
        }
        if(!stoneDoor)slidingDoors(b,u,.062,.032,span,2.77,steel,false);
        curtain(b,u,2.98,.166,span,.463,2,1,steel,0x4c5a5a);
      }
      for(let j=0;j<2;j++){
        if(!j&&doorway)continue;
        if(!j&&office&&(side===1||side===0&&u<0||side===2&&u>0))continue;
        const y=h*(.244+j*.476),span=j||court?1.29:2.58,height=j?2.48:2.76;
        b.box(u,y,.015,span+.18,height+.24,.174,steel);
        b.panel(u,y,.112,span,height,0x395d72,S.glass);
        b.panel(u,y-.31*height,.123,span,.077,steel);
        if(court&&(i+j)%3===1)b.panel(u,y+.45,.127,span-.05,height*.53,0x8c9392,S.blind);
        if(court&&doorway&&j&&id==='labs'){
          for(let k=0;k<17;k++)b.box(u,y-1+k*.117,.184,span,.079,.173,0x545e62);
        }
        b.box(u,y-height/2,.136,span+.25,.09,.3,white);
      }
    }
    if(!side){
      if(office){
        for(const s of both)b.box(s*3.115,1.49,.032,2.37,2.98,.31,stone,S.limestone,3);
        b.box(0,5,.032,8.6,4.04,.31,stone,S.limestone,3);
      }else b.box(0,3.51,.032,Math.min(width,8.6),7.02,.31,stone,S.limestone,3);
      b.in(0,0,.2,0,()=>entrance(b,3.86,ink,office));
      const name={genesis:'GÉNESIS',labs:'LABORATÓRIOS'}[id];
      if(name)words(b,0,5.51,.21,6.42,1.06,name,ink,1);
    }
  });
  roof(b,w,h,d);
  if(w>15)roofServices(b,0,h,-3,0,2);
}
function portaria(b,{width:w,depth:d,height:h}){
  b.box(0,h/2,0,w-.08,h,d-.08,stone,S.limestone);
  elevations(b,w,d,(width,side)=>{
    curtain(b,0,.98,.061,width-.63,1.88,4,1,ink,0x52686c);
    b.box(0,.96,.073,width-.53,.092,.26,steel);
    if(side===2)slidingDoors(b,0,.04,.16,1.77,2.79,ink,false);
  });
  // Concrete slab bridges both control lanes. The west support sits
  // on the perimeter fence, the opposite end on the stone sign wall.
  b.box(0,h-.19,.28,12.58,.42,8.63,white);
  b.box(0,h+.035,.28,12.61,.062,8.67,steel);
  b.box(2.46,h+.63,-1.23,1.99,1.23,1.44,0x867f74,S.stone,1.7);
  b.box(2.46,h+1.26,-1.23,2.08,.068,1.53,steel);
  b.box(-6.1,1.37,.28,.31,3.59,8.57,stone,S.limestone);
  for(const s of both){
    b.box(s*4.57,1.04,0,3.13,.092,.083,white);
    for(let j=0;j<5;j++)b.box(s*(3.31+j*.59),1.04,0,.28,.098,.09,red);
    b.box(s*2.99,.53,0,.323,1.32,.361,ink);
    b.box(s*2.99,1.21,0,.24,.082,.26,0xffbc53,S.lamp);
    b.box(s*4.47,h-.407,0,.162,.055,4.98,0xfff8e6,S.lamp);
    for(const z of [-2.46,2.46])b.box(s*2.6,1.34,z,.4,3.66,.44,stone,S.limestone);
  }
}
export function campusBuilding(b,block){
  const {id,x,z,a}=block;
  if(block.hall)return criticalHall(b,block);
  if(id==='adidas')matchpointGarden(b);
  const draw=id==='adidas'?matchpoint:id==='porter'?portaria:id==='workshops'?workshops:
    id.endsWith('Shed')?shed:
    id.startsWith('infineon')||id==='annex'?infineon:
    ['link','labReturn','rearWing'].includes(id)?yardWing:
    ['evolutis','tecnologias','nonius','business','conference','auditorium'].includes(id)?offices:industrial;
  b.in(x,grade(x,z),z,a,()=>{
    // The west end of Génesis is uphill of the ramp beside the avenue.
    // Carry the plinth below the downhill edge while keeping the sill level.
    if(draw!==yardWing)b.box(0,-.98,0,block.width,2,block.depth,stone,S.limestone);
    draw(b,block);
  });
}
