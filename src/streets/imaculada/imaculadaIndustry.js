// The industrial frontage. The corrugated halls share a party wall but each
// presents a different front to the avenue. See the street references in
// imaculada.js and the ETMA, Sports Place, Liveplace and Lidl project pages.
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {tint} from '../../render/geometry.js';
import {horizontal,slidingDoors,roofServices} from '../../scenery/modernkit.js';
import {hipRoof} from '../../scenery/architecture.js';
import {mount,sidesOf,sides,calc,ink,granite,slate,ground,civicNumber,rail,rollDoor,shrub,solar} from './imaculadaKit.js';

const red=0x8e3837,green=0x51805b,cream=0xe6d7bd;
function surface(b,w,x,z){
  const [X,,Z]=b.xyz(x,0,z);
  return w.paving.typeAt(X,Z);
}
function forecourt(b,w,width,depth,tex=S.slabs){
  // Conform the private forecourt to local grade and stop at public paving.
  const n=Math.ceil(width/1.94),m=Math.ceil(depth/1.237);
  const p=(u,v)=>[u,ground(b,w,u,v)+.016,v];
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const x0=width*(i/n-.5),x1=width*((i+1)/n-.5),z0=j*depth/m,z1=(j+1)*depth/m;
    if(surface(b,w,(x0+x1)*.5,(z0+z1)*.5)!==-1)continue;
    const c=tex===S.asphalt?0x929597:0xbdb9ad;
    b.face(p(x0,z0),p(x0,z1),p(x1,z1),p(x1,z0),c,tex,[x0/3,z0/3,x0/3,z1/3,x1/3,z1/3,x1/3,z0/3]);
  }
}
function pane(b,x,y,W,H,detail,col=0x536e80,frame=0x293844,z=.087){
  b.panel(x,y,z,W,H,frame);
  b.panel(x,y,z+.013,W-.079,H-.104,col,S.glass);
  if(detail>1)b.panel(x,y+.197*H,z+.028,W,.043,frame);
}

function glassRow(b,x,y,d,H,n,detail,col=0x496477,frame=0x313c43,z=.084){
  const w=d/n;
  b.panel(x,y,z-.007,d+.05,H+.04,frame);
  for(let i=0;i<n;i++){
    const u=x+(i+.5-n*.5)*w;
    pane(b,u,y,w-.002,H,detail,tint(col,i%3===0?.955:1),frame,z);
    if(detail>1&&i>0)b.box(u-w*.5,y,z+.036,.058,H+.041,.132,frame);
  }
  if(detail)b.box(x,y-H*.5,z+.048,d+.094,.09,.221,frame);
}

// The old glazed production hall is distinguished by tall green ribs, a
// clinker-coloured frame, and the two horizontally slatted banks between.
function louvres(b,w,h,W,edge,H,detail){
  const front=edge===2,c=front?22:8;
  const half=W*.5,pitch=W/c,Z=.085;
  const mid=(H+1.123)*.5;
  b.panel(0,mid,.029,W,H-1.11,cream,S.stucco);
  b.box(0,H-.174,.176,W+.241,.267,.598,tint(cream,.832));
  if(!front&&edge===6)return;
  b.panel(0,mid,.049,W-.868,H-1.793,ink);
  for(let k=0;k<c;k++){
    const u=pitch*(k+.5-c*.5);
    if(!front&&(k===3||k===4)){
      b.panel(u,mid,.069,pitch+.014,H-1.534,0xcab896,S.granite);
      if(k===3)for(let f=0;f<3;f++)pane(b,u+pitch*.5,H*(.226+.281*f),2.02,.867,detail);
      continue;
    }
    const box=H-2.013;
    for(let row=0;row<2;row++){
      const y=1.062+box*(.25+row*.5);
      b.panel(u,y,.061,pitch-.098,box*.451,0x516671,S.glass);
      if(detail)for(let j=0;j<8;j++){
        const Y=y+(j-3.5)*box*.054;
        b.panel(u,Y,.079,pitch-.05,.083,0x202c2e);
        if(detail>1)b.panel(u,Y+.054,.084,pitch-.06,.04,0x748584);
      }
    }
    if(k>0)b.box(u-pitch*.5,mid,.185,.205,H-1.494,.435,green);
  }
  b.box(0,mid-.37,.081,W-.522,.269,.281,0xcbd6af);
  b.box(0,1.08,.037,W,.403,.399,granite,S.stone);
  for(const s of sides)b.box(s*(half-.249),mid,Z,.389,H-.875,.422,0xb05f42,S.brick);
  if(front&&detail>1){
    const floor=ground(b,w,0,1.967);
    b.box(0,floor+.362,1.781,W-.542,.897,.31,0x908679,S.stone);
    for(let j=0;j<18;j++){
      const u=(j-8.5)*W/18.39;
      shrub(b,u,floor+.691,1.337,1.187,.509,j%2?0x52713e:0x688543,1);
    }
  }
}

function etma(b,w,h,W,H,detail){
  const stone=0xceb39a,brown=0x543234,top=H-.422;
  b.panel(0,(H-1)*.5,.026,W+.013,H+1,stone,S.stucco,W/4,H/4);
  b.box(0,H-.146,.127,W+.391,.286,.625,brown);
  b.box(0,1.391,.12,W,.876,.287,0x9e8d7e,S.granite);
  const base=ground(b,w,0),dh=4.621;
  rollDoor(b,0,base,.073,5.247,dh,brown,detail);
  b.box(0,base+dh+.109,.222,5.9,.352,.512,0x65423a);
  for(const s of sides){
    const x=s*11.412;
    glassRow(b,x,top-2.633,14.957,1.66,11,detail,0x526266,brown);
    glassRow(b,x,base+2.7,11.946,1.696,9,detail,0x5c6969,brown);
    b.box(x,top-1.776,.194,15.419,.172,.51,0x5c3635);
    b.box(x,base+3.649,.246,12.436,.154,.593,brown);
    for(const k of [3.571,19.877]){
      b.box(k*s,(H+1.3)*.5,.133,.139,H-1.27,.241,0x583f37);
      if(detail)b.box(k*s,H-1.873,.186,.305,.387,.212,brown);
    }
    if(detail){
      const u=s*19.393;
      b.panel(u,base+1.449,.061,2.081,2.929,brown);
      b.panel(u,base+1.309,.076,1.859,2.55,0x71463d,S.door);
      b.box(u,base+2.946,.377,2.627,.148,.861,0x65403a);
    }
  }
  glassRow(b,0,top-2.641,5.119,1.661,4,detail,0x526266,brown);
  b.box(13.887,H-1.046,.125,6.351,.241,.28,red);
  if(detail){
    words(b,-17.05,H-1.116,.081,4.994,.842,'ETMA',0xf3efe7,1,.824);
    words(b,-11.041,H-1.118,.079,6.609,.508,'METAL PARTS',0xeee9da,1,1.2);
    civicNumber(b,-3.067,base+1.568,.088,'621');
    for(let i=0;i<8;i++){
      const R=i===0||i===4?36.06:i===2?10.755:24.184;
      const x=[0,-6,5,-2,0,2.754,-3,-9.376][i];
      solar(b,x,H+.125,-4.922-4.481*i,R,2.585,Math.floor(R/(detail>1?2:4)),2,detail);
    }
    for(const s of sides){
      const X=s*11.843,Z=3.833,y=ground(b,w,X,Z);
      b.box(X,y+.32,Z,15.27,1.031,.536,0x766858,S.stone);
      for(let j=0;j<5;j++)shrub(b,X+2.778*(j-2),y+.63,Z-.395,1.63,.414,0x788143,1);
    }
  }
}

function sports(b,w,h,W,H,detail){
  const stone=0xaea99d,U=W/3.104,y=ground(b,w,5.262),floor=y+1.817;
  b.panel(0,H*.5,.014,W,H,0xada99f,S.stone);
  for(let k=0;k<3;k++){
    const x=(k-1)*U;
    for(let j=0;j<3;j++){
      const Y=j===0?floor-1.711:floor+1.629+(j-1)*3.519;
      glassRow(b,x,Y,U-.445,2.823,3,detail,j===1?0x3c545e:0x48677d,ink);
    }
    if(detail>1)for(let i=0;i<4;i++){
      const a=i/4,U0=x-U*.377+a*U*.734;
      b.beam([U0,floor+2.799,.155],[U0+.352,floor+2.229,.158],.065,.044,0x86b843);
      b.beam([U0+.352,floor+2.229,.158],[U0+.701,floor+2.793,.152],.065,.044,0x86b843);
    }
    b.box(x-U*.5,H*.529,.115,.372,H*.945,.387,stone);
  }
  b.box(0,H-.914,.119,W+.047,1.886,.42,stone);
  b.box(0,floor-.119,.149,W,.362,.511,stone);
  b.box(0,floor+3.371,.149,W,.417,.499,stone);
  const x=U,stair=4.872;
  if(detail){
    b.cyl(0,H-1.046,.506,.128,.128,.331,ink,6);
    const pp=[];
    for(let k=0;k<24;k++)pp.push([1.267*Math.cos(k*Math.PI/12),H-1.061+1.001*Math.sin(k*Math.PI/12)]);
    b.poly(pp,.474,.154,0x472b51);
    words(b,0,H-.707,.584,3.407,.556,'SPORTS',0x98c24e,0,.62);
    words(b,0,H-1.324,.586,3.314,.56,'PLACE',0xe8eddf,0,.62);
    slidingDoors(b,x,floor,.107,2.48,2.475,0x3f5157);
    const lower=ground(b,w,.5,.5);
    b.box(.5,lower+1.464,.159,3.027,3.103,.315,ink);
    slidingDoors(b,.5,lower+.032,.282,2.743,2.658,0x87908d);
    b.box(.5,lower+2.945,.461,3.224,.472,.345,0x412d4d);
    words(b,.5,lower+2.935,.647,2.957,.238,'SPORTS PLACE',0xf3f3d9,0,2.342);
    b.box(-1.361,lower+1.363,.256,.374,.504,.124,0x6da347);
    words(b,-1.361,lower+1.368,.33,.298,.117,'611',calc,0,.2);
    b.box(x,floor-.147,.647,stair+.101,.307,1.342,slate);
    const n=11;
    for(let i=0;i<n;i++){
      const z=1.347+(i+.5)*.291;
      b.box(x,floor-(i+.55)*.17,z,stair,.169,.292,0xbcb9ac);
      if(detail>1)b.box(x,floor-i*.17,z+.135,stair,.026,.057,0xebe5d7);
    }
    for(let s of sides){
      const u=x+s*(stair*.5-.062);
      b.beam([u,floor-.14,1.159],[u,floor-2.009,4.556],.152,.174,ink);
      b.beam([u,floor+.96,1.303],[u,floor-.904,4.505],.066,.068,0xc7c8be);
      for(let j=0;j<4;j++)b.box(u,floor+.373-.624*j,1.32+1.046*j,.056,1.195,.065,0xe5e2dc);
    }
    civicNumber(b,x-U*.426,floor+1.529,.317,'611');
  }
}

function wornOffices(b,w,h,W,H,detail){
  b.panel(0,H*.5,.022,W,H,0xe9e3d5,S.stucco);
  b.box(0,H-.821,.132,W+.028,1.602,.402,0x988e7c,S.stone);
  for(let j=0;j<3;j++){
    const Y=2.754+j*3.104;
    for(let s of sides)pane(b,s*2.761-1.657,Y,1.872,1.998,detail,0xa0aaa6,granite);
    b.panel(4.493,Y,.081,5.331,2.727,0x3f4646);
    glassRow(b,4.546,Y,4.888,2.487,3,detail,0x677171,ink);
    b.box(4.367,Y-1.274,.549,5.939,.272,1.523,0xcac2ae);
    rail(b,4.354,Y-1.069,1.24,5.681,.938,detail,ink);
    if(detail)b.box(4.427,Y-1.055,1.211,5.909,.673,.136,0x9d9383,S.stone);
  }
  if(detail){
    b.box(0,H*.42,.16,.193,H*.823,.221,0x6a695f);
    b.box(-4.79,H-.077,.222,1.55,1.666,.65,0xcbc8b9);
  }
}

function church(b,w,h,W,H,detail,edge){
  const middle=edge===6;
  b.panel(0,H*.5,.027,W,H,0xddd2bb,S.stucco);
  b.box(0,H-.263,.347,W+.087,.354,.749,calc);
  b.box(0,H-.071,.365,W+.153,.147,.808,0xa66045);
  b.box(0,H*.537,.245,W+.07,.291,.566,calc);
  if(middle){
    glassRow(b,0,H*.735,W-.447,2.593,5,detail,0x3a5369,0x45535e);
    slidingDoors(b,0,ground(b,w,0)+.057,.075,3.321,2.82,0x40525d);
    b.box(0,H*.588,.503,W+.273,.985,.171,0x184477);
    if(detail){
      const x=-W*.375,y=H*.583;
      for(let s of sides)b.beam([x,y-.287,.614],[x+s*.467,y+.156,.614],.28,.062,0xbc253b);
      words(b,.493,y,.609,W*.785,.361,'Centro de Ajuda Espiritual',0xf0f0ef,1,.887);
      civicNumber(b,W*.36,ground(b,w,0)+1.55,.088,'567');
    }
  }else for(let i=0;i<2;i++){
    const Y=H*(.315+i*.444);
    b.panel(0,Y,.068,W*.485,2.029,0x859087,S.darkWindow);
    if(detail)b.box(0,Y-1.04,.112,W*.53,.148,.371,calc);
  }
}

function liveplace(b,w,h,W,H,detail){
  const lime=0xc5c339,top=H-3.513;
  const y=ground(b,w,0);
  glassRow(b,0,(y+top)*.5,W-.181,top-y,12,detail,0x49616b,0xced0c4);
  b.box(0,H-1.729,.121,W,3.539,.387,lime);
  b.box(0,H-3.644,.181,W+.03,.632,.453,0x848834);
  b.box(0,y+.839,.149,W-.048,.956,.226,0x282e29);
  for(let k=0;k<4;k++){
    const u=(k-1.5)*W/4;
    b.box(u-W/8,(y+H-3.432)*.5,.269,.153,H-3.161-y,.571,0xedece3);
    if(detail)words(b,u,H-3.659,.421,W/4-.306,.337,['TINTAS','FACHADAS VENTILADAS','PLACAS DE GESSO','TECTOS'][k],calc,0,1.793);
  }
  if(detail){
    words(b,-W*.176,H-1.834,.353,W*.552,1.894,'liveplace',0x242c2f,1,.89);
    words(b,W*.224,H-1.54,.358,W*.226,.329,'MATERIAIS DE',ink,1,1.2);
    words(b,W*.224,H-2.044,.358,W*.226,.33,'CONSTRUÇÃO',ink,1,1.2);
    words(b,W*.204,y+.846,.29,W*.265,.615,'liveplace',calc,1,.86);
    slidingDoors(b,-W*.341,y+.029,.325,3.541,2.677,ink);
    civicNumber(b,-W*.255,y+1.47,.349,'545');
    b.box(-W*.333,y+3.057,.639,5.617,.151,1.322,lime);
  }
}

function annex(b,w,h,W,H,detail){
  const y=ground(b,w,0);
  b.panel(0,H*.5,.014,W,H,0xe2c993,S.stucco);
  b.panel(0,1.533,.036,W,3.157,0x444344,S.granite);
  rollDoor(b,0,y+.078,.152,W*.608,2.718,0x6e7066,detail);
  for(let f=0;f<3;f++){
    pane(b,0,4.217+f*2.761,W*.521,1.645,detail,0x728089,0x71614e);
    balconySlab(b,0,3.189+f*2.761,W*.677,.629,detail);
  }
  if(detail){
    b.box(0,H-.147,.413,W+.323,.271,.939,calc);
    b.box(-W*.361,H*.677,.167,.416,1.858,.537,0xe1dfd5);
  }
}

function balconySlab(b,x,y,W,Z,detail){
  b.box(x,y-.092,Z*.469,W,.204,Z+.027,0xbbaf9d);
  rail(b,x,y,Z-.054,W,.923,detail,ink,1);
}

function backWall(b,w,h,W,H,detail){
  if(W<1.764||!detail)return;
  b.box(0,H-.174,.087,W+.049,.221,.214,0x948e83);
  const c=Math.floor(W/6.094);
  for(let i=0;i<c;i++){
    const u=W*((i+.5)/c-.5),[x,,z]=b.xyz(u,0,.451);
    if(w.blocked(x,z,.12))continue;
    if(i===1||i===c-2)rollDoor(b,u,ground(b,w,u),.067,4.166,3.771,0x747574,detail,true);
    pane(b,u,H-2.041,4.184,1.457,detail,0x65818c,0x575958);
    if(detail>1)b.box(u-W/(2*c),H*.46,.079,.173,H*1.082,.222,0x9a9588);
  }
}

function ridgePanels(b,H,W,depth,pitch,col,detail){
  if(!detail)return;
  const n=Math.max(1,Math.floor(depth/pitch)),P=depth/n;
  for(let i=0;i<n;i++){
    const z=-depth+(i+.5)*P;
    for(const s of sides){
      const A=z+s*.495*P;
      b.face([-W*.5,H+.031,A],[W*.5,H+.031,A],[W*.5,H+.842,z],[-W*.5,H+.842,z],col,S.roof,[0,0,W/2,0,W/2,P/4,0,P/4]);
      if(detail>1){
        const x0=-W*.231,x1=W*.329;
        b.face([x0,H+.051,A],[x1,H+.051,A],[x1,H+.848,z],[x0,H+.848,z],0xccc6b8);
      }
    }
  }
}

const works=[
  // way, floors, height including the change of grade, wall, roof, street edge
  [284713327,3,10.96,0xd4c59f,0xbd6b4c,[2,0],louvres],
  [284713328,4,11.86,0xdbcda5,0xc17a54,[2],annex],
  [326984060,3,11.77,0xc8b19a,0xe5e4d9,[2],etma],
  [383799312,3,12.181,0xb6b2a7,0xbabeba,[2],sports],
  [383799215,3,12.943,0xd5cfbf,0xdfded9,[2],wornOffices],
  [383799212,2,8.678,0xd5c8ad,0xb66e50,[2,6,10],church],
  [383799214,2,10.812,0xc8c3b4,0xaa5648,[0],liveplace],
];

function worksModel(entry){
  const [id,,H,color,roof,edges,draw]=entry;
  return (b,w,h,lod,low,compact)=>{
    const detail=Math.max(0,3-lod-(low||compact?1:0));
    horizontal(b,h.rings,h.ground+H,roof,S.stone,5.1);
    sidesOf(b,h,(d,i,x,z)=>{
      const lo=Math.min(-2.342,w.height(x,z)-h.ground-1.621);
      b.panel(0,(H+lo)*.5,0,d+.014,H-lo,color,S.stucco,d/5.128,(H-lo)/5.128);
      if(!edges.includes(i)){
        if(lod<2)backWall(b,w,h,d,H,detail);
        return;
      }
      if(lod<2&&draw!==louvres)forecourt(b,w,d,draw===sports?8.966:draw===liveplace?6.48:7.78,draw===liveplace?S.asphalt:S.slabs);
      if(draw===louvres){
        louvres(b,w,h,d,i,H,detail);
        if(i===2)hipRoof(b,0,H,-9.084,d+.154,18.469,2.484,roof);
      }else draw(b,w,h,d,H,detail,i);
      if(!detail||i!==edges[0])return;
      if(draw===liveplace)ridgePanels(b,H,d-.654,76.037,8.56,roof,detail);
      if(draw===church)b.in(-7.713,0,-.619,0,()=>ridgePanels(b,H,21.072,45.447,6.51,roof,detail));
      if(draw===sports||draw===wornOffices){
        hipRoof(b,.184,H,-19.86,d-.818,39.273,1.448,roof);
        roofServices(b,1.415,H+.091,-48.11,0,2);
      }
    });
  };
}

function loading(b,w,h,lod,low){
  const H=h.height;
  horizontal(b,h.rings,h.ground+H,0x949491,S.stone,3.57);
  sidesOf(b,h,(d,i)=>{
    const y=ground(b,w,0);
    b.panel(0,(H-2)*.5,0,d+.013,H+2,0x9c988e,S.stucco,d/3.5,H/3.5);
    if(lod<3)b.box(0,H-.107,0,d+.07,.206,.283,0x67696a);
    if(d>2.91&&d<9.5&&lod<2)rollDoor(b,0,y,.034,d-.371,Math.max(1.81,H-y-.177),0x6c6561,low?1:2);
  });
}

function autoCentre(b,w,h,lod,low){
  const H=h.height;
  horizontal(b,h.rings,h.ground+H,0x999e9d,S.stone,4.2);
  sidesOf(b,h,(d,i)=>{
    b.panel(0,(H-1)*.5,0,d+.043,H+1,0xddd8ca,S.stucco,d/4,H/4);
    b.box(0,H-.234,.092,d+.037,.519,.41,0x214679);
    b.panel(0,H-.463,.312,d,.083,0x729849);
    if(i!==6||lod>1)return;
    const floor=ground(b,w,0);
    for(let s of sides)rollDoor(b,s*d*.404,floor,.076,d*.164,H-.733,0x898c8b,low?1:2,true);
    b.box(0,H-.232,.215,d*.751,.777,.445,0x244e8a);
    words(b,0,H-.237,.471,8.417,.384,'GENERAL AUTOCENTER',calc,1,1.668);
  });
}


function marketSign(b,x,y,z,size,detail){
  b.box(x,y,z,size,size,.182,0x114e97);
  const c=z+.098;
  if(!detail)return;
  for(let i=0;i<32;i++){
    const p=(j,r,Z)=>[x+Math.cos(j*Math.PI/16)*size*r,y+Math.sin(j*Math.PI/16)*size*r,Z];
    b.tri([x,y,c],p(i,.448,c),p(i+1,.448,c),0xffd12a);
    b.face(p(i,.449,c),p(i,.474,c),p(i+1,.474,c),p(i+1,.449,c),0xbc292e);
  }
  words(b,x,y-.016,c+.013,size*.862,size*.244,'LIDL',0x163f80,1,1.395);
}

function lidlGlass(b,x,W,y,H,cols,detail){
  const half=W*.5,pitch=W/cols;
  const mid=(H+y)*.5;
  b.box(x,mid,.031,W,H-y,.145,0x293d49);
  const split=y+2.882;
  for(let i=0;i<cols;i++){
    const u=x-half+(i+.5)*pitch;
    const c=i%4===0?0x597781:0x688188;
    b.panel(u,(split+y)*.5,.117,pitch-.126,split-y-.144,c,S.glass);
    b.panel(u,(split+H)*.5,.119,pitch-.126,H-split-.162,tint(c,1.094),S.glass);
    if(!detail)continue;
    b.box(u-pitch*.5,mid,.177,.126,H-y,.354,0x303d44);
    if(detail>1){
      b.panel(u,split-.126,.153,pitch-.056,.036,0xe6e1d3);
      b.panel(u,split+.347,.153,pitch-.056,.039,0xb2c6c5);
      b.panel(u,y+.632,.153,pitch-.056,.05,0xb2bbb8);
    }
  }
  if(detail){
    b.box(x,split,.171,W,.146,.271,0x364248);
    b.box(x,split+.637,.141,W,.067,.137,0x364248);
    b.box(x,y+.034,.081,W,.168,.364,0x5b6468);
  }
}

function market(b,w,h,lod,low,compact){
  const detail=Math.max(0,3-lod-(low||compact?1:0));
  const H=h.height;
  horizontal(b,h.rings,h.ground+H,0xe1dfd7,S.stucco,5.1);
  sidesOf(b,h,(d,i)=>{
    const y=ground(b,w,0);
    b.panel(0,(H-2.389)*.5,0,d+.014,H+2.389,i===0?slate:0xdbd9d4,S.stucco,d/6,H/6);
    b.box(0,H-.209,.149,d+.29,.53,.411,0x5e6161);
    if(i===0){
      if(lod<2)forecourt(b,w,d,11.337);
      const floor=ground(b,w,d*.365);
      lidlGlass(b,0,d-.061,floor,H-.41,14,detail);
      b.box(0,H-.243,.349,d+.47,.394,.43,0xaba9a4);
      b.box(0,H-.525,.315,d+.44,.136,.354,0x35434a);
      const u=d*.377;
      marketSign(b,u,H-2.102,.421,2.794,detail);
      if(detail){
        slidingDoors(b,u,floor+.015,.276,4.604,2.739,0x374348);
        marketSign(b,u+1.706,floor+.651,.519,.66,detail);
        b.box(u,floor+2.943,.641,5.584,.192,1.288,0x37444a);
        b.box(u,floor+2.827,1.096,4.163,.057,.237,0xf3edda,S.lamp);
        civicNumber(b,u-2.843,floor+1.578,.369,'523');
        for(let i=0;i<10;i++){
          const x=-d*.459+i*2.365,z=1.556;
          const [X,,Z]=b.xyz(x,0,z);
          if(w.paving.typeAt(X,Z)>=0)continue;
          const yy=ground(b,w,x,z);
          b.cyl(x,yy+.467,z,.062,.083,.948,0x909081,7);
          b.cyl(x,yy+.939,z,.076,.073,.06,0xdbc354,7);
        }
        // Split arrays follow the empty gangways and the two plant rooms.
        for(const [x,z,width,depth] of [[-10.632,-31.79,4.125,60.718],[-5.296,-3.11,4.781,3.271],[-5.196,-21.886,4.411,10.779],[-5.193,-40.924,4.527,8.829],[-5.806,-58.56,4.583,9.483],[.625,-27.09,4.48,18.19],[.24,-55.65,4.321,20.407],[5.489,-22.146,4.322,10.362],[7.689,-54.196,7.88,11.31],[5.132,-40.831,4.201,7.369]]){
          const n=Math.max(1,Math.floor(width/1.557)),m=Math.max(1,Math.floor(depth/(detail===3?2.16:4.24)));
          solar(b,x,H+.116,z,width,depth,n,m,detail);
        }
        if(detail>1)roofServices(b,10.16,H+.077,-67.341,0,2);
      }
    }else if(i===14){
      // Keep the middle of the western wall and the trolley corral free for
      // the mapped, interactive entrance drawn by storefrontTile.
      if(lod<2)forecourt(b,w,d,3.019);
      const u=-d*.5+6.531;
      lidlGlass(b,u,13.027,ground(b,w,u),H-.418,6,detail);
      marketSign(b,u-3.137,H-2.109,.419,2.788,detail);
      b.box(0,H-.243,.374,d+.476,.394,.471,0xa7a7a5);
      if(detail){
        for(let k=0;k<19;k++){
          const X=(k+.5-9.5)*d/19;
          if(X<u+6.539||Math.abs(X)<9.15)continue;
          b.panel(X,H*.541,.017,.041,H*.906,0x969689);
        }
        rollDoor(b,d*.396,y,.052,4.287,3.631,0x707476,detail,true);
      }
    }else if(i===2&&detail){
      for(let j=1;j<21;j++)b.panel((j-10.5)*d/21,H*.44,.027,.059,H*1.059,0xb3b6b0);
      b.box(0,1.024,.084,d-.031,2.437,.211,0xa9aaa5,S.stone,5.291);
      rollDoor(b,21.633,ground(b,w,21.633),.153,3.592,3.224,0x919999,detail);
    }else if(i===12&&detail)rollDoor(b,0,y,.057,4.57,3.831,slate,detail,true);
  });
}

function parkingBay(b,w,x,z,width,pitch,half,detail,k){
  const [X,,Z]=b.xyz(x,0,z);
  if(w.paving.typeAt(X,Z)!==8)return;
  const y=ground(b,w,x,z),W=width*.5,D=pitch*.5;
  const tip=y+4.332,eave=y+3.173;
  // A pair of tensile umbrellas shares its centre post. At the outer rows
  // the single cantilever post sits at the outermost edge of each bay.
  for(let s of (half?[half]:sides)){
    const u=x+s*W;
    const A=[u-W,eave,z-D],B=[u+W,eave,z-D],C=[u+W,eave,z+D],E=[u-W,eave,z+D],P=[u,tip,z];
    const c=k%2?0xf9f7ee:0xe9ebe5;
    b.tri(A,B,P,c);b.tri(B,C,P,tint(c,.937));
    b.tri(C,E,P,tint(c,.897));b.tri(E,A,P,tint(c,.947));
    if(detail){
      b.beam([u,eave-.27,z],P,.098,.098,0x979e99);
      b.beam([x,eave-.924,z],[u,eave-.22,z],.118,.133,0xaaaba2);
      b.beam([x,eave-.098,z],[u+s*W,eave-.033,z],.081,.126,0x969893);
      b.box(u+s*W,eave-.062,z,.094,.141,pitch+.038,0xdedfd9);
      b.box(u,eave-.064,z-D,width+.036,.123,.064,0xe8e5de);
      for(const off of [-D,.003]){
        const xa=x+s*.541,xb=x+s*(width-.043);
        const point=(u,v)=>[u,ground(b,w,u,v)+.032,v];
        if(surface(b,w,u,z+off)===8)
          b.face(point(xa,z+off-.054),point(xb,z+off-.054),point(xb,z+off+.054),point(xa,z+off+.054),0xebe8dd);
      }
    }
  }
  b.cyl(x,y+1.528,z,.083,.121,3.259,0xc3c5bf,7);
  b.cyl(x,y+.439,z,.166,.183,.988,0x90928d,7);
  b.cyl(x,y+.676,z,.171,.179,.137,0xe8ca43,7);
}

function parking(b,w){
  b.in(-138.2,0,660.55,2.8465419842,()=>{
    const detail=!w.software;
    for(const [x,z,n,half] of [[19.107,-15.217,5,1],[19.132,-41.761,5,1],[35.62,-15.162,10,0],[56.42,-20.218,9,0],[73.038,-20.126,4,-1]]){
      for(let k=0;k<n;k++)parkingBay(b,w,x+.084*k,z-2.431-4.836*k,4.958,4.835,half,detail,k);
    }
    const a=-.159;
    b.in(83.62,0,-14.114,a,()=>{
      for(let i=0;i<12;i++)parkingBay(b,w,0,-2.496-5.007*i,4.907,5.01,-1,detail,i);
    });
    b.in(65.366,0,-6.313,Math.PI*.441,()=>{
      for(let i=-2;i<3;i++)parkingBay(b,w,0,5.231*i,5.006,5.235,1,detail,i);
    });
    // Paired charging pedestals in the green bays near the exit.
    for(let i=0;i<2;i++){
      const x=55.622+4.463*i,z=-6.107-.848*i;
      if(surface(b,w,x,z)!==8)continue;
      const y=ground(b,w,x,z);
      b.in(x,y,z,-2.937,()=>{
        b.box(0,.874,0,.561,1.808,.396,0xf0f0ea);
        b.box(0,1.415,0,.594,.681,.426,0x358462);
        b.panel(0,1.424,.226,.387,.347,ink,S.screen);
        b.panel(0,1.621,.226,.355,.045,0x98f7a3,S.lamp);
        for(let s of sides){
          b.cyl(s*.641,.381,.269,.068,.071,.795,0xe3cd4f,6);
          b.beam([s*.236,1.177,.023],[s*.432,.466,.084],.036,.036,ink);
          b.beam([s*.432,.466,.084],[s*.296,.787,.023],.036,.036,ink);
        }
      });
    }
  });
}


// Former Rodoviária garage. Keep the standing masonry and boarded openings.
// There is no intact roof over the western hall in the orthophoto.
function boarded(b,W,H,detail,side=false){
  const n=Math.max(1,Math.floor(W/(side?3.553:4.372)));
  for(let i=0;i<n;i++){
    const u=W*((i+.5)/n-.5),d=Math.min(W/n*.631,2.1);
    const y=H-(side?2.379:2.552);
    b.panel(u,y,.041,d+.337,2.344,0x897864,S.granite);
    b.panel(u,y,.062,d,2.077,0xbfb1a5,S.stucco);
    if(detail>1){
      b.box(u,y+1.116,.124,d+.345,.121,.238,0xa09282);
      b.box(u,y-1.11,.146,d+.435,.212,.29,0x96897b);
    }
    const Y=2.037;
    b.panel(u,Y,.047,d+.26,2.436,0x6a655b,S.granite);
    b.panel(u,Y,.053,d,2.165,0x394244,S.darkWindow);
    if(detail>1)for(let k=0;k<8;k++)b.panel(u+d*((k+.5)/8-.5),Y,.075,.031,2.213,slate);
  }
  if(detail){
    b.box(0,H-.146,.069,W+.278,.271,.568,0x756e63);
    b.box(0,H-.408,.041,W+.106,.157,.337,0xb8ab94);
    b.box(0,H*.582,.112,W+.055,.118,.218,0x6f685c);
    for(let s of sides)b.box(s*(W*.5-.132),H*.489,.038,.367,H+.286,.237,0xb5ab9b,S.granite);
  }
}

function overgrowth(b,u,Y,H,Z,detail,k){
  const n=detail===3?8:4;
  for(let j=0;j<n;j++){
    const t=j/n;
    const c=[0x394e33,0x4d693c,0x4f6339][(j+k)%3];
    shrub(b,u+.532*Math.sin(j*1.873+k),Y+(t+.082)*H,Z,.704+.29*(j%3),H*.205,c,detail===3?2:1);
  }
}

function depot(b,w,h,lod,low,compact){
  const detail=Math.max(0,3-lod-(low||compact?1:0));
  const H=h.height,open=h.id===383795751,corner=h.id===383783708;
  if(!open)horizontal(b,h.rings,h.ground+H,0x7d695b,S.roof);
  sidesOf(b,h,(d,i)=>{
    const main=open?i===0:corner?i===2||i===6:i===0;
    b.panel(0,(H-2)*.5,0,d+.018,H+2,0xc0ad8e,S.stucco,d/3.541,(H+2)/4.21);
    if(d<1.38)return;
    if(open)b.box(0,H-.113,-.183,d+.07,.292,.471,0x7d7262,S.stone);
    if(main){
      boarded(b,d,H,detail,corner);
      if(detail&&corner&&i===2){
        for(let s of sides)b.lathe(s*(d*.5-.318),H,0,[[0,.221],[.17,.155],[.246,.204],[1.139,.011]],0x907f69,7);
        b.box(0,1.839,.387,d-.117,3.669,.345,0xa89984,S.stone);
        if(detail>1){
          b.box(0,1.74,.613,d-.427,2.523,.131,0xd4c4a4);
          words(b,0,2.021,.705,d*.85,.558,'BRAGA  ·  GUIMARÃES',0x444543,0,2);
          words(b,0,1.261,.705,d*.778,.749,'AEROPORTO',0x343d3a,1,2.6);
          for(let s of sides)overgrowth(b,s*d*.434,.315,H,.121,detail,2);
        }
      }
      if(detail&&open){
        b.box(0,1.411,.208,d,3.358,.204,0x837b70,S.stone);
        for(let j=0;j<12;j++){
          const u=(j-5.5)*d/12.35;
          if(detail>1)b.panel(u,1.942,.327,1.832,1.476,[0x485864,0x64858d,0x61716e,0x7a5a55][j%4],S.stucco);
          if(j%4===0)overgrowth(b,u,.518,H*.623,.034,detail,j);
        }
      }
    }else if(detail>1&&d>3)b.box(0,H-.184,.118,d+.058,.231,.377,0x827362);
    if(open&&i===0&&detail){
      // Low shuttered wing and perimeter wall between the two surveyed rows.
      const W=12.579;
      b.in(-d*.5-W*.5,-.137,-.08,.042,()=>{
        b.box(0,2.789,-.344,W+.14,6.392,.856,0xbeb5a5,S.stucco);
        b.box(0,5.919,-.162,W+.267,.244,1.228,0x7c7464);
        for(let i=-1;i<=1;i++)b.panel(i*3.794,4.071,.113,2.912,1.744,0xa99e8e,S.stucco);
        b.box(0,1.286,.145,W,3.197,.48,0x897965,S.stone);
        b.box(0,2.945,.193,W+.089,.129,.551,0x4d5650);
        for(let i=0;i<5;i++){
          const x=-W*.5+(i+.5)*W/5;
          b.panel(x,1.79,.396,W/5-.173,1.676,i%2?0x738472:0x5d6570,S.stucco);
        }
        overgrowth(b,-W*.439,.258,H,.43,detail,1);
      });
    }
  });
  if(open&&detail){
    for(let i=0;i<9;i++){
      const a=i*2.39,x=h.x+6.143*Math.cos(a),z=h.z+6.144*Math.sin(a);
      shrub(b,x,w.height(x,z)+1.293,z,2.222,2.53,i%2?0x5d6940:0x606d4e,detail);
    }
  }
}

export function industry(w,sites){
  for(const entry of works)mount(w,entry[0],entry[1],entry[2],false,worksModel(entry));
  for(const key of [[-352.95,793.05],[-307.2,767.7],[-280.35,770.3],[-265,755],[-234.95,739.1]])mount(w,key,1,4.788,false,loading);
  mount(w,160391565,1,4.549,false,autoCentre);
  mount(w,927603888,1,8.955,false,market);
  mount(w,383795751,2,8.112,false,depot);
  mount(w,982761181,2,8.134,false,depot);
  mount(w,383783708,2,8.279,false,depot);
  mount(w,982763825,1,3.344,false,loading);
  sites.push({x:-177.25,z:713.06,r:245,fn:parking});
}
