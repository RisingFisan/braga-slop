// Campo da Vinha / Praça Conde de Agrolongo. OSM footprints, DGT Ortofotos
// 2025 and the heritage description of the former Convento do Salvador.
// https://www.municipiosefreguesias.pt/ponto-de-interesse/40/lar-conde-de-agrolongo
// https://www.cm-braga.pt/pt/1201/conhecer/historia-e-patrimonio/patrimonio-cultural/patrimonio-estatuario/item/item-1-11969
import {setupRadical} from './radical.js';
import {TAU,frame,mix,rng} from '../core/math.js';
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {building,curtain,frontage} from '../scenery/modernkit.js';
import {hipRoof,pillar,opening,archRim,belfry,circle,stoneDoor,orb} from '../scenery/architecture.js';
import {jet} from './squares.js';

const both=[-1,1],rose=0xf5dfcc,plaster=0xf7eed4,limestone=0xd4c4a8,
  granite=0xb3a48d,pale=0xe6d7bf,weathered=0x938774,sash=0xf6f5e9,glass=0x648194,
  iron=0x3e403e,tiles=0xb25133,umber=0x845035,gilt=0xc4a965;
const lar=13337531,memorial=1433250967;
const south=Math.atan2(-6.8,104.5),east=Math.atan2(-53.1,-3.1),origin=frame(-241.3,-320.6,south);
const installed=new WeakSet();

export function setupVinha(w,sites){
  setupRadical(w,sites);
  const h=w.byId.get(lar),m=w.byId.get(memorial);
  if(!h||sites.some(s=>s.fn===salvador))return;
  sites.push({x:-190,z:-340,r:481,fn:salvador},{x:-171,z:-288,r:314,fn:square},
    {x:-114,z:-273,r:269,fn:easternSquare});
  if(installed.has(w))return;
  installed.add(w);
  for(const id of [185016783,185016805]){
    const stand=w.byId.get(id);
    if(stand)stand.style={color:0xe9e8dc,tex:S.stucco,modern:true,trim:0xc2bdb2,green:iron,
      balconies:false,shutter:false,shop:-1,awning:0,gallery:undefined};
  }
  // w1433250967 is the low rectangular structure faced with the commemorative
  // wall, directly behind OSM n7274740776. Keep its exact footprint.
  for(const [house,height] of [[h,13.43],[m,2.556]]){
    if(!house)continue;
    house.special=true;house.height=height;
    if(house===m)house.roof=false;
    for(const c of w.colliders.query(house.x,house.z,2))if(c.rings===house.rings)c.height=height;
  }
}
function square(b,w){
  monument(b,w);school(b,w);
  fountain(b,w,-174.6,-273.1,false);
  lawnEdges(b,w);
}
function easternSquare(b,w){
  fountain(b,w,-91.5,-276.9,true);
  pavilion(b,w);
}
function salvador(b,w){
  const block=w.byId.get(lar);
  if(!block)return;
  // The mapped main cloister and two smaller internal courtyards are kept
  // open to the sky. Arches and galleries face the enclosing courtyards.
  building(b,w,block,4.24,11.148,plaster,{
    roof:0xba694e,trim:granite,
    face(width,i,x,z,a,inner){
      if(!inner&&(i===14||i===15||i===16))return;
      const n=Math.max(1,Math.floor(width/3.384));
      if(width<1.713)return;
      if(inner===3){
        for(let j=0;j<n;j++){
          const u=((j+.5)/n-.5)*width,d=width/n-.454;
          opening(b,u,1.574,.052,d,4.69,0x443f3a);
          b.arc(u,6.264-d/2,.081,d/2,.157,.215,granite,11);
          b.box(u-d/2-.157,3.407,.081,.345,3.927,.304,limestone);
          b.panel(u,7.919,.057,d,2.808,0x60594d);
          b.box(u-d/2-.069,7.905,.119,.203,2.812,.204,granite);
          for(let k=0;k<6;k++)b.box(u+d*(k/6-.425),6.973,.123,.08,.793,.129,limestone);
        }
        b.box(0,7.394,.082,width,.173,.162,limestone);
        b.box(0,6.418,.149,width,.205,.448,granite);
      }else for(let j=0;j<n;j++){
        const u=((j+.5)/n-.5)*width;
        for(const y of [2.117,5.51,8.885]){
          b.panel(u,y,.015,1.368,2.105,granite,S.stone);
          b.panel(u,y,.032,1.144,1.902,sash,S.sash);
          b.box(u,y-1.071,.041,1.569,.132,.24,limestone);
        }
      }
      if(!inner&&width>4.33)hipRoof(b,0,11.227,-3.589,width+.269,7.441,1.744,tiles);
    }
  });
  for(const [x,z,width,depth,a] of [[-169.3,-367.15,32.6,12.67,-.057],
    [-181.75,-350.04,13.254,24.166,-.05],[-223.14,-354.53,26.848,10.96,-.021],
    [-210.55,-354.268,10.509,43.876,-.052],[-196.86,-357.574,16.299,7.028,-.02]]){
    b.in(x,15.419,z,a,()=>hipRoof(b,0,0,0,width,depth,1.962,tiles));
  }
  b.in(-185.993,14.286,-367.763,south,()=>{
    b.box(0,1.549,0,5.084,3.124,5.084,limestone,S.stone);
    belfry(b,0,3.117,0,5.138,granite);
  });
  b.in(-164.607,w.height(-164.607,-350.343),-350.343,south,()=>{
    b.cyl(0,.307,0,1.672,1.905,.69,granite,10);
    b.cyl(0,.659,0,1.451,1.518,.118,0x609898,10,S.water);
    b.lathe(0,.716,0,[[0,.337],[.686,.151],[.976,.731],[1.046,.76],[1.079,.238],[1.449,.102]],limestone,10);
  });
  southFacade(b,w);easternEnd(b);
  frontageGarden(b,w);
}

// The shallow granite hood stops at the fanlight. The jambs are mostly
// plaster on the long bays and dressed granite on the projecting ones.
function fan(b,x,y,z,width,height,curve=.23,deep=false,tone=glass){
  const half=width/2,spring=y+height-curve;
  b.panel(x,(spring+y)*.5,z,width,spring-y+.012,tone);
  for(let i=0;i<8;i++){
    const p=t=>[x+Math.cos(t)*half,spring+curve*Math.sin(t),z];
    b.tri([x,spring,z],p(i*TAU/16),p((i+1)*TAU/16),tone);
  }
  b.arc(x,spring,z+.017,half,.162,.137,granite,9,curve);
  for(const s of both){
    b.box(x+s*(half+.068),spring-.128,z+.023,.289,.188,.208,limestone);
    const h=deep?spring-y:.288;
    b.box(x+s*(half+.071),spring-h/2,z+.002,.149,h,.157,granite);
    b.panel(x+s*(half-.023),(spring+y)*.5,z+.036,.055,spring-y,sash);
  }
  b.box(x,y-.088,z+.021,width+.48,.163,.355,limestone,S.stone);
  b.panel(x,y+height*.501,z+.031,.069,height,sash);
  b.panel(x,spring-.193,z+.04,width,.067,sash);
  b.panel(x,y+height*.421,z+.039,width,.033,sash);
}
function floral(b,x,y,z,width,h=.334){
  b.panel(x,y,z,width,h,0x914334);
  const n=Math.max(2,Math.floor(width/.62));
  for(let i=0;i<n;i++){
    const u=x+((i+.5)/n-.5)*width,r=.29*h;
    for(let s of both){
      b.tri([u,y,z+.014],[u+s*.273,y-r*.836,z+.014],[u+s*.151,y+r,z+.014],sash);
      b.tri([u,y,z+.014],[u+s*.151,y+r,z+.014],[u+s*.273,y-r*.836,z+.014],sash);
    }
    b.panel(u,y+.039,z+.028,.075,.075,0xffd393);
  }
}
function cornice(b,width,h,frieze=false){
  b.box(0,h-.204,.055,width+.465,.187,.546,weathered,S.stone);
  b.box(0,h-.059,.076,width+.543,.115,.611,pale);
  b.box(0,h+.025,.053,width+.596,.067,.652,tiles);
  if(!frieze)return;
  for(let i of [-1,0,1]){
    const x=i*width*.454;
    for(const s of both)b.box(x+s*.173,h-.513,.137,.157,.586,.225,limestone);
    if(i===0)continue;
    floral(b,x*.5,h-.526,.057,Math.abs(x)-.601);
  }
}
function ashlar(b,width,h=4.625){
  for(const s of both)for(let i=0;i<8;i++){
    const d=i%2?.631:.442;
    b.box(s*(width-d)*.5,h*(i+.5)/8,.006,d,h/8-.032,.11,limestone,S.stone);
  }
}
function portico(b){
  // Separate return pillars, short voussoirs and pierced railings on the
  // round balcony of the Art Nouveau entrance.
  const mahogany=0x5b3931;
  opening(b,0,.604,.044,2.38,3.073,mahogany);
  b.panel(0,1.746,.079,2.127,2.28,0x493327,S.door);
  b.panel(0,2.123,.094,1.937,1.17,0x293f4f,S.glass);
  b.box(0,1.832,.139,.084,2.397,.088,mahogany);
  for(const s of both){
    b.box(1.562*s,2.194,.058,.332,1.619,.064,0x475352,S.glass);
    b.box(1.562*s,2.184,.101,.034,1.691,.038,iron);
    b.ell(.167*s,1.752,.193,.041,.108,.043,gilt,8,4);
    pillar(b,s*1.336,.371,1.633,.203,2.263,limestone,true);
    pillar(b,s*1.943,.33,.673,.245,2.592,limestone);
    b.beam([s*1.338,2.838,1.627],[s*1.974,2.838,.572],.239,.239,limestone);
    b.box(s*1.983,3.407,.584,.248,1.06,.269,granite);
    b.box(s*1.344,3.641,1.646,.204,1.457,.197,limestone);
    b.beam([s*1.344,3.398,1.644],[s*1.831,3.398,.664],.188,.192,limestone);
    b.box(s*1.812,.689,.837,.292,.675,1.629,granite,S.stone);
  }
  b.arc(0,2.838,1.644,1.273,.226,.399,limestone,16,.603);
  b.cyl(0,4.418,.347,2.147,2.006,.251,granite,28,S.stone,0,.827);
  b.cyl(0,4.586,.347,2.242,2.201,.136,pale,28,0,0,.827);
  for(let i=0;i<=24;i++){
    const p=(j,y)=>[Math.cos(j*TAU/48)*2.099,y,.347+Math.sin(j*TAU/48)*1.721];
    b.beam(p(i,4.602),p(i,5.531),i%6?.041:.122,i%6?.043:.134,i%6?iron:limestone);
    if(i)for(let y of [4.752,5.371,5.518])b.beam(p(i-1,y),p(i,y),.048,.053,iron);
    if(i%2&&i<24)b.beam(p(i-1,4.78),p(i,5.32),.036,.039,iron);
    if(!(i%2)&&i)b.beam(p(i-1,5.32),p(i,4.78),.037,.039,iron);
  }
  for(const s of both){
    fan(b,s*.972,4.626,.102,.724,2.535,.112,false,0x536e7d);
    pillar(b,s*1.641,4.627,.285,.178,2.429,limestone,true);
    b.box(s*.596,7.877,.348,.224,1.563,.678,limestone);
  }
  fan(b,0,4.631,.114,1.124,2.718,.181,true);
  floral(b,0,8.118,.054,3.421,.653);
  // Upper serliana, with narrow side lights and a wrought-iron guard.
  for(const s of both){
    fan(b,s*1.129,8.913,.118,.681,1.731,.09,true,0x4c5f6b);
    b.box(s*1.32,8.582,.425,.228,.61,.785,granite);
  }
  fan(b,0,8.918,.108,1.248,2.48,.622,true);
  b.arc(0,10.384,.181,1.618,.342,.425,limestone,16,1.555);
  b.box(0,12.396,.178,.296,.985,.466,granite);
  b.box(0,8.814,.374,3.62,.21,1.037,limestone,S.stone);
  for(const y of [9.126,9.698])b.box(0,y,.843,3.511,.058,.062,iron);
  for(let i=-9;i<=9;i++)b.box(i*.19,9.285,.852,.034,.865,.047,iron);
  for(let i=-4;i<=4;i++)b.arc(i*.38,9.417,.873,.118,.033,.039,iron,9,.216,0,TAU);
}
function larEntrance(b){
  for(const s of both){
    fan(b,s*4.867,1.677,.053,1.095,2.103,.548,false);
    fan(b,s*4.867,5.367,.053,1.092,2.129);
    for(const t of both)fan(b,s*4.867+t*.599,9.667,.053,.913,1.921);
  }
  ashlar(b,14.379,4.52);
  b.box(0,4.495,.063,14.4,.221,.245,limestone);
  portico(b);
  words(b,3.51,1.37,.147,1.021,.191,'LAR',iron,2);
  words(b,4.726,1.076,.147,3.561,.188,'CONDE DE AGROLONGO',iron,2);
  b.poly([[-1.653,13.07],[1.653,13.07],[1.653,14.089],[0,14.557],[-1.653,14.089]],-.053,.607,limestone);
  for(const s of both){
    b.beam([0,14.538,.14],[s*1.695,14.067,.14],.151,.41,granite);
    b.box(s*1.562,13.649,.226,.169,.922,.27,granite);
    b.box(s*1.91,13.411,.093,.473,.611,.416,granite);
    orb(b,s*1.901,13.552,.115,.486,granite);
  }
  for(const [text,y,width] of [['LAR',14.067,1.155],['CONDE DE',13.775,2.164],['AGROLONGO',13.479,2.725]]){
    words(b,0,y,.276,width,.228,text,iron,2,2.445);
  }
}
function turret(b,h,eastEnd=false){
  const lower=eastEnd?1.908:1.336;
  for(let i=-1;i<=1;i++){
    fan(b,i*1.526,lower,.077,1.014,eastEnd?2.206:2.435,.189,true);
    fan(b,i*1.526,eastEnd?5.527:5.511,.077,1.248,eastEnd?3.673:2.306,.624,true);
    if(!eastEnd)fan(b,i*1.526,9.584,.077,1.245,2.382,.624,true);
  }
  for(let y of eastEnd?[4.917]:[4.506,8.638])b.box(0,y,.053,8.77,.199,.221,limestone);
  ashlar(b,8.738);
  if(eastEnd){
    b.box(0,h-1.066,.028,8.71,.085,.131,granite);
    for(let i=-1;i<=1;i++)b.box(i*2.424,h-.718,.107,.118,.881,.199,granite);
  }
}
function lateralBay(b,width,h){
  for(let i=-2;i<=2;i++){
    const x=i*(width-.249)/5;
    for(const y of [1.341,5.371,9.374]){
      fan(b,x,y,.041,1.036,2.347,.193);
      b.box(x,y+2.55,.085,.18,.327,.205,granite);
    }
    if(i<2)floral(b,x+(width-.249)/10,11.603,.018,(width-.249)/5-1.529,.219);
  }
  b.box(0,4.461,.029,width,.128,.16,limestone);
  b.box(0,h-.523,.061,width,.116,.173,pale);
}


// Lateral entrance of the convent church. A cross in a stone ring crowns
// the gable. The medallions follow the archivolt over the tripartite window.
function chapel(b){
  const wood=0x5c3c2b;
  b.box(0,5.318,.134,8.676,12.58,.44,rose,S.stucco);
  b.poly([[-4.34,11.47],[4.34,11.47],[0,14.151]],.094,.624,rose,S.stucco);
  b.in(0,0,.389,0,()=>{
    b.box(0,-.077,.042,8.718,2.426,.401,granite,S.stone);
    opening(b,0,.079,.299,3.141,4.413,wood);
    b.panel(0,1.596,.32,3.048,3.342,0x775949,S.door);
    b.box(0,1.658,.368,.067,3.274,.082,iron);
    archRim(b,0,2.937,.432,1.579,.337,.331,granite,16);
    for(const s of both){
      b.box(s*1.739,1.514,.405,.363,2.992,.414,limestone,S.stone);
      for(let i=0;i<8;i++)b.box(s*1.722,i*.322+.326,.532,.425,.276,.243,granite,S.stone);
      b.box(s*2.569,2.917,.426,2.173,.137,.597,limestone);
      pillar(b,s*3.667,-.164,.331,.737,7.828,limestone);
      pillar(b,s*3.691,8.02,.294,.437,2.932,granite,true);
      orb(b,s*3.69,11.269,.352,.642,limestone);
      circle(b,s*2.299,4.026,.295,.451,granite);
      b.arc(s*2.299,4.026,.381,.349,.067,.115,pale,14,.349,0,TAU);
      b.box(s*2.299,4.026,.374,.108,.54,.097,weathered);
      b.box(s*2.299,4.026,.374,.54,.108,.097,weathered);
      b.beam([s*4.29,11.62,.175],[0,14.156,.175],.342,.716,granite);
      b.beam([s*3.988,11.344,.16],[0,13.691,.16],.105,.294,pale);
      b.beam([s*3.102,11.329,.101],[0,13.221,.101],.119,.214,limestone);
    }
    b.box(0,5.217,.252,4.324,.335,.688,granite,S.stone);
    for(let i=-4;i<=4;i++)b.box(i*.445,5.464,.508,.182,.197,.193,limestone);
    b.arc(0,7.581,.21,2.403,.202,.392,granite,24,2.273);
    for(let i=0;i<=6;i++){
      const a=i*TAU/12;
      b.cyl(2.799*Math.cos(a),7.581+2.647*Math.sin(a),.177,.077,.079,.349,limestone,6);
      b.arc(2.79*Math.cos(a),7.581+2.635*Math.sin(a),.192,.243,.088,.192,limestone,10,.243,0,TAU);
    }
    fan(b,0,5.597,.088,1.718,3.554,.849,true,0x485462);
    for(const s of both)fan(b,s*1.448,5.597,.088,.768,2.442,.213,true,0x485462);
    for(let j=0;j<4;j++)b.arc(.187*Math.cos(j*TAU/4),11.74+.187*Math.sin(j*TAU/4),.178,.134,.093,.233,granite,10,.134,0,TAU);
    b.box(0,14.249,.191,.739,.395,.52,granite);
    b.box(0,14.935,.191,.158,1.318,.196,limestone);
    b.box(0,15.067,.191,1.064,.156,.198,limestone);
    b.arc(0,15.068,.186,.399,.121,.192,granite,18,.399,0,TAU);
  });
}
function churchSide(b,width,n){
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*width/n;
    const c=0x56493d;
    opening(b,x,3.499,.066,1.117,4.997,c);
    b.arc(x,7.935,.135,.565,.197,.25,limestone,12);
    b.box(x,3.441,.067,1.373,.129,.324,granite);
    for(const s of both)b.box(x+s*.575,5.719,.105,.087,4.428,.121,granite);
    for(let k=1;k<11;k++)b.panel(x,3.538+k*.397,.099,1.019,.032,0x887968);
    b.panel(x,5.852,.103,.057,4.554,iron);
  }
  for(const y of [2.015,7.959,10.11])b.box(0,y,.051,width,.14,.233,limestone);
  for(let j=0;j<n+1;j++)b.box(width*(j/(n+1)-.5)+.791,9.957,.079,.165,.758,.154,granite);
}
function southFacade(b,w){
  // The change in grade is more than 3 m between the western end by the
  // Pópulo and the southeast corner. Keep each storey horizontal.
  const fronts=[
    [0,8.823,13.396,.599,'turret'],[8.823,26.649,12.97,.297,'row'],
    [26.649,41.028,13.153,.713,'door'],[41.028,58.825,12.97,.246,'row'],
    [58.825,67.628,13.396,.581,'turret'],[67.628,71.264,10.981,.179,'chapel'],
    [71.264,79.918,11.497,.488,'portal'],[79.918,83.842,10.986,.199,'chapel'],
    [83.842,95.894,11.174,.207,'choir'],[95.894,104.721,11.986,.494,'end']
  ];
  for(const [a,d,h,project,part] of fronts){
    const x=(a+d)*.5,width=d-a;
    // The west block has three registers and the chapel and east block two.
    const church=a>67,level=church?5.739:4.171;
    const [X,Z]=origin(x,project);
    b.in(X,level,Z,south,()=>{
      b.box(0,(h-2.287)*.5,-1.421,width+.014,h+2.287,2.844,part==='chapel'||part==='choir'?rose:plaster,S.stucco,3.792);
      // The foundation is deeper at the Pópulo end.
      const k=part==='end'?1.44:part==='chapel'||part==='choir'?2.04:.795;
      b.box(0,k/2-1.135,.005,width+.027,k+2.27,.146,granite,S.granite);
      b.box(0,k,.063,width+.059,.155,.265,limestone);
      if(part!=='portal')cornice(b,width,h,part==='turret'||part==='door');
      if(part==='door')larEntrance(b);
      if(part==='turret')turret(b,h);
      if(part==='end')turret(b,h,true);
      if(part==='row')lateralBay(b,width,h);
      if(part==='portal')chapel(b);
      if(part==='chapel'||part==='choir')churchSide(b,width,part==='choir'?3:1);
      const depth=part==='door'||part==='turret'?11.31:9.927;
      const roof=part==='turret'||part==='door'||part==='end'||part==='portal';
      if(roof){
        b.box(0,h-1.808,-depth*.5,width,3.587,depth-.077,part==='portal'?rose:plaster,S.stucco);
        hipRoof(b,0,h+.062,-depth*.5,width+.294,depth+.283,part==='portal'?2.331:1.829,tiles);
      }else{
        b.box(0,h-1.01,-depth*.5,width,1.97,depth-.118,plaster,S.stucco);
        hipRoof(b,0,h+.026,-depth*.5,width+.218,depth+.282,1.926,tiles);
      }
    });
  }
}
function easternEnd(b){
  // The long return towards gnration has its own gateway and two end towers.
  const x=-136.8,z=-327.4;
  b.in(x,6.21,z,east,()=>{
    for(const [a,d,type] of [[0,9.01,0],[9.01,20.339,1],[20.339,32.216,2],[32.216,44.141,1],[44.141,53.188,0]]){
      const width=d-a,h=type===1?10.053:11.42;
      b.in((a+d)/2,0,type===1?.113:.455,0,()=>{
        b.box(0,h/2-.843,-.693,width+.023,h+1.686,1.386,plaster,S.stucco);
        b.box(0,.02,.023,width,2.218,.09,granite,S.stone);
        b.box(0,4.481,.071,width,.213,.255,limestone);
        b.box(0,1.147,.074,width,.165,.184,limestone);
        cornice(b,width,h);
        if(type===1){
          for(let i=-1.5;i<2;i++){
            const x=i*width/4;
            fan(b,x,1.573,.054,1.632,2.327,.435,true);
            fan(b,x,5.316,.064,1.753,3.172,.444,true);
            b.box(x,8.867,.019,.157,.488,.144,granite);
          }
          b.box(0,9.24,.058,width,.153,.174,limestone);
        }else if(type===0){
          ashlar(b,width,4.429);
          stoneDoor(b,0,.163,.119,2.168,3.612,granite,true);
          for(let i=-1;i<=1;i++)fan(b,i*1.094,5.06,.091,.804,1.953,.087,true);
          opening(b,0,7.356,.081,3.254,1.783,glass);
          b.arc(0,7.526,.151,1.652,.193,.262,granite,18);
          for(const s of both)b.box(s*.552,8.141,.186,.167,1.691,.191,limestone);
        }else{
          stoneDoor(b,0,.344,.108,1.91,2.914,granite);
          for(const s of both){
            fan(b,s*3.765,1.767,.071,1.134,2.137,.566,true);
            fan(b,s*2.555,5.117,.063,1.268,2.966,.618,true);
            fan(b,s*4.012,8.648,.064,.85,1.688,.188,true);
          }
          fan(b,0,4.704,.051,2.012,3.838,1.002,true);
          for(let i=-1;i<=1;i++)fan(b,i*1.204,8.973,.07,.831,i===0?2.104:1.735,.41,true);
          b.arc(0,10.179,.092,2.291,.306,.461,granite,18,1.858);
          b.box(0,4.548,.401,3.722,.186,.949,granite);
          for(let i=-7;i<=7;i++)b.box(i*.232,5.053,.852,.042,.901,.043,iron);
          b.box(0,5.448,.853,3.44,.062,.059,iron);
        }
        b.box(0,h-1.391,-6.381,width+.015,2.737,12.694,plaster,S.stucco);
        hipRoof(b,0,h+.11,-6.486,width+.293,13.33,1.787,tiles);
      });
    }
  });
}


function planeTree(b,x,y,z,seed,h){
  const first=b.tex.length,r=rng(seed);
  b.cyl(x,y+1.251,z,.091,.133,2.607,0x67503d,7);
  for(let i=0;i<5;i++){
    const a=TAU*(i+r()*.238)/5;
    const dx=Math.cos(a),dz=Math.sin(a);
    const k=h*(.573+.058*r()),q=[x+dx*.79,y+k,z+dz*.74];
    b.beam([x,y+1.799,z],q,.113,.113,0x5c513f);
    b.beam(q,[x+dx*1.285,y+h*.807,z+dz*.998],.077,.07,0x635444);
    b.ell(x+dx*.885,y+h*.727+r()*.399,z+dz*.817,.931+r()*.213,h*.212,1.034,i%2?0x5a824c:0x537a42,7,5,.207);
  }
  b.ell(x,y+h*.846,z,1.294,h*.177,1.308,0x719557,8,4,.36);
  b.cutaway(first);
}
function frontageGarden(b,w){
  const pos=(u,v,h=0)=>{
    const [x,z]=origin(u,v);
    return [x,w.floor(x,z,null)+h,z];
  };
  for(const [a,d] of [[.375,31.709],[35.989,73.55],[77.695,104.494]]){
    const n=Math.ceil((d-a)/2.628);
    for(let i=0;i<n;i++){
      const p=mix(a,d,i/n),q=mix(a,d,(i+1)/n),v=1.293;
      b.face(pos(p,.167,.099),pos(p,v,.15),pos(q,v,.15),pos(q,.167,.099),0x8ea454,S.grass);
      b.beam(pos(p,v,.105),pos(q,v,.105),.153,.127,limestone);
      for(const h of [.319,.827])b.beam(pos(p,v,h),pos(q,v,h),.034,.046,iron);
      for(let j=0;j<11;j++){
        const u=mix(p,q,j/11);
        b.beam(pos(u,v,.159),pos(u,v,j?.914:1.021),j?.027:.048,j?.027:.048,iron);
      }
    }
  }
  for(const u of [10.929,23.991,44.331,57.273,64.974,70.583,83.542,92.808,100.241]){
    planeTree(b,...pos(u,1.032),Math.round(71*u),u<66?4.186:4.639);
  }
  const [x,z]=origin(33.839,.713);
  b.in(x,0,z,south,()=>{
    const y=4.775,step=(y-w.floor(...origin(33.839,3.367),null))/5;
    for(let j=0;j<5;j++)b.box(0,y-step*(j+.5),1.517+j*.264,3.12+j*.132,step+.023,.289,limestone,S.stone);
    b.box(0,y-.365,.739,3.165,.73,1.535,granite,S.stone);
    b.box(0,y-.129,1.371,3.3,.309,.412,limestone,S.stone);
    for(const s of both){
      b.beam([s*1.479,y+.579,1.177],[s*1.756,y-4*step+.544,2.621],.041,.039,iron);
      for(let i=0;i<8;i++){
        const t=i/7;
        b.box(s*mix(1.479,1.756,t),y+.24-4*t*step,1.177+t*1.444,.027,.654,.041,iron);
      }
    }
  });
  b.in(...pos(75.594,.74),south,()=>{
    b.prop?.('stoneLowSeat',0,0,.70);
    for(let i=0;i<2;i++)b.box(0,.168-i*.111,.514+i*.252,3.475+i*.108,.161,.417,granite,S.stone);
  });
}


// The bronze portrait and the white wall are on the southern face.
// https://www.cm-braga.pt/archive/img/Busto_Jose_Francisco_CorreiaA.jpg
function monument(b,w){
  const h=w.byId.get(memorial);
  if(!h)return;
  const bronze=0x323837,verdigris=0x48716b,highlight=0x5e625a;
  building(b,w,h,h.ground,2.644,0xf7f6ef,{roof:0xaeada7,trim:0xf9f9f4});
  b.in(-167.95,h.ground,-289.56,-.05,()=>{
    b.box(0,1.031,.083,7.976,3.181,.153,0xf8f8f3,S.stucco);
    b.box(0,2.643,.05,8.059,.063,.272,0xfafaf2);
    b.box(-3.381,1.871,.184,.539,.539,.071,bronze);
    b.in(-3.381,1.865,.193,0,()=>{
      b.poly([[-.145,.116],[.145,.116],[.121,-.086],[0,-.183],[-.121,-.086]],.033,.054,highlight);
      for(let i=-1;i<=1;i++)b.box(i*.073,0,.074,.032,.087,.022,iron);
      for(let i=-2;i<=2;i++)b.box(i*.057,.146,.069,.032,.069,.046,0x73736a);
    });
    const text=[['JOSÉ FRANCISCO CORREIA',.071,2.069],['CONDE DE AGROLONGO',.058,1.993],
      ['14-02-1853 · 15-04-1929',.05,1.924],['BENEMÉRITO DO LAR CONDE DE AGROLONGO',.042,1.796],
      ['IGREJA DO SALVADOR',.042,1.733]];
    for(const [s,t,y] of text)words(b,-2.083,y,.176,1.899,t,s,bronze,2,1.674);
    b.box(2.159,1.247,.189,1.747,2.473,.094,bronze);
    const random=rng(90);
    for(const s of both){
      b.box(2.159+.594*s,1.275,.233,.552,2.406,.066,0x38413f);
      for(let i=0;i<24;i++){
        const x=2.159+s*(.348+random()*.443),y=.132+random()*2.192;
        b.tri([x-.066,y,.275],[x+.083,y+.058,.276],[x+.019,y+.184,.272],y<.507?verdigris:i%2?0x46514f:0x313d3b);
      }
    }
    b.box(0,.026,.441,7.983,.223,.62,0x75914a,S.grass);
    b.box(0,.049,.794,7.993,.128,.139,0xbbbaab);
    b.in(2.159,.031,.433,0,()=>{
      b.box(0,.651,0,.588,1.302,.394,bronze,S.stucco);
      for(let i=0;i<5;i++)b.panel(0,.544+i*.146,.201,.56,.052,0x252e2f);
      b.box(0,1.319,0,.621,.043,.388,highlight);
      // Cutaway waistcoat and sash, collar, bow tie, curled moustache.
      b.lathe(0,1.334,0,[[0,.312],[.303,.378],[.424,.323],[.511,.143]],bronze,12,.574);
      for(const s of both){
        b.beam([s*.208,1.746,.11],[0,1.46,.21],.061,.055,highlight);
        b.beam([s*.081,1.804,.123],[s*.105,1.748,.151],.057,.069,0x73766e);
        b.ell(s*.035,1.716,.199,.043,.027,.014,0x232e2e,7,4);
      }
      for(let i=0;i<3;i++)b.beam([-.252+i*.043,1.733,.161],[-.145+i*.037,1.377,.204],.023,.031,0x68665c);
      b.cyl(0,1.829,0,.079,.095,.15,bronze,10);
      b.ell(0,2.015,.026,.153,.197,.153,0x52534e,13,9);
      b.ell(0,2.116,.003,.151,.114,.154,bronze,13,6);
      b.ell(0,1.967,.165,.027,.048,.045,0x757567,8,4);
      for(const s of both){
        b.ell(s*.148,1.988,.029,.026,.049,.025,highlight,7,4);
        b.ell(s*.065,2.015,.16,.031,.013,.012,0x212523,7,4);
        b.ell(s*.035,1.924,.165,.049,.019,.018,bronze,8,5);
        b.beam([s*.021,2.039,.176],[s*.101,2.052,.137],.014,.016,bronze);
      }
    });
  });
}
// Cut the ground-floor glazing around each live shop, leaving its complete
// sign, doorway, canopy and door interaction in the standard storefront pass.
function glassBesideShop(b,w,h,x,z,a,d,high,c){
  const front=w.stores?.query(x,z,d/2+.931).find(p=>p.h===h&&Math.cos(a-p.s.a)>.972);
  if(!front)return;
  const s=front.s,offset=(s.tx-x)*Math.cos(a)+(s.tz-z)*Math.sin(a),w2=s.width/2+.328;
  for(const [lo,hi] of [[-d/2,offset-w2],[offset+w2,d/2]]){
    if(hi-lo<.44)continue;
    curtain(b,(lo+hi)/2,.427,.333,hi-lo,high-.424,Math.ceil((hi-lo)/1.293),2,0x899798,c);
    b.box((lo+hi)/2,high-.122,.193,hi-lo,.266,.477,0x9ca49f);
  }
  b.box(0,high+.022,.166,d,.153,.553,0xa69e8f);
}
function school(b,w){
  const h=w.byId.get(185016783);
  if(!h)return;
  // Preserve Camada's shopfront and doorway below the language school.
  frontage(b,h.rings,h.ground,(d,i,x,z,a)=>{
    if(d<1.38)return;
    const start=i===9?4.618:.561;
    curtain(b,0,start,.332,d+.012,h.height-start-.31,Math.ceil(d/1.557),i===9?5:7,0x98a3a4,0x6786a8);
    b.box(0,h.height-.131,.136,d+.062,.297,.714,0xe6e5dc);
    for(const y of [5.585,9.717,13.877])b.box(0,y,.287,d+.101,.117,.208,0xaab4ba);
    if(i===9){
      glassBesideShop(b,w,h,x,z,a,d,start,0x657a8b);
      b.box(.013,8.124,.447,9.652,1.538,.189,0x22284b);
      words(b,0,8.136,.558,8.767,.654,'Wall Street English',sash,2);
    }
  });
  const a=-.432;
  for(let i=0;i<4;i++){
    const [x,z]=frame(-213.7,-285.63,-.089)(i*4.932,0),y=w.floor(x,z,null);
    if(w.paving.typeAt(x,z)!==9||w.blocked(x,z,.9))continue;
    b.in(x,y,z,a,()=>{
      b.box(0,.219,0,1.736,.507,1.093,granite,S.stone);
      b.box(0,.481,0,1.822,.122,1.163,pale);
      b.box(0,.546,0,1.651,.034,.984,0x4c6038);
      for(let j=0;j<3;j++)b.ell(j*.522-.521,.738,0,.418,.334,.36,j%2?0x6a8c3d:0x8caa45,7,4);
    });
  }
}
function fountain(b,w,x,z,large){
  const water=w.hydro.at(x,z);
  if(!water)return;
  const ring=w.areas.query(x,z,1).find(p=>p.kind===1&&Math.hypot(p.x-x,p.z-z)<.6)?.rings[0];
  if(!ring)return;
  for(let i=0;i<ring.length;i+=2){
    const j=(i+2)%ring.length,ar=[ring[i],ring[i+1]],br=[ring[j],ring[j+1]];
    const slab=(q,off)=>[q[0],w.height(...q)+off,q[1]];
    b.beam(slab(ar,.024),slab(br,.024),.204,.198,granite,S.stone);
    b.beam(slab(ar,.098),slab(br,.098),.095,.272,pale);
  }
  b.in(x,water.y+.026,z,large?-.061:-.421,()=>{
    if(large){
      for(let i=-2;i<=2;i++)for(let j=-4;j<=4;j++){
        const u=i*1.163,v=j*1.244;
        b.cyl(u,.016,v,.067,.097,.044,iron,6);
        jet(b,u,.051,v,u+.045,v+.168,1.833-.17*(Math.abs(i)+Math.abs(j)),6);
      }
    }else{
      for(let i=-2;i<=2;i++){
        const u=.408*i;
        jet(b,u,.048,-.408,u+.018,.46,.657-.094*Math.abs(i),8);
      }
    }
  });
}


function lawnEdges(b,w){
  // These long raised strips are broken by pedestrian crossings, park
  // entrances and the bus stops. Use the actual lawn edges and open gaps.
  for(const area of w.areas.query(-166,-294,58)){
    if(area.kind!==3||area.z> -289||area.z< -308||area.x< -218||area.x> -101)continue;
    const ring=area.rings[0];
    for(let i=0;i<ring.length;i+=2){
      const j=(i+2)%ring.length,x=ring[i],z=ring[i+1],X=ring[j],Z=ring[j+1];
      const n=Math.ceil(Math.hypot(X-x,Z-z)/2.07),a=k=>[mix(x,X,k/n),mix(z,Z,k/n)];
      for(let k=0;k<n;k++){
        const [u,v]=a(k+.5);
        if(w.paving.typeAt(u,v)===4||Math.hypot(u+182.11,v+303.33)<2.646)continue;
        const p=j=>{const [U,V]=a(j);return [U,w.height(U,V)+.136,V]};
        b.beam(p(k),p(k+1),.266,.267,0xd4cab8,S.stone);
      }
    }
  }
  for(const [x,z] of [[-211.8,-299.8],[-172.4,-301.8],[-151.7,-303.09]]){
    const y=w.height(x,z);
    b.in(x,y,z,-.052,()=>{
      b.box(0,.162,0,2.218,.29,1.56,0x939187);
      b.box(0,.333,0,2.333,.092,1.662,pale);
      b.box(0,.401,0,1.916,.061,1.267,0x797e78);
    });
  }
}
function pavilion(b,w){
  const h=w.byId.get(185016805);
  // A canopy returns around the glass kiosk. The mapped Nova door is on
  // the south side. Keep the full approach and shop sign clear.
  if(h)frontage(b,h.rings,h.ground,(d,i,x,z,a)=>{
    if(d<1.416)return;
    b.box(0,4.981,.141,d+.053,.28,.892,0xe7e5dd);
    if(i===10){
      glassBesideShop(b,w,h,x,z,a,d,4.658,0x687d7a);
      b.box(0,4.179,.227,d,.517,.483,0x585f5c);
      return;
    }
    curtain(b,0,.392,.243,d,4.204,Math.max(1,Math.round(d/1.716)),2,0x444d4c,0x687d7a);
  });
  for(const [x,z,h] of [[-132.6,-292.68,5.235],[-125.579,-293.146,5.52],
    [-114.214,-294.191,5.122],[-132.391,-265.022,7.914],[-126.426,-265.543,7.526],
    [-119.821,-266.033,7.678],[-113.061,-266.538,7.325]]){
    if(w.paving.typeAt(x,z)>=0)continue;
    planeTree(b,x,w.height(x,z),z,Math.round(-x*109),h);
  }
  // Slim pergola and stepped granite seating on the broad fountain margin.
  for(const [x,z,a] of [[-101.491,-276.2,1.511],[-81.481,-277.747,1.511]]){
    const point=frame(x,z,a);
    for(let i=-1;i<=1;i++){
      const [x0,z0]=point(i*4.771,0),y=w.floor(x0,z0,null);
      if(w.paving.typeAt(x0,z0)!==9||w.blocked(x0,z0,.51))continue;
      b.in(x0,y,z0,a,()=>{
        b.prop?.('stoneStepSeat',0,0,.519);
        b.box(0,1.846,0,.17,3.717,.172,0x586365);
        b.box(0,3.69,0,.184,.174,4.182,0x687574);
        for(const s of both){
          b.box(0,3.725,s*1.889,4.805,.188,.186,0x839593);
          b.cyl(0,3.57,s*1.537,.084,.136,.181,0xe7ecd9,7);
        }
        b.box(0,.223,.519,3.439,.458,.538,granite,S.stone);
        b.box(0,.459,.519,3.526,.106,.667,pale);
      });
    }
  }
}
