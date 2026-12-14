// Architectural references for the western end:
// https://imovel.patrimoniocultural.gov.pt/detalhes.php?code=4324474
// https://urbanismobraga.pt/noticias/inaugurada-a-maior-residencia-de-estudantes-do-pais/
// https://www.cm-braga.pt/pt/0201/home/noticias/item/item-1-23190
// https://www.municipiosefreguesias.pt/ponto-de-interesse/18810/capela-de-sao-vitor-o-velho
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {building} from '../../scenery/modernkit.js';
import {cross,circle,hipRoof} from '../../scenery/architecture.js';
import {both,glassDoor,plate,sash,shell,ivory,stone,slate,black} from './santacruzkit.js';

const pink=0xd8907d,cream=0xe6e1d3,marble=0xc9c5b7,iron=0x272d32,
  windowBlue=0x395064,redTile=0xb4553b,churchStone=0xa79e8d;
export const factoryWall=pink;

function fanlight(b,x,y,z,w,h,col,n=10){
  const pt=i=>[x+Math.cos(i*Math.PI/n)*w,y+Math.sin(i*Math.PI/n)*h,z];
  for(let i=0;i<n;i++)b.tri([x,y,z],pt(i),pt(i+1),col);
}

// Slightly segmental heads above the factory windows. The lower openings
// have a finer iron grille, while the upper panes are divided four across.
function factoryWindow(b,x,sill,width,height,upper,level){
  const cap=upper?.433:.189,body=height-cap;
  b.panel(x,sill+body/2,.045,width,body,iron);
  b.panel(x,sill+body/2,.062,width-.078,body-.041,upper?windowBlue:0x32424a,S.glass);
  if(level>1)return;
  fanlight(b,x,sill+body,.05,width/2,cap,iron);
  fanlight(b,x,sill+body,.07,width/2-.044,cap-.043,upper?0x435972:0x323d44);
  b.panel(x,sill-.032,.093,width+.318,.123,cream);
  const cols=upper?4:level?4:8,rows=upper?2:level?3:6;
  for(let j=1;j<cols;j++){
    const u=j/cols-.5,H=body+cap*Math.sqrt(Math.max(0,1-4*u*u));
    b.panel(x+u*width,sill+H/2,.087,.036,H,iron);
  }
  for(let j=1;j<=rows;j++)b.panel(x,sill+j*body/rows,.09,width,.035,iron);
  if(!level){
    b.box(x,sill-.034,.113,width+.29,.111,.21,marble);
    for(const k of both)b.panel(x+k*width*.295,sill-.129,.065,.137,.118,marble);
  }
}
function cornices(b,W,base,top,level,door){
  b.panel(0,.15,.018,W,2.673,marble,S.ashlar,W/2.39,1.732);
  b.box(0,1.496,.023,W+.031,.098,.103,marble);
  b.box(0,4.637,.051,W+.018,.196,.127,cream);
  // The roof cornice terminates against the raised entrance, leaving a
  // clear centre for the older factory name and the 1894 date stone.
  const ledge=(x,L)=>{
    b.box(x,top-.383,.104,L+.07,.175,.273,cream);
    b.box(x,top-.194,.196,L+.21,.196,.408,cream);
    b.box(x,top-.045,.235,L+.233,.14,.483,redTile);
  };
  if(door)for(const side of both)ledge(side*(W+8.134)*.25,(W-8.134)*.5);
  else ledge(0,W);
  if(!level&&base<-.118)b.panel(0,base-.55,.011,W,1.4,marble,S.ashlar,W/2,.98);
}
function rowOfWindows(b,x,w,y,level){
  const step=w/2;
  for(const s of both){
    const u=x+s*step*.5;
    factoryWindow(b,u,1.563,step*.571,2.206,false,level);
    factoryWindow(b,u,5.668,step*.6,2.017,true,level);
  }
  if(level>=2)return;
  circle(b,x,4.607,.121,.394,cream,12);
  circle(b,x,4.607,.128,.145,0xb7af9f,10);
  if(!level)circle(b,x,4.622,.133,.119,marble,10);
  b.box(x-step,(y-.357)*.5,.131,.071,y-.357,.099,0x76504a);
  if(!level)for(let j of [1,3.951,6.859])b.panel(x-step,j,.191,.118,.074,iron);
}
function portal(b,ground,H,level){
  const arch=ground+2.548;
  b.panel(0,H-.22,.036,8.107,1.698,pink);
  // Raised curved frontispiece. A stepped stone band meets the date panel.
  b.box(0,H+.101,.164,7.865,.744,.306,pink);
  fanlight(b,0,H+.431,.211,2.109,1.21,pink,16);
  b.arc(0,H+.369,.305,2.057,.211,.262,cream,15,1.231);
  b.arc(0,H+.364,.398,1.916,.065,.144,marble,15,1.116);
  b.box(0,(4.511+arch)*.5,.015,3.87,Math.max(.35,4.511-arch),.041,pink);
  for(const s of both){
    const p=s*3.778;
    b.box(p,(H+.342)*.5,.194,.713,H+.453,.292,cream);
    b.box(p,.75,.221,.785,1.509,.343,marble,S.stone);
    b.box(p,H+.248,.327,.988,.327,.496,cream);
    b.box(p,H+.641,.253,.251,.466,.321,cream);
    b.box(p,H+.908,.254,.366,.132,.368,cream);
    b.box(s*3.092,H+.451,.335,2.288,.237,.35,cream);
    b.box(s*2.886,H-.198,.441,2.797,.139,.53,cream);
    b.box(s*2.865,H-.339,.369,2.643,.12,.348,marble);
    if(level<2){
      b.box(s*2.986,H-.434,.246,.158,.236,.225,cream);
      b.box(s*3.746,4.604,.284,.85,.207,.335,cream);
    }
    const u=s*2.364;
    factoryWindow(b,u,1.586,.832,2.209,false,level);
    factoryWindow(b,u,5.67,.831,1.971,true,level);
    if(level<2){
      for(const y of [3.789,7.602])b.arc(u,y,.127,.432,.129,.19,marble,7,.108);
      b.box(u,7.936,.133,1.302,.137,.255,cream);
    }
    b.box(s*1.407,(ground+arch)/2,.119,.201,arch-ground+.023,.213,marble);
  }
  b.panel(0,(ground+arch)*.5,.106,2.636,arch-ground+.07,black);
  fanlight(b,0,arch,.123,1.334,1.372,0x263937);
  b.arc(0,arch,.141,1.306,.196,.239,marble,16,1.366);
  b.poly([[-.103,arch+1.438],[.103,arch+1.438],[.172,arch+1.861],[-.172,arch+1.861]],.212,.139,marble);
  for(let i=-1.5;i<2;i++)b.panel(i*.637,ground+1.24,.146,.575,2.428,0x344653,S.glass);
  b.panel(0,arch+.029,.168,2.622,.133,black);
  if(!level){
    for(let i=-1;i<=1;i++)b.panel(i*.637,ground+1.238,.167,.052,2.456,iron);
    b.panel(0,ground+.982,.174,2.555,.074,iron);
    for(const s of both){
      b.box(s*.092,ground+1.082,.194,.036,.212,.056,0x92745d);
      b.box(s*2.365,2.937,.116,1.072,.081,.224,marble);
      b.panel(s*.597,7.387,.137,.05,.402,iron);
    }
    b.panel(0,7.347,.151,2.216,.056,iron);
    b.panel(0,7.52,.144,.069,.341,iron);
  }
  b.panel(0,6.416,.113,2.271,1.956,windowBlue,S.glass);
  b.panel(0,6.448,.135,.064,1.941,iron);
  fanlight(b,0,7.383,.114,1.134,.285,windowBlue);
  b.arc(0,7.352,.204,1.197,.153,.177,cream,11,.316);
  b.box(0,5.084,.578,3.355,.234,1.21,cream);
  b.box(0,5.994,1.084,3.39,.129,.228,cream);
  if(level<2){
    b.box(0,5.198,1.093,3.39,.126,.184,marble);
    for(const s of both){
      b.box(s*1.493,5.595,1.087,.282,.746,.212,cream);
      b.beam([s*1.052,4.315,.153],[s*1.052,4.917,.996],.225,.294,marble);
      b.box(s*1.531,5.987,.548,.14,.114,1.025,cream);
    }
    for(let i=-8;i<=8;i++)b.panel(i*.153,5.59,1.095,.073,.723,cream);
    b.box(0,8.26,.084,6.6,.737,.098,pink);
    words(b,0,8.244,.136,6.379,.421,'SABOARIA E PERFUMARIA CONFIANÇA',0x815e56,0,.62);
    words(b,0,8.263,.143,6.379,.421,'SABOARIA E PERFUMARIA CONFIANÇA',cream,0,.62);
    words(b,0,H+.372,.322,.965,.281,'1894',cream,0,1.63);
  }
}
function factoryFace(b,t){
  const {h,w,width:W,edge,base,detail,at}=t;
  const H=h.height;
  if(edge!==16&&edge!==12&&edge!==14&&edge!==10)return false;
  cornices(b,W,base,H,detail,edge===16);
  if(edge===16){
    const step=(W-8.134)/10;
    for(const side of both)for(let j=0;j<5;j++)rowOfWindows(b,side*(4.067+(j+.5)*step),step,H,detail);
    const g=w.floor(...at(0,.58),null)-h.ground;
    portal(b,g,H,detail);
  }else{
    const n=Math.max(1,Math.round(W/6.72));
    for(let i=0;i<n;i++)rowOfWindows(b,(i+.5-n/2)*W/n,W/n,H,detail);
  }
  return true;
}
export function factory(b,w,h,level){
  shell(b,w,h,level,factoryFace);
  const W=75.286,depth=26.23;
  b.in(1688.25,h.ground+h.height,-561.70,h.cruz.A,()=>{
    const step=(W-8.134)/10;
    // The ten transverse roof bays follow the former soap works. Two
    // enclosed lift towers rise behind the preserved street elevation.
    for(const s of both)for(let i=0;i<5;i++){
      const x=s*(4.067+(i+.5)*step);
      hipRoof(b,x,.012,-depth/2,step+.009,depth,1.157,0x9e8a7a);
      if(!level){
        b.box(x-.507,.857,-depth*.51,1.72,.091,5.16,0x76868f);
        for(let j=0;j<5;j++)b.box(x-.507,.947,-depth*.51+(j-2)*1.138,1.759,.054,.043,stone);
      }
    }
    hipRoof(b,0,.012,-depth/2,8.173,depth,1.735,redTile);
    for(let x of [-10.656,17.066]){
      b.box(x,1.58,-21.02,3.113,3.207,3.344,pink,S.stucco);
      b.box(x,3.261,-21.02,3.278,.147,3.523,cream);
      b.panel(x,2.134,-19.338,1.708,.818,slate);
    }
  });
}

function crossWindow(b,x,g,detail){
  b.panel(x,g+.857,.097,1.048,1.747,churchStone,S.granite);
  b.panel(x,g+.857,.114,.722,1.455,0x25312d);
  if(detail)return;
  for(let i=-2;i<=2;i++)b.panel(x+i*.141,g+.849,.125,.032,1.446,0x7d867b);
  for(let i=-2;i<=2;i++)b.panel(x,g+.849+i*.238,.13,.71,.031,0x7d867b);
  b.box(x,g+.069,.143,1.18,.153,.281,churchStone);
}
function churchFace(b,t){
  const {h,width:W,base,edge,detail}=t,H=h.height;
  b.box(0,base+.199,.04,W,.766,.118,churchStone,S.granite);
  b.box(0,H-.138,.073,W+.08,.208,.183,churchStone);
  b.box(0,H-.023,.126,W+.12,.091,.245,redTile);
  for(const s of both){
    b.box(s*(W/2-.21),H/2,.053,.407,H+.019,.151,churchStone,S.granite);
    b.box(s*(W/2-.21),H-.273,.093,.533,.21,.205,churchStone);
  }
  if(edge===0||edge===4){
    b.poly([[-W/2,H],[W/2,H],[0,H+1.951]],.021,.096,ivory);
    for(let s of both)b.beam([s*W/2,H,.147],[0,H+1.969,.147],.163,.223,churchStone);
  }
  if(edge===0){
    cross(b,0,H+1.957,.079,1.19,churchStone);
    b.box(0,H+1.993,.107,.373,.241,.381,churchStone);
    const Y=base+2.473;
    b.panel(0,Y-1.159,.062,2.217,2.353,0x234735);
    fanlight(b,0,Y,.071,1.113,1.121,0x284237,16);
    b.arc(0,Y,.151,1.103,.297,.29,churchStone,17);
    for(let s of both){
      b.box(s*1.252,Y-1.196,.139,.302,2.447,.29,churchStone,S.granite);
      b.box(s*1.245,Y+.014,.167,.432,.188,.35,churchStone);
      b.panel(s*.555,Y-1.164,.093,1.058,2.336,0x285742,S.door);
      b.box(s*.514,Y-1.02,.105,.926,.511,.038,0x234d3e);
    }
    b.poly([[-.151,Y+1.171],[.151,Y+1.171],[.229,Y+1.583],[-.229,Y+1.583]],.283,.165,churchStone);
    b.box(0,base+.104,.275,2.998,.218,.534,churchStone);
    circle(b,0,base+5.584,.082,.702,black,20);
    b.arc(0,base+5.584,.157,.703,.192,.197,churchStone,20,.703,0,Math.PI*2);
    b.panel(0,base+5.584,.103,.057,1.39,stone);
    b.panel(0,base+5.584,.109,1.39,.057,stone);
  }
  if(edge===6){
    for(let k of both)crossWindow(b,k*5.079,base+2.725,detail);
    // The former south entrance is bricked up. Retain the stone surround.
    b.panel(0,base+1.361,.038,1.889,2.785,churchStone,S.granite);
    b.panel(0,base+1.297,.055,1.518,2.538,0xe6e3d8,S.stucco);
  }
  if(edge===2)crossWindow(b,5.434,base+2.717,detail);
  return true;
}
export function chapel(b,w,h,level){
  shell(b,w,h,level,churchFace);
  b.in(h.x,h.ground+h.height,h.z,h.cruz.A,()=>{
    for(let s of both){
      const U=9.229,V=s*3.911;
      const p=[-U,2.093,0],q=[U,2.093,0],r=[U,.091,V],t=[-U,.091,V];
      if(s>0)b.face(t,r,q,p,redTile,S.roof,[0,0,6,0,6,1.59,0,1.59]);
      else b.face(p,q,r,t,redTile,S.roof,[0,1.59,6,1.59,6,0,0,0]);
    }
    b.box(0,2.101,0,18.469,.123,.208,redTile);
  });
}

export function residence(b,w,h,level){
  building(b,w,h,h.ground,h.height,0xeeeae0,{trim:0xefe9dc,roof:0xadaea9,face:(W,i,x,z,a)=>{
    if(level>=3||W<2.32)return;
    const cols=Math.floor(W/3.173)||1,pitch=W/cols;
    const edge=(2*i+2)%h.rings[0].length;
    const end=edge===10||edge===2;
    const floors=h.floors,step=h.height/floors;
    for(let j=0;j<floors;j++){
      const y=j*step;
      if(j===0&&!end){
        b.panel(0,y+1.248,.021,W,3.339,0xcd8678,S.stucco,W/4,1);
        for(let i=0;i<cols;i++)b.panel((i+.5-cols/2)*pitch,y+1.672,.037,1.174,2.721,slate,S.glass);
        continue;
      }
      if(!end)b.panel(0,y+step*.561,.022,W-.118,step*.604,j%2?0x526372:0x3e5261,S.glass,W/3.19,1);
      for(let k=0;k<cols;k++){
        const u=(k+.5-cols/2)*pitch;
        if(end)sash(b,u,y+step*.541,1.053,1.822,j+3*k,Math.max(1,level),slate);
        else if(level<2)b.panel(u-.364*pitch,y+step*.565,.037,.254,step*.628,0xd7d8d1);
      }
      if(!end&&level<2)b.box(0,y+step*.104,.097,W,.15,.217,ivory);
    }
    if(edge===14&&level<=1){
      glassDoor(b,0,.12,4.2,2.813,slate,!level,true);
      plate(b,0,3.383,.123,9.748,.705,'RESIDÊNCIA UNIVERSITÁRIA CONFIANÇA',0x975748,ivory);
    }
  }});
}
