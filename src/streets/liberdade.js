import {leafyCrown,stem,boughs} from '../scenery/foliage.js';
// Avenida da Liberdade, from Avenida Central to the Rio Este crossing.
// Public architectural references, consulted for form and proportion only:
// https://imovel.patrimoniocultural.gov.pt/detalhes.php?code=71275
// https://dstsa.pt/portfolio/liberdade-street-fashion/
// https://www.gruporegojo.pt/images/images/liberdade-street-fashion-1.jpg
// https://www.cari.pt/projects/display?id=453
// https://www.cm-braga.pt/archive/doc/GUIA_VERDE_DE_BRAGA.pdf
// Tree lines and roof breaks from the DGT 2025 survey, see INFILL.md.
// Elevations, ornamental profiles and divisions within long blocks are estimates.
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {both,orb,circle,windowArch} from '../scenery/architecture.js';
import {bed} from '../landmarks/squares.js';
import {crate} from '../scenery/shops.js';
import {forecourt,localFloor,slidingDoors} from '../scenery/modernkit.js';
import {paintApproaches} from './liberdadeBridge.js';
import {PAVEMENT,PRECINCT} from '../world/paving.js';
import {axis,xy,at} from '../world/sites/liberdade.js';
import {TAU,mix,inside,rng,hash} from '../core/math.js';

const pale=0xfff3dc,ivory=0xf5ebd2,stone=0xcabcaa,granite=0xb3a290;
const iron=0x263336,brass=0xb28e52;
const beam=0x404c50,shadow=0x263238;
const pairs=(w,n,fn)=>{for(let i=0;i<n;i++)fn(w*((i+.5)/n-.5),w/n,i)};

// Several of the long façades are two or more styles behind a single OSM
// outline. All offsets run along a surveyed edge. Local +Z points outside.
function edgeOf(w,h,i){
  const ring=h.rings[0],j=i||ring.length;
  const x=ring[i],z=ring[i+1],dx=ring[j-2]-x,dz=ring[j-1]-z;
  const W=Math.hypot(dx,dz),a=Math.atan2(dz,dx),cx=x+dx/2,cz=z+dz/2;
  const floor=u=>w.floor(cx+(dx*u-dz*.52)/W,cz+(dz*u+dx*.52)/W,null);
  return {h,i,W,a,cx,cz,floor,y:floor(0)};
}

function shopGaps(w,f){
  const {h,i,cx,cz,a,W}=f;
  const slots=[];
  for(const entry of w.stores?.query(cx,cz,W*.5+1)||[]){
    const s=entry.s;
    if(entry.h!==h||s.edge!==i)continue;
    f.B=Math.max(f.B,3.682+w.floor(s.tx,s.tz,null)-f.y);
    const u=(s.tx-cx)*Math.cos(a)+(s.tz-cz)*Math.sin(a),l=s.width*.5+.215;
    slots.push([u-l,u+l]);
  }
  slots.sort((a,b)=>a[0]-b[0]);
  const gaps=[];
  let left=-W*.5;
  for(const [a,b] of slots){
    if(a-left>.68)gaps.push([left,a]);
    left=Math.max(left,b);
  }
  if(W*.5-left>.68)gaps.push([left,W*.5]);
  return gaps;
}

// Project the new upper storeys just beyond the procedural sills. The
// active ground-floor shops retain all of their original signs and doors.
function shell(b,W,H,y,c,tex=S.stucco){
  b.box(0,(y+H)*.5,.179,W-.026,H-y,.456,c,tex,tex===S.blue?1.67:3.34);
}
function band(b,W,y,c,h=.145,z=.56){
  b.box(0,y,(z+.198)*.5,W+.046,h,z-.198,c);
}
function glassFront(b,f,y,c=iron,mode=0){
  const r=rng(hash(41*f.cx,53*f.cz));
  const palettes=[0x554539,0x354549,0x713737,0x385247,0x594a44,0xd3c5a9,0x42413d];
  const displays=[S.gallery,S.shop,S.cafe,S.bakery,S.darkWindow];
  for(const [l,right] of f.gaps){
    const L=right-l;
    // Large buildings can contain several shops, each with a separate
    // display, doors, lintel and fabric shade. Leave the labelled bays clear.
    const count=Math.max(1,Math.round(L/(mode?8.53:7.91)));
    pairs(L,count,(u,d,i)=>{
      const x=u+(l+right)/2;
      const paint=mode||!i?c:palettes[Math.floor(r()*palettes.length)];
      const detail=mode?0x8e9da0:r()<.729?0xc1ac84:0xd9d3c3;
      const display=mode?S.darkWindow:displays[Math.floor(r()*displays.length)];
      const n=Math.max(1,Math.round(d/(mode?3.161:2.762)));
      const index=r()<.475?Math.floor(n/2):0;
      const top=y-.573;
      pairs(d,n,(dx,w,k)=>{
        const X=x+dx,base=f.floor(X)-f.y;
        const h=top-base,open=Math.max(.31,w-.196);
        if(h<1.46)return;
        const door=n>1?k===index:w>1.82&&r()<.59;
        const tex=door?S.shopDoor:display;
        b.panel(X,base+h*.5-.18,.224,w+.013,h+.839,paint);
        b.panel(X,base+h*.5,.252,open,h,0xfdf7ed,tex);
        b.box(X-w*.5+.055,base+h*.5,.218,.14,h+.677,.247,tint(paint,1.14));
        b.panel(X,base+h*.784,.283,open,.061,paint);
        if(open>1.92)b.panel(X,base+h*.414,.277,.054,h*.828,paint);
        if(!door){
          b.box(X,base+.075,.286,open,.253,.189,stone);
          b.panel(X,base+.27,.295,open,.083,detail);
          b.panel(X,base+.414,.287,open,.033,detail);
        }else for(const s of both)b.panel(X+s*.123,base+1.052,.32,.021,.41,brass);
      });
      b.box(x,y-.354,.319,d-.038,.505,.279,paint);
      b.panel(x,y-.524,.469,d-.095,.043,detail);
      if(!mode&&!f.plain&&d>4.5&&r()<.262){
        const W=d/2-.138,high=y-.587,D=1.42;
        for(let j=0;j<7;j++){
          const a=x-W+2*W*j/7,end=a+2*W/7;
          const fabric=j%2||paint===c?paint:0xfff1de;
          b.face([a,high-.428,D],[end,high-.428,D],[end,high,.286],[a,high,.286],fabric);
          b.panel((a+end)/2,high-.542,D,end-a,.231,fabric);
        }
        for(const s of both){
          const X=x+s*W;
          b.beam([X,high-.838,.263],[X,high-.494,D],.046,.043,iron);
        }
      }
    });
  }
}
function sill(b,x,y,z,w,c){
  b.box(x,y,z,w,.135,.317,c);
  b.panel(x,y-.093,z+.106,w-.073,.058,tint(c,.67));
}
function window(b,x,y,z,w,h,trim,tex=S.sash){
  b.panel(x+.036,y-.068,z,w+.406,h+.444,tint(trim,.63));
  b.panel(x,y,z+.016,w+.332,h+.346,trim,S.stone);
  b.panel(x,y,z+.034,w+.107,h+.108,iron);
  b.panel(x,y,z+.048,w,h,0xfffcf6,tex);
  sill(b,x,y-h/2-.117,z+.126,w+.449,trim);
}
function scrollRail(b,x,y,z,W,c=iron,scale=1){
  const n=Math.max(3,Math.round(W/.264)),s=scale;
  b.box(x,y+.9*s,z,W+.039,.066*s,.084*s,c);
  b.panel(x,y+.133*s,z,W,.05*s,c);
  b.panel(x,y+.736*s,z,W,.036*s,c);
  for(let j=0;j<=n;j++){
    const u=x+W*(j/n-.5);
    b.panel(u,y+.45*s,z,.029*s,.905*s,c);
    if(!j||j===n)continue;
    const l=.099*s;
    b.face([u-l,y+.422*s,z],[u,y+.196*s,z],[u+l,y+.422*s,z],[u,y+.661*s,z],c);
    b.panel(u,y+.42*s,z+.006,.036*s,.189*s,brass);
  }
}
function balcony(b,x,y,W,c,depth=.68,stoneRail=false){
  const front=.408+depth;
  b.box(x,y-.067,.373+depth*.5,W+.164,.175,depth+.202,c,S.stone);
  for(let a of both){
    b.box(x+a*W*.5,y+.9,.409+depth/2,.055,.064,depth,stoneRail?c:iron);
    b.box(x+a*W*.5,y+.456,front,.072,.895,.071,stoneRail?c:iron);
    b.beam([x+a*W*.384,y-.51,.438],[x+a*W*.384,y-.124,front-.082],.124,.171,c);
  }
  if(!stoneRail)scrollRail(b,x,y,front,W);
  else{
    b.box(x,y+.91,front,W+.096,.121,.198,c);
    b.box(x,y+.142,front,W+.005,.091,.175,c);
    pairs(W,Math.round(W/.284),u=>{
      b.panel(x+u,y+.519,front,.095,.664,c);
      b.panel(x+u,y+.382,front+.011,.172,.31,tint(c,.92));
      b.panel(x+u,y+.726,front+.012,.164,.119,c);
    });
  }
}
function archTop(b,x,y,z,r,h,c,n=14){
  let last=[x+r,y,z];
  for(let i=1;i<=n;i++){
    const a=i*Math.PI/n,p=[x+r*Math.cos(a),y+h*Math.sin(a),z];
    b.tri([x,y,z],last,p,c);
    last=p;
  }
}
function framedArch(b,x,y,z,W,H,col,tex=S.darkWindow){
  const r=W/2,h=H-r;
  windowArch(b,x,y,z,W,H,col,.152,false);
  b.panel(x,y+h/2,z+.018,W-.073,h,0xeeeae0,tex);
  b.panel(x,y+h/2,z+.039,.063,h,iron);
  b.panel(x,y+h,z+.041,W,.085,iron);
  for(let k=1;k<6;k++){
    const a=k*Math.PI/6;
    b.beam([x,y+h,z+.04],[x+Math.cos(a)*r,y+h+Math.sin(a)*r,z+.04],.029,.026,iron);
  }
}

function period(b,W,B,H,levels,n,trim,style=0){
  const pitch=(H-B-.49)/levels;
  band(b,W,H-.27,tint(trim,.81),.184,.654);
  band(b,W,H-.08,trim,.17,.806);
  for(const s of both){
    b.box(s*(W*.5-.19),.5*(B+H)-.075,.494,.34,H-B-.136,.223,trim,S.stone);
    if(style===1||style===3)orb(b,s*(W*.5-.221),H-.036,.484,.519,trim);
  }
  for(let row=0;row<levels;row++){
    const base=B+row*pitch;
    if(row)band(b,W,base+.011,trim,.114,.571);
    pairs(W-.584,n,(x,d,i)=>{
      const wide=Math.min(d*.568,1.712);
      const ledge=style===2||style===3&&row===0;
      const tall=row===0||ledge;
      const height=pitch*(tall?.684:.554),y=base+pitch*(tall?.49:.528);
      if(style===3&&row===levels-1){
        framedArch(b,x,y-height*.5,.49,wide,height,trim,S.sash);
      }else{
        window(b,x,y,.438,wide,height,trim,(i+row)%3?S.sash:S.window);
        const Y=y+height*.5+.181;
        b.box(x,Y,.572,wide+.482,.139,.264,trim);
        if(style===1||style===3){
          b.arc(x,Y+.012,.613,wide*.456,.089,.129,trim,8,.198);
          b.poly([[x-.091,Y+.02],[x+.091,Y+.02],[x+.139,Y+.37],[x-.139,Y+.37]],.646,.128,trim);
        }
      }
      if(tall&&!ledge)balcony(b,x,y-height*.5-.206,wide+.439,trim,.44);
    });
    if(style===2||style===3&&row===0)balcony(b,0,base+.231,W-.57,trim,.474);
  }
  if(style===3||style===1){
    const ornament=Math.max(4,Math.floor(W/.486));
    pairs(W-.66,ornament,x=>b.box(x,H-.446,.583,.16,.186,.202,trim));
  }
}
function townhouse({color,trim=stone,levels=2,n=3,style=0,tex=S.stucco,shop=iron}){
  return (b,f)=>{
    const {W,H,B}=f;
    shell(b,W,H,B-.092,color,tex);
    glassFront(b,f,B,shop);
    band(b,W,B,trim,.221,.61);
    period(b,W,B,H,levels,n,trim,style);
  };
}

// Glazed displays below the retained gable. The old branded fascia is gone.
function gabledShop(b,f){
  const {W,H,B}=f;
  const wall=0xf8e8c5,cream=0xfff4d8,deep=0xcfba92;
  const eave=H-.51,peak=H+3.082,centre=3.55;
  shell(b,W,H,-.42,wall);
  const step=f.world.primor;
  b.box(0,step.rise/2-.058,step.depth/2,step.width,step.rise+.116,step.depth,0x948f88,S.granite);
  b.panel(0,B/2,.447,4.18,B+.25,shadow,S.glass);
  b.panel(0,1.687,.489,3.54,3.16,0xe1e6e5,S.shopDoor);
  b.box(0,3.22,.541,3.68,.105,.147,0xfffdf4,S.lamp);
  for(const s of both){
    b.box(s*1.79,1.67,.541,.102,3.16,.147,0xfffdf4,S.lamp);
    b.box(s*1.946,1.678,.695,.197,3.197,.535,cream);
    const p=s*3.911,x=s*(W/2+4.163)*.5,base=f.floor(x)-f.y;
    const width=W/2-5.22,h=B-base-.43;
    b.box(p,B/2-.13,.618,1.51,B+.41,.719,wall);
    for(const [y,w,d] of [[.28,1.72,.62],[.661,1.79,.139],[B-.47,1.73,.124],[B-.095,1.87,.143]])
      b.box(p,y,.688,w,d,.817,cream);
    b.arc(p,B+.17,1.104,.094,.156,.23,deep,14,.123,0,TAU);
    b.box(s*2.365,B/2,.676,.614,B+.135,.679,cream);
    for(const dx of [-.126,0,.126])b.panel(s*2.365+dx,B*.483,1.021,.038,B*.681,deep);
    b.box(s*2.365,B-.17,.726,.85,.155,.754,cream);
    b.box(x,base+h/2,.458,width+.21,h+.273,.195,deep);
    b.panel(x,base+h/2,.569,width,h,0x697077,S.glass);
    if(s<0)for(const offset of [-.65,.65])b.panel(x+offset,base+1.53,.575,1.19,1.69,0xb31959);
    b.box(x,base+.075,.622,width+.17,.164,.293,stone);
    for(const side of both){
      const edge=x+side*(width/2+.065);
      b.box(edge,base+h/2,.585,.138,h,.236,cream);
      for(let j=0;j<3;j++)b.box(edge,base+h-.108-j*.14,.612,.566-j*.135,.157,.279,cream);
    }
    // Narrow illuminated shelves behind the side windows.
    for(let k=0;k<3;k++){
      const y=base+.43+k*.428;
      b.panel(x,y,.579,width*.72,.044,0xe7d5b9);
      pairs(width*.68,11,(u,d,i)=>{
        const height=.14+((i*5+k)%4)*.041;
        b.panel(x+u,y+.021+height/2,.582,d*.63,height,[0xa29183,0x64484a,0xd4c4a4,0x657277][(i+k)%4]);
      });
    }
  }
  // Shallow tiled roof in front of the taller, flat rear volume.
  for(const s of both)b.face([0,peak-.23,.24],[s*4.31,H+.38,.24],
    [s*4.31,H+.38,-4.73],[0,peak-.23,-4.73],0xc87954,S.roof);
  b.box(0,H+.977,-9.6,W-.28,2.12,9.78,0x55575c);
  b.poly([[-4.174,B+.026],[-4.174,H+.539],[0,peak+.309],[4.174,H+.539],[4.174,B+.026]],.5,.248,wall,S.stucco);
  b.poly([[-centre+.385,B+.581],[-centre+.385,H+.062],[0,peak-.526],[centre-.385,H+.062],[centre-.385,B+.581]],.684,.066,0x334457);
  for(let i=-9;i<=9;i++){
    const x=i*.344,high=peak-.56-Math.abs(x)*.789,low=B+.645;
    b.panel(x,(high+low)*.5,.731,.052,high-low,iron);
    if(i%3===0)b.box(x,(high+low)*.5,.751,.079,high-low,.095,iron);
  }
  for(const high of [B+1.343,B+2.817,H-.59,H+.008,H+.489,H+.992,H+1.547]){
    const L=Math.min(6.289,(peak-.53-high)*2.534);
    if(L>0)b.box(0,high,.76,L,.073,.064,iron);
  }
  for(const side of both){
    b.beam([0,peak+.082,.683],[side*4.226,H+.391,.683],.413,.48,cream);
    b.beam([0,peak+.413,.598],[side*4.426,H+.557,.598],.143,.714,cream);
    for(let i=0;i<8;i++){
      const x=.279+i*.49;
      b.box(side*x,peak-.24-x*.615,.782,.165,.206,.193,deep);
    }
    const p=side*3.911;
    b.box(p,(B+H+.54)*.5,.695,.966,H-B+.537,.586,cream,S.stone,2.5);
    b.box(p,H+.343,.639,1.34,.235,.924,deep);
    b.box(p,H+.583,.63,1.421,.198,.982,cream);
    b.box(p,H+1.181,.588,.798,1.078,.776,cream);
    b.box(p,H+1.78,.608,1.007,.161,.916,cream);
    b.arc(p,H+1.891,.636,.264,.217,.661,cream,12,.48);
    for(let k=0;k<4;k++){
      const y=B+.949+k*1.268;
      b.panel(p,y,1.004,.602,1.125,deep);
      b.panel(p,y,1.02,.512,1.032,wall,S.stone);
      b.arc(p,y+.008,1.056,.139,.058,.068,cream,8,.296,0,TAU);
    }
    const x=(W/2+4.163)*.5*side,key=W/2-4.45;
    b.box(x,eave,.596,key+.5,.241,.439,deep);
    b.box(x,eave+.146,.624,key+.588,.18,.606,cream);
    b.box(x,B+.192,.5,key+.259,.246,.361,cream);
    pairs(key-.448,3,(dx,d)=>{
      const h=H-B-1.773,U=x+dx;
      b.panel(U,B+.828+h*.5,.476,d-.038,h+.168,cream,S.stone);
      b.panel(U,B+.828+h*.5,.492,d-.292,h,0x40464b,S.glass);
      for(const s of both)b.panel(U+s*(d-.292)*.251,B+.828+h*.5,.526,.039,h,iron);
      for(const y of [B+1.088,H-1.258])b.panel(U,y,.539,d-.273,.047,iron);
    });
    b.box(x,B+.723,.558,key-.272,.129,.324,cream);
    for(let i=0;i<7;i++)b.box(x+(i-3)*key/7,eave-.258,.562,.122,.213,.217,cream);
    b.box(side*2.347,(H+B)*.5+.105,.836,.45,H-B-.118,.338,cream);
  }
  const spring=B+.044;
  archTop(b,0,spring,.857,2.055,1.655,0x354953);
  b.panel(0,(B+3.31)/2,.861,3.86,B-3.21,0x354953);
  words(b,0,B+.45,.928,3.23,.524,'PRIMOR',0xfffdf9,2,.55);
  const wave=[[-1.58,-.032],[-1.19,-.144],[-.81,-.165],[-.43,-.127],[.22,.051],[.71,.135],[1.15,.152],[1.58,.121]];
  for(let i=1;i<wave.length;i++){
    const point=([x,y],edge)=>[x,B-.012+y+edge*.091*(1-(x/1.66)**2),.93];
    b.face(point(wave[i-1],-1),point(wave[i],-1),point(wave[i],1),point(wave[i-1],1),0xbc0736);
  }
  archTop(b,0,B+2.215,.836,3.018,.805,wall);
  for(const [r,h,t,z,c] of [[2.048,1.66,.196,.938,deep],[2.25,1.86,.511,.889,wall],[2.75,2.37,.13,.966,cream]]){
    b.arc(0,spring,z,r,t,.281,c,19,h);
  }
  b.poly([[-2.15,B+.043],[-2.925,B+.043],[-2.926,B+2.316],[-1.475,B+2.316]],.784,.133,wall);
  b.poly([[2.15,B+.043],[2.925,B+.043],[2.926,B+2.316],[1.475,B+2.316]],.784,.133,wall);
  b.arc(0,B+2.215,.946,2.987,.162,.489,cream,18,.799);
  for(let i=-4;i<=4;i++)b.box(i*.601,B+2.156+.73*Math.sqrt(1-(i/5)**2),1.002,.163,.269,.462,wall);
  for(const s of both)b.box(s*2.74,B+.051,.806,1.387,.18,.683,cream);
  b.arc(0,peak+.281,.554,.302,.109,.339,deep,13,.497);
}

function whiteArc(b,f){
  const {W,H,B}=f,c=0xfffaf0,trim=0xe6e1d8,r=4.63;
  shell(b,W,H,B-.116,c);
  glassFront(b,f,B,0x42413d);
  band(b,W,B+.022,0xd3cbbd,.222,.607);
  band(b,W,H-.285,0xdedbd6,.283,.736);
  band(b,W,H-.092,c,.139,.781);
  const x=-1.05,y=B+.526;
  b.in(x,0,0,0,()=>{
    b.box(0,B+1.497,.479,2*r+2.821,3.124,.277,c);
    archTop(b,0,y,.68,r,4.728,0x466176);
    b.arc(0,y,.745,r,.485,.374,trim,26,4.728);
    b.arc(0,y,.872,r+.173,.122,.354,c,26,4.901);
    b.arc(0,y,.502,r+.496,.695,.342,c,26,5.224);
    b.arc(0,y,.703,r+1.15,.297,.513,trim,26,5.878);
    for(let k=0;k<=18;k++){
      const a=k*Math.PI/18;
      b.box((r+.947)*Math.cos(a),y+5.661*Math.sin(a),.734,.187,.246,.21,trim);
    }
    for(let k=-6;k<=6;k++){
      const X=k*.696,h=4.699*Math.sqrt(1-X*X/(r*r));
      b.panel(X,y+h*.5,.704,k%2?.057:.118,h,iron);
    }
    for(let k=1;k<=4;k++){
      const h=k*.938;
      b.panel(0,y+h,.722,2*r*Math.sqrt(1-h*h/(4.731**2)),.061,iron);
    }
    b.box(0,y-.202,.79,2*r+.238,.648,.416,0x4c6a79,S.glass);
    b.box(0,y-.602,.853,2*r+.341,.143,.538,trim);
  });
  for(const s of both){
    const u=s*8.985+x*.5;
    b.box(u,H-.517,.52,5.37,.134,.496,c);
    for(let j=0;j<5;j++)b.box(u+(j-2)*.972,H-.937,.531,.409,.689,.218,trim);
    b.box(u,B+.693,.49,5.164,.164,.282,trim);
  }
}

function bayHouse(b,f){
  const {W,H,B}=f,cream=0xfff8ea;
  shell(b,W,H,B-.097,0xe5c69c);
  glassFront(b,f,B,0x554539);
  for(let j=0;j<3;j++){
    const y=B+(H-B)*j/3;
    band(b,W,y,cream,.128,.632);
    for(let i=-1;i<=1;i++){
      const x=i*2.179;
      if(j===0&&i===1)continue;
      if(!j)framedArch(b,x,y+.51,.467,1.542,2.647,cream,S.sash);
      else window(b,x,y+1.534,.438,1.061,2.058,cream);
    }
  }
  // The polygonal oriel occupies the northernmost bay.
  b.in(2.179,B,0,0,()=>{
    b.box(0,1.659,.922,2.084,2.91,1.011,cream);
    for(let j=-1;j<=1;j++){
      b.in(j*.802,.586,1.481-Math.abs(j)*.193,-j*.56,()=>{
        b.box(0,.943,-.263,.826,2.113,.54,cream);
        b.panel(0,1.107,.023,.643,1.624,0xf5f2ea,S.sash);
        b.panel(0,.053,.026,.566,.267,0xbe906a);
      });
    }
    b.box(0,.193,1.022,2.517,.268,1.306,cream);
    b.box(0,3.077,1.015,2.47,.15,1.43,cream);
    b.poly([[-1.235,3.142],[0,3.957],[1.235,3.142]],1.061,1.393,0x46484d);
  });
  for(let u of [-1,1]){
    b.box(u*(W/2-.17),(B+H)/2,.467,.274,H-B,.264,cream);
    orb(b,u*(W/2-.17),H,.431,.641,cream);
  }
  band(b,W,H-.095,cream,.204,.765);
  b.arc(0,H-.018,.479,.883,.212,.48,cream,12,.51);
}

function mosaic(b,f){
  const {W,B,H}=f,ochre=0xc7904e;
  shell(b,W,H,B-.08,0xfffcf5,S.blue);
  glassFront(b,f,B,0x2d3f41);
  band(b,W,B,stone,.242,.674);
  for(const s of both)b.box(s*(W*.5-.204),(H+B)*.5,.566,.38,H-B,.289,ochre,S.stone);
  for(let k=0;k<2;k++){
    const y=B+.353+k*3.597;
    for(const i of [-1,0,1]){
      const x=i*1.907;
      if(!k)framedArch(b,x,y,.515,1.282,2.77,ochre);
      else window(b,x,y+1.461,.472,1.159,2.452,ochre);
    }
    balcony(b,0,y-.149,W-.716,stone,.453);
  }
  band(b,W,H-.208,ochre,.21,.646);
  band(b,W,H-.035,stone,.127,.774);
  b.poly([[-W*.5,H],[0,H+1.111],[W*.5,H]],.101,.713,0x9f4d36,S.roof);
}

// Former CTT. The carved corner and its clock turn towards Theatro Circo.
// The two short measured edges sit in front of the newer retail block.
function postClock(b,h){
  const c=0xcabda9,trim=0xe4d8c6,ink=0x5b544d;
  b.cyl(0,(h+4.821)/2,0,1.572,1.572,h-4.821,c,16,S.ashlar);
  for(const [y,r,d,col] of [[4.886,1.693,.163,c],[5.131,2.035,.311,trim],[6.104,2.017,.155,trim],
    [h-2.484,1.747,.183,c],[h-2.184,1.901,.211,trim],[h-1.94,1.854,.166,c],[h-.214,1.691,.269,trim]]){
    b.cyl(0,y,0,r,r,d,col,20);
  }
  for(let i=-1;i<=1;i++)b.in(0,0,0,i*.862,()=>{
    b.in(0,0,1.461,0,()=>{
      b.panel(0,7.833,.106,1.094,3.862,iron);
      b.panel(0,7.867,.121,.976,3.717,0x648292,S.glass);
      b.panel(0,8.941,.145,1.02,.087,iron);
      b.box(.643,7.66,.111,.197,4.848,.27,trim,S.stone);
      for(let j=-2;j<=2;j++){
        b.box(j*.248,5.531,.476,.108,.738,.138,c);
        b.box(j*.248,5.438,.478,.172,.291,.184,c);
      }
    });
  });
  const Y=h-.39;
  b.box(0,Y+.411,1.31,2.949,2.139,.621,c,S.stone);
  archTop(b,0,Y+1.24,1.61,1.551,1.499,c);
  b.arc(0,Y+1.24,1.648,1.546,.176,.282,trim,18,1.496);
  b.arc(0,Y+.812,1.639,1.058,.247,.346,ink,23,1.058,0,TAU);
  b.arc(0,Y+.812,1.829,1.025,.112,.147,trim,22,1.025,0,TAU);
  circle(b,0,Y+.812,1.839,1.04,0xf9fcf6,28,S.clock);
  for(let s of both){
    b.arc(s*1.359,Y+1.16,1.752,.211,.119,.197,c,11,.211,0,TAU);
    b.box(s*1.389,Y+.414,1.624,.296,1.188,.38,trim);
    orb(b,s*1.365,Y+1.717,1.361,.441,trim);
  }
  b.poly([[-.734,Y+2.319],[-.65,Y+2.877],[0,Y+3.638],[.65,Y+2.877],[.734,Y+2.319]],
    1.565,.589,c,S.stone);
  circle(b,0,Y+2.842,1.88,.313,ink,12);
  b.arc(0,Y+2.842,1.887,.182,.123,.123,trim,14,.264,0,TAU);
}
function postal(b,f){
  const {W,H,i}=f,c=0xdbcdb7,trim=0xe5dac7;
  const n=i===6?3:4;
  shell(b,W,H,-1.207,c,S.ashlar);
  const ledge=5.148;
  for(let [y,col,d,z] of [[.433,stone,.452,.602],[ledge,trim,.205,.664],
    [H-2.691,granite,.163,.557],[H-2.187,stone,.103,.656],
    [H-1.98,trim,.188,.75],[H-1.74,granite,.132,.608],[H-.082,trim,.165,.67]]){
    band(b,W,y,col,d,z);
  }
  pairs(W,n,(x,d,k)=>{
    const y=f.floor(x)-f.y;
    framedArch(b,x,y+.012,.534,d*.616,4.523-y,trim,k===1?S.shopDoor:S.shop);
    b.box(x,ledge+2.236,.465,1.747,3.587,.186,granite,S.stone);
    b.panel(x,ledge+2.198,.574,1.478,3.46,iron);
    b.panel(x,ledge+2.214,.602,1.34,3.175,0x476879,S.glass);
    b.panel(x,ledge+3.073,.628,1.428,.083,iron);
    b.box(x,ledge+4.107,.546,1.923,.156,.354,trim);
    b.box(x-d*.48,ledge*.501,.498,.32,ledge,.345,stone,S.stone);
    if(k===1)balcony(b,x,ledge+.27,d*.971,trim,.745,true);
    const y1=H-1.016;
    b.panel(x,y1,.443,d-.485,.692,granite);
    b.panel(x,y1,.457,d-.63,.561,c);
    b.box(x-d*.5,y1,.526,.32,1.598,.464,trim);
    if(k%2===0)orb(b,x-d*.5,H-.042,.491,.431,granite);
    archTop(b,x,H-.488,.598,.891,1.037,c);
    b.arc(x,H-.488,.613,.937,.177,.33,trim,12,1.062);
    b.box(x,H-.457,.614,2.243,.146,.33,c);
  });
  pairs(W-.21,n*8,x=>b.box(x,H-2.263,.552,.174,.198,.206,c));
  if(i===6)b.in(W/2-1.186,0,-.939,-.675,()=>postClock(b,H));
}

// The rounded former CTT corner turns onto Rua do Raio. The deeper
// west-facing parcel has its own shops, so only model the vacant bays
// immediately behind the clock. The Wells entrance remains at street level.
function returnWing(b,f){
  const c=0xdbcdb7,light=0xe5dac7;
  if(f.i===4){
    const {W,H,B}=f;
    shell(b,W,H,B-.08,c,S.ashlar);
    band(b,W,5.092,light,.279,.691);
    b.panel(0,7.618,.468,W-.527,3.892,0x597687,S.glass);
    b.box(0,8.963,.531,W-.612,.128,.187,iron);
    balcony(b,0,5.217,W-.17,light,.731,true);
    band(b,W,H-1.947,light,.253,.853);
    band(b,W,H-.106,light,.193,.652);
    return;
  }
  const start=-f.W/2;
  const clear=f.gaps.find(([a])=>a<=start+.074);
  if(!clear)return;
  const L=Math.min(32.812,clear[1]-start);
  if(L<25.5)return;
  const h=f.H-1.432;
  const x=start+L/4;
  b.in(x,0,0,0,()=>postal(b,{W:L/2,H:h,i:0,y:f.y,floor:u=>f.floor(x+u)}));
  b.in(x+L/2,0,0,0,()=>{
    const W=L/2;
    shell(b,W,h,-.411,c,S.ashlar);
    band(b,W,5.184,stone,.186,.633);
    band(b,W,h-.125,light,.223,.812);
    band(b,W,h-1.912,light,.237,.791);
    pairs(W,4,(u,d,i)=>{
      const base=f.floor(u+x+L/2)-f.y;
      b.panel(u,base*.5+2.01,.473,d*.646,4.059-base,0xeddfd3,i===2?S.shopDoor:S.shop);
      b.box(u,4.174,.596,d*.711,.15,.326,stone);
      b.panel(u,7.412,.449,d*.687,3.798,0x50687c,S.glass);
      b.panel(u,7.469,.496,.109,3.936,iron);
      b.box(u,9.505,.553,d*.739,.172,.342,light);
      b.box(u,10.172,.623,d*.938,.183,.377,stone);
      archTop(b,u,h-.46,.607,.972,1.121,c);
      b.arc(u,h-.461,.614,.972,.253,.312,light,11,1.121);
    });
  });
  const a=start+L,d=Math.min(clear[1]-a,17.334);
  if(d<1.6)return;
  b.in(a+d/2,0,0,0,()=>{
    shell(b,d,f.H,-1.06,0x323839);
    pairs(d,6,(x,W,i)=>{
      b.panel(x,1.809,.443,W-.102,4.173,0xe3e6da,i%4?S.shop:S.shopDoor);
      b.panel(x,9.089,.443,W-.057,9.315,0x587888,S.glass);
      b.panel(x,10.053,.479,W-.057,.072,0x414a4d);
    });
  });
}
function fashion(b,f){
  const {W,H}=f;
  const north=W/2,join=north-31.6,end=-W/2,L=join-end;
  // The set-back gallery continues behind the clock. Its dark, recessed
  // roofline is visible above the retained nineteenth-century fabric.
  shell(b,W,H,-1.82,0x27323a);
  pairs(W,25,(x,d,i)=>{
    b.panel(x,H-1.31,.445,d-.137,1.987,i%3?0x4a6979:0x5a7078,S.glass);
    b.box(x-d/2,H-1.241,.474,.074,2.056,.117,0x1d292f);
  });
  band(b,W,H-.182,iron,.362,.663);
  // A short return inside the recess of the retained entrance.
  const R=5.56;
  b.in(north-R/2,0,0,0,()=>{
    b.box(0,5.88,.5,R,13.818,.153,0xd3c4b1,S.ashlar);
    band(b,R,5.479,stone,.278,.83);
    band(b,R,10.582,stone,.168,.744);
    band(b,R,12.681,stone,.25,.826);
    for(const s of both){
      b.panel(s*1.28,8.084,.618,1.784,3.54,0x557483,S.glass);
      b.panel(s*1.28,9.122,.654,1.784,.097,iron);
      b.box(s*1.28,6.178,.716,2.079,.148,.312,stone);
      b.panel(s*1.28,2.998,.626,1.722,3.488,0xf5ebd6,S.shop);
    }
  });
  b.in((join+end)/2,0,0,0,()=>{
    b.box(0,5.812,.498,L+.022,15.284,.166,0x222e35,S.stone);
    const n=14;
    pairs(L,n,(x,d,i)=>{
      const u=x+(join+end)/2,low=f.floor(u)-f.y-.385;
      b.panel(x,(low+4.076)*.5,.616,d-.04,4.076-low,0xf6f3e7,i===3||i===8?S.shopDoor:S.shop);
      b.box(x-d/2,(low+4.134)/2,.68,.056,4.134-low,.12,iron);
      for(let j=0;j<2;j++){
        const Y=5.48+j*3.97;
        b.panel(x,Y+1.963,.613,d-.039,3.96,0x8cabb6,S.glass,.52,1.28);
      }
      b.panel(x,6.419,.631,d-.19,.041,0xc3b89f);
      b.box(x,5.911,.662,.046,.086,.06,0x7d8f91);
    });
    b.box(0,4.769,.678,L,.998,.343,0x1c2a30);
    words(b,0,4.808,.868,L*.78,.543,'LIBERDADE   STREET   FASHION',0xf3eeee,1,6.585);
    b.box(L*.5-1.012,5.743,.857,2.042,14.864,.79,0x192027);
    for(const [i,t] of ['L','I','B','E','R','D','A','D','E'].entries()){
      words(b,L*.5-1.012,10.917-i*.961,1.276,1.376,.573,t,0xf8f3ec,1);
    }
    b.ell(L*.5-1.012,12.142,1.259,.606,.412,.092,0xc72d6a,11,5);
    b.ell(L*.5-.931,12.375,1.284,.392,.291,.077,0xe64683,9,4);
  });
}

// Paired displays flank separate stone doorways. The red fascias belong
// to the blue building at 8764, the dark one to its northern neighbour.
function eastDisplays(b,f,centre,width,blue){
  const {B}=f;
  b.in(centre,0,0,0,()=>{
    b.box(0,B*.49,.3,2.38,B+.4,.49,stone,S.stone);
    b.panel(0,1.56,.558,1.5,3.27,0x424243,S.door);
    for(const s of both)b.box(s*.864,1.51,.583,.186,3.322,.235,granite);
    for(const [y,w] of [[3.157,2.08],[3.525,2.28],[3.66,2.46]])
      b.box(0,y,.633,w,.117,.37,ivory);
    const span=width/2-1.19;
    for(const side of both){
      const x=side*(1.19+span/2),c=blue?0xc9373b:side>0?0x292c33:stone;
      const base=f.floor(centre+x)-f.y,top=B-(blue?.53:.85),h=top-base;
      b.box(x,B*.5-.16,.216,span,B+.38,.38,stone,S.stone);
      b.box(x,(top+B)/2,.487,span-.036,B-top,.485,c);
      pairs(span-.29,3,(u,d,i)=>{
        const X=x+u,isDoor=i===1;
        b.panel(X,base+h/2,.435,d-.047,h,isDoor?0xb7bdbe:0x687982,isDoor?S.shopDoor:S.glass);
        b.box(X-d/2,base+h/2,.462,.064,h,.113,iron);
        if(isDoor){
          for(const s of both)b.box(X+s*.096,base+1.084,.506,.031,.67,.092,brass);
        }else{
          b.box(X,base+.094,.5,d,.211,.239,stone);
          b.panel(X,top-.153,.466,d*.85,.04,0xffe6c6,S.lamp);
          for(const s of both)b.panel(X+s*d*.381,base+h/2,.46,.035,h,beam);
          for(let k=0;k<3;k++){
            const pos=X+(k-1)*d*.258,height=.36+.23*((i+k)%3);
            b.box(pos,base+.19+height/2,.469,d*.221,height,.062,0xc3aa8b);
            b.box(pos,base+.31+height,.496,d*.16,.227,.098,[0x98423b,0x35312f,0xebd2a3][k]);
          }
        }
      });
    }
  });
}
function blueParade(b,f){
  const {W,H,B}=f,pitch=(H-B-.7)/4;
  shell(b,W,H,B-.1,0xb6cfdf);
  eastDisplays(b,f,0,W,true);
  for(const s of both){
    for(const x of [W/2-.2,2.16])b.box(s*x,(H+B)/2,.484,.369,H-B,.307,stone,S.stone);
    balcony(b,s*W*.302,B+pitch+.19,W*.32,stone,.68);
  }
  for(let k=0;k<4;k++){
    const y=B+(k+.5)*pitch;
    for(let i=-2;i<=2;i++){
      const tall=k===1&&i!==0;
      window(b,W*.19*i,y,.45,1.945,pitch*(tall?.78:.566),ivory,S.window);
    }
  }
  for(const y of [B,B+pitch,H-.46,H-.16])band(b,W,y,stone,.221,.72);
  b.arc(0,H-.354,.67,2.479,.24,.446,stone,16,.894);
  b.arc(0,H-.354,.69,2.202,.19,.372,ivory,16,.657);
}
function eastParade(b,f){
  const {W,H,B}=f;
  const house=f.h.id===1573164074;
  const part=house?[.33,.327,.343]:[.246,.44,.314];
  const colors=house?[0xffe6cc,0xe9d9b8,0xead7b4]:[0xe9f0e8,0xe6dabc,0xf4e7ca];
  if(house)glassFront(b,f,B,0x4a4941);
  else{
    const span=W*part[2],start=W/2-span;
    const gaps=f.gaps.map(([l,r])=>[l,Math.min(start,r)]).filter(([l,r])=>r-l>.68);
    glassFront(b,{...f,gaps},B,0x4a4941);
    eastDisplays(b,f,start+span/2,span,false);
  }
  let u=-W/2;
  for(let j=0;j<3;j++){
    const L=W*part[j],X=u+L*.5;
    const c=colors[j],trim=j===1?0xb5a089:stone;
    const n=house?4:[4,6,5][j];
    const end=H+(j===0?.31:j===1?.718:.183);
    b.in(X,0,0,0,()=>{
      shell(b,L,end,B-.076,c);
      band(b,L,B,trim,.251,.623);
      if(house&&j===1){
        // Tall granite pilasters, arched casements and a deep outer loggia.
        const h=end-B;
        for(let i=0;i<4;i++){
          const x=(i-1.5)*(L-.578)/3;
          b.box(x,B+h*.558,.546,.435,h*.782,.473,trim,S.stone);
          for(const y of [B+.791,end-1.395])b.box(x,y,.693,.803,.322,.532,ivory);
          if(i<3){
            let t=x+(L-.578)/6;
            framedArch(b,t,B+.907,.544,L*.201,h-2.998,ivory,S.sash);
            for(let f=1;f<=2;f++)b.box(t,B+h*.244*f+.956,.632,L*.211,.15,.175,trim);
            b.panel(t,B+h*.701,.661,.077,h*.194,iron);
          }
          orb(b,x,end,.454,.647,trim);
        }
        balcony(b,0,B+.508,L-.125,trim,.843,true);
        band(b,L,end-1.102,trim,.256,.862);
        band(b,L,end-.441,ivory,.767,.571);
        band(b,L,end-.012,trim,.134,.894);
        pairs(L-.35,16,x=>b.box(x,end-1.347,.665,.267,.233,.31,trim));
      }else if(!house&&j===1){
        const pitch=(end-B-.559)/4;
        for(let k=0;k<4;k++){
          pairs(L-1.142,n,(x,d)=>{
            const Y=B+(k+.5)*pitch;
            window(b,x,Y,.44,1.655,pitch*.68,trim,S.window);
            if(k<3)b.panel(x,Y,.519,.058,pitch*.677,ivory);
          });
          if(k<3)balcony(b,0,B+k*pitch+.218,L-2.122,stone,.576);
        }
        band(b,L,end-.33,trim,.199,.745);
        band(b,L,end-.087,ivory,.193,.821);
      }else if(!house&&j===2){
        const pitch=(end-B-.45)/4;
        for(let k=0;k<4;k++){
          const y=B+(k+.5)*pitch;
          for(const s of both){
            window(b,s*L*.34,y,.44,1.47,1.64,ivory,S.window);
            window(b,s*1.12,y,.44,1.75,2.27,stone,S.window);
          }
          if(k<3)balcony(b,0,B+k*pitch+.34,5.51,stone,.955);
        }
        band(b,L,end-.208,stone,.311,.807);
      }else period(b,L,B,end,4,n,trim,j===0?2:0);
    });
    u+=L;
  }
}

// Mid-century commercial blocks looking over the tunnel. Recessed screens,
// tiled spandrels, stacked verandas and pale reveals vary by address.
function apartments(color,n,variant,base=0x39464d){
  return (b,f)=>{
    const {W,H,B}=f,k=f.h.floors-1,d=(H-B-.331)/k;
    const c=variant===1?0xedece2:variant===2?stone:0xf5f2e7;
    shell(b,W,H,B-.136,color);
    glassFront(b,f,B,base);
    band(b,W,B,c,.308,.797);
    band(b,W,H-.161,c,.214,.776);
    if(variant===1){
      // Alternating inset dark bays with bright white parapets.
      const west=W*.379;
      b.box(-W*.5+west*.5,(B+H)/2,.47,west,H-B,.105,shadow);
      for(let j=0;j<k;j++){
        const Y=B+j*d,X=(west-W)/2;
        b.panel(X,Y+d*.54,.556,west-.313,d*.794,0x596f78,S.glass);
        b.box(X,Y+.21,.82,west,.218,1.005,c);
        b.box(X,Y+.72,1.243,west,.953,.236,c,S.stucco);
        b.box(X,Y+1.238,1.292,west+.018,.062,.141,iron);
        pairs(W-west,n,(x,g,i)=>{
          const u=x+west/2,gap=Math.min(1.727,g*.653);
          b.panel(u,Y+d*.502,.47,gap+.296,d*.556,granite);
          b.panel(u,Y+d*.502,.493,gap,d*.504,0xf2f1e7,i%2?S.window:S.darkWindow);
          if((i+j)%3===0)b.panel(u,Y+d*.714,.511,gap,d*.095,c);
        });
      }
      b.box(-W*.5+west+.09,(B+H)/2,.603,.211,H-B,1.142,c);
    }else{
      const full=variant===2,step=W/n;
      for(let j=0;j<k;j++){
        let Y=B+j*d;
        pairs(W,n,(x,g,i)=>{
          const w=full?g*.55:g-.309,h=d*(full?.546:.614);
          const shade=(i+2*j)%5;
          b.panel(x,Y+.538*d,.449,w+.172,h+.167,0x4c555a);
          b.panel(x,Y+.538*d,.471,w,h,0xf5f4e8,shade===2?S.darkWindow:S.window);
          if(!full)b.panel(x,Y+.538*d,.493,.068,h,c);
          if(shade<2){
            const high=h*(shade?.25:.416);
            b.panel(x,Y+.538*d+(h-high)*.5,.51,w,high,shade?0xb7b6ac:0xe7ded1);
            b.panel(x,Y+.538*d+h*.5-high,.535,w,.044,0x716559);
          }
          if(full)sill(b,x,Y+d*.538-h*.5-.062,.562,w+.299,stone);
        });
        if(variant===3){
          b.box(0,Y+.149,.83,W,.246,1.095,c);
          b.panel(0,Y+.642,1.29,W,.717,0x7d9196,S.glass,W/4,1);
          b.box(0,Y+.993,1.281,W,.063,.071,iron);
          for(let t=0;t<=n;t++)b.box(W*.5-step*t,Y+.589,1.272,.057,.926,.071,iron);
        }else band(b,W,Y+.044,c,full?.081:.176,full?.523:.913);
      }
      if(!full)for(let t=0;t<=n;t++){
        const X=W*.5-step*t;
        b.box(X,(B+H)/2,.593,.171,H-B,.41,c,S.stone);
      }
    }
  };
}
function goldCentre(b,f){
  const {W,H,B}=f;
  glassFront(b,f,B,0x3d3833);
  const c=0xd2c3ad;
  shell(b,W,H,B-.243,c,S.stone);
  const L=W*.381;
  b.in((L-W)/2,0,0,0,()=>{
    b.box(0,(B+H)*.5,.469,L,H-B,.195,0x313d44);
    const pitch=(H-B)/5;
    for(let i=0;i<5;i++){
      pairs(L,4,(x,d)=>{
        b.panel(x,B+(i+.504)*pitch,.6,d-.091,pitch-.218,0xa9bbc0,S.glass);
        b.panel(x,B+(i+.54)*pitch,.623,.059,pitch-.176,0xd4d8d1);
      });
      b.box(0,B+pitch*i+.355,1.126,L,.79,1.667,0xf4eee2);
      b.box(0,B+pitch*i+.93,1.913,L,.167,.119,0xd8d7ce);
      for(let s of both)b.box(s*(L/2-.078),B+pitch*i+.815,1.146,.146,.436,1.536,0xefe9e1);
    }
    band(b,L,H-.022,0xf5f0e2,.195,1.896);
    b.box(0,B+.244,1.176,L,.837,1.698,0x3e322a);
    words(b,0,B+.238,2.053,L-.671,.433,'GOLD CENTER',0xf3da91,2,6);
  });
  const G=W-L;
  b.in(L*.5,0,0,0,()=>{
    const d=(H-B-.294)/5;
    for(let i=0;i<5;i++){
      const y=B+(i+.5)*d;
      pairs(G-1.11,7,(x,w,k)=>{
        b.panel(x+.101,y-.06,.46,w*.661,d*.656,0x787264);
        b.panel(x,y,.481,w*.542,d*.666,0xf5f4ed,(k+2*i)%5?S.window:S.darkWindow);
        b.box(x+w*.35,y,.55,.189,d*.863,.249,0xe2d6c3);
      });
      band(b,G,B+d*i+.187,c,.218,.648);
    }
    band(b,G,H-.127,ivory,.176,.717);
    b.box(-G*.5+.15,(H+B)*.5,.667,.375,H-B,.516,stone);
  });
}
function granjinhos(b,f){
  const {W,H,B}=f;
  const buff=0xbe9c70,cream=0xe6d6ba,green=0x265642;
  shell(b,W,H,B-.164,buff,S.brick);
  glassFront(b,f,B,iron,1);
  if(f.i!==10){
    pairs(W,3,(x,d)=>{
      b.panel(x,4.84,.438,d-.354,1.875,0x587584,S.glass);
      b.box(x+d*.5-.037,4.869,.471,.092,2.079,.136,cream);
    });
    band(b,W,6.239,buff,.65,.881);
    return;
  }
  b.box(0,B+.127,.719,W,.608,.805,cream,S.stone);
  const entry=-.12*W;
  b.box(entry,B+.159,1.096,12.377,.811,.219,green);
  words(b,entry,B+.161,1.224,11.685,.418,'Granjinhos   Centro Comercial',0xfff2d2,2);
  pairs(W-.81,6,(x,d)=>{
    b.panel(x,B+1.751,.436,d-.14,1.824,iron);
    b.panel(x,B+1.759,.471,d-.286,1.665,0x768c98,S.glass);
    b.panel(x,B+1.771,.49,.068,1.661,0x4c4c48);
  });
  band(b,W,6.657,cream,.248,.747);
  for(let y of [6.921,7.287,7.603])b.box(0,y,.708,W,.06,.081,iron);
  pairs(W,11,x=>b.box(x,7.12,.712,.068,.997,.073,iron));
  // Offset yellow brick tower, vertical paired casements and terraced top.
  const X=W*.16,D=W*.656;
  b.box(X,11.7,.818,D,9.382,1.663,buff,S.brick,2.079);
  b.box(X+D*.301,13.053,1.637,D*.386,10.384,1.78,buff,S.brick);
  for(let j=0;j<3;j++){
    const Y=8.646+3.066*j;
    pairs(D*.602,4,(x,d,i)=>{
      const u=X-D*.195+x;
      b.panel(u,Y,1.688,d-.451,1.939,cream);
      b.panel(u,Y,1.713,d-.574,1.793,0x4e6370,S.glass);
      if(i===1&&j===1){
        b.box(u,Y-.628,1.988,.787,.378,.452,0xc0c1ad);
        b.panel(u,Y-.628,2.225,.568,.275,0x635f55);
      }
    });
    for(const s of both)b.panel(X+D*.34+s*.482,Y+.782,2.551,.648,1.79,0x68747a,S.glass);
  }
  b.box(X,16.432,1.156,D,.159,1.241,cream);
  b.box(X+D*.301,18.271,1.604,D*.389,.164,2.006,cream);
  for(let x of [-W*.349,-W*.269]){
    b.box(x,4.946,1.389,.087,3.368,.127,iron);
    b.box(x,6.573,1.102,.089,.092,.876,iron);
  }
  b.box(-W*.309,5.104,1.391,1.502,2.771,.174,green);
  words(b,-W*.309,5.455,1.504,1.138,1.009,'G',0xf9eccd,2);
  words(b,-W*.309,4.527,1.505,1.311,.121,'Granjinhos',pale,2);
}

// The old Hotel Turismo presents a short flank to the avenue and a much
// longer grid of recessed rooms to the gardens along Avenida João XXI.
function hotel(b,f){
  const {W,H,B}=f,fill=0xbcb7af,c=0xdfdbd3,brand=0xa42951;
  shell(b,W,H,B-.089,fill,S.stone);
  glassFront(b,f,B,0x373e40,1);
  const plaza=f.i===22;
  const y=5.918,pitch=(H-y-2.418)/6;
  b.box(0,4.267,.457,W-.098,1.312,.113,0x5c707a,S.glass,Math.ceil(W/3.5),1);
  band(b,W,5.311,c,.604,1.133);
  band(b,W,H-.249,c,.501,1.451);
  if(!plaza){
    const L=W*.321,x=W*.132;
    for(let i=0;i<6;i++){
      const a=y+i*pitch;
      b.panel(x,a+pitch*.548,.447,L,pitch-.258,0x536673,S.glass);
      for(const f of [-1,0,1])b.box(x+f*L*.316,a+pitch*.493,.539,.071,pitch,.104,0xd9d3c7);
      b.box(x,a+.046,1.209,L,.226,1.802,c,S.stone);
      b.box(x,a+.558,2.05,L,.876,.181,c,S.stone);
      b.box(x,a+1.038,2.016,L,.052,.082,iron);
      for(let j=0;j<4;j++)b.panel((j-3.1)*2.455,a+pitch*.573,.479,1.612,1.217,0xe6e4da,S.window);
      b.panel(W*.425,a+pitch*.46,.438,1.367,1.096,0xecdfd7,S.window);
    }
    const u=W*.398,Y=H-7;
    b.box(u,Y,.828,1.26,9.01,.687,brand);
    for(let [i,ch] of [...'Mercure'].entries()){
      words(b,u,Y+3.238-i*1.065,1.194,1.016,.724,ch,pale,2);
    }
    return;
  }
  // White structural frame, six storeys of loggias and the offset lift core.
  const half=W*.5,outline=0xa5a199;
  const wing=(x,L,n)=>{
    const d=L/n;
    b.in(x,0,0,0,()=>{
      b.panel(0,(y+H)*.5,.421,L,H-y-.282,0x4c4741);
      for(let j=0;j<=n;j++){
        b.box(d*j-L*.5,(H+y-.158)*.5,.956,.386,H-y+.18,1.657,c,S.stone);
      }
      for(let j=0;j<6;j++){
        const Y=y+j*pitch;
        b.box(0,Y+.03,1.044,L,.327,1.527,c,S.stone);
        b.box(0,Y+1.103,1.715,L,.065,.09,outline);
        pairs(L,n,(u,size,i)=>{
          b.panel(u,Y+pitch*.501,.46,size-.44,pitch-.21,fill,S.stone);
          b.panel(u-.338,Y+1.37,.519,size*.575,2.276,0x4c5356);
          b.panel(u-.338,Y+1.37,.541,size*.528,2.163,(i+j)%7?0xc1c7ce:0x9ba6ad,S.window);
          for(let k=1;k<11;k++)b.panel(u+size*(k/11-.5),Y+.601,1.71,.031,.957,outline);
        });
      }
      b.box(0,H-2.272,1.093,L,.497,1.529,c,S.stone);
      b.box(0,H-.487,1.071,L,.474,1.461,c,S.stone);
      pairs(L,n,(u,size)=>{
        const low=f.floor(u+x)-f.y;
        b.box(u-size/2,(5.62+low)*.5,.731,.471,5.974-low,1.14,c,S.stone);
        b.box(u,H-2.15,1.096,size-.397,.166,1.452,0xbcb6ac);
      });
    });
  };
  wing(-half+W*.214,W*.428,7);
  wing(half-W*.224,W*.448,8);
  for(let j=0;j<6;j++)b.panel(-W*.04,y+j*pitch+1.408,.479,3.61,1.884,0x95a3af,S.glass);
  const x=-W*.034;
  b.box(x,5.096,2.421,12.29,.732,4.841,fill,S.ashlar);
  b.box(x,5.084,4.916,11.161,.53,.107,brand);
  words(b,x,5.111,5,9.842,.294,'Mercure   Braga Centro',pale,1);
  for(let s of both){
    b.cyl(x+s*4.29,5.892,4.208,.062,.066,1.058,iron,6);
    b.ell(x+s*4.29,6.472,4.208,.192,.192,.192,0xf6e8cd,7,4);
  }
  const X=-half+W*.26;
  for(let k=0;k<8;k++)b.box(X+(k-3.5)*2.816,H+.782,.372,.062,1.579,.089,beam);
  b.box(X,H+.464,.39,22.187,.087,.11,beam);
  words(b,X-2.92,H+1.428,.539,13.4,1.991,'Mercure',brand,2);
  words(b,X+7.05,H+1.276,.539,5.9,1.236,'HOTEL',brand,1);
}

// South of João XXI the street drops by several metres within a single
// mapped block. Step the shop lintels at each change of address, but keep
// the roof horizontal. Preserve the gaps for the playable shops in each.
function rowOf(...parts){
  return (b,f)=>{
    let left=-f.W/2;
    for(const [fraction,draw] of parts){
      const W=f.W*fraction,x=left+W/2;
      const floor=u=>f.floor(x+u),y=floor(0);
      const gaps=f.gaps.map(([a,c])=>[Math.max(a,left)-x,Math.min(c,left+W)-x])
        .filter(([a,c])=>c-a>.68);
      const B=gaps.length===1&&gaps[0][1]-gaps[0][0]>W-.01?3.789:f.B+f.y-y;
      b.in(x,y-f.y,0,0,()=>draw(b,{...f,W,y,floor,gaps,B,H:f.H+f.y-y}));
      left+=W;
    }
  };
}

const chalk=0xf6f3e8;
function casement(b,x,y,z,W,H,key,frame=chalk){
  b.panel(x,y,z,W+.19,H+.183,frame);
  b.panel(x,y,z+.016,W,H,0x41494b);
  b.panel(x,y,z+.03,W-.095,H-.082,key%4?0xdde1db:0x9ca8a9,S.window);
  b.panel(x,y,z+.051,.054,H,frame);
  const drop=[.09,.28,0,.68,.14,0,.956][key%7];
  if(drop){
    b.panel(x,y+H*(1-drop)*.5,z+.068,W,H*drop,frame,S.blind,1,drop);
    b.panel(x,y+H*(.5-drop),z+.083,W,.045,beam);
  }
}

// White concrete slabs, some since enclosed behind continuous window bands.
function veranda(b,x,y,W,c,enclosed=0){
  const z=1.592;
  b.box(x,y+.008,.95,W,.216,1.389,c,S.stucco);
  if(enclosed){
    b.box(x,y+.526,z,W,.849,.126,c);
    const n=Math.ceil(W/1.524),h=enclosed-1.026;
    pairs(W,n,(u,d,i)=>{
      b.panel(x+u,y+.944+h/2,z,d,h,beam);
      b.panel(x+u,y+.944+h/2,z+.02,d-.059,h-.115,i%4?0x74919b:0x4f6979,S.glass);
      b.panel(x+u,y+.944+h*.801,z+.046,d,.045,iron);
    });
    for(const s of both)b.box(x+s*(W/2-.048),y+enclosed/2,.986,.097,enclosed,1.28,c);
    return;
  }
  b.box(x,y+.263,z,W,.363,.151,c);
  b.box(x,y+.99,z,W,.051,.056,iron);
  b.panel(x,y+.613,z,W,.036,beam);
  const n=Math.ceil(W/.315);
  for(let i=0;i<=n;i++)b.panel(x+W*(i/n-.5),y+.699,z,.032,.583,beam);
  for(const s of both)b.box(x+W*.498*s,y+.99,.981,.05,.052,1.273,iron);
}

// Two of the shops with distinctive projecting signs in the Carandá row.
function pharmacy(b,W,B){
  const u=-W*.267,d=W*.427;
  b.box(u,B-.397,.418,d,.791,.387,0x35473d);
  words(b,u,B-.401,.624,d-.21,.384,'FARMÁCIA  SÃO JOÃO',chalk,1);
  b.box(-1.215,B-.347,.767,.094,.084,1.493,iron);
  for(const [h,z] of [[.913,.307],[.307,.913]]){
    b.box(-1.215,B-.435,1.41,.173,h+.086,z+.086,0x164637);
    b.box(-1.215,B-.435,1.41,.206,h,z,0x29ce6a,S.lamp);
  }
}
function greengrocer(b,f){
  const x=f.W*.19,y=f.B-.427,d=5.893;
  b.box(x,y,.457,d,.794,.394,0x326730);
  b.panel(x,y-.118,.667,d-.148,.46,0xfffce9);
  words(b,x,y+.226,.679,d-.466,.188,'Frutas   e   Legumes',0xffe6a1,1);
  words(b,x-1.11,y-.134,.679,2.218,.366,'pomar',0xcc3b27,1,-1.2);
  words(b,x+1.069,y-.134,.679,2.083,.366,'verde',0x6a992d,1,-1.2);
  for(let i=0;i<5;i++){
    const u=x+(i-2)*.691,lo=localFloor(b,f.world,u,1.011);
    b.box(u,lo+.298,1.011,.68,.764,.734,0x76513a);
    crate(b,u,lo+.688,1.014,i);
  }
}

function westFlats(color,n,style){
  return (b,f)=>{
    const {W,H,B}=f,k=f.h.floors-1,d=(H-B-.258)/k;
    const screen=style==='screen'||style==='pharmacy',ribbon=style==='ribbon',inset=style==='inset';
    const flats=style==='flats',full=screen||ribbon||style==='open'||flats;
    const L=full?W-.295:inset?W*.346:W*.479;
    const offset=screen?1.794:0;
    shell(b,W,H,B-.195,color);
    if(flats||screen){
      const base=f.floor(0)-f.y;
      if(flats){
        shell(b,W,B,-1.228,0xbbb9b3,S.ashlar);
        for(const s of both)pairs(W*.5-1.296,n,(x,g,i)=>{
          const X=x+s*(W*.25+.648);
          casement(b,X,f.floor(X)-f.y+1.86,.449,Math.min(1.6,g*.67),1.217,i+1);
        });
      }else{
        glassFront(b,{...f,plain:true,gaps:[[-W/2,-1.167],[1.167,W/2]]},B,0x384849,style==='pharmacy'?1:0);
        if(style==='pharmacy')pharmacy(b,W,B);
      }
      b.box(0,(B+base)/2-.157,.418,2.379,B-base+.313,.348,stone,S.stone);
      b.panel(0,base+1.297,.609,1.661,2.824,0xdedacc,S.door);
      b.box(0,base+2.874,.856,2.031,.163,1.194,chalk);
      for(let j=-4;j<=4;j++)b.box(j*.206,base+2.795,.858,.062,.071,1.182,iron);
    }else glassFront(b,f,B,0x775045);
    band(b,W,B,stone,.258,1.028);
    band(b,W,H-.119,chalk,.256,full?1.792:.794);
    for(const s of both){
      const x=s*(W*.5-.129);
      b.box(x,(B+H)/2,.553,.267,H-B,.492,tint(color,.885));
    }
    if(inset){
      b.panel(0,(B+H)/2,.428,L,H-B-.352,tint(color,.604));
      for(const s of both)b.box(s*L*.5,(B+H)/2,.948,.169,H-B,1.357,color);
    }
    for(let j=0;j<k;j++){
      const Y=B+j*d;
      for(const s of both)pairs((W-offset-.684)/2,n,(u,size,i)=>{
        const x=u+s*(W+offset-.684)/4,on=Math.abs(x)<L/2;
        const height=d*(on?.691:.464);
        casement(b,x,Y+d*(on?.428:.527),.456,Math.min(size*.644,2.095),height,3*i+5*j+s+1);
      });
      veranda(b,0,Y,L,j%2?tint(color,1.05):color,ribbon||screen&&j===k-1&&W>16?d:0);
      if(screen){
        // Perforated concrete privacy panels of the two Carandá terraces.
        b.box(0,Y+d*.51,1.594,offset,d-.053,.196,chalk);
        pairs(offset-.076,4,(x,step)=>{
          for(let v=0;v<7;v++){
            const y=Y+(v+.5)*d/7;
            b.panel(x,y,1.705,step-.107,d/7-.107,0x776e5f);
            b.panel(x+.014,y-.027,1.713,step-.162,d/7-.185,0xb7b09c);
          }
        });
      }else if(!ribbon&&(j+n)%3===1){
        for(const s of both){
          const x=s*L*.315;
          b.box(x,Y+.529,1.697,1.094,.208,.222,0x99583e);
          b.box(x,Y+.728,1.699,1.198,.214,.276,0x57713b,S.grass);
        }
      }
    }
  };
}

// Projecting rooms alternate with inset balconies on the taller east side.
// Red/brown wall panels are set back from the grey-green slab edges.
function eastFlats(color,n,style){
  return (b,f)=>{
    const {W,B,H}=f,k=f.h.floors-1,d=(H-B-.284)/k;
    const brick=style==='brick',round=style==='round',tile=style==='tile';
    const trim=brick?0x8c9996:tile?0xd5d4cb:0xf2e9d8;
    const face=brick?0xa06352:color;
    shell(b,W,H,B-.1,color,tile?S.ceramic:S.stucco);
    const produce=tile&&f.h.id===1491347984;
    glassFront(b,produce?{...f,plain:true}:f,B,brick?0x833e37:tile?0x506048:0x474440);
    if(produce)greengrocer(b,f);
    band(b,W,B+.016,trim,.373,1.536);
    band(b,W,H-.086,chalk,.232,1.872);
    pairs(W,n,(x,g,i)=>{
      const recess=i%3===1||i===n-1&&!round;
      const z=recess?.457:1.101;
      if(!recess)b.box(x,(B+H)*.5,.715,g-.018,H-B,.699,face,tile?S.ceramic:brick?S.brick:S.stucco);
      else b.panel(x,(H+B)*.5,.437,g,H-B-.34,tint(face,.634));
      for(let j=0;j<k;j++){
        const Y=B+j*d;
        casement(b,x,Y+d*(recess?.445:.577),z,g*(recess?.651:.609),d*(recess?.682:.429),i+j*3,brick?0xcebfb1:chalk);
        if(!recess){
          if(!tile)b.box(x,Y+.411,1.123,g,.872,.204,trim,S.stone);
          if(style==='cream')b.panel(x+g*.407,Y+d*.562,1.115,g*.178,d*.498,0x714f3d,S.ribbed);
          continue;
        }
        const solid=round||brick;
        b.box(x,Y+.031,1.056,g,.203,1.514,trim);
        if(solid){
          b.box(x,Y+.466,1.721,g,.841,.162,trim,S.stucco);
          if(round)b.cyl(x,Y+.444,1.646,g*.493,g*.493,.928,trim,16,0,0,.247);
        }else{
          b.box(x,Y+.266,1.711,g,.349,.184,trim);
          for(const y of [.563,.767,.978])b.panel(x,Y+y,1.731,g,.045,iron);
          pairs(g,6,u=>b.panel(x+u,Y+.699,1.742,.04,.649,iron));
        }
        for(const s of both)b.box(x+s*(g-.09)*.5,Y+.508,1.378,.089,.908,.819,trim);
      }
    });
  };
}

// The return onto Rua do Carandá is the prominent elevation on the approach
// from the river. The entrance itself belongs to the interactive hotel.
function ibisReturn(b,f){
  const {W,H}=f,blue=0x185b91,white=0xf2f0ed;
  const base=H-18.617,corner=-W/2;
  shell(b,W,H,-2.545,0xdedddb,S.limestone);
  const n=12,d=W/n;
  for(let j=0;j<n;j++){
    const x=corner+(j+.5)*d,lo=f.floor(x)-f.y;
    b.panel(x,(lo+base)*.5-.337,.453,d-.16,base-lo+.668,0x456372,S.glass);
    b.box(x-d/2,(lo+base)*.5-.185,.517,.146,base-lo+.37,.248,white);
    b.panel(x,base-1.981,.507,d,.103,white);
    for(let k=0;k<6;k++){
      const y=base+(k+.5)*3.018;
      if(j===0){
        b.panel(x,y,.452,1.966,3.019,0x768c98,S.glass);
        b.box(x,y-1.016,.512,2.075,.298,.257,white);
      }else{
        casement(b,x,y,.458,d*.62,1.412,k*7,white);
      }
    }
  }
  band(b,W,base,white,.337,.834);
  band(b,W,H-.076,white,.235,.822);
  const sign=corner+6.436;
  words(b,sign-1.797,base+3.038,.592,2.118,.984,'ibis',blue,1);
  words(b,sign+1.153,base+2.997,.592,3.256,.737,'budget',blue,1);
  for(const [i,ch] of [...'HOTEL'].entries())words(b,corner+3.133,H-7.231-i*.891,.604,.649,.629,ch,white,1);
  // Two faces of the blue blade, read in opposite directions along the avenue.
  b.box(corner-.683,H-8.52,.184,1.454,5.324,.286,blue);
  for(const a of [0,Math.PI])b.in(corner-.683,H-8.52,.184,a,()=>{
    const start=b.p.length;
    words(b,-1.192,0,.164,2.202,.844,'ibis',white,1);
    words(b,1.034,0,.164,2.224,.521,'budget',white,1);
    for(let j=start;j<b.p.length;j+=3){
      const x=(b.p[j]-b.oX)*b.cs+(b.p[j+2]-b.oZ)*b.sn,y=b.p[j+1]-b.oY;
      b.p[j]-=(x+y)*b.cs;b.p[j+1]=b.oY+x;b.p[j+2]-=(x+y)*b.sn;
    }
  });
  for(let i=0;i<8;i++){
    const x=corner+5.366+i*3.401;
    b.face([x,H+.217,-2.6],[x,H+1.061,-5.572],[x+3.272,H+1.061,-5.572],[x+3.272,H+.217,-2.6],0xced3e3,S.solar);
  }
}

function carandaCorner(b,f){
  const {W,H,B}=f,side=f.i===0,c=0xe5dcca;
  const base=H-19.825;
  shell(b,W,H,B-.13,c);
  glassFront(b,f,B,0x52493c);
  band(b,W,B,stone,.299,1.295);
  const n=side?8:7,L=W-4.222,sign=side?1:-1,x=-sign*L/2;
  b.panel(0,(B+base)/2,.441,W,base-B,0x47535a,S.glass,n,1);
  b.panel(x,base+9.71,.454,4.118,19.415,0x62584c);
  pairs(L,n,(u,d,i)=>{
    const X=u+sign*2.111;
    b.box(X-d/2,(H+base)/2,.601,.246,H-base,.611,chalk);
    b.box(X,H-.653,.815,d,1.184,1.072,0xd8c9af);
    for(let j=0;j<6;j++)casement(b,X,base+(j+.51)*3.076,.453,d*.723,1.273,2*i+j,0xe3dbc8);
  });
  for(let j=0;j<6;j++){
    const Y=base+3.076*j;
    b.panel(x,Y+1.271,.471,3.293,2.43,0x557078,S.glass);
    b.box(x,Y+.029,1.044,4.263,.283,1.722,c);
    b.box(x,Y+.58,1.812,4.241,.924,.168,c);
    b.box(x-sign*.473,Y+.632,1.963,1.685,.501,.284,stone);
  }
  band(b,W,base,c,.272,1.937);
  band(b,W,H-.15,c,.332,1.904);
  if(side){
    b.box(-1.734,H+1.007,-7.545,14.4,2.061,8.666,0xe6e1d6);
    b.box(-1.734,H+2.089,-7.545,15.024,.201,9.089,chalk);
  }
}

// Short, repeated residential stair cores opposite the Mercure. These
// buildings have ground-floor flats rather than a continuous shopfront.
function saoLazaro(b,f){
  const {W,H}=f,n=Math.round(W/12.6);
  pairs(W,n,(x,d,i)=>{
    const color=[0xe9aa72,0xf5c9a9,0xeee1cd,0xe1bdb0][i%4];
    b.in(x,0,0,0,()=>{
      const base=f.floor(x)-f.y,step=(H-base-.281)/4;
      shell(b,d,H,base-1.032,color);
      band(b,d,H-.09,chalk,.232,1.391);
      band(b,d,base+.126,granite,.669,.586);
      for(const s of both){
        const u=s*d*.427;
        b.box(u,base+1.151,.484,1.641,2.489,.206,stone);
        b.panel(u,base+1.114,.613,1.294,2.334,0xb7b9b8,S.door);
        b.box(u,base+2.411,.858,1.987,.174,1.47,chalk);
        b.box(s*d*.496,(H+base)*.5,.543,.164,H-base,.371,chalk);
        b.box(s*d*.206,(H+base)*.5,.586,.263,H-base,.414,chalk);
      }
      for(let j=0;j<4;j++){
        const Y=base+j*step;
        for(const s of both){
          casement(b,s*d*.289,Y+step*.537,.437,1.394,1.441,3*i+2*j+(s+1));
          casement(b,s*d*.089,Y+step*.473,.437,1.789,2.09,2*i+4*j+(s+1));
          if(j)b.panel(s*d*.436,Y+.616,.462,.557,step-.152,0x597686,S.glass);
        }
        veranda(b,0,Y+.26,d*.394,tint(stone,.91));
      }
    });
  });
}

// The low retail hall at Largo 1.º de Dezembro has a projecting roof over
// an open entrance. Its separate aerial outline is not a walled shop.
function cheioCheio(b,f){
  const {W,H}=f,red=0xac3032,cream=0xefe3c9;
  const front=f.i===6;
  shell(b,W,H,-3.608,cream,S.limestone);
  band(b,W,H-.189,stone,.284,.663);
  const n=Math.ceil(W/3.275);
  pairs(W,n,(x,d,i)=>{
    const y=f.floor(x)-f.y;
    b.panel(x-d/2,H*.605,.431,.039,H*.792,0xbeb9ac);
    if(!front||i===0||i===n-1){
      b.box(x,y+.164,.473,d,.631,.223,granite,S.stone);
      return;
    }
    b.panel(x,y+1.786,.46,d-.174,3.892,red);
    b.panel(x,y+1.714,.479,d-.357,3.484,0xe8c9b5,i%3?S.shop:S.gallery);
    b.box(x,y+3.78,.624,d+.023,.24,.815,red);
    b.panel(x,y+3.653,1.043,d,.049,chalk);
  });
  if(!front)return;
  const x=-5.971,lo=f.floor(x)-f.y,cap=lo+5.166,depth=6.121;
  b.in(x,0,0,0,()=>{
    slidingDoors(b,0,lo,.485,4.693,3.008,red);
    b.box(0,cap,depth/2,10.951,.398,depth,red);
    b.box(0,cap-.157,depth/2,11.081,.103,depth+.106,chalk);
    for(let i=0;i<4;i++){
      const u=(i-1.5)*3.215,y=localFloor(b,f.world,u,5.369);
      b.cyl(u,(y+cap)/2,5.369,.217,.227,cap-y+.387,red,9);
      b.box(u,cap+.919,depth-.521,.1,1.652,.108,beam);
    }
    for(let i=0;i<4;i++)b.box(0,cap+.447+i*.384,depth-.418,10.868,.18,.103,0x919999);
    words(b,0,cap+1.092,depth-.305,10.441,1.299,'O Cheio Cheio',red,0,-.766);
    for(const s of both)b.in(s*5.426,cap,3.084,-s*Math.PI/2,()=>{
      for(let j=0;j<4;j++)b.box(0,.433+j*.367,-.06,5.865,.171,.105,0x919999);
      words(b,0,1.079,.05,5.657,1.129,'O Cheio Cheio',red,0,-.766);
    });
  });
}

function riverside(b,f){
  const {W,H}=f,wing=f.h.id===383765124;
  const c=wing?0xece7dd:0xe6c6a9,n=Math.round(W/(wing?3.621:3.227));
  shell(b,W,H,-2.163,c);
  band(b,W,H-.156,stone,.321,.789);
  band(b,W,H+.036,ivory,.144,.947);
  for(const s of both)b.box(s*(W/2-.186),H/2,.488,.357,H+.45,.251,granite,S.stone);
  pairs(W,n,(x,d,i)=>{
    const lo=f.floor(x)-f.y;
    b.panel(x,lo+.192,.441,d,.866,granite,S.ashlar);
    const door=i===Math.floor(n/2);
    if(door){
      b.panel(x,lo+1.313,.455,2.146,2.857,granite);
      b.panel(x,lo+1.286,.473,1.881,2.577,0xf0f0eb,S.door);
      b.box(x,lo+2.742,.682,2.479,.143,.845,stone);
    }else window(b,x,lo+1.677,.446,1.315,1.646,stone);
    window(b,x,H-1.722,.446,1.276,1.793,stone);
    if(wing)for(const s of both)b.panel(x+s*.392,H-1.725,.514,.043,1.757,chalk);
  });
}

function pavement(b,w,u0,u1,t0,t1,color,height=.017){
  const pt=(u,t)=>{
    const [x,z]=xy(u,t);
    return [x,w.floor(x,z,null)+height,z];
  };
  b.face(pt(u0,t0),pt(u0,t1),pt(u1,t1),pt(u1,t0),color,S.calçada,
    [0,0,0,(t1-t0)*.475,(u1-u0)*.475,(t1-t0)*.475,(u1-u0)*.475,0]);
}
function meander(b,w,u,t){
  const c=0x5d5a53,d=.108;
  if(w.paving.typeAt(...xy(u,t))!==PRECINCT)return;
  // Black basalt spiral laid into the two side walks.
  for(let side of both){
    const x=u+side*.943;
    pavement(b,w,x-d,x+d,t-1.6,t+1.6,c);
  }
  const turns=[[-.704,1.598],[-.704,-.764],[.57,-.764],[.57,.467],[-.271,.467],[-.271,-.28],[.108,-.28]];
  for(let j=1;j<turns.length;j++){
    const [x,z]=turns[j-1],[x1,z1]=turns[j];
    const pad=x===x1?.085:0,rise=z===z1?.085:0;
    pavement(b,w,u+Math.min(x,x1)-pad,u+Math.max(x,x1)+pad,t+Math.min(z,z1)-rise,t+Math.max(z,z1)+rise,c);
  }
  pavement(b,w,u-.85,u+.838,t-1.571,t-1.443,c);
}
// The two mosaic runs flare apart towards Rua do Raio. The granite joints
// and the basalt keys follow the same bend as the pale limestone setts.
const panelStart=-28.47;
function mosaicWalk(b,w,side,lo,hi){
  const pitch=2.56;
  const centre=t=>side<0?-10.94+.006*Math.max(0,63.69-t)-.094*Math.max(0,t-88):
    8.33+.003*Math.max(0,63.69-t)+.014*Math.max(0,t-63.69)+.064*Math.max(0,t-89);
  for(let i=0;i<56;i++){
    const t=panelStart+i*pitch;
    if(t<lo||t>=hi)continue;
    const patch=(l,r,a,c,col,tex=S.graniteFloor)=>{
      const point=(u,v)=>{
        const [x,z]=xy(centre(t+v)+u,t+v);
        return [x,w.floor(x,z,null)+.019,z];
      };
      const scale=tex===S.graniteFloor?.84:3.2;
      b.face(point(l,a),point(l,c),point(r,c),point(r,a),col,tex,
        [l/scale,a/scale,l/scale,c/scale,r/scale,c/scale,r/scale,a/scale]);
    };
    const joint=0xb3afac;
    patch(-2.4,2.4,0,.32,joint,S.granite);
    patch(-.16,.16,.32,pitch,joint,S.granite);
    // Each square has 32 courses. Lay the two colours edge to edge so
    // neither the street surface nor a second layer shows through the keys.
    for(const s of both){
      const setts=(l,r,a,c,dark)=>{
        const u=.16+l*.07,v=.16+r*.07;
        patch(s<0?-v:u,s<0?-u:v,.32+a*.07,.32+c*.07,dark?0x686361:0xfff9ec);
      };
      // Opposite corner bars and a narrower spiral with a solid centre.
      for(const [l,r,a,c] of [
        [0,32,0,2],[0,16,2,5],[30,32,2,5],[0,27,5,8],[30,32,5,16],
        [0,8,8,16],[24,27,8,16],[0,2,16,27],[5,8,16,24],[24,32,16,24],
        [5,32,24,27],[0,2,27,30],[16,32,27,30],[0,32,30,32],
        [10,22,10,13],[10,14,13,18],[10,24,18,22],
      ])setts(l,r,a,c,false);
      for(const [l,r,a,c] of [
        [16,30,2,5],[27,30,5,16],[2,5,16,27],[2,16,27,30],
        [8,24,8,10],[8,10,10,22],[8,24,22,24],[22,24,10,18],[14,22,13,18],
      ])setts(l,r,a,c,true);
    }
  }
}

function gardenBin(b){
  if(b.prop?.('bin',0,0,0)===false)return;
  const green=0x223631;
  b.cyl(0,.19,0,.036,.042,.42,iron,8);
  b.cyl(0,.035,0,.084,.093,.05,iron,8);
  b.cyl(0,.535,0,.175,.149,.56,green,14);
  b.cyl(0,.816,0,.16,.16,.008,0x101715,14);
  for(const s of both)b.box(s*.17,.61,0,.032,.58,.048,iron);
  b.cyl(0,.919,0,.108,.205,.048,green,14);
  b.cyl(0,.892,0,.205,.205,.026,beam,14);
}

// Freestanding red frame with an open, perforated leaf at the garden exit.
function gardenScreen(b){
  if(b.prop?.('gardenScreen',0,0,0)===false)return;
  const red=0xd32027;
  b.box(0,.072,0,1.9,.18,1.04,0xc3bdb7,S.granite);
  for(const s of both)b.box(s*.81,1.74,.34,.089,3.16,.09,red);
  b.box(0,3.32,.34,1.71,.1,.09,red);
  b.in(-.8,0,.34,-.48,()=>{
    for(const x of [.03,1.53])b.box(x,1.73,0,.06,2.98,.058,red);
    for(const y of [.27,3.19])b.box(.78,y,0,1.45,.06,.058,red);
    // Vary the apertures in a staggered lattice. The exact cutwork is
    // indistinct in the panoramas.
    const rand=rng(215573);
    for(let i=0;i<6;i++)for(let j=0;j<11;j++){
      const x=.06+i*.24,y=.3+j*.26;
      const cx=x+.09+rand()*.06,cy=y+.1+rand()*.06;
      const r=.056+rand()*.052;
      const outer=[[x,y],[x+.24,y],[x+.24,y+.26],[x,y+.26]];
      const hole=[[cx,cy-r],[cx+r,cy],[cx,cy+r],[cx-r,cy]];
      for(let k=0;k<4;k++){
        const n=(k+1)%4;
        const pts=[outer[k],outer[n],hole[n],hole[k]].map(p=>[...p,0]);
        b.face(...pts,red);
        b.face(...pts.reverse(),red);
      }
    }
  });
}
function stoneSeat(b){
  if(b.prop?.('stoneBench',0,0,0)===false)return;
  b.box(0,.381,0,.515,.152,2.388,0xb7ad9e,S.granite);
  b.box(0,.457,0,.539,.054,2.4,0xd5ccbd,S.stone);
  for(let s of both)b.box(0,.216,s*.909,.463,.481,.243,0xa99f8e,S.granite);
}
function lantern(b){
  if(b.prop?.('lanternPost',0,0,0)===false)return;
  const h=4.124;
  b.cyl(0,h/2,0,.048,.077,h+.182,beam,7);
  b.cyl(0,.249,0,.106,.133,.587,iron,7);
  b.cyl(0,h+.062,0,.089,.092,.271,iron,7);
  for(let s of both){
    const x=.733*s;
    b.beam([0,h-.172,0],[x,h+.044,0],.082,.071,beam);
    b.cyl(x,h+.123,0,.147,.359,.147,beam,10,0,0,.72);
    b.cyl(x,h+.019,0,.367,.328,.072,iron,10,0,0,.72);
    b.cyl(x,h-.039,0,.284,.196,.073,0xffe6bf,9,S.lamp,0,.72);
  }
  for(const s of both)(b.lights??=[]).push(b.xyz(s*.733,h-.091,0));
}
function linden(b,seed,size){
  const r=rng(seed),bark=0x594a38;
  const pruned=size<1.1,h=pruned?3.363+r()*.376:3.032*size;
  stem(b,[0,-.08,0],[.054,h*.449,-.032],.192*size,.139*size,bark,10);
  stem(b,[.054,h*.444,-.032],[0,h*.864,0],.14*size,.098*size,bark,9);
  b.cyl(0,.032,0,.532,.552,.047,0x72695b,9);
  const canopy=pruned?size*.72:size;
  for(let i=0;i<5;i++){
    const a=TAU*(i+r()*.314)/5,x=Math.cos(a)*canopy,z=Math.sin(a)*canopy;
    const pos=[x*.671,h*(.837+r()*.177),z*.671];
    const end=[x*1.382,h*1.127,z*1.382];
    stem(b,[0,h*(.557+r()*.137),0],pos,.094*size,.059*size,bark,7);
    stem(b,pos,end,.065*size,.034*size,bark,6);
    stem(b,pos,[pos[0]-.42*z,h*1.316,pos[2]+.42*x],.053*size,.018*size,0x655442,5);
    const color=tint([0x62823f,0x6a873e,0x4c773d,0x759442,0x567838][i],.948+r()*.098);
    const crown=[x*1.254,h*1.249+r()*.681,z*1.254];
    stem(b,end,crown,.034*size,.012*size,bark,5);
    boughs(b,...end,.69*canopy,.71*canopy,.72*canopy,color,seed+28+i,8);
    leafyCrown(b,...crown,1.151*canopy,1.202*canopy,1.135*canopy,color,seed+i);
  }
  leafyCrown(b,.167,h*1.467,-.173,1.647*canopy,1.381*canopy,1.721*canopy,0x719044,seed+7);
}
function coping(b,w,a){
  const p=a.rings[0];
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const x=p[i],z=p[i+1],u=p[j],v=p[j+1];
    const L=Math.hypot(u-x,v-z);
    if(L<.2)continue;
    const count=Math.ceil(L/1.94);
    for(let k=0;k<count;k++){
      const left=k/count,right=(k+1)/count;
      const pos=t=>{
        const X=mix(a.x,mix(x,u,t),1.04),Z=mix(a.z,mix(z,v,t),1.04);
        return [X,w.height(X,Z)+.206,Z];
      };
      b.beam(pos(left),pos(right),.241,.204,0xc3b9ab,S.granite);
    }
  }
}

// Broad ribbons of bedding plants. Stagger the rows and clip against each
// surveyed bed, including the pinched corners beside the granite seats.
function flowers(b,w,a,u,t){
  const r=rng(hash(a.x*47,a.z*31));
  const colors=[[0xffbe24,0xdc4e2a],[0xde3455,0xff86ac],[0xffec80,0xa73884],[0xff7c28,0xffce46]];
  const theatre=t>0&&t<42;
  const [main,border]=theatre?(u<0?[0xf14750,0xff88a2]:[0xad82de,0xffdf8b]):
    colors[Math.floor(Math.abs(t)/24)%colors.length];
  for(let i=-6;i<=6;i++)for(let j=-31;j<=31;j++){
    const du=i*.334+(r()-.5)*.126,dt=j*.339+(i%2)*.154+(r()-.5)*.112;
    if(!inside(...xy(u+du*(theatre?1.64:1.268),t+dt*1.112),a.rings))continue;
    const [x,z]=xy(u+du,t+dt),y=w.height(x,z)+.428+r()*.157;
    const edge=Math.abs(du)>.881+.263*Math.cos(dt*1.227);
    const c=r()<.076?0xfff0cf:tint(edge?border:main,.835+r()*.296);
    // Two crossing sprays per cluster. Use cut-out flecks for petals so
    // the carpet of colour still breaks into small flowers at eye level.
    const d=.237+r()*.092,angle=r()*TAU;
    const dx=Math.cos(angle)*d,dz=Math.sin(angle)*d;
    const pt=(u,h,v)=>[x+dx*u-dz*v,y+h,z+dz*u+dx*v];
    b.face(pt(-1,-.289,-.39),pt(1,-.289,-.39),pt(1,.096,.39),pt(-1,.096,.39),
      [0x40602a,0x53723b,c,c],S.sprig);
    b.face(pt(-1,-.079,-1),pt(-1,-.079,1),pt(1,.043,1),pt(1,.043,-1),c,S.sprig);
  }
}
function garden(b,w,lo,hi){
  const within=t=>t>=lo&&t<hi;
  for(const a of w.areas.query(231,0,145)){
    const [u,t]=at(a.x,a.z);
    if(a.kind!==3||Math.abs(u)>7||!within(t)||a.maxX-a.minX>13)continue;
    const ring=a.rings[0],points=[];
    for(let i=0;i<ring.length;i+=2)points.push([ring[i],ring[i+1]]);
    const k=b.p.length;
    bed(b,points,(a.x*386)|0,0x5c8336,0,.217);
    for(let i=k;i<b.p.length;i+=3)b.p[i+1]+=w.height(b.p[i],b.p[i+2]);
    coping(b,w,a);
    flowers(b,w,a,u,t);
  }
  const put=(u,t,fn,...args)=>{
    if(!within(t))return;
    const [x,z]=xy(u,t);
    if(w.blocked(x,z,.49)||w.hydro.at(x,z)||w.infra.openCut(x,z))return;
    if(w.stores?.query(x,z,3.54).some(q=>Math.hypot(q.x-x,q.z-z)<3.54))return;
    b.in(x,w.floor(x,z,null),z,axis,()=>fn(b,...args));
  };
  for(let t=-113.91;t+1.6<=panelStart;t+=3.2)if(within(t)){
    meander(b,w,-10.97,t);
    meander(b,w,9.33,t);
  }
  for(const s of both)mosaicWalk(b,w,s,lo,hi);
  // Flush ventilation grille next to the eastern bed, clear of the keys.
  if(within(-17.7)){
    pavement(b,w,4.69,6.01,-18.48,-16.92,iron);
    for(let i=0;i<24;i++){
      const t=-18.43+.063*i;
      pavement(b,w,4.73,5.97,t,t+.024,0x939597,.024);
    }
  }
  put(1.59,114.3,gardenScreen);
  for(const [u,t] of [[-8.51,69.2],[-9.11,92.4],[-10.35,109],[5.7,71.68],[6.02,94.68]]){
    put(u,t,lantern);
  }
  for(const [u,t] of [[-8.51,69.75],[-9.11,91.85]])put(u,t,gardenBin);
  for(const [u,t] of [[-8.72,78.6],[-9.84,101.4],[5.78,81.1],[6.34,98.8],[7.3,112.6],
      [-8.39,-12.1],[6.12,-13.5],[-8.19,1.8],[-8.23,62.2],[6.43,5.3],[6.54,25.9],[6.72,45.3],[6.29,62.2]]){
    put(u,t,b=>{
      if(b.prop?.('tree',0,0,0)===false)return;
      linden(b,hash(t*83,u*23),t>60?1.061:.801);
      for(const r of [.32,.45,.56])b.cyl(0,.063,0,r,r,.016,iron,20,0,0,1,false);
    });
  }
  // Opposite rows have different gaps by the crossing, theatre and post office.
  for(let [u,row] of [[-8.551,[-92.9,-80.5,-68.3,-59.2,-44.3,-31.6]],
                        [7.03,[-96.4,-84.2,-64.7,-44.3]]]){
    for(let t of row)put(u,t,linden,hash(t*83,u*23),t< -52?.904:.801);
  }
  for(const t of [-111.8,-89.7,-68.1,-40.8,-17.4,6.1,31.7,53.1]){
    put(-8.204,t,lantern);put(t>0?6.41:6.11,t-3.52,lantern);
  }
  for(const [u,t] of [[-2.153,-76.3],[.386,-57.7],[-2.726,-33.5],[-2.43,-18.5],
      [-2.051,5.3],[1.052,31.9],[-1.888,50.7],[-2.68,68.8],[-2.756,81.3],[-3.048,99.7]]){
    put(u,t,stoneSeat);
  }
}
function boulevard(b,w,lo,hi){
  // West of the cut the service lane pulls away from the rising tunnel.
  // Keep the strips of new trees entirely on surveyed pavement.
  for(let t=140;t<288;t+=9.31)for(const side of both){
    if(t<lo||t>=hi)continue;
    const target=side<0?-11.38+(t-140)*.018:10.76-(t-140)*.004;
    for(const delta of [0,-.565,.565,-1.035,1.035]){
      const [x,z]=xy(target+delta,t);
      if(w.blocked(x,z,.831)||w.infra.openCut(x,z))continue;
      if(w.stores?.query(x,z,3.6).some(q=>Math.hypot(x-q.x,z-q.z)<3.592))continue;
      if(w.points.query(x,z,5).some(q=>q.kind<=2||q.kind===4))continue;
      if(w.furniture?.query(x,z,4.76).some(q=>q.kind==='tree'||q.kind==='bus'))continue;
      if(w.paving.typeAt(x,z)!==PAVEMENT)continue;
      if(both.some(s=>w.paving.typeAt(x+s*.487,z-s*.21)!==PAVEMENT))continue;
      b.in(x,w.floor(x,z,null),z,axis,()=>linden(b,hash(x,z),1.216));
      break;
    }
  }
}

// Tall concrete standards with a much lower globe on a curved red bracket.
function avenueLamp(b,s){
  if(b.prop?.('avenueLamp',0,0,0)===false)return;
  b.cyl(0,4.039,0,.088,.148,8.314,0xaba9a1,8,S.granite);
  b.cyl(0,.141,0,.178,.245,.463,0x98958b,8);
  b.beam([0,8.128,0],[-s*1.969,8.664,0],.103,.139,beam);
  b.box(-s*2.206,8.681,0,.898,.171,.434,beam);
  b.box(-s*2.206,8.587,0,.757,.053,.364,0xffefd2,S.lamp);
  for(const h of [3.571,3.862])b.cyl(0,h,0,.132,.132,.064,0x853737,8);
  b.arc(s*.391,3.622,0,.338,.046,.054,0x853737,9,.401,Math.PI,TAU);
  b.cyl(s*.753,3.674,0,.123,.062,.141,beam,8);
  b.ell(s*.753,3.975,0,.268,.281,.268,0xffe6aa,10,6);
  (b.lights??=[]).push(b.xyz(s*.753,3.973,0),b.xyz(-s*2.206,8.55,0));
}

function lowerWalks(b,w,lo,hi){
  // Fill the setbacks between the mapped pavements and shop thresholds.
  // Break the ribbons at each side street and follow the bend at the park.
  b.in(229.74,0,0,axis,()=>{
    for(const [l,r,a,c] of [
      [-18,-14.54,275,298],[-18,-13.547,314,340],[-16.35,-13.769,353,454],
      [-20.25,-13.415,454,480],[11.54,13.23,354,440],
      [-16.49,-13.882,515,542],[-17.42,-13.737,542,611],
      [-18.598,-13.864,611,662],[-19.71,-13.924,662,727],[-19.94,-14.73,727,745],
      [10.935,14.55,516,593],[10.911,14.311,623.35,712.1],
      [9.965,20.746,733,759],[10.218,22.621,759,792],[9.787,17.773,792,811],
      [7.78,9.913,736,765],
      [9.823,25.9,855,886],
    ]){
      if(c<=lo||a>=hi)continue;
      forecourt(b,w,l,r,Math.max(a,lo),Math.min(c,hi),0xdcd4c6,S.graniteFloor,1.763);
    }
    // The hedge and taller trees mark the transition to Parque da Ponte.
    for(let i=0;i<19;i++){
      const t=766.8+i*2.138;
      if(t<lo||t>=hi)continue;
      const u=-17.66-.03*(t-766),start=b.tex.length;
      b.box(u,localFloor(b,w,u,t)+.414,t,1.023,1.018,2.184,tint(0x456331,1+i%3*.051),S.grass);
      b.cutaway(start);
    }
  });
  const [x,z]=xy(0,(lo+hi)/2);
  // The mapped trees here are separate from the instanced street trees
  // with their own iron grilles. Follow any relocation off the cycleway.
  for(const p of w.points.query(x,z,66)){
    if(p.kind!==0||p.display===false)continue;
    const {x:X,z:Z}=p.display||p,[u,t]=at(X,Z);
    if(t<lo||t>=hi||t<350||Math.abs(u)>16||w.paving.typeAt(X,Z)!==PAVEMENT)continue;
    b.in(X,w.floor(X,Z,null),Z,axis,()=>{
      forecourt(b,w,-.561,.561,-.561,.561,0x796457,S.earth,1,.042);
      for(const s of both){
        b.box(s*.569,.041,0,.073,.082,1.178,granite);
        b.box(0,.041,s*.569,1.198,.082,.073,granite);
      }
    });
  }
  for(const [u,t] of [[-8.834,533.72],[-8.688,562.8],[-8.695,601.32],[-8.587,638.4],
      [-8.757,677.1],[-9.119,719.7],[7.34,546.2],[7.99,572.2],[7.605,603.1],
      [7.624,647.8],[8.286,679.5],[8.98,703.2],[6.774,751.4],[6.713,804.3]]){
    if(t<lo||t>=hi)continue;
    const [X,Z]=xy(u,t);
    if(w.paving.typeAt(X,Z)!==PAVEMENT||w.furniture?.query(X,Z,2.5).length)continue;
    b.in(X,w.floor(X,Z,null),Z,axis,()=>avenueLamp(b,Math.sign(u)));
  }
  for(const [u,t,size] of [[12.72,739.551,1.176],[12.538,748.644,1.09],[12.933,768.16,1.08],
      [13.749,784.51,1.42],[11.813,804.7,1.374],[-22.4,771.24,1.732],[-20.8,784,1.908],
      [-20.875,796.55,1.621],[-22.3,848.2,1.968],[-28.46,855,2.251],
      [-23.674,866.4,1.996],[-28.44,875.2,2.347],[13.351,861,1.307],[13.827,877,1.237]]){
    if(t<lo||t>=hi)continue;
    const [X,Z]=xy(u,t);
    if(w.blocked(X,Z,1.068)||w.paving.typeAt(X,Z)>=0||w.infra.openCut(X,Z))continue;
    const start=b.tex.length;
    b.in(X,w.floor(X,Z,null),Z,axis,()=>{
      if(u>0)forecourt(b,w,-.742,.742,-.742,.742,0x755c42,S.earth,1.78,.057);
      linden(b,hash(X,Z),size);
    });
    b.cutaway(start);
  }
}

// Keep the same activation granularity as the other central street scenes.
// Each address specifies a building and the coordinate index of the end
// of the chosen façade in the outer ring.
export function setupLiberdade(w,sites){
  paintApproaches(w.roads);
  const sections=Array.from({length:13},()=>[]);
  const anonymous=(x,z)=>w.buildings.query(x,z,1).find(h=>
    !h.id&&Math.abs(h.x-x)<.13&&Math.abs(h.z-z)<.13);
  function add(id,i,floors,target,color,draw,flat=false){
    const h=typeof id==='number'?w.byId.get(id):id;
    if(!h||h.special||h.parts||i>=h.rings[0].length)return;
    const f=edgeOf(w,h,i);
    const [,t]=at(f.cx,f.cz);
    const section=sections[Math.floor((t+120)/80)];
    if(!section||f.W<2.78)return;
    if(draw===gabledShop)f.y=w.primor.base;
    if(target)h.height=Math.max(h.height,target+f.y-h.ground);
    if(floors)h.floors=floors;
    if(flat)h.roof=false;
    h.style={color,tex:S.stucco,trim:stone,green:iron,shop:-1,balconies:false,
      gallery:undefined,modern:false,shutter:false,awning:0};
    section.push((b,world)=>{
      if(h.store||h.special||h.parts)return;
      f.world=world;
      f.H=h.ground+h.height-f.y;
      f.B=3.738;
      f.gaps=shopGaps(world,f);
      b.in(f.cx,f.y,f.cz,f.a,()=>draw(b,f));
    });
  }
  function house(id,i,n,levels,H,color,style=0,trim=stone,tex=S.stucco){
    add(id,i,levels+1,H,color,townhouse({n,levels,color,style,trim,tex}));
  }
  function block(id,i,n,floors,H,color,variant=2){
    add(id,i,floors,H,color,apartments(color,n,variant),true);
  }

  // West side. Retain the separate Banco de Portugal and Theatro Circo.
  house(121590109,2,4,3,13.4,0xffe6bd,1);
  house(146339308,4,3,2,10.1,0xf2eeea,2,0xe3dbc6,S.blue);
  house(146339300,4,3,2,10.81,0xf3dcb6,0);
  house(146339337,2,5,2,11.3,0xe6d4ba,3,0xc0ad99);
  add(146339314,4,2,10.4,ivory,whiteArc,true);
  add(146339342,4,3,11.2,0xc4a771,mosaic);
  house(146339321,4,3,2,10.85,0xf6da8a,1,0xd1c1ad);
  add(146339344,6,4,13.75,0xe5d6be,bayHouse);
  add(146339335,2,2,8.2,0xf4de9b,gabledShop,true);
  // Only this survey outlet changed tenant. Retain the branch at Braga Parque.
  const gable=w.byId.get(146339335);
  if(gable){
    w.outlets=w.outlets.map(row=>row[0]===2104&&row[1]===1&&row[2]==='Zara'?
      [Math.round(w.primor.x*10),Math.round(w.primor.z*10),'Primor','cosmetics',row[4],gable.id]:row);
    gable.modelledOutlet='Primor';
  }
  const post=anonymous(246.5,78.15);
  add(post,6,4,12.9,0xdbcdb7,postal,true);
  add(post,8,4,0,0xdbcdb7,postal,true);
  add(post,4,4,0,0xdbcdb7,returnWing,true);
  add(132927165,2,4,14.6,0x514f4c,fashion,true);
  add(132927165,0,4,0,0x514f4c,returnWing,true);
  // The old CTT side and rear walls are rendered stone/plaster, not the dark
  // set-back gallery colour of the fashion frontage.
  { const f=w.byId.get(132927165); if(f)f.style.partyColor=0xd8cbb4; }

  // East side of the pedestrian promenade.
  house(1573164073,4,2,3,13.5,0xf3e7d0,1);
  house(1573164058,0,3,3,13.6,0xffe5b7,2);
  add(1573164074,0,5,16.5,0xf4e4cd,eastParade);
  add(149652756,0,5,17.45,0xf0dec5,eastParade);
  add(150359357,0,5,16.9,0xb6cfdf,blueParade);
  block(150359351,0,6,5,16.5,0xdcd6cf,3);
  add(133743929,0,6,19.8,0xbfad9e,goldCentre,true);
  block(133744321,0,5,5,16.4,0xc78462,1);

  // Frontages flanking the tunnel. West row starts at Rua do Raio.
  house(146342989,6,4,2,10.35,0xf3e9d8,2);
  house(146342995,2,6,2,11.03,0xf7e0b2,0);
  house(146342999,6,3,2,10.9,0xe9e9de,1);
  block(146343001,0,6,4,13.75,0xd1c7bb,0);
  house(146343019,0,6,2,10.2,0xede8d5,2);
  house(146343002,2,2,2,9.96,0xfbdbb6);
  block(146343013,0,6,4,13.58,0xbeae91,3);
  add(146343012,10,2,7.3,0xbe9c70,granjinhos,true);
  add(146343012,12,2,0,0xbe9c70,granjinhos,true);
  block(365406241,6,4,4,13.15,0xd8bc94,2);
  add(365405511,0,7,22.9,0xdfd7bd,rowOf(
    [.359,westFlats(0xf1c560,2,'open')],[.342,eastFlats(0xedece4,4,'round')],
    [.299,apartments(0xb1c3c6,3,1)]),true);
  house(365405514,2,4,2,10.62,0xf5dfbd,2);
  house(365405515,2,3,2,10.42,0xf8ebd9);
  block(365405516,2,6,5,16.4,0xe2d7bf,3);
  block(365405517,0,5,7,22.9,0xccbec0,1);
  block(121590150,2,5,4,13.5,0xd2c7af,0);
  block(133744072,2,8,4,13.4,0xdbcfb5,2);
  block(133744348,10,5,7,22.9,0xcba592,1);

  // From Rua 25 de Abril down to the Mercure at the João XXI corner.
  block(283761228,4,4,7,22.9,0xe3d7c7,3);
  block(283761229,4,3,4,13.6,0xc9ae97,2);
  add(anonymous(369.05,355.85),6,4,13.15,0xecdcbf,saoLazaro);
  add(anonymous(388.85,401.65),6,4,13.15,0xe5dac9,saoLazaro);
  add(149903994,0,4,13.1,0xe9dbbc,saoLazaro);
  block(174514625,6,5,4,13.67,0xd4c0ac,1);
  block(1142205494,0,4,4,13.42,0xf4e5cf,0);
  house(1142205493,0,2,2,10.25,0xf8e8d2);
  block(1142205492,8,4,3,10.4,0xdfd0c0,2);
  block(121590166,2,6,4,13.35,0xd5c8af,3);
  house(1142205491,4,3,3,12.91,0xf1dfbc,2);
  house(1142205490,0,2,2,9.96,0xf7e5cd,1);
  house(1142205488,4,3,2,10.24,0xeaebe5);
  block(1142205489,0,2,5,15.87,0xcbc1b6,2);
  add(107971561,0,9,0,0xdbd6cf,hotel,true);
  add(107971561,22,9,0,0xdbd6cf,hotel,true);

  // The salmon São João corner opposite Honda belongs to Imaculada.
  // Continue the west terrace from its party wall to Rua de São Lázaro.
  for(const [id,i,floors,c,n,style] of [
    [473728999,2,5,0xc8bab2,3,'inset'],[473729000,2,5,0xdacdb9,3,'inset'],
    [473734195,4,5,0xcbd6b8,2,'screen'],[473734196,2,5,0x699888,2,'flats'],
    [473734197,4,5,0xb5b0a1,1,'flats'],[473734198,4,5,0xe5cda9,3,'open'],
    [473734199,4,5,0xaeaca4,2,'inset'],[473734200,4,5,0xf2bb91,3,'paired'],
    [1141066274,0,5,0xc9bfae,2,'open'],[149789484,0,5,0xbdb9af,3,'ribbon'],
    [1141066272,6,5,0xe5dec9,3,'ribbon'],[1141066272,8,5,0xe5dec9,2,'ribbon'],
  ])add(id,i,floors,i===8?0:16.157,c,westFlats(c,n,style));
  add(473734193,4,5,16.33,0xc2d5ce,rowOf(
    [.495,westFlats(0xd0e4df,2,'pharmacy')],[.505,westFlats(0xb8cdbc,2,'screen')]));

  // East side. Several long outlines span multiple materials and roof bays.
  add(166430670,6,7,22.4,0xcba479,apartments(0xcba479,4,0),true);
  add(166430670,0,7,0,0xcba479,apartments(0xd1bb9d,10,0),true);
  add(1491347986,2,7,22.792,0xe4ddca,rowOf(
    [.309,apartments(0xc9c8bd,6,3)],[.378,eastFlats(0xf7f2e5,6,'round')],
    [.313,eastFlats(0xece6d6,5,'tile')]),true);
  add(121590182,0,7,21.797,0xb99569,eastFlats(0xc4a06e,3,'cream'),true);
  add(107971560,8,0,0,0xeee9e2,ibisReturn,true);
  add(1491347984,12,8,24.507,0xd3cbbd,rowOf(
    [.351,eastFlats(0xe8ddc8,6,'cream')],[.253,eastFlats(0x9d6450,5,'brick')],
    [.396,eastFlats(0xc2cbca,7,'tile')]),true);
  add(1491347984,0,8,0,0xd3cbbd,eastFlats(0xe8ddc8,7,'cream'),true);
  add(1491347983,2,8,25.353,0xddd4c1,carandaCorner,true);
  add(1491347983,0,8,0,0xddd4c1,carandaCorner,true);

  // Largo 1.º de Dezembro and the two banks of the Este.
  add(108153357,6,2,0,0xede1ca,cheioCheio,true);
  add(108153357,8,2,0,0xede1ca,cheioCheio,true);
  const lodge=anonymous(578.2,726.6);
  if(lodge){
    lodge.height=6.835;lodge.roof=true;
    for(const i of [4,20])add(lodge,i,2,0,0xe6c6a9,riverside);
  }
  for(const i of [4,6])add(383765124,i,2,7.223,0xece7dd,riverside);
  add(504834907,12,9,0,0xccc1ae,eastFlats(0xcfc0ac,7,'tile'));
  add(504834907,0,9,0,0xccc1ae,eastFlats(0xd2c7af,5,'tile'));

  sections.forEach((list,k)=>{
    const lo=-120+k*80,hi=lo+80,[x,z]=xy(0,lo+40);
    sites.push({x,z,r:178,fn(b,world){
      for(const draw of list)draw(b,world);
      if(hi> -116&&lo<119)garden(b,world,lo,hi);
      if(hi>138&&lo<288)boulevard(b,world,lo,hi);
      if(hi>275)lowerWalks(b,world,lo,hi);
    }});
  });
}
