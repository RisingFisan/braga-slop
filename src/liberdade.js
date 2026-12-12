import {leafyCrown} from './foliage.js';
// Avenida da Liberdade, from Avenida Central to the João XXI junction.
// Public architectural references, consulted for form and proportion only:
// https://imovel.patrimoniocultural.gov.pt/detalhes.php?code=71275
// https://dstsa.pt/portfolio/liberdade-street-fashion/
// https://www.gruporegojo.pt/images/images/liberdade-street-fashion-1.jpg
// https://www.cari.pt/projects/display?id=453
// https://www.cm-braga.pt/archive/doc/GUIA_VERDE_DE_BRAGA.pdf
// Tree lines and roof breaks from the DGT 2025 survey, see INFILL.md.
// Elevations, ornamental profiles and divisions within long blocks are estimates.
import {S} from './surfaces.js';
import {tint} from './geometry.js';
import {words} from './lettering.js';
import {both,orb,circle,windowArch} from './architecture.js';
import {bed} from './squares.js';
import {TAU,mix,choose,rng,hash} from './math.js';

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
      if(!mode&&d>4.5&&r()<.262){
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

// The former theatre-adjacent shop has an unusually large triangular glazed
// transom, with the arch of its door cutting into the wrought-iron grid.
function gabledShop(b,f){
  const {W,H,B}=f;
  const wall=0xf5dfaa,cream=0xffecc8,deep=0xc6aa7c;
  const eave=H-.51,peak=H+3.082,centre=3.55;
  shell(b,W,H,B-.126,wall);
  glassFront(b,f,B,0x423e37);
  // High dark roof behind the retained yellow street front.
  b.box(0,H+1.153,-3.39,W-.183,2.369,5.654,0x383e45);
  for(let i=1;i<6;i++)b.panel(0,H+i*.375,-.543,W-.213,.048,0x5f6062);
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
  for(const [r,h,t,z,c] of [[2.048,1.66,.196,.938,deep],[2.25,1.86,.511,.889,wall],[2.75,2.37,.13,.966,cream]]){
    b.arc(0,spring,z,r,t,.281,c,19,h);
  }
  b.poly([[-2.15,B+.043],[-2.925,B+.043],[-2.926,B+2.316],[-1.475,B+2.316]],.784,.133,wall);
  b.poly([[2.15,B+.043],[2.925,B+.043],[2.926,B+2.316],[1.475,B+2.316]],.784,.133,wall);
  b.arc(0,B+2.215,.946,2.987,.162,.489,cream,18,.799);
  for(let i=-4;i<=4;i++)b.box(i*.601,B+2.156+.73*Math.sqrt(1-(i/5)**2),1.002,.163,.269,.462,wall);
  b.box(0,B+.051,.806,6.51,.18,.683,cream);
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
  const {W,H,B}=f,cream=0xfff0d7;
  shell(b,W,H,B-.097,0xdcae7c);
  glassFront(b,f,B,0x554539);
  for(let j=0;j<3;j++){
    const y=B+(H-B)*j/3;
    band(b,W,y,cream,.128,.632);
    for(let i=-1;i<=1;i++){
      const x=i*2.179;
      if(j===0&&i===0)continue;
      if(!j)framedArch(b,x,y+.51,.467,1.542,2.647,cream,S.sash);
      else window(b,x,y+1.534,.438,1.061,2.058,cream);
    }
  }
  // Polygonal oriel with a little slate cap.
  b.box(0,B+1.659,.922,2.084,2.91,1.011,cream);
  for(let j=-1;j<=1;j++){
    b.in(j*.825,B+.586,1.461,-j*.568,()=>{
      b.box(0,.943,-.263,.826,2.113,.54,cream);
      b.panel(0,1.107,.023,.643,1.624,0xf5f2ea,S.sash);
      b.panel(0,.053,.026,.566,.267,0xbe906a);
    });
  }
  b.box(0,B+.193,1.022,2.517,.268,1.306,cream);
  b.poly([[-1.235,B+3.071],[0,B+3.957],[1.235,B+3.071]],1.061,1.393,0x46484d);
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

function eastParade(b,f){
  const {W,H,B}=f;
  const house=f.h.id===1573164074;
  const part=house?[.33,.327,.343]:[.246,.44,.314];
  const colors=house?[0xffe6cc,0xe9d9b8,0xead7b4]:[0xe9f0e8,0xe6dabc,0xf4ddae];
  glassFront(b,f,B,0x4a4941);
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
      }else{
        period(b,L,B,end,4,n,trim,j===0?2:0);
        if(!house&&j===2){
          for(let k=0;k<3;k++){
            const Y=B+(end-B-.49)*(k+.5)/4;
            b.box(0,Y,.843,3.241,2.55,.877,ivory,S.stone);
            b.panel(0,Y,1.301,2.856,2.06,0x99a6a2,S.glass);
            for(let x of [-.741,.741])b.panel(x,Y,1.328,.088,2.063,pale);
          }
        }
      }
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
  words(b,X-3.236,H+1.428,.539,14.163,1.991,'Mercure',brand,2);
  words(b,X+7.976,H+1.276,.539,7.273,1.236,'HOTEL',brand,1);
}

// Local u crosses the avenue to the east. Distance t runs downhill from
// the theatre towards João XXI. Projection is shared with the roof survey.
const cs=.913721,sn=.406361,axis=-Math.atan2(sn,cs);
const xy=(u,t)=>[229.74+cs*u+sn*t,cs*t-sn*u];
const at=(x,z)=>[cs*(x-229.74)-sn*z,sn*(x-229.74)+cs*z];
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
  if(w.paving.typeAt(...xy(u,t))!==6)return;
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
function stoneSeat(b){
  b.box(0,.381,0,.515,.152,2.388,0xb7ad9e,S.granite);
  b.box(0,.457,0,.539,.054,2.4,0xd5ccbd,S.stone);
  for(let s of both)b.box(0,.216,s*.909,.463,.481,.243,0xa99f8e,S.granite);
}
function lantern(b){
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
  b.cyl(0,h*.379,0,.112*size,.183*size,h*.822,bark,7);
  b.cyl(0,.032,0,.532,.552,.047,0x72695b,9);
  const canopy=pruned?size*.72:size;
  for(let i=0;i<5;i++){
    const a=TAU*(i+r()*.314)/5,x=Math.cos(a)*canopy,z=Math.sin(a)*canopy;
    const pos=[x*.671,h*(.837+r()*.177),z*.671];
    const end=[x*1.382,h*1.127,z*1.382];
    b.beam([0,h*(.557+r()*.137),0],pos,.146*size,.143*size,bark);
    b.beam(pos,end,.096,.112,bark);
    b.beam(pos,[pos[0]-.42*z,h*1.316,pos[2]+.42*x],.083,.076,0x655442);
    const color=tint([0x62823f,0x6a873e,0x4c773d,0x759442,0x567838][i],.948+r()*.098);
    leafyCrown(b,x*1.254,h*1.249+r()*.681,z*1.254,1.151*canopy,1.202*canopy,1.135*canopy,color,seed+i);
  }
  leafyCrown(b,.167,h*1.467,-.173,1.647*canopy,1.381*canopy,1.721*canopy,0x719044,seed+7);
}
function coping(b,w,a){
  const p=a.rings[0],r=rng(hash(a.x*47,a.z*31));
  const color=[0xe7353a,0xffc33a,0x983969,0xe7672e,0xe3d3de][Math.floor(r()*5)];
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
    const n=Math.floor(L/.328);
    for(let k=0;k<n;k++){
      const t=(k+r()*.572)/n;
      const X=mix(a.x,mix(x,u,t),.706),Z=mix(a.z,mix(z,v,t),.706);
      const y=w.height(X,Z)+.409+r()*.12;
      // Small drifts of warmer blooms towards the centre of each bed.
      const c=r()>.873?0xffeadb:tint(color,.927+r()*.187);
      b.tri([X-.138,y-.054,Z-.031],[X,y-.541,Z+.038],[X+.147,y-.138,Z],0x52682e);
      b.tri([X-.153,y-.069,Z],[X,y+.057,Z+.173],[X+.155,y-.031,Z],c);
      b.tri([X+.121,y-.116,Z],[X,y+.076,Z-.117],[X-.178,y-.039,Z],c);
      b.tri([X-.118,y+.034,Z-.038],[X+.023,y-.181,Z+.042],[X+.144,y+.053,Z+.034],tint(c,.87));
    }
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
    bed(b,points,(a.x*386)|0,choose(rng(a.z*5371),[0xf5b835,0xc52777,0xea3c30,0xff7499,0x9a71d8]),.492,.217);
    for(let i=k;i<b.p.length;i+=3)b.p[i+1]+=w.height(b.p[i],b.p[i+2]);
    coping(b,w,a);
  }
  const put=(u,t,fn,...args)=>{
    if(!within(t))return;
    const [x,z]=xy(u,t);
    if(w.blocked(x,z,.49)||w.hydro.at(x,z)||w.infra.openCut(x,z))return;
    if(w.stores?.query(x,z,3.54).some(q=>Math.hypot(q.x-x,q.z-z)<3.54))return;
    b.in(x,w.floor(x,z,null),z,axis,()=>fn(b,...args));
  };
  for(let t=-113.91;t<116;t+=3.2)if(within(t)){
    meander(b,w,-10.97,t);
    meander(b,w,9.33,t);
  }
  // Opposite rows have different gaps by the crossing, theatre and post office.
  for(let [u,row] of [[-8.551,[-92.9,-80.5,-68.3,-59.2,-44.3,-31.6,-17.8,1.8,62.2,77.4,103.1]],
                        [7.03,[-96.4,-84.2,-64.7,-44.3,-22,5.3,25.9,45.3,62.2,81.1,96.8,113.1]]]){
    for(let t of row)put(u,t,linden,hash(t*83,u*23),t>60?1.061:t< -52?.904:.801);
  }
  for(const t of [-111.8,-89.7,-68.1,-40.8,-17.4,6.1,31.7,53.1,75.2,98.2]){
    put(-8.204,t,lantern);put(6.11,t-3.52,lantern);
  }
  for(const [u,t] of [[-2.153,-76.3],[.386,-57.7],[-2.726,-33.5],[.169,-18.5],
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
      if(w.paving.typeAt(x,z)!==3)continue;
      if(both.some(s=>w.paving.typeAt(x+s*.487,z-s*.21)!==3))continue;
      b.in(x,w.floor(x,z,null),z,axis,()=>linden(b,hash(x,z),1.216));
      break;
    }
  }
}

// Keep the same activation granularity as the other central street scenes.
// Each address specifies a building and the coordinate index of the end
// of the chosen façade in the outer ring.
export function setupLiberdade(w,sites){
  const sections=Array.from({length:8},()=>[]);
  const anonymous=(x,z)=>w.buildings.query(x,z,1).find(h=>
    !h.id&&Math.abs(h.x-x)<.13&&Math.abs(h.z-z)<.13);
  function add(id,i,floors,target,color,draw,flat=false){
    const h=typeof id==='number'?w.byId.get(id):id;
    if(!h||h.special||h.parts||i>=h.rings[0].length)return;
    const f=edgeOf(w,h,i);
    const [,t]=at(f.cx,f.cz);
    const section=sections[Math.floor((t+120)/80)];
    if(!section||f.W<2.78)return;
    if(target)h.height=Math.max(h.height,target+f.y-h.ground);
    if(floors)h.floors=floors;
    if(flat)h.roof=false;
    h.style={color,tex:S.stucco,trim:stone,green:iron,shop:-1,balconies:false,
      gallery:undefined,modern:false,shutter:false,awning:0};
    section.push((b,world)=>{
      if(h.store||h.special||h.parts)return;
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
  const post=anonymous(246.5,78.15);
  add(post,6,4,12.9,0xdbcdb7,postal,true);
  add(post,8,4,0,0xdbcdb7,postal,true);
  add(post,4,4,0,0xdbcdb7,returnWing,true);
  add(132927165,2,4,14.6,0x514f4c,fashion,true);
  add(132927165,0,4,0,0x514f4c,returnWing,true);

  // East side of the pedestrian promenade.
  house(1573164073,4,2,3,13.5,0xf3e7d0,1);
  house(1573164058,0,3,3,13.6,0xffe5b7,2);
  add(1573164074,0,5,16.5,0xf4e4cd,eastParade);
  add(149652756,0,5,17.45,0xf0dec5,eastParade);
  house(150359357,0,5,3,14.3,0xf8e8cc,1);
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
  block(365405511,0,9,7,22.9,0xdfd7bd,0);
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
  block(anonymous(369.05,355.85),6,15,4,13.15,0xecdcbf,2);
  block(anonymous(388.85,401.65),6,15,4,13.15,0xe5dac9,2);
  block(149903994,0,8,4,13.1,0xe9dbbc,2);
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

  sections.forEach((list,k)=>{
    const lo=-120+k*80,hi=lo+80,[x,z]=xy(0,lo+40);
    sites.push({x,z,r:178,fn(b,world){
      for(const draw of list)draw(b,world);
      if(hi> -116&&lo<119)garden(b,world,lo,hi);
      if(hi>138&&lo<288)boulevard(b,world,lo,hi);
    }});
  });
}
