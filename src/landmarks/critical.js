import {bridgeSides} from '../world/sites/criticalLink.js';
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {lineWidth,regular,words} from '../render/lettering.js';
import {clump,stem} from '../scenery/foliage.js';
import {roofServices} from '../scenery/modernkit.js';
import {criticalAngle,criticalFrame,lightwell,picnic,loadingHall,receptionLevel,serviceBins,stairCore,stairFoot,
  shopBays,kitchenWindows,vestibule,entranceDoors,officeWallPanels,officeRoof,gardenRoof,
  stairWalls,treads,yardBridge} from '../world/sites/critical.js';
import {grade} from '../world/sites/tecmaiaTerrain.js';

const pi=Math.PI,both=[-1,1],white=0xf5f4ed,wall=0xe9ebea,concrete=0xc9c9c4,aluminium=0xb9c3c6,
  graphite=0x344148,rubber=0x212d30,blue=0x09629e,sheet=0xb0c3cc;

// The square has a hollow border, a circular segment and two round-ended
// uprights. Keep it independent of the lettering for the small door decals.
function mark(b,x,y,z,size,col){
  const edge=.077*size;
  for(const s of both){
    b.panel(x,y+s*(size-edge)/2,z,size,edge,col);
    b.panel(x+s*(size-edge)/2,y,z,edge,size-2*edge,col);
  }
  function cap(u,v,w,h,start){
    const p=a=>[x+size*(u+w*Math.cos(a)),y+size*(v+h*Math.sin(a)),z];
    for(let i=0;i<16;i++)b.tri([x+size*u,y+size*v,z],p(start+pi*i/16),p(start+pi*(i+1)/16),col);
  }
  cap(-.135,0,.162,.207,pi/2);
  for(const u of [-.003,.205]){
    b.panel(x+u*size,y-.036*size,z,.144*size,.342*size,col);
    cap(u,.135,.072,.072,0);
  }
}
export function criticalWordmark(b,x,y,z,size,ink=blue){
  const l=x-2.016*size;
  mark(b,l+size*.5,y,z,size,ink===blue?0x0b72ae:ink);
  function line(text,dy,w,h,font){
    const tracking=Math.max(-1,(w/h-lineWidth(text,font,0))*31.5/text.length);
    words(b,l+(1.254+w/2)*size,y+dy*size,z,w*size,h*size,text,ink,font,tracking);
  }
  line('Critical',.306,1.59,.334,1);
  line('manufacturing',-.076,2.78,.324,regular);
  line('an ASMPT company',-.405,1.57,.122,regular);
}

// Panels on recessed frames. The slats stand clear of the glass so their
// shadows move along the reveals as the sun moves across the park.
function windowBay(b,x,y,z,w,h,n,blind=0,transom=.32,clear=false){
  const p=w/n,low=0x65818a,high=0xc6d9db;
  if(!clear)b.box(x,y,z-.121,w+.13,h+.13,.22,graphite);
  for(let i=0;i<n;i++){
    const u=x-w/2+(i+.5)*p;
    if(!clear)b.panel(u,y,z,p-.037,h-.042,[low,low,tint(high,1-.045*(i%3)),high],S.glass);
    if(transom){
      const sill=y+h*(transom-.5);
      b.panel(u,sill+.04,z+.009,p-.082,.043,0x243b46);
      if(!clear&&h>2.65)b.panel(u,sill-.19,z+.008,p-.083,.287,0x799498,S.glass);
    }
    if(i)b.box(u-p/2,y,z+.014,.049,h,.063,aluminium);
  }
  for(const s of both){
    b.box(x+s*w/2,y,z+.014,.062,h+.08,.094,aluminium);
    b.box(x,y+s*h/2,z+.014,w,.069,.094,aluminium);
    // Returned plaster jambs cast a narrow shadow down each side.
    b.box(x+s*(w/2+.065),y,z+.037,.078,h+.16,.266,white);
  }
  b.box(x,y+h/2+.073,z+.034,w+.21,.097,.284,white);
  if(transom)b.box(x,y+h*(transom-.5),z+.033,w,.061,.071,aluminium);
  b.box(x,y-h/2-.063,z+.066,w+.19,.079,.32,concrete);
  if(blind){
    const top=y+h/2;
    b.box(x,top-.039,z+.129,w+.12,.14,.21,aluminium);
    for(let i=0;i<blind;i++){
      const v=top-.165-i*.11;
      b.face([x-w/2,v-.057,z+.208],[x+w/2,v-.057,z+.208],
        [x+w/2,v,z+.068],[x-w/2,v,z+.068],0xb0b9ba);
    }
    for(const s of both)b.box(x+s*(w/2-.052),y,z+.111,.035,h,.036,graphite);
  }
}
function pipe(b,x,z,h,bottom=0){
  b.cyl(x,(bottom+h)/2,z,.06,.06,h-bottom,aluminium,7);
  for(let k=bottom+.36;k<h;k+=2.2)b.cyl(x,k,z,.077,.077,.066,graphite,7);
}

// Metal roof with a genuine pitch, standing seams and translucent roof lights.
// Each light is a strip along a ridge with its own width on the two slopes.
function gable(b,x,back,front,w,h,rise,lights,open=false){
  const r=w/2,d=front-back,peak=h+rise;
  for(const z of [back,front]){
    const side=z===front?1:-1;
    b.tri([x-side*r,h-.08,z],[x+side*r,h-.08,z],[x,peak,z],wall);
    b.box(x,h-.087,z,w,.16,.154,aluminium);
    for(const s of both){
      b.beam([x+s*r,h,z],[x,peak,z],.23,.226,white);
      b.beam([x+s*r,h+.117,z],[x,peak+.117,z],.052,.284,aluminium);
      b.box(x+s*(r-.178),h-.132,z,.319,.342,.342,aluminium);
    }
  }
  for(const s of both){
    const a=x+s*r;
    const surface=(u,v,t,y,col,tex,start=0)=>{
      if(v<=u)return;
      const p=[x+s*r*start,peak-rise*start+y,u],q=[x+s*r*t,peak-rise*t+y,u],g=[q[0],q[1],v],k=[p[0],p[1],v];
      b.face(...(s>0?[p,k,g,q]:[p,q,g,k]),col,tex,
        s>0?[0,0,0,(v-u)/4,r*t/2,(v-u)/4,r*t/2,0]:[0,0,r*t/2,0,r*t/2,(v-u)/4,0,(v-u)/4]);
    };
    let cursor=back;
    for(const [u,v,t] of lights){
      // Alternating translucent sheets span the short gables. The long
      // ridge has a single stepped light over the open office.
      if(open){
        surface(cursor,u,1,0,sheet,S.ribbed);
        surface(u,v,1,0,sheet,S.ribbed,t);
        cursor=v;
      }else surface(u,v,t,.058,s<0?0xe2ece8:0xa8c1c6);
      for(const z of [u,v])b.beam([x,peak+.091,z],[x+s*r*t,peak-rise*t+.091,z],.056,.058,white);
      b.box(x+s*r*t,peak-rise*t+.052,(u+v)/2,.063,.139,v-u,white);
      const panes=Math.ceil((v-u)/1.28);
      for(let j=1;j<panes;j++){
        const z=u+j*(v-u)/panes;
        b.beam([x,peak+.08,z],[x+s*r*t,peak-rise*t+.08,z],.035,.04,aluminium);
      }
    }
    surface(cursor,front,1,0,sheet,S.ribbed);
    b.box(a,h-.018,(back+front)/2,.245,.238,d+.13,aluminium);
    b.box(a,h+.104,(back+front)/2,.257,.027,d,graphite);
    for(let j=1;j<r/.94;j++){
      const t=j*.94/r;
      b.box(x+s*r*t,peak-rise*t+.013,(back+front)/2,.042,.047,d,0xc0ced2);
    }
  }
  b.box(x,peak+.026,(back+front)/2,.292,.106,d+.16,0xc1d2d7);
}

function stairway(b){
  for(const [l,r,back,front,top] of treads){
    const x=(l+r)/2,z=(front+back)/2;
    b.box(x,top/2-.23,z,r-l,top+.46,front-back,0xb6b8b6,S.stone,2.5);
    b.box(x,top-.024,z,r-l,.048,front-back,0xdddcd4,S.graniteFloor);
    if(front-back<.5)b.box(x,top-.006,front-.044,r-l,.013,.024,graphite);
    if(r-l<.5)b.box(r-.044,top-.006,z,.024,.013,front-back,graphite);
  }
  for(const [x,z,u,v,h,k,w] of stairWalls){
    const l=Math.hypot(u-x,v-z);
    b.in(x,0,z,Math.atan2(v-z,u-x),()=>{
      b.poly([[0,-.55],[l,-.55],[l,k],[0,h]],0,w,white,S.stucco);
      b.beam([-.035,h,0],[l+.035,k,0],.08,w+.1,0xd1d2cd);
      if(x===15.69||z===22.84||x===13.06){
        const t=x===15.69?w/2+.088:-w/2-.088;
        b.beam([0,h+.089,t],[l,k+.089,t],.049,.049,aluminium);
        for(const f of [.07,.5,.93]){
          const a=h+(k-h)*f;
          b.beam([l*f,a-.134,0],[l*f,a+.06,t],.032,.032,aluminium);
        }
      }
    });
  }
  // Plastered wing wall beside the motorcycle bay, with a raking inset.
  const {x,z,width,depth,height}=stairCore;
  b.box(x,height/2-.046,z,width,height,depth,wall,S.stucco);
  b.box(x,height-.063,z,width,.073,depth,concrete,S.stone,2.4);
  b.poly([[6.34,2.37],[9.14,.11],[13.17,.11],[13.17,2.37]],25.93,.27,wall);
  b.box(9.752,2.383,25.906,6.996,.105,.411,white);
  b.beam([6.34,2.34,26.091],[9.14,.11,26.091],.074,.039,aluminium);
  b.box(11.04,1.36,26.097,2.72,.87,.054,white);
  mark(b,10.16,1.36,26.13,.599,blue);
  words(b,11.44,1.42,26.131,1.67,.196,'RECEÇÃO  →',blue,1,1.1);
  words(b,11.27,1.167,26.131,1.315,.126,'Reception',graphite,regular);
  b.box(11.04,1.863,26.13,2.81,.06,.166,aluminium);
  b.box(11.04,1.826,26.189,2.38,.023,.023,0xffedc8,S.lamp);
  (b.lights??=[]).push(b.xyz(11.03,1.798,26.51));
  for(let i=0;i<10;i+=3){
    const z=26.12-.36*i,y=.43+.16*i;
    b.box(15.594,y,z,.04,.113,.265,graphite);
    b.box(15.568,y,z,.024,.052,.194,0xffeed9,S.lamp);
  }
}

// A glazed square at the head of the stairs. The clear panes are drawn
// with the other office glass, leaving both thresholds open.
function doorway(b){
  const {x,z,side,opening,ceiling}=vestibule;
  const half=side/2,jamb=opening/2,leaf=half-jamb;
  for(const s of both)b.box(x+s*(half+.085),receptionLevel+1.41,z-half-.08,.17,2.82,.16,wall);
  b.in(x,receptionLevel,z,0,()=>{
    b.box(0,.006,0,side,.012,side,0x414347,S.asphalt,1.3);
    b.box(0,ceiling+.062,0,side+.25,.124,side+.21,white);
    b.box(0,ceiling+.157,0,side+.29,.066,side+.26,aluminium);
    b.box(-half,ceiling/2,.67,.172,ceiling,1.16,wall);
    for(const u of [-half,0,half])b.box(u,ceiling/2,half,.051,ceiling,.086,aluminium);
    for(const h of [.044,ceiling-.044])b.box(0,h,half,side,.087,.094,aluminium);
    for(const h of [1.052,1.103])b.box(0,h,half,side,.038,.024,white);
    b.box(0,ceiling-.014,0,.132,.029,.132,white,S.lamp);
    (b.lights??=[]).push(b.xyz(0,ceiling-.06,0));
  });
  for(const {x:u,z:v,a} of entranceDoors)b.in(u,receptionLevel,v,a,()=>{
    b.box(0,2.61,0,side+.08,.42,.19,white);
    b.box(0,.007,0,side,.014,.083,aluminium);
    for(const s of both){
      const offset=s*(half+jamb)/2;
      b.box(s*half,1.2,0,.058,2.4,.109,aluminium);
      if(a)b.box(s*jamb,1.2,0,.033,2.4,.061,aluminium);
      for(const h of [.058,2.342])b.box(s*(jamb+.089),h,0,.174,.104,.05,aluminium);
      for(const h of [1.052,1.103])b.box(offset,h,0,leaf,.038,.024,white);
      for(const face of both){
        b.box(s*(jamb+.058),1.118,face*.077,.026,.562,.026,aluminium);
        for(const y of [.85,1.386])b.box(s*(jamb+.058),y,face*.039,.026,.026,.078,aluminium);
      }
    }
    if(a){
      for(const s of both)mark(b,s*(jamb+.216),1.518,.039,.214,white);
      b.box(-half,1.358,.088,.169,.335,.106,graphite);
      b.panel(-half,1.413,.15,.13,.099,0x57b8d5,S.lamp);
    }else{
      b.box(0,2.513,-.106,.354,.163,.03,0x56834b);
      for(const s of both)b.beam([0,2.46,-.128],[s*.053,2.513,-.128],.018,.021,white);
      b.box(0,2.746,-.123,.461,.107,.076,white);
      b.box(0,2.688,-.128,.393,.012,.09,white,S.lamp);
    }
  });
}

function officeWing(b,{left:l,right:r,back,front}){
  const x=(l+r)/2,z=(back+front)/2,w=r-l,d=front-back,h=7.21;
  const y=receptionLevel;
  // The grey plinth is exposed on the downhill side. Leave a recess for
  // the entrance at the left end of the street elevation.
  b.box(x,(y-1.42)/2,z,w,y+1.42,d,0xd2d4d1);
  // Rear garden exit between two window piers, level with the paved walk.
  for(const p of officeWallPanels(l,16.8,back,-1,h))b.box(...p,wall);
  for(const p of officeWallPanels(18.03,r,back,-1,h))b.box(...p,wall);
  b.box(17.415,5.975,back+.08,1.23,2.47,.16,wall);
  b.box(17.415,y+2.46,back+.08,1.28,.096,.29,aluminium);
  b.box(17.415,y+.012,back+.49,1.31,.024,.92,graphite,S.ribbed);
  for(const s of both)b.box(17.415+s*.616,y+1.23,back+.08,.047,2.46,.28,aluminium);
  b.box(r-.08,5.56+(h-5.56)/2,z,.16,h-5.56,d,wall);
  b.box(r-.08,y+.05,5.7,.16,.1,29,wall);
  for(const s of both){
    if(s>0)b.box(r-.08,3.95,z+s*15.6,.16,3.22,1.6,wall);
    for(const n of [.5,1.5])b.box(r-.08,3.95,z+s*6.07*n,.16,3.22,.75,wall);
  }
  b.box(r-.08,5.4,-10.77,.16,.32,3.66,wall);
  b.box(r-.08,3.95,-7.24,.16,3.22,3.39,wall);
  b.box(l+.08,h-.9,-7,.16,1.8,5.8,wall);
  b.box(l+.08,h-.819,3.75,.16,1.638,15.7,wall);
  b.box(l+.08,h-.942,15.9,.16,1.884,8.6,wall);
  for(const p of officeWallPanels(12.03,r,front,1,h))b.box(...p,wall);
  b.box(l+1.42,h-.81,front-.08,2.84,1.62,.16,wall);
  b.box(x,y-.103,front+.037,w,.209,.157,0xabadac);
  for(let i=1;i<7;i++)b.panel(l+i*w/7,1,front+.009,.024,2.18,0xa2a6a4);
  for(const u of [16.31]){
    windowBay(b,u,4.55,front+.18,1.84,2.21,2,u===16.31?0:6,.48,true);
    b.box(u,5.843,front+.232,2.09,.113,.532,white);
  }
  for(const u of [12.73,27.18])pipe(b,u,front+.098,h,.03);
  // The wide blind-covered window bays of the old production hall.
  b.in(r,0,z,-pi/2,()=>{
    for(let i=0;i<4;i++){
      const u=(i-2)*6.07;
      windowBay(b,u,3.95,.158,5.32,3.22,4,[12,6,18,8,15][i],.425,true);
      b.box(u,5.76,.28,5.78,.114,.749,aluminium);
      if(i%2===0)pipe(b,u+2.931,.097,h,-.69);
    }
    b.box(0,y-.109,.063,d,.192,.204,aluminium);
  });
  b.in(x,0,back,pi,()=>{
    for(let i=-2;i<=2;i++){
      const u=i*3.97;
      windowBay(b,u,4.1,.157,2.28,2.83,2,i===1?10:4,.32,true);
      for(const s of both)b.box(u+s*1.315,4.054,.185,.126,3.711,.391,white);
      b.box(u,2.538,.218,2.694,.163,.515,white);
    }
    b.box(0,6.53,.39,w,.118,1.05,white);
    for(const u of [-9.26,-3.18,2.92,9.24])b.beam([u,6.52,.88],[u,5.74,0],.065,.066,aluminium);
  });
  b.in(l,0,3.77,pi/2,()=>{
    for(const u of [-5.59,4.387])windowBay(b,u,3.94,.156,4.04,3.24,3,u<0?5:12,.32,true);
    // Folded white panels over the garden. Each face catches light at
    // a different angle, with a projecting crease down the middle.
    b.box(0,6.41,.36,15.72,.92,.72,aluminium);
    for(let i=-5;i<=5;i++){
      const u=i*1.428,tip=[u,6.41,.91];
      const p=[[-.714,-.46],[.714,-.46],[.714,.46],[-.714,.46]].map(([x,y])=>[u+x,6.41+y,.721]);
      for(let j=0;j<4;j++)b.tri(p[j],p[(j+1)%4],tip,white);
      if(i%2===0)b.beam([u,7.13,.052],[u,6.86,.719],.056,.059,aluminium);
    }
  });
  gable(b,x,back-.28,front+.39,officeRoof.r*2,h,officeRoof.rise,officeRoof.lights,true);
  for(const z of [-4.3,12.72])for(const s of both)b.beam([x,h+1.317,z],[x+s*(w/2+.4),h+.064,z],.085,.102,white);
  // Only the upper storey crosses the footpath. The walk underneath uses
  // the terrain, without a foundation or ground-level building collider.
  passage(b);
  stairway(b);
  doorway(b);
}

function passage(b){
  const {x,z,soffit}=yardBridge;
  // Cut the floor and roof to the same angle as the corridor wall.
  const [a,c]=bridgeSides;
  for(const [low,high,tone] of [[soffit,receptionLevel,concrete],[receptionLevel+3,receptionLevel+3.2,sheet]]){
    const edge=(side,y)=>[side.end,y,side.z];
    const l=29.6;
    b.face([l,high,c.z],edge(c,high),edge(a,high),[l,high,a.z],tone);
    b.face([l,low,a.z],edge(a,low),edge(c,low),[l,low,c.z],tone);
    b.face([l,low,c.z],edge(c,low),edge(c,high),[l,high,c.z],tone);
    b.face(edge(a,low),[l,low,a.z],[l,high,a.z],edge(a,high),tone);
  }
  for(const side of bridgeSides){
    b.in(side.x,receptionLevel,side.z,0,()=>{
      b.box(0,.43,0,side.width,.86,.166,wall);
      b.box(0,2.81,0,side.width,.38,.166,wall);
      for(let j=-2;j<=2;j++)b.box(j*side.width/4,1.74,0,.077,1.76,.165,aluminium);
      b.box(0,-.22,0,2.34,.04,.116,0xfff6dd,S.lamp);
    });
  }
  (b.lights??=[]).push(b.xyz(x-.5,soffit-.19,z));
}

function courtyard(b){
  const {x,z,width,depth}=lightwell;
  b.in(x,receptionLevel,z,0,()=>{
    b.box(0,-.846,0,width,1.677,depth,0xe5e0d6,S.graniteFloor);
    for(let i=0;i<115;i++){
      const u=1.04+((i*37)%109)/49,v=-7.65+((i*71)%113)/10;
      b.box(i%3?u:-u,.001,v,.072,.036,.101,i%4?0xc0beb3:0x9b9891);
    }
    b.box(0,.034,0,1.607,.081,15.7,0x92745c,S.woodDeck,2.1);
    b.box(0,.037,5.94,6.8,.089,3.81,0xa58665,S.woodDeck,2.1);
    b.box(picnic.deckX,.037,picnic.z,picnic.width,.092,picnic.depth,0x9d8166,S.woodDeck,2.1);
    for(const [x,z] of [[-1.84,2.67],[2.081,2.58],[1.93,-3.87]]){
      for(let j=0;j<4;j++){
        const u=x+Math.sin(j*1.7)*.728,v=z+Math.cos(j*1.7)*.727;
        stem(b,[x,.04,z],[u,2.3,v],.064,.038,0x765741);
        clump(b,u,2.93+.47*Math.sin(j),v,1.07,1.25,1.08,0x54753e,52+j,8,5);
      }
    }
    for(const i of [-1,0,1]){
      const x=picnic.x+i*picnic.seatOffset,h=i?.448:.819,width=i?.395:.73;
      b.box(x,h,picnic.z,width,.116,3.26,concrete,S.stone,2.2);
      for(const s of both)b.box(x,h/2,picnic.z+s*1.57,width,h,.119,concrete,S.stone,2.2);
    }
    // Two bicycles parked against the plaster return in the lightwell.
    for(const s of both)b.in(-2.51+.325*s,.025,2.18,s*.13+pi/2,()=>{
      const col=s===1?0xbb3930:graphite;
      for(const k of both){
        b.arc(k*.535,.329,0,.302,.038,.045,rubber,16,.302,0,2*pi);
        for(let i=0;i<5;i++){
          const a=i*pi/5,dx=.306*Math.cos(a),dy=.306*Math.sin(a);
          b.beam([k*.535-dx,.329-dy,0],[k*.535+dx,.329+dy,0],.009,.009,aluminium);
        }
      }
      for(const [x,y,u,v] of [[-.535,.33,-.08,.295],[-.535,.33,-.19,.79],[-.08,.295,-.19,.85],
        [-.19,.75,.41,.8],[-.08,.295,.41,.8],[.535,.33,.365,.951]]){
        b.beam([x,y,0],[u,v,0],.041,.041,col);
      }
      b.box(-.19,.858,0,.247,.057,.134,graphite);
      b.box(.365,.952,0,.048,.043,.464,rubber);
    });
    for(const s of both){
      b.box(1.97,.421,5.87+s*.964,.81,.21,.76,white);
      b.box(1.97,.666,5.87+s*1.295,.81,.598,.132,white);
      for(const t of both)b.box(1.97+t*.31,.277,5.87+s*.964,.084,.438,.552,white);
    }
    b.cyl(1.97,.348,5.87,.322,.292,.546,0xc8a168,12);
  });
}

function link(b,{left:l,right:r,back,front},entry){
  const x=(l+r)/2,z=(back+front)/2,w=r-l,d=front-back,h=entry?5.86:6.17;
  if(entry){
    const y=receptionLevel;
    const slab=y-.045;
    b.box(x,(slab-1.3)/2,15.175,w,slab+1.3,7.15,wall);
    b.box(x,y-.75,front-.08,w,1.52,.16,wall);
    b.box(x,(h+y)/2,front-.08,w,h-y,.16,wall);
    b.box(l+.08,(h+y)/2,20.775,.16,h-y,1.55,wall);
    b.box(l+.08,(h+y)/2,14.325,.16,h-y,1.45,wall);

  }else{
    for(const p of officeWallPanels(l,r,back,-1,h))b.box(...p,wall);
    b.box(x,.45,z,w,3.54,d,wall);
    b.box(x,h-.324,z,w,.645,d,wall);
  }
  b.box(x,h-.116,z,w+.14,.22,d+.137,aluminium);
  b.box(x,h+.007,z,w-.19,.06,d-.19,0xa2a5a1,S.graniteFloor,2);
  for(const s of both){
    b.box(x+s*w/2,h+.19,z,.138,.42,d+.108,white);
    b.box(x,h+.19,z+s*d/2,w,.42,.138,white);
    b.box(x,h+.416,z+s*d/2,w+.248,.055,.207,aluminium);
  }
  roofServices(b,x,h,z-1.56,pi/2,1);
  for(const s of both){
    b.box(x+2.45*s,h+.335,z,.549,.62,d-.32,0xc8cbcc);
    b.box(x+2.45*s,h+.23,z+2.326,1.142,.418,.37,aluminium);
    for(let i=0;i<4;i++)b.box(x+2.45*s,h+.34,z+d*(i/4-.366),.574,.678,.075,0x909a9e);
  }
  if(!entry)b.in(x,0,front,0,()=>windowBay(b,0,3.928,.164,w-.53,3.27,5,0,.32,true));
  if(entry){
    courtyard(b);
    b.box(x,4.524,front+.048,6.206,1.948,.135,white);
    b.box(x,5.538,front+.115,6.295,.096,.305,aluminium);
    b.box(x,5.487,front+.224,5.854,.032,.066,0xfff8e9,S.lamp);
    criticalWordmark(b,x,4.528,front+.133,1.344);
    for(const s of both){
      b.box(x+s*2.888,4.529,front+.14,.041,.045,.02,graphite);
      (b.lights??=[]).push(b.xyz(x+s*1.64,5.42,front+.56));
    }
    pipe(b,l+.302,front+.125,h,.24);
  }else{
    b.in(x,0,back,pi,()=>{
      windowBay(b,0,3.952,.164,w-.413,3.28,5,4,.32,true);
      b.box(0,5.79,.746,w+.07,.142,1.67,white);
      words(b,0,5.802,1.592,2.61,.111,'MON BISTROT',graphite,1,4.5);
    });
  }
}

// The service face is almost a storey higher up the hill than the shops.
function goodsYard(b,left,back){
  const ground=(x,z)=>grade(...criticalFrame(x,z))-grade(...stairFoot)+.038;
  for(const [x,w] of [[left+2.35,3.54],[-25.51,2.94],[-20.86,3.82]]){
    b.in(x,ground(x,back),back,pi,()=>{
      b.box(0,1.52,.053,w+.29,3.27,.14,graphite);
      b.box(0,1.5,.137,w,3.14,.051,0x8296a0,S.blind);
      for(let i=1;i<12;i++)b.box(0,i*.252,.168,w,.021,.022,aluminium);
      for(const s of both){
        b.box(s*w/2,1.52,.176,.107,3.23,.154,aluminium);
        b.panel(s*w*.235,1.96,.183,w*.395,.294,graphite,S.glass);
        b.box(s*(w/2+.116),.473,.201,.18,1.01,.36,rubber);
      }
      b.box(0,3.238,.424,w+.448,.17,1.036,graphite);
      b.box(0,3.143,.721,1.941,.047,.124,white,S.lamp);
    });
  }
  for(const x of [left+.22,-27.64,-23.48,-18.31])pipe(b,x,back-.166,7.17,2.75);
  for(const [x,z,col] of serviceBins)b.in(x,ground(x,z),z,pi,()=>{
    b.box(0,.64,0,1.31,.861,.934,col);
    b.box(0,1.09,0,1.381,.138,1.031,graphite);
    b.box(0,1.183,0,1.277,.083,.941,col);
    b.panel(0,.764,.476,.58,.235,white);
    for(const s of both){
      b.box(.582*s,.612,.478,.063,.732,.054,col);
      for(const t of both)b.cyl(s*.489,.137,t*.348,.098,.098,.237,rubber,7);
    }
  });
}

function loadingBay(b,{left:l,right:r,back,front},id){
  const main=id==='expeditors',side=id==='dispatch',x=(l+r)/2,z=(back+front)/2,w=r-l,d=front-back;
  if(id==='southLink'){
    b.box(x,3.26,z,w,6.48,d,wall,S.stucco);
    b.box(x,6.46,z,w+.36,.214,d+.33,0x829397,S.ribbed,3.8);
    b.in(x,0,back,pi,()=>{
      for(let i=-2;i<=2;i++)windowBay(b,3.77*i,4.626,.13,2.44,1.539,2,2);
      b.box(0,5.91,.185,w,.16,.51,white);
    });
    for(const s of both)b.box(x,6.633,z+s*d/2,w,.205,.117,aluminium);
    return;
  }
  if(side){
    b.box(x,3.04,(back+8.54)/2,w,8.08,8.54-back,wall,S.stucco);
    b.box(l+.1,3.04,11.47,.2,8.08,5.86,wall);
    b.box(x,3.04,14,w,8.08,.8,wall);
    b.box(x,7.127,z,w+.46,.191,d+.37,aluminium,S.ribbed);
    b.box(x,7.36,front-3.92,w-.32,1,7.3,white);
    roofServices(b,x,7.87,front-3.5,0,1);
    b.in(l,0,z,pi/2,()=>{
      for(let j=-3;j<=3;j++)windowBay(b,j*5.7,4.86,.132,3.923,2.25,3,7);
    });
    windowBay(b,x,3.53,front+.118,3.48,2.11,3,6);
    goodsYard(b,l,back);
    return;
  }
  const h=7.66,span=10.1;
  if(!main){
    b.box(x,3.18,z,w,8.93,d,wall,S.stucco);
    b.in(l,0,z,pi/2,()=>windowBay(b,0,5.336,.134,2.97,1.77,3,4));
    return;
  }
  // The upper floor projects over six shop windows. Each gable has two
  // pairs of punched windows, with the original blue piers between bays.
  b.box(x,-.3,16.8,w,1.96,6.4,concrete);
  b.box(l+.08,3.18,(back+8.54)/2,.16,8.93,8.54-back,wall);
  b.box(x,3.18,back+.08,w,8.93,.16,wall);
  b.box(r-.08,3.18,(back-12.6)/2,.16,8.93,-12.6-back,wall);
  b.box(-1.2,6.81,17.3,7.2,1.68,7.4,wall);
  // Two end lights above the ground-floor return, one down to floor level.
  b.box(l+.07,1.27,16.8,.14,3.31,6.4,wall);
  for(const [a,c] of [[13.6,14.18],[15.42,17.42],[18.86,20]]){
    b.box(l+.07,4.145,(a+c)/2,.14,2.45,c-a,wall);
  }
  b.box(l+.07,3.43,18.14,.14,1.02,1.44,wall);
  b.box(l+.07,5.67,16.8,.14,.6,6.4,wall);
  b.box(r-.07,5.82,3.75,.14,1.23,15.7,wall);
  b.box(x,5.837,front-.61,w,.27,1.22,wall);
  let jamb=l;
  for(const u of kitchenWindows){
    b.box((jamb+u-.523)/2,4.96,front-.127,u-.523-jamb,1.51,.254,wall);
    windowBay(b,u,4.96,front+.147,1.046,1.5,1,0,.24,true);
    jamb=u+.523;
  }
  b.box((jamb+r)/2,4.96,front-.127,r-jamb,1.51,.254,wall);
  b.box(x,4.193,front-.648,w,.052,1.304,white);
  b.box(x,5.69,front-.648,w,.064,1.304,white);
  b.box(x,4.1,front-.61,w,.21,1.38,white);
  b.box(x,4.027,front+.075,w,.054,.107,graphite);
  for(const [j,u] of shopBays.entries()){
    b.in(u,0,front-.93,0,()=>{
      windowBay(b,0,2.374,0,3.994,3.118,4,j%3===2?6:0,.74,true);
      b.box(0,2.91,-.052,4.05,.212,.109,aluminium);
      for(const s of both)b.box(s*.116,1.886,.112,.033,.525,.047,aluminium);
      b.box(0,3.88,.17,3.78,.083,.15,0xfff6df,S.lamp);
      b.box(0,.265,0,4.2,1.048,.45,concrete);
    });
  }
  for(let i=0;i<=6;i++){
    // Terminate the shared pier on the party wall, clear of the kitchen.
    const u=l+i*span/2-(i===6?.568:0);
    b.box(u,1.829,front-.553,.987,4.351,1.205,0x8dbdc7);
    b.box(u,.521,front-.553,1.021,.739,1.233,0x838e91);
    b.box(u,3.888,front-.562,1.133,.216,1.261,white);
    if(!(i%2))pipe(b,u+.014,front+.131,h,.416);
  }
  b.in(r,0,-21.2,-pi/2,()=>{
    for(let i=-1;i<=1;i++)windowBay(b,i*5.39,4.11,.15,4.61,3.39,4,7);
  });
  for(let i=0;i<3;i++){
    const u=l+span*(i+.5);
    const end=u>loadingHall.left?loadingHall.back:back;
    gable(b,u,end-.152,front+.225,span,h,gardenRoof.rise,gardenRoof.lights,true);
    for(const q of [-21.2,-17.4,8.4]){
      b.cyl(u+1.64,h+1.122,q,.162,.162,.45,aluminium,8);
      b.cyl(u+1.64,h+1.366,q,.205,.205,.067,graphite,8);
    }
  }
}

export function criticalHall(b,{id,hall}){
  const [u,v]=criticalFrame(0,0);
  b.in(u,grade(...stairFoot)+.055,v,criticalAngle,()=>{
    if(id==='critical')officeWing(b,hall);
    else if(id==='reception'||id==='patioLink')link(b,hall,id==='reception');
    else loadingBay(b,hall,id);
  });
}
