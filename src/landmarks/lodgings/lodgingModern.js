import {tint} from '../../render/geometry.js';
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {both,circle} from '../../scenery/architecture.js';
import {building,frontage,horizontal,roofServices} from '../../scenery/modernkit.js';
import {ink,gold,cream,pearl,glass,silver,iron,granite,boxTree,wallLamp,blade,
  canopy,plaque,lobbyGlass,pane,hotelSign,stars} from './lodgingDetails.js';

const PI=Math.PI,white=0xf5f4ee;
const steel=0x304355,sky=0x487390;

// The mapped entrance is on a low wing. The adjacent thirteen-storey glass
// slab occupies its own footprint, with an opening high in the long faces.
// https://www.exporlux.pt/project/89/braga-melia-hotel
// https://www.melia.com/en/hotels/portugal/braga/melia-braga
function glazedTower(b,w,f,tower){
  const {s}=f,Y=tower.ground,H=tower.height;
  const holes=[];
  const low=H-9.78,high=H-4.236;
  horizontal(b,tower.rings,Y+H,0x848786,S.stone,5);
  frontage(b,tower.rings,Y,(d,i,x,z,a)=>{
    const C=Math.cos(a),S0=Math.sin(a);
    const floor=u=>w.height(x+u*C,z+u*S0)-Y;
    const floorLow=Math.min(floor(d*.5),floor(-d*.5),floor(0))-1.317;
    const cut=i===0||i===2,end=i===1;
    const W=d*.5;
    let centre=0;
    if(cut){
      const offset=-(x-s.tx)*Math.sin(s.a)+(z-s.tz)*Math.cos(s.a);
      const dir=Math.sin(a-s.a);
      centre=(-4.561-offset)/dir;
      const P=(u,y)=>b.xyz(u,y,.035);
      const u=centre-4.52*dir,v=centre+4.52*dir;
      holes.push([P(u,low),P(v,low),P(v,high),P(u,high)]);
    }
    const edge=(u,y,v,t)=>{
      if(v-u<.031||t-y<.025)return;
      const N=Math.max(1,Math.round((v-u)/1.613)),rows=Math.max(1,Math.round((t-y)/2.971));
      const dw=(v-u)/N,dh=(t-y)/rows;
      b.panel((u+v)*.5,(t+y)*.5,0,v-u+.014,t-y,0x295160);
      for(let j=0;j<N;j++){
        const X=u+dw*(j+.5);
        for(let k=0;k<rows;k++){
          const V=y+dh*(k+.5);
          const col=tint(sky,.69+.371*V/H+((k*11+j+3*i)%9)*.018);
          b.panel(X,V,.024,dw-.035,dh-.044,col,S.mirrorGlass,1,1,j,Math.round((V-3.52)/3));
          b.panel(X,V-dh*.362,.044,dw-.036,dh*.222,tint(col,.733),S.glass);
          b.panel(X,V-dh*.237,.063,dw-.019,.028,steel);
        }
        if(!(j%4))b.box(u+dw*j,(y+t)*.5,.044,.059,t-y,.115,0x475862);
      }
    };
    b.panel(0,(floorLow+3.628)*.5,0,d+.013,3.628-floorLow,0x384554,S.stone,d*.257,1.378);
    if(i!==0){
      const n=Math.max(1,Math.round(d/2.881));
      for(let j=0;j<n;j++){
        const X=d*((j+.5)/n-.5),y=floor(X);
        pane(b,X,y+.079,.041,d/n-.176,3.446-y,ink);
        b.box(X-d/n*.5,(y+2.754)*.5,.129,.232,4.27-y,.468,pearl,S.stone);
      }
    }
    if(cut){
      edge(-W,3.579,W,low);
      edge(-W,low,centre-4.52,high);
      edge(centre+4.52,low,W,high);
      edge(-W,high,W,H);
      // A pale aluminium frame traces the aperture. Real empty space
      // between the inner faces lets the sky be seen through both sides.
      for(const sign of both){
        b.box(centre+sign*4.596,(low+high)*.5,.084,.173,high-low+.12,.242,pearl);
        b.box(centre,sign>0?high:low,.093,9.457,.183,.309,pearl);
      }
    }else{
      edge(-W,3.579,W,H);
      if(end)for(let k=0;k<4;k++){
        const x=W-1.153-k*.842;
        b.box(x,H*.5+1.655,.293,.177,H-3.634,.744,pearl);
      }
    }
    b.box(0,3.554,.144,d+.177,.223,.521,steel);
    b.box(0,H+.071,.091,d+.192,.223,.266,steel);
    b.panel(0,H+.134,.231,d,.056,0xffefd3,S.lamp);
    for(const sign of both)b.box(W*sign,H*.5+1.758,.05,.152,H-3.274,.137,silver);
    if(end||cut){
      const width=Math.min(24.77,d-1.906);
      const centre=cut?(i===0?-1:1)*d*.182:0;
      const size=end?1.298:1.602;
      const n=Math.round(width/2.6);
      for(let j=0;j<=n;j++)b.box(centre+width*(j/n-.5),H+size*.462,.023,.067,size+.05,.063,steel);
      b.box(centre,H+size*.417,.047,width,.093,.076,steel);
      words(b,centre,H+size*.669,.123,width,size*.883,'HOTEL  MELIÁ  BRAGA',0xfffaeb,1,1.995);
    }
  });
  if(holes.length===2){
    const [a,d]=holes;
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      b.face(a[i],d[i],d[j],a[j],i===2?0xb7bbb9:0xe9e5d9,S.stone,[0,0,6,0,6,2,0,2]);
    }
  }
  roofServices(b,tower.x,Y+H,tower.z,s.a+PI*.5,4);
}

export function melia(b,w,f,tower){
  if(tower)glazedTower(b,w,f,tower);
  const {h,s,y,floor}=f;
  building(b,w,h,h.ground,h.height,steel,{
    tex:0,trim:pearl,face:(d,i,x,z)=>{
      const front=(2*i+2)%h.rings[0].length===s.edge;
      const low=w.height(x,z)-h.ground;
      const n=Math.max(1,Math.round(d/1.707));
      const dw=d/n;
      for(let j=0;j<n;j++){
        const X=(j+.5)*dw-d*.5;
        if(!front)pane(b,X,low-.456,.03,dw-.056,4.16-low,steel);
        b.panel(X,(h.height+3.82)*.5,.063,dw-.059,h.height-3.923,
          j%5?0x3e6475:0x546975,S.glass);
        b.panel(X,h.height-.383,.087,dw,.561,0x354956,S.glass);
        if(!(j%3))b.box(X-dw*.5,h.height*.5,.111,.106,h.height,.246,0xafbbc2);
      }
      b.box(0,3.816,.138,d+.159,.126,.394,silver);
      if(i===6||i===7)for(let j=0;j<=n;j++){
        b.box(j*dw-d*.5,h.height*.5+1.957,.287,.098,h.height-3.775,.675,pearl);
      }
    }
  });
  b.in(s.tx,y,s.tz,s.a,()=>{
    b.box(-1.144,1.669,.123,13.119,4.026,.321,ink);
    for(const x of [-6.46,-4.329,-2.91,2.947,4.626])pane(b,x,-.18,.322,
      x===-6.46?2.36:x===-4.329?1.46:1.42,3.867,ink);
    lobbyGlass(b,0,0,.341,4.243,3.354,ink,silver);
    canopy(b,-.817,3.754,.342,11.38,4.463,steel,silver,.423);
    b.panel(-.817,3.789,4.821,9.96,.367,0x243b4b);
    words(b,-.817,3.783,4.838,7.287,.286,'MELIÁ   BRAGA  ·  HOTEL  &  SPA',pearl,1,3.14);
    for(const x of [-5.62,3.998]){
      const lo=floor(x,4.205);
      b.cyl(x,(3.716+lo)*.5,4.205,.091,.131,3.873-lo,pearl,9);
      b.cyl(x,lo+.133,4.205,.186,.206,.318,steel,9);
      boxTree(b,x,floor(x,.934),.934,steel);
    }
    b.box(-2.844,1.582,.383,.898,1.096,.198,steel);
    plaque(b,-2.844,1.736,.484,s,ink,silver);
    stars(b,-2.844,1.21,.496,s.stars,.061);
    b.box(.124,5.896,.591,4.091,1.318,.193,steel);
    words(b,.124,5.897,.704,3.507,.713,'MELIÁ',pearl,2,3.676);
  });
}

// Street-front concrete galleries facing the station. The recessed hotel
// names and parapet sign are meant to be legible from the opposite pavement.
export function stationHotel(b,f){
  const {s,H,left,right,floor}=f;
  const width=right-left,n=7,bottom=3.593,step=(H-bottom)/5;
  const col=0xd4cec0,navy=0x244864;
  b.box(0,H*.5-.427,.144,width,H+.854,.343,0x686863,S.stone);
  for(let i=0;i<n;i++){
    const u=left+width*(i+.5)/n,W=width/n-.218;
    const lo=floor(u);
    if(i!==3)pane(b,u,lo,.344,W,bottom-lo,navy);
    for(let k=0;k<5;k++){
      const y=bottom+step*k;
      b.panel(u,y+step*.5,.354,W-.23,step-.277,col);
      b.panel(u,y+step*.463,.369,W*.795,step*.823,0xd1dde0,S.window);
      b.box(u,y+.398,1.059,W,.757,.136,pearl);
      b.panel(u,y+.47,1.132,W-.234,.414,col);
      b.box(u,y+.965,1.059,W,.054,.06,iron);
      b.box(u,y+step-.194,.694,.421,.042,.118,0xf5ebd7,S.lamp);
    }
  }
  for(let i=0;i<=n;i++)b.box(left+i*width/n,H*.5-.391,.626,.194,H+.766,.966,pearl,S.stone);
  for(let i=0;i<=5;i++)b.box(0,bottom+step*i,.672,width+.332,.208,1.091,col,S.stone);
  lobbyGlass(b,0,0,.346,2.594,2.83,navy,silver);
  canopy(b,0,3.266,.326,6.661,1.72,navy,silver,.481);
  words(b,0,3.274,2.078,6.182,.341,'HOTEL DA ESTAÇÃO',cream,1,3.21);
  plaque(b,2.116,1.673,.471,s,navy);
  blade(b,-width*.402,5.332,.983,navy,'HOTEL',silver);
  for(const a of both)boxTree(b,a*2.744,floor(a*2.744,.831),.83,iron);
  for(let i=-3;i<=3;i++)b.box(i*2.5,H+.682,.869,.087,1.448,.092,iron);
  b.box(0,H+.631,.952,15.417,.109,.111,iron);
  words(b,0,H+1.031,1.071,15.814,1.114,'HOTEL  ESTAÇÃO',0xffedef,1,5);
}


// Use the property's own sign colour, window grid and approach rather
// than treating every chain as the same shop bay. Coordinates are local
// to the respective entrance, including the side facing the rail station.
// https://ippatrimonio.pt/pt-pt/referencias-ipp/hotel-basic-braga-axis
// https://all.accor.com/hotel/9042/index.en.shtml
export const brands={
  w104689099:{title:'B&B HOTEL',sub:'Braga Lamaçães',col:0x303236,accent:0xbacd23,body:0xf0f0ea,rows:4},
  w107971560:{title:'ibis',sub:'budget',col:0x2d80a7,accent:0x99cc18,body:0xeee9e2,rows:8},
  w167142469:{title:'ibis',sub:'Braga Centro',col:0xc6343c,accent:0xe65759,body:0xe5dcce},
  w159144310:{title:'FLAG',sub:'HOTEL BRAGA',col:0x802336,accent:0xb6bab3,body:0xd9c19e,rows:3},
  w570483104:{title:'BASIC',sub:'BRAGA  by AXIS',col:0x263e59,accent:0xdc7528,body:0xf1eddd},
  w146230020:{title:'THE LINCE',sub:'BRAGA',col:0x393e3d,accent:0xb48b61,body:0xdfdbca},
};

function brandMark(b,p,size){
  const r=size*.5;
  if(p.title==='B&B HOTEL'){
    circle(b,0,0,.066,r,p.col,21);
    circle(b,0,0,.079,r*.928,p.accent,21);
    circle(b,0,0,.088,r*.856,p.col,21);
    words(b,0,r*.107,.107,size*.697,size*.224,'B&B',white,1,.385);
    words(b,0,-r*.387,.107,size*.591,size*.12,'HOTEL',white,1,2.079);
  }else if(p.title==='ibis'){
    const corners=[[-r,-r*.828],[-r*.648,-r*.789],[-r*.157,-r*.73],[r*.786,-r*.847],[r*.898,-r*.77],
      [r*.739,r*.202],[r*.968,r*.821],[r*.841,r*.903],[-r*.061,r*.778],[-r*.829,r*.862],[-r*.907,r*.751],[-r*.805,r*.012]];
    b.poly(corners,.072,.149,p.col);
    words(b,0,r*.052,.166,size*.736,size*.347,'ibis',pearl,1,.306);
    if(p.sub==='budget')words(b,0,-r*.486,.166,size*.601,size*.124,'budget',pearl,1,.575);
  }else{
    b.box(0,0,0,size,size*.777,.191,p.col);
    b.panel(0,r*.652,.121,size*.949,.056,p.accent);
    words(b,0,r*.121,.126,size*.927,size*.201,p.title,white,1,.743);
    words(b,0,-r*.344,.126,size*.878,size*.098,p.sub,p.accent,1,1.355);
  }
}
export function brandedHotel(b,f,p){
  const {s,h,H,left,right,floor}=f;
  const budget=p.sub==='budget',basic=p.title==='BASIC',flag=p.title==='FLAG';
  const ibis=p.title==='ibis',lince=p.title==='THE LINCE';
  const W=right-left,x=(right+left)*.5;
  const {body,col,accent}=p;
  const base=3.665,n=Math.max(3,Math.round(W/(lince?3.161:2.79)));
  const step=W/n,rows=h.floors-1,interval=(H-base)/rows;
  // A separate bank occupies the end bay of the Carmo frontage.
  const bank=s.id==='w167142469'?8.932:0;
  b.box(x,(H+base)*.5,.13,W,H-base,.374,body,flag?S.ceramic:S.limestone,flag?2.387:3.913);
  b.box(x+bank*.5,base*.5-1.044,.214,W-bank,base+2.088,.291,0x554f47,S.granite);
  for(let i=0;i<n;i++){
    const u=left+step*(i+.5),lo=floor(u);
    if(u>left+bank&&Math.abs(u)>2.238&&base-lo>1.196)pane(b,u,lo-.074,.395,step-.23,base-.193-lo,ink);
    for(let k=0;k<rows;k++){
      const y=base+(k+.5)*interval;
      const W=step*(ibis?.561:flag?.603:.757),ht=interval*(lince?.727:.601);
      if(!ibis&&!flag)b.panel(u,y,.331,step-.006,ht+.366,0x6b6660,S.stone);
      b.panel(u,y,.353,W+.211,ht+.177,flag?pearl:ink);
      b.panel(u,y,.376,W,ht,(k*n+i)%8===0?0xb6bbc7:0xf5eddf,S.window);
      b.panel(u+W*.127,y,.386,.044,ht,steel);
      b.box(u,y-ht*.5-.104,.412,W+.303,.116,.266,flag?silver:body);
      if(budget||lince){
        b.box(u-W*.513,y,.448,.138,ht+.312,.31,col);
        b.panel(u+W*.319,y+ht*.123,.413,W*.301,ht*.689,0x95afb6,S.glass);
      }
    }
    const strong=basic||flag&&!(i%3);
    if(strong)b.box(u-step*.5,(H+base)*.5,.41,.243,H-base,.508,pearl,S.stone);
  }
  for(const y of [base,H-.121])b.box(x,y,.398,W+.123,.242,.356,silver);
  b.box(x,H+.018,.367,W+.086,.102,.41,tint(body,.808));
  b.box(0,1.449,.324,4.814,4.062,.236,ink);
  for(const a of both){
    pane(b,a*1.911,.043,.464,.932,2.796,steel);
    b.box(a*2.503,1.612,.421,.267,3.825,.382,silver);
    const u=a*3.068;
    if(u<right-.487&&u>left+.487)boxTree(b,u,floor(u,.798),.798,ink,flag);
    wallLamp(b,a*2.521,2.022,.606);
  }
  lobbyGlass(b,0,0,.477,2.562,2.694,steel,silver);
  const canopyWidth=Math.min(W-.159,7.011);
  canopy(b,0,3.112,.374,canopyWidth,1.948,col,accent,.657);
  words(b,0,3.147,2.355,canopyWidth-.662,.329,basic?'BASIC  BRAGA  by  AXIS':s.name,white,1,2.148);
  plaque(b,1.892,1.607,.567,budget?{...s,stars:'2'}:s,col,accent);
  const high=Math.min(3.684,W*.194);
  const X=(flag||budget||basic)?left+high*.601:right-high*.631;
  b.in(X,H-high*.698,.731,0,()=>{
    b.box(0,0,-.209,high*.691,high*.574,.379,0x586365);
    brandMark(b,p,high);
  });
  const signX=basic?2.953:-2.898;
  const top=5.03;
  for(const side of both){
    b.box(signX,top+side*.424,.984,.067,.088,1.236,silver);
    b.in(signX+side*.086,top,1.667,-side*PI*.5,()=>brandMark(b,p,1.431));
  }
  if(lince||!ibis&&!flag&&!basic){
    b.box(x,base+.231,.345,W,.112,.281,accent);
    for(let i=0;i<5;i++){
      const u=left+.711+.364*i;
      b.box(u,(H+base)*.5,.709,.126,H-base,.586,accent);
    }
  }
}

export function motel(b,f){
  const {s,left,right,H,floor}=f;
  const dark=0x473b3a,brick=0x9d483f;
  // Garage rhythm follows the falling street. Each plotted bay takes its
  // own ground height. Leave the centre available for a walk-up reception.
  for(const side of both){
    const W=(side<0?-left:right)-4.293;
    const n=Math.max(1,Math.floor(W/3.595));
    for(let i=0;i<n;i++){
      const X=side*(4.293+(i+.5)*W/n),Y=floor(X),D=W/n;
      b.box(X,Y+1.282,.103,D+.013,3.876,.362,0xe6d6c1,S.stucco);
      b.box(X,Y+1.016,.303,D-.249,2.664,.17,dark);
      b.panel(X,Y+1.136,.406,D-.529,2.247,0xb19c91,S.blind);
      for(let j=0;j<10;j++)b.panel(X,Y+.196+j*.215,.418,D-.511,.023,0x54443b);
      b.box(X,Y+2.781,.471,D+.031,.199,.617,brick);
      b.box(X,Y+2.637,.468,D-.686,.046,.054,cream,S.lamp);
      b.box(X,Y+2.996,.233,D,.274,.486,0x60534d);
      words(b,X,Y+2.481,.421,.408,.167,String(side<0?n-i:Math.floor((-left-4.293)/3.595)+i+1).padStart(2,'0'),gold,1);
    }
  }
  b.box(0,H*.5-.458,.176,8.678,H+1.479,.493,dark,S.stone);
  for(const sign of both){
    pane(b,sign*2.736,.116,.45,2.648,2.512,ink);
    boxTree(b,sign*1.799,floor(sign*1.799,.936),.936,dark);
    wallLamp(b,sign*3.78,1.912,.529,dark);
  }
  lobbyGlass(b,0,0,.496,2.113,2.483,dark);
  canopy(b,0,2.987,.516,7.874,2.331,brick,gold,.829);
  words(b,0,3.032,2.884,6.939,.439,'MOTEL   HORLY',cream,2,2.494);
  plaque(b,-2.61,1.628,.588,s,dark,gold);
  blade(b,4.028,3.174,.36,brick,'M');
  hotelSign(b,0,4.298,.408,5.234,.836,'RECEÇÃO',dark,gold,1);
}
