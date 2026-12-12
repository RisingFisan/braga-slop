import {S} from './surfaces.js';
import {tint} from './geometry.js';
import {words} from './lettering.js';
import {flag} from './houses.js';
import {building} from './modernkit.js';
import {both,opening,archRim,herald,hipRoof,pediment,pillar,circle} from './architecture.js';
import {ink,gold,cream,pearl,iron,granite,boxTree,wallLamp,blade,canopy,
  plaque,lobbyGlass,pane,hotelSign,grille,sash} from './lodgingDetails.js';

const red=0x9b283d,jade=0x254942,slate=0x534e49,ash=0xbeb39f;

function frontWall(b,x,width,H,col,tex=S.stucco){
  b.box(x,H*.5-.714,.149,width,H+1.428,.391,col,tex,3.636);
  b.box(x,.02,.317,width,1.202,.136,granite,S.ashlar);
  b.box(x,H-.224,.377,width+.173,.291,.344,ash,S.granite);
  b.box(x,H-.044,.422,width+.35,.128,.449,0x806956);
  for(const a of both)b.box(x+a*(width*.5-.218),H*.5-.533,.344,.387,H+.976,.216,granite,S.ashlar);
}
function vestibule(b,x,width,H,stone,col,glass=false){
  const r=width*.5,spring=H-r;
  opening(b,x,.012,.392,width,H,ink);
  for(const a of both){
    pillar(b,x+a*(r+.202),-.303,.483,.366,spring+.324,stone);
    if(!glass){
      const u=x+a*(r*.501);
      b.panel(u,spring*.5,.434,r-.017,spring+.107,col);
      for(const h of [.283,.753]){
        const v=h*spring;
        b.panel(u,v,.456,r*.798,spring*.379,tint(col,.651));
        b.panel(u,v,.473,r*.701,spring*.33,tint(col,1.123));
      }
      b.ell(x+a*.143,1.108,.507,.035,.092,.03,gold,7,5);
    }
  }
  if(glass)lobbyGlass(b,x,0,.479,width-.11,spring-.012,col,gold);
  archRim(b,x,spring,.465,r,.326,.244,stone,13);
  for(let i=1;i<8;i++){
    const a=i*Math.PI/8;
    b.beam([x,spring,.465],[x+r*Math.cos(a),spring+r*Math.sin(a),.465],.037,.044,tint(stone,.703));
  }
  b.box(x,spring,.489,width+.065,.099,.156,stone);
  b.box(x,H+.144,.531,.281,.447,.232,tint(stone,1.058));
  b.box(x,-.099,.421,width+.313,.234,.732,stone,S.granite);
}

// The two wings of the former Hospital de São Marcos flank the independently
// modelled church. The entrance belongs to the shorter eastern frontage.
// https://www.vilagale.com/en/hotels-portugal/hotels-porto-and-north/vila-gale-collection-braga/
export function vilaGale(b,f){
  const {s,H,left,right,floor}=f;
  const stone=0xb6a897;
  const wing=(x,width,entrance)=>b.in(x,0,entrance?0:.767,entrance?0:.0048,()=>{
    frontWall(b,0,width,H,0xfff4df);
    const step=3.992;
    for(const y of [3.592,3.77,H-.481]){
      b.box(0,y,.392,width+.036,.123,.234,stone,S.granite);
    }
    for(let i=-1;i<=1;i++){
      const u=i*step;
      if(!entrance||i){
        sash(b,u,1.845,.386,1.195,1.913,stone,jade,i===-1);
        for(let j=-2;j<=2;j++)b.panel(u+j*.199,1.84,.479,.03,1.892,iron);
      }
      sash(b,u,5.773,.383,1.487,2.617,stone,jade,i===1);
      grille(b,u,4.339,.478,2.069,.473);
      b.box(u,7.383,.492,2.142,.133,.314,stone);
    }
    for(const sign of both){
      const u=sign*(width*.5-.332);
      pillar(b,u,-.437,.462,.442,H+.378,stone);
      if(entrance)wallLamp(b,sign*1.904,2.371,.551);
    }
  });
  const centre=(left+right)*.5;
  wing(centre,right-left,true);
  wing(-30.976,15.032,false);
  // Match the three pediments on the neighbouring church model while
  // keeping the threshold centred on the surveyed approach.
  b.box(-.347,1.578,.386,4.329,3.974,.102,0xfff4df,S.stucco);
  vestibule(b,0,2.002,3.131,stone,jade,true);
  const title='VILA GALÉ';
  for(const sign of both){
    const u=sign<0?left+1.218:right-1.202;
    b.box(u,4.988,.729,.953,4.645,.133,red);
    for(const y of [2.695,7.279]){
      b.box(u,y,.744,1.063,.052,.086,gold);
      b.box(u,y,.569,.062,.047,.36,iron);
    }
    const label=sign<0?'HOTEL':title;
    for(const [i,c] of [...label].entries()){
      words(b,u,6.498-(i/(label.length-1))*3.24,.816,.748,.336,c,cream,2);
    }
    boxTree(b,sign*2.176,floor(sign*2.176,.981),.981,0x8c7c69,true);
  }
  hotelSign(b,0,3.681,.64,4.998,.511,'VILA GALÉ   COLLECTION',red,gold,2);
  plaque(b,1.615,1.553,.574,s,red);
  herald(b,centre,H+.416,.334,.634);
}

function pennant(b,x,y,z,c){
  const high=y+1.591,D=z+1.759;
  b.beam([x,y,z],[x,high,D],.046,.044,iron);
  b.ell(x,high,D,.061,.061,.061,gold,6,4);
  const at=(t,v)=>[x+Math.sin(7.044*t)*.102+v*.023,high-.067-t*1.312-v*.084,D+t*.086+v*.899];
  for(let i=0;i<8;i++)b.face(at(i/8,0),at(i/8,1),at((i+1)/8,1),at((i+1)/8,0),tint(c,i%5===3?.89:1));
}

export function bracara(b,f){
  const {s,left,right,H,floor}=f;
  const W=right-left,x=(right+left)*.5;
  frontWall(b,x,W,H,0xcac0ad,S.ashlar);
  for(let i=0;i<5;i++){
    const u=left+W*(i+.5)/5,h=1.893;
    for(let j=0;j<3;j++){
      const y=4.966+j*2.873;
      sash(b,u,y,.349,1.238,h,0xddcfba,jade,(i+j*5)%4===1);
      if(j===0)grille(b,u,y-h*.5-.091,.46,2.158,.684);
    }
    if(i===2||i===3)continue;
    const lo=floor(u);
    pane(b,u,lo+.113,.421,1.728,2.411-lo,jade);
    b.box(u,2.59,.444,2.018,.174,.259,ash);
    for(const a of both)b.box(u+a*.974,1.243,.444,.193,2.631,.229,ash,S.granite);
  }
  for(const y of [3.571,6.478,9.338,H-.411]){
    b.box(x,y,.442,W+.168,.151,.277,0xe0d4bf,S.granite);
  }
  b.box(.197,1.561,.374,4.41,3.862,.147,0x796f63,S.granite);
  lobbyGlass(b,0,0,.471,2.328,2.564,jade,gold);
  hotelSign(b,x,3.001,.575,W-.964,.865,'HOTEL   BRACARA   AUGUSTA',jade,gold,2);
  canopy(b,0,2.608,.55,4.683,1.634,jade,gold,.143);
  plaque(b,1.7,1.62,.503,s,jade);
  for(const a of both){
    wallLamp(b,a*1.866,2.242,.527,iron);
    const X=a*2.391;
    boxTree(b,X,floor(X,.979),.979,jade,true);
    pennant(b,a*2.617,4.03,1.131,a===1?0x425080:0x9a8b61);
  }
  flag(b,0,4.055,1.161,1.221);
  blade(b,left+.538,4.879,.469,jade,'HOTEL');
}

// White street house with a carriage arch, granite balcony surrounds and
// black metal rails. The more recent rear wings have their own OSM outlines.
// https://www.melia.com/en/hotels/portugal/braga/innside-braga-centro
export function innside(b,w,f){
  const {s,h,y,H,left,right,floor}=f;
  const stone=0xc4b49f,wall=0xfffdf5,bronze=0xad7649;
  building(b,w,h,y,H,wall,{trim:stone,face:(d,i)=>{
    if((i*2+2)%h.rings[0].length===s.edge)return;
    const n=Math.round(d/3.092);
    for(let k=0;k<n;k++){
      const u=d*((k+.5)/n-.5);
      for(const v of [2.633,6.407])sash(b,u,v,.017,1.31,1.844,stone,ink);
    }
  }});
  b.in(s.tx,y,s.tz,s.a,()=>{
    const W=right-left,x=(right+left)*.5;
    frontWall(b,x,W,H,wall);
    hipRoof(b,x,H+.081,-9.769,W+.423,20.301,2.673,0xc36142);
    b.box(x,4.114,.397,W+.08,.223,.27,stone,S.granite);
    for(const u of [-15.011,-11.434,-7.552,-3.777,0,3.777,7.552]){
      if(u>-11.5&&Math.abs(u)>.3){
        sash(b,u,2.169,.349,1.432,2.322,stone,ink,true);
        b.box(u,3.562,.493,2.043,.18,.213,stone);
      }
      sash(b,u,6.066,.357,1.524,2.558,stone,ink);
      grille(b,u,4.691,.436,2.267,.571);
      b.box(u,7.758,.494,2.128,.128,.282,tint(stone,.9));
      if(Math.abs(u)<4.056)pediment(b,u,7.852,.539,1.94,.388,.133,stone);
    }
    vestibule(b,-14.989,3.261,3.644,stone,ink,false);
    b.box(0,1.665,.399,4.735,4.288,.191,ink);
    lobbyGlass(b,0,0,.521,3.334,2.612,ink,bronze);
    b.box(0,3.342,.504,4.713,.928,.158,0x1d1b18);
    words(b,0,3.476,.61,4.118,.446,'INNSiDE',0xe8c08f,1,1.128);
    words(b,0,3.044,.61,2.616,.159,'by MELIÁ',pearl,1,3.16);
    for(const a of both){
      const X=2.579*a;
      boxTree(b,X,floor(X,1.036),1.036,ink);
      wallLamp(b,X,2.633,.484,ink);
    }
    plaque(b,2.094,1.634,.629,s,ink,bronze);
    blade(b,8.981,4.74,.412,ink,'H',bronze);
  });
}

export function gardenVilla(b,f){
  const {s,left,right,H,floor}=f;
  const W=right-left,X=(right+left)*.5;
  frontWall(b,X,W,H,0xf5ebd4);
  const stone=0xad9d86,green=0x284138;
  for(let k=0;k<8;k++){
    const u=left+W*(k+.5)/8;
    const lo=floor(u);
    if(Math.abs(u)>2.372)sash(b,u,Math.max(1.7,lo+1.044),.358,1.244,1.823,stone,green,true);
    sash(b,u,H-2.153,.36,1.298,1.922,stone,green);
    grille(b,u,H-3.237,.483,1.997,.39,iron);
  }
  vestibule(b,0,2.292,3.311,stone,green,true);
  hotelSign(b,0,3.776,.609,6.198,.61,'VILLA  GARDEN  BRAGA',green);
  canopy(b,0,2.624,.481,4.481,2.112,green,gold);
  pediment(b,0,H-.091,.258,6.003,1.612,.522,stone,true);
  for(const a of both){
    const x=2.625*a;
    boxTree(b,x,floor(x,.812),.812,0x775944,true);
    wallLamp(b,1.944*a,2.261,.692,iron);
  }
  plaque(b,-1.991,1.533,.423,s,green);
}

export function moonSun(b,f){
  const {s,H,left,right,floor}=f;
  const X=(right+left)*.5,W=right-left,tone=0x2d3f4b;
  frontWall(b,X,W,H,0xf6f1e7);
  for(let j=0;j<3;j++){
    const u=-2.565+j*2.565;
    for(let y=5.238;y<H-.743;y+=3.041){
      sash(b,u,y,.369,1.267,1.941,ash,iron);
      grille(b,u,y-1.045,.486,1.928,.423);
    }
    if(j!==1)pane(b,u,0,.422,2.077,2.604,tone);
  }
  lobbyGlass(b,0,0,.426,2.251,2.633,tone,gold);
  hotelSign(b,0,3.236,.539,W-.462,.943,'HOTEL  MOON & SUN',tone,gold,2);
  canopy(b,0,2.711,.373,4.117,1.253,tone,gold,.109);
  plaque(b,1.596,1.742,.543,s,tone);
  blade(b,-3.766,4.64,.466,tone);
  circle(b,0,3.99,.471,.334,gold,18);
  circle(b,.102,4.103,.484,.291,tone,18);
  for(const a of both)boxTree(b,a*2.434,floor(a*2.434,.931),.931,slate,true);
}
