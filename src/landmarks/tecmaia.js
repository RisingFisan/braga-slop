import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {curtain,roofServices,slidingDoors,railing} from '../scenery/modernkit.js';
import {planter} from '../scenery/props.js';
import {clump,LEAF_PALETTE} from '../scenery/foliage.js';
import {grade} from '../world/sites/tecmaiaTerrain.js';
import {matchpointBalls,matchpointFlags} from '../world/sites/tecmaia.js';
import {criticalHall} from './critical.js';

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
function bed(b,x,z,width,seed){
  b.box(x,-.16,z,width,1.31,1.05,stone,S.limestone);
  b.box(x,.50,z,width-.17,.04,.89,0x564633,S.earth);
  const n=Math.ceil(width/.95);
  for(let i=0;i<n;i++){
    const u=x+((i+.5)/n-.5)*(width-.35);
    clump(b,u,.78,z,.72,.44+Math.sin(i+seed)*.14,.6,i%2?LEAF_PALETTE.scrub[0]:LEAF_PALETTE.scrub[1],seed+i,6);
  }
}
function entrance(b,w,frame=ink){
  slidingDoors(b,0,.07,.07,w,2.88,frame);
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
      const count=side%2?3:8;
      for(let j=0;j<count;j++){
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
    }else if(side===3){
      slidingDoors(b,0,.065,.071,3.61,2.93,white);
    }
  });
  roof(b,w,h,d);
  b.box(-6,h+1.08,-1,18,2.12,6,steel,S.ribbed,3);
  roofServices(b,15,h,-1,0,4);
  for(const s of both)b.box(0,h+.35,s*7,57,.56,.68,0xbec5c8);
}

function offices(b,{id,width:w,depth:d,height:h}){
  const rainbow=id==='evolutis',ribbon=id==='tecnologias',blue=id==='nonius';
  const floors=rainbow||ribbon||blue?4:id==='business'?3:2;
  const storey=h/floors,base=blue?0x93918c:white;
  b.box(0,h/2,0,w-.08,h,d-.08,base,S.stucco,4);
  elevations(b,w,d,(width,side)=>{
    if(rainbow&&side%2){
      b.panel(0,h/2,0,width,h,white,S.ribbed,7,2);
      b.box(0,13.2,.13,6.9,4.8,.29,0xb9864a);
      words(b,0,13.23,.294,5.8,.96,'EVOLUTIS',ink);
      return;
    }
    const frontage=side===0,atrium=id==='business'||id==='conference',plain=id==='auditorium'&&side%2;
    if(plain||atrium)b.box(0,1.68,0,width,3.36,.12,stone,S.limestone,3.35);
    if(plain)return;
    for(let j=0;j<floors;j++){
      const y=storey*j;
      if(!j&&atrium&&!frontage)continue;
      const full=blue||rainbow||(!j&&atrium);
      const dh=full?storey-.46:ribbon?1.76:1.55,span=width-(full?.65:2.1);
      curtain(b,0,y+(full?.19:1.27),.118,span,dh,Math.ceil(span/2.35),1,steel,blue?0x275389:0x315665);
      b.box(0,y+storey-.14,.158,width+.09,.23,blue?1.61:.69,base);
      if(ribbon)for(let k=0;k<3;k++)b.box(0,y+2.67+.15*k,.44,span,.058,.36,steel);
      if(rainbow)for(let k=0;k<7;k++){
        const c=[0x2f89bb,0xb8ce54,0xe66a31,0xc0c6c8,0x188171,0x913e64,0xf0af32][(k+j*3)%7];
        const len=j?width:width/2-3.6;
        for(const s of j?[0]:both)b.box(s*(width-len)*.5,y+.51+k*.533,.5,len,.155,.295,c);
      }
    }
    if(frontage){
      if(rainbow)for(let i=-3;i<=3;i++)b.box(4.51*i,h/2,.27,.11,h,.24,ink);
      b.in(0,0,.22,0,()=>entrance(b,4.75));
      const name={evolutis:'EVOLUTIS',tecnologias:'SYNOPSYS',nonius:'Infineon  ·  NONIUS',business:'BUSINESS CENTER',conference:'TECMAIA',auditorium:'AUDITÓRIO'}[id];
      b.box(0,3.71,.17,8.05,.74,.32,ink);
      words(b,0,3.72,.345,7.55,.46,name,white,1);
      if(ribbon||blue)for(const s of both)bed(b,s*18,1.52,16,81+s);
    }
  });
  roof(b,w,h,d);
  roofServices(b,0,h,-2,0,3);
  if(id==='business')for(let i=0;i<5;i++)b.in(8.7,.06,28+i*2.51,pi*.5,()=>{
    b.cyl(0,4.83,0,.041,.077,9.66,steel,7);
    b.box(.74,8.96,0,1.49,1.05,.034,[0xc43835,0x254599,teal,white,0x358052][i],i?0:S.flag);
  });
}

// The return around the yard is the older stone and metal services block.
// The low wing across the south end meets the pitched production halls.
function yardWing(b,{id,width:w,depth:d,height:h}){
  const low=id==='rearWing',stoneBase=low?.68:2.34;
  b.box(0,stoneBase/2,0,w,stoneBase,d,0xb6aea1,S.granite,3.8);
  b.box(0,(h+stoneBase)/2,0,w,h-stoneBase,d,low?pearl:0xb3afaa,low?S.stucco:S.stone,4.7);
  elevations(b,w,d,(width,side)=>{
    if((id==='labReturn'&&side===1)||(id==='rearWing'&&side%2))return;
    const n=Math.max(1,Math.floor(width/3.39)),span=(width-.98)/n;
    for(let i=0;i<n;i++){
      const x=span*(i-(n-1)/2);
      if(id==='link'&&side===3&&x<-5.1)continue;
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

function industrial(b,{id,width:w,depth:d,height:h}){
  const metal=id==='infineon'||id==='annex',gate=id==='porter';
  b.box(0,h/2,0,w-.11,h,d-.11,metal?0x9ca5aa:pearl,metal?S.ribbed:S.stucco,3.22);
  elevations(b,w,d,(width,side)=>{
    if(gate){curtain(b,0,1.03,.06,width-.4,1.96,4,1);return}
    const n=Math.floor(width/(metal?3.78:4.7));
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*width/n;
      if(!side&&Math.abs(u)<4.2||metal&&i%5===4)continue;
      for(let j=0;j<2;j++){
        const y=h*(.244+j*.476),span=metal?2.89:j?1.29:2.58,height=metal?1.62:j?2.48:2.76;
        b.box(u,y,.015,span+.18,height+.24,.174,metal?white:steel);
        b.panel(u,y,.112,span,height,metal?0x3c5962:0x395d72,S.glass);
        b.panel(u,y-.31*height,.123,span,.077,steel);
        b.box(u,y-height/2,.136,span+.25,.09,.3,white);
        if(metal)b.box(u-span/2,y,.23,.139,height,.57,white);
      }
    }
    if(!side){
      b.box(0,3.51,.032,Math.min(width,8.6),7.02,.31,metal?white:stone,S.limestone,3);
      b.in(0,0,.2,0,()=>entrance(b,3.86));
      const name={genesis:'GÉNESIS',labs:'LABORATÓRIOS',workshops:'TECMAIA',infineon:'Infineon'}[id];
      if(name)words(b,0,5.51,.21,6.42,1.06,name,metal?0x154775:ink,1);
      if(id==='infineon')b.arc(-.76,5.48,.24,3.35,.17,.12,red,22,1.51,1.61,5.52);
    }
  });
  roof(b,w,h,d);
  if(!gate&&w>15)roofServices(b,0,h,-3,0,2);
  if(gate){
    b.box(0,3.33,0,11.1,.31,7.33,teal);
    for(const s of both){
      b.in(0,0,0,s===1?0:pi,()=>words(b,0,3.35,3.68,4.7,.214,'TECMAIA  ·  PORTARIA',white,1,4));
      b.box(s*4.64,1.04,0,3.59,.16,.13,white);
      for(let j=0;j<5;j++)b.box(s*(3.28+j*.69),1.04,0,.353,.17,.138,red);
      b.box(s*3,.525,0,.292,1.25,.331,teal);
      b.box(s*3,1.187,0,.22,.077,.24,0xffbc53,S.lamp);
      b.box(s*3.64,3.156,0,.115,.049,4.98,0xfff8e6,S.lamp);
    }
  }
}
export function campusBuilding(b,block){
  const {id,x,z,a}=block;
  if(block.hall)return criticalHall(b,block);
  if(id==='adidas')matchpointGarden(b);
  const draw=id==='adidas'?matchpoint:
    ['link','labReturn','rearWing'].includes(id)?yardWing:
    ['evolutis','tecnologias','nonius','business','conference','auditorium'].includes(id)?offices:industrial;
  b.in(x,grade(x,z),z,a,()=>{
    // The west end of Génesis is uphill of the ramp beside the avenue.
    // Carry the plinth below the downhill edge while keeping the sill level.
    b.box(0,-.98,0,block.width,2,block.depth,stone,S.limestone);
    draw(b,block);
  });
}
