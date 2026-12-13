// Rua Cidade do Porto · commercial frontage and the industrial compounds
// on either side of the road heading from Maximinos towards Ferreiros.
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {tint} from '../../render/geometry.js';
import {frame,hash,mix,clamp} from '../../core/math.js';
import {building,curtain,slidingDoors,roofServices,railing,streetLight,horizontal,frontage} from '../../scenery/modernkit.js';
import {installBlock,photoWindow,shopBay,apartmentDoor,snow,ivory,brick,concrete,quartz,anthracite,aluminium,dark,rail,sand,apartment,bronze} from '../../scenery/blocks.js';
import {parasol} from '../../scenery/props.js';
const both=[-1,1],wine=0xbc3e35,red=0xda292b,navy=0x143968,teal=0x187577,ochre=0xd6ac7d,
  china=0xdee0e1,limestone=0xd1beb1,pink=0xe0b595,graphite=0x46474a,
  clay=0xb76445,cavity=0x31383e,dove=0xcdc6ba,blue=0x205486,sage=0x859272,lemon=0xe5ca80;

import {circle} from '../../scenery/architecture.js';

// Satellite infill uses no OSM identifier. Select a piece by centre rather
// than by its position in the packed table, which may change on refresh.
const infill=(w,x,z)=>w.allBuildings.find(h=>!h.id&&Math.abs(h.x-x)<1.07&&Math.abs(h.z-z)<1.07);
function shed(w,id,H,angle,wall=concrete,roof=0xd4d3ca,extra={}){
  return installBlock(w,id,{floors:1,wall,base:H-.193,parapet:.193,tex:S.ribbed,trim:quartz,
    roof,angle,model:industrial,...extra});
}
function industrial(b,w,h,d){
  const o=h.block,g=h.ground,H=h.height;
  building(b,w,h,g,H,o.wall,{trim:o.trim,roof:o.roof,tex:o.tex,face:(L,i,X,Z,A,inner,lo)=>{
    if(inner||L<2.1)return;
    const custom=o.panels?.includes(i);
    if(!custom){
      b.panel(0,lo+(1.335-lo)*.5,.019,L,1.335-lo,tint(o.wall,.82),S.stone,L/4,.9);
      if(d<3&&L>4.5){
        const N=Math.max(1,Math.round(L/5.46));
        for(let j=0;j<N;j++){
          const u=(j+.5-N/2)*L/N;
          if(o.doors?.includes(i)&&L/N>3.1&&H>3.52){
            const y=w.height(X+Math.cos(A)*u,Z+Math.sin(A)*u)-g;
            const width=Math.min(L/N-.54,4.38),height=Math.min(H-.61-y,4.25);
            if(height>2){
              b.panel(u,y+height*.5,.038,width+.162,height+.133,graphite);
              b.panel(u,y+height*.5,.063,width,height,o.roll||0xa1a3a5,S.blind,width/2.5,height/2.55);
              if(d<2){
                for(let l of [-1,0,1])b.panel(u+width*.284*l,y+height*.68,.091,width*.24,.338,0x243b46,S.glass);
                b.panel(u,y+.216,.081,width,.27,graphite);
              }
            }
          }else if(L>9&&!o.blank?.includes(i)){
            b.panel(u,H-1.153,.047,L/N-.601,.943,0x4d6370,S.glass);
            if(d<2){
              b.box(u,H-1.692,.016,L/N-.461,.104,.168,quartz);
              for(let k of [-1,0,1])b.panel(u+L*.215*k/N,H-1.153,.072,.062,.943,ivory);
            }
          }
        }
      }
    }else o.decorate?.(b,w,h,d,L,i,X,Z,A,lo);
  }});
  if(o.crown)o.crown(b,w,h,d);
  if(d<3&&o.roofLights){
    // Roof lights and longitudinal seam caps laid inside the actual outline.
    const [x,z,width,depth,angle,count]=o.roofLights;
    b.in(x,g+H,z,angle,()=>{
      for(let j=0;j<count;j++){
        const u=(j+.5-count/2)*(width/count);
        b.box(u,.051,0,.68,.093,depth,0xa0adb2);
        b.box(u,.11,0,.554,.061,depth-.773,0xd1dad9);
        if(d<2)b.box(u+width/(2*count),.112,0,.173,.08,depth+.634,0xb0b0af);
      }
    });
  }
}

function wordBoard(b,x,y,z,width,height,text,ink,base,d,style=1){
  b.box(x,y,z,width,height,.168,base);
  if(d<2)words(b,x,y,z+.089,width-.327,height*.627,text,ink,style,1.41);
}

function matriz(b,w,h,d,L,i,X,Z,A){
  const top=h.height;
  // Two continuous office strips over the red and charcoal showroom.
  if(i===2){
    b.panel(0,top*.5,.01,L,top,0xddd4c3,S.limestone,L/4,top/4);
    for(let j=0;j<2;j++){
      const lo=4.904+j*3.018;
      b.panel(0,lo+.749,.031,L,.18+1.548,0x272d32);
      const n=d>1?13:24;
      for(let k=0;k<n;k++){
        const u=(k+.5-n*.5)*L/n;
        b.panel(u,lo+.759,.047,L/n-.083,1.532,(k*81+j*187)%7<2?0x607583:0x305366,S.glass);
        if(d<2){
          b.panel(u,lo+.758,.061,.036,1.559,snow);
          if((k+j)%5===0)b.panel(u,lo+1.161,.072,L/n-.106,.728,ivory,S.blind);
        }
      }
      b.box(0,lo-.136,.035,L+.067,.111,.197,limestone);
    }
    const u=L*.5-2.453;
    b.box(u,7.138,.274,4.669,5.62,.421,0xca272c);
    if(d<2){
      b.in(u,7.174,.489,0,()=>{
        circle(b,0,1.404,.031,1.059,ivory,24);
        words(b,0,1.34,.04,1.769,1.17,'m',0xd62d2d,1);
        words(b,0,-.669,.048,4.013,.632,'matrizauto',snow,1,1.03);
        words(b,0,-1.682,.048,3.911,.373,'SEMINOVOS',ivory,1);
      });
    }
  }else if(i===1){
    b.panel(0,top*.5,.022,L,top,graphite,S.ribbed,L/2,top/2);
    b.box(-L*.327,top*.541,.161,3.574,top*.901,.345,red);
    if(d<2)words(b,-L*.327,top*.619,.339,3.186,1.482,'m',snow,1);
    for(let j=0;j<2;j++)curtain(b,2,4.796+j*3.023,.085,6.76,1.734,d<2?4:2,1);
  }
}
function showroom(b,w,h,d,L,i,X,Z,A,lo){
  const H=h.height;
  const n=Math.max(1,Math.round(L/2.073));
  b.panel(0,H*.5,.03,L,H,0x212429);
  for(let j=0;j<n;j++){
    const u=(j+.5-n*.5)*L/n,y=w.height(X+u*Math.cos(A),Z+u*Math.sin(A))-h.ground;
    const W=L/n;
    b.panel(u,(y+H-1.202)*.5,.062,W-.075,H-1.325-y,j===9||j===10?0x93afbb:0x416372,S.glass);
    b.panel(u,y+.157,.083,W-.051,.305,0x98989a);
    if(d<2){
      b.panel(u,y+1.24,.088,W-.029,.068,0xea473d);
      b.panel(u,H-1.547,.095,W-.027,.057,0x9ca6a8);
    }
  }
  b.box(0,H-.631,.097,L+.136,1.26,.345,red);
  b.box(0,H-.047,.104,L+.19,.094,.395,snow);
  if(d>=2||i!==0)return;
  words(b,.147,H-.584,.281,10.718,.833,'matrizauto',0xfff9f2,1,1.37);
  for(const k of both){
    const u=k*L*.396;
    circle(b,u,H-.63,.278,.537,snow,24);
    words(b,u,H-.676,.288,.812,.551,'m',red,1);
  }
  b.box(0,H-1.272,.428,6.974,.121,1.166,0x39393b);
  for(let k of [-1,1])b.box(k*3.348,H*.324,.81,.118,H*.848,.118,quartz);
}
function usedCars(w){
  shed(w,597006910,10.518,-1.0166,limestone,dove,{tex:S.limestone,panels:[1,2],decorate:matriz});
  shed(w,infill(w,-773,1267),4.477,-1.018,graphite,graphite,{panels:[0,1,3],decorate:showroom,blank:[2]});
  for(const [id,x,z,width,depth] of [[597006909,-792,1241,18,26],[597006908,-803,1258,17,26],[597006907,-814,1273,18,25]]){
    shed(w,id,6.654,-1.02,concrete,0xd3cfc8,{roofLights:[x,z,width,depth,-1.02,3]});
  }
  for(const id of [597006906,597006905,597006904,597006933]){
    shed(w,id,4.852,-1.026,concrete,0xe9e6de,{doors:[1]});
  }
  installBlock(w,597006921,{floors:3,wall:0xbaab95,tex:S.limestone,podium:graphite,base:3.85,
    trim:concrete,sash:snow,faces:{1:'rrrrrr',2:'rrrr',3:'-'},blank:[0],shop:[1],bands:true,
    decorate(b,w,h,d,L,i){
      if(i===1)wordBoard(b,0,3.433,.283,L-.157,.754,'AUTOMÓVEIS',snow,0x373a40,d);
    }
  });
  installBlock(w,158910681,{floors:4,wall:0xe9d5b5,tex:S.stucco,base:3.981,rail:'iron',sash:quartz,trim:ivory,
    faces:{0:'wwbwb',1:'wppwcw',2:'wbbbbw',3:'brrrrw'},blank:[1],entry:{2:1},shop:[0,3]});
}


function shoppingParade(b,w,h,d,L,i,X,Z,A){
  const froiz=h.id===163832814;
  if(L<4.64||!(froiz?i===0||i===1:i===0||i===1))return;
  // A sheltered walk in front of the shop doors. Leave the existing
  // supermarket, grill and restaurant access points clear between columns.
  const base=h.block.base;
  const count=Math.floor(L/(froiz?5.125:5.584));
  const n=1.871;
  b.box(0,base-.041,n*.5,L+.157,.267,n+.342,quartz,S.stone,2.1);
  b.box(0,base+.14,n,L+.159,.706,.274,0x44484c);
  if(d>1)return;
  const start=b.tex.length;
  for(let j=0;j<=count;j++){
    const u=(j/count-.5)*(L-.516);
    const x=X+u*Math.cos(A)-n*Math.sin(A),z=Z+u*Math.sin(A)+n*Math.cos(A);
    const y=w.floor(x,z,null)-h.ground;
    if(w.stores?.query(x,z,3).some(q=>Math.hypot(q.s.x-x,q.s.z-z)<2.009))continue;
    b.box(u,(base+y)*.5,n-.112,.275,base-y+.193,.299,graphite,S.stone,1.129);
    b.box(u,y+.266,n-.112,.34,.544,.351,0x898581,S.granite);
    if(j<count)b.box(u+1.57,base-.223,.981,.936,.12,.177,snow,S.lamp);
  }
  b.cutaway(start);
  if(i===1&&!froiz)wordBoard(b,10.644,base+.164,n+.146,7.396,.744,'GRELHADOS',ivory,0x37484c,d,1);
  if(i!==0||!froiz)return;
  wordBoard(b,-8.544,base+.164,n+.172,10.623,.994,'SUPERMERCADO',0xffbb29,navy,d);
  wordBoard(b,-23.713,base+.164,n+.172,8.094,.824,'ESCOLA DE CONDUÇÃO',ivory,blue,d);
  wordBoard(b,12.243,base+.164,n+.172,6.553,.814,'BANCO',snow,0xdf5527,d);
  wordBoard(b,4.031,base+.164,n+.172,6.109,.832,'VESTUÁRIO',graphite,ochre,d);
  if(d===0){
    b.box(-16.334,base+1.457,1.819,.151,2.083,1.337,anthracite);
    for(let k of both)b.in(-16.332,base+1.49,1.82,k*Math.PI/2,()=>{
      wordBoard(b,0,.341,.075,1.474,.81,'FROIZ',0xffb616,navy,d);
      wordBoard(b,0,-.489,.075,1.474,.81,'BPI',ivory,0xe56c26,d);
    });
  }
}
function lojas(w){
  installBlock(w,163832810,{floors:4,base:4.238,wall:0xe6cfac,trim:dove,tex:S.limestone,shop:[0,1],
    rail:'solid',balcony:0xd9bf9f,reach:.872,podium:graphite,entry:{1:[9,67]},blank:[3,4],
    faces:{0:'bwppcw',1:'wbnwrrrbbrrn',2:'w',5:'wwpwbw'},decorate:shoppingParade});
  // Ground floor contains more than one tenant. Do not let the generic
  // freestanding-supermarket model overwrite the upper storeys or cornice.
  installBlock(w,163832814,{floors:4,base:4.417,rise:3.133,multiTenant:true,wall:0xe0c2a8,tex:S.limestone,trim:dove,shop:[0,1],
    podium:graphite,lintel:0x293d54,bands:true,entry:{0:[13,87]},garage:[2],rail:'solid',balcony:0xe3ceb6,
    shops:{0:[[-.409,8.176,'E.C. Olivolante',blue,snow,0xe4c93d],[.072,6.068,'camel active',ochre,graphite,graphite],
      [.215,7.465,'BPI',0xdd632c,snow,ivory,1,'BPI']]},
    faces:{0:'nwrrrbrrrwcbbwr',1:'wwwcwwwrrwwwwcwwwww',2:'wwwwnwcwwwww',3:'wprrrwprrrwwrrrwwww'},
    decorate:shoppingParade,angle:.58,
    crown(b,w,h,d){
      const H=h.ground+h.height;
      b.in(h.x,H,h.z,.58,()=>{
        b.box(0,.847,0,66.422,1.704,37.884,quartz,S.ribbed,3);
        b.box(0,1.728,0,66.523,.224,37.941,concrete,S.stone,3.8);
        if(d>1)return;
        for(let k=0;k<8;k++)b.box(-28+k*8,1.934,0,1.151,.317,28.943,0xb6c4ca);
        for(let x of [-21,21])roofServices(b,x,1.871,12,.2,3);
      });
    }});
  installBlock(w,259944738,{floors:4,base:3.722,wall:0xe6c5a1,trim:ivory,tex:S.stucco,rail:'iron',sash:graphite,
    entry:{5:1},faces:{0:'bwwwbf',1:'wwbwc',2:'fbw',3:'c',4:'pbb',5:'bwwb'},shop:[4,5],pitch:2.144,angle:.54});
}

function townhouses(w){
  for(const [id,wall,i] of [[597006925,ivory,3],[597006927,0xd4bea7,2],[597006931,0xdccdbe,0]]){
    installBlock(w,id,{floors:2,wall,base:3.174,rise:3.022,sash:0x653f33,podium:ivory,trim:quartz,
      blank:[(i+1)%4,(i+3)%4],rail:'iron',reach:.879,shop:[i],entry:{[i]:0},faces:{[i]:i===0?'wbb':'bww'},
      pitch:1.757,angle:-.99,roof:i===0?0xc5744f:0xb25837});
  }
  for(const [h,i] of [[infill(w,-816,1318),1],[597006932,2]])installBlock(w,h,{
    floors:1,wall:snow,base:3.455,garage:[i],blank:[(i+1)%4,(i+3)%4],roof:clay});
  // Tall metal-clad hall with regular joints between the detached homes.
  shed(w,597002525,9.948,-.995,0xcacbc6,ivory,{panels:[0,1],decorate(b,w,h,d,L,i){
    b.panel(0,4.986,.022,L,10.041,0xc3c4be,S.ribbed,L/2.5,4.194);
    for(let j=0;j<=3;j++)b.box(0,.216+j*3.149,.122,L+.058,.104,.166,ivory);
    const n=Math.max(2,Math.round(L/4.788));
    for(let j=0;j<=n;j++)b.box((j/n-.5)*L,4.939,.087,.134,10.04,.177,concrete);
    if(!i&&d<2){
      b.box(2.668,2.104,.094,5.348,4.335,.455,anthracite);
      curtain(b,2.668,.208,.337,4.849,3.716,3,2);
    }
  }});
  shed(w,597002528,9.876,-.991,concrete,0xd6d2cc,{doors:[5],roofLights:[-859,1320,21,67,-.997,4]});
  shed(w,597419973,3.477,-1.013,ivory,clay,{doors:[1,2],roll:0x627869});
  installBlock(w,597002539,{floors:2,base:3.89,rise:3.017,wall:0x4e9384,baseTex:S.ceramic,podium:0x559d8e,
    tex:S.ceramic,roof:0xbb653b,pitch:1.825,angle:-1.009,trim:ivory,sash:ivory,blank:[0,1,2,3],
    decorate(b,w,h,d,L,i,X,Z,A){
      const front=i===3,count=front?4:3;
      for(let j=0;j<count;j++){
        const u=(j+.5-count/2)*(L-.66)/count;
        const y=w.height(X+Math.cos(A)*u,Z+Math.sin(A)*u)-h.ground;
        photoWindow(b,u,5.384,.14,1.312,1.814,hash(i,j+19),d,ivory,(j%2)?.92:.38);
        const door=front&&j>0&&j<3;
        const width=door?1.724:1.466;
        const low=y+(door?.123:.739),top=3.175;
        const mid=(top+low)*.5;
        b.panel(u,mid,.059,width+.378,top-low+.418,limestone,S.stone,.827,1.088);
        b.panel(u,mid,.079,width,top-low,0x174135);
        b.panel(u,mid,.091,width-.196,top-low-.177,door?0x265648:0x37534d,door?S.door:S.glass);
        if(d<2){
          b.panel(u,top-.548,.112,width,.085,0x1b3828);
          for(let k=-3;k<=3;k++)b.panel(u+width*k*.115,door?top-.294:mid,.128,.045,door?.552:top-low,0x253c32);
          b.box(u,top+.119,.089,width+.518,.169,.241,limestone,S.granite);
        }
      }
      b.panel(0,.146,.032,L,.567,0x83927c);
      b.box(0,h.height-.16,.083,L+.253,.188,.386,ivory);
    }});
  shed(w,441989927,6.449,.553,0xbcc0ba,0x889c92,{doors:[0],roofLights:[-875,1376,24,60,.556,4]});
  shed(w,infill(w,-866,1401),4.201,-1.022,0xd2d6d1,0x819d8f,{doors:[0],roll:0x597261});
  shed(w,597002548,5.666,.601,ivory,china,{doors:[2],roofLights:[-896,1412,27,12,.602,4]});
  shed(w,597002546,5.715,-.974,anthracite,concrete,{panels:[1],decorate(b,w,h,d,L){
    curtain(b,0,.206,.297,L-.428,3.802,7,1,anthracite,0x506365);
    wordBoard(b,0,4.607,.203,L,1.134,'AUTOMÓVEIS',snow,graphite,d);
  }});
}


function lavagem(w){
  installBlock(w,170673375,{floors:1,base:3.691,wall:ivory,tex:S.ribbed,trim:anthracite,shop:[0,1,3],blank:[2],
    shops:{0:[[0,8.474,'Repshop',navy,snow,0xff682a]]},lintel:graphite,
    decorate(b,w,h,d,L,i){
      b.box(0,3.669,.107,L+.103,.449,.316,anthracite);
      b.box(0,3.469,.181,L+.114,.084,.269,0xff682a);
    }
  });
  installBlock(w,170673465,{floors:1,base:3.946,wall:0xe1dfd7,trim:blue,tex:S.ribbed,
    garage:[0,5],blank:[1,2,3,4],decorate(b,w,h,d,L,i){
      if(i!==0&&i!==5)return;
      wordBoard(b,0,3.53,.237,L-.07,.703,i===0?'LAVAGEM':'SprintWash',snow,navy,d);
      if(d<2)for(let k of both)b.panel(k*L*.431,1.671,.096,.23,3.513,0x0872b9);
    }});
  shed(w,596677571,2.875,-.73,dove,concrete,{doors:[0]});
}
export function portoHalls(w){
  usedCars(w);
  lojas(w);
  townhouses(w);
  lavagem(w);
  motorRow(w);
  confiauto(w);
  satelite(w);
}


function sofaShops(b,w,h,d,L,i,X,Z,A){
  const n=6,span=L/n,H=h.height;
  b.panel(0,4.688,.073,L,.877,0x535659);
  b.panel(0,H-.468,.09,L,.677,aluminium,S.ribbed,L/2,.345);
  // One continuous row of shop and workshop fronts. The Francesinha door
  // is registered separately in the visit system and keeps its exact slot.
  for(let k=0;k<n;k++){
    const u=(k+.5-n*.5)*span;
    const y=w.height(X+Math.cos(A)*u,Z+Math.sin(A)*u)-h.ground;
    const style=[red,0x8e372c,0x902821,0x413b35,0x814b38,0x205689][k];
    const bay=k===0||k===5;
    b.panel(u,2.127,.074,span-.274,4.696,anthracite);
    b.box(u-span*.5,4.047,.139,.387,8.739,.393,ivory);
    if(bay){
      for(const s of both){
        const x=u+span*.245*s;
        b.panel(x,1.937+y*.5,.104,span*.429,3.825-y,0xb8bec1,S.blind,2.935,1.8);
        for(let l of [-1,0,1])b.panel(x+l*1.871,2.075,.127,1.718,.546,dark,S.glass);
      }
    }else if(k!==1){
      curtain(b,u,y+.066,.307,span-.516,3.767-y,d>1?4:8,1,aluminium,0x3f515d);
      if(d<2){
        slidingDoors(b,u-4.281,y+.087,.334,3.5,2.677);
        b.panel(u,1.147,.351,span-.516,.083,style);
      }
    }
    wordBoard(b,u,4.452,.189,span-.324,1.274,['RODAPANORAMA','RESTAURANTE','SOFÁS  ·  POLTRONAS','prospecta','DECORAÇÃO','NewCar'][k],snow,style,d);
    b.box(u,5.123,.173,span-.087,.121,.569,quartz);
    if(k===2){
      b.panel(u,6.687,.167,span-.362,2.883,snow,S.stucco);
      if(d<2)words(b,u,6.739,.189,span-1.773,1.193,'FEIRA DOS SOFÁS',wine,0,.837);
    }else if(k===3){
      b.panel(u,6.697,.147,span-.343,2.809,0x363537,S.brick,5,1.1);
      if(d<2)for(let l=-1;l<=1;l++)b.panel(u+4.531*l,6.706,.169,3.759,2.391,snow,S.gallery);
    }else{
      curtain(b,u,5.923,.22,span-1.336,1.558,d>1?5:9,1,ivory,0x4d6370);
    }
  }
}

function motorRow(w){
  // The individual rear sheds run perpendicular to the long roadside block.
  for(const [id,H,angle] of [
    [533483932,8.76,.7],[533483931,8.21,.69],[533483935,7.77,.584],[533483936,7.67,.579],
    [533483952,7.767,.573],[533483950,7.769,.582],[533483948,7.84,.584],[533483946,7.982,.586],
    [533483944,7.579,.594],[533483943,7.61,.632]
  ]){
    const h=w.byId.get(id);
    const long=id===533483932;
    shed(w,id,H,angle,ivory,long?0xebebdf:0xd9d8d1,{
      roofLights:[h.x,h.z,long?55:39,long?18:9,angle,long?7:4],doors:long?[3,5]:[1],
      panels:long?[1]:[],decorate(b,w,h,d,L,i){
        b.box(0,5.951,.25,L,.914,.548,graphite);
        wordBoard(b,0,5.951,.55,L-.22,.798,'s&b motors',snow,anthracite,d);
        curtain(b,0,3.794,.224,L-.251,1.571,5,1);
      }
    });
  }
  for(const [id,i] of [[533483933,0],[533483934,1],[533483937,0]]){
    const service=id===533483937;
    shed(w,id,service?8.451:7.492,.637,ivory,0xd7d8d3,{
      panels:[i],decorate(b,w,h,d,L){
        const u=(L-1.634)*.334;
        if(!service)curtain(b,0,.018,.213,L-.624,4.339,d>1?5:9,1,graphite,0x3a5368);
        if(d<2)for(const k of both){
          const x=k*u;
          b.box(x,2.071,.149,L*.308,4.357,.331,graphite);
          b.panel(x,1.861,.325,L*.285,3.698,service?0x9ca6aa:0x798486,S.blind,2.52,2.446);
          for(let l=-1;l<=1;l++)b.panel(x+l*L*.089,2.375,.36,L*.081,.484,dark,S.glass);
        }
        b.box(0,4.485,.189,L,.227,.548,service?blue:red);
        b.panel(0,5.316,.11,L,1.659,service?0x205594:ivory);
        if(service)wordBoard(b,0,5.317,.208,L*.638,1.287,'BOSCH Car Service',blue,0xfffcf4,d);
        else if(id===533483933)wordBoard(b,0,5.386,.217,L-1.676,1.079,'s&b motors',snow,anthracite,d);
        if(service){
          curtain(b,0,6.31,.164,L-1.52,1.592,d>1?7:13,1,ivory,0x53626b);
          if(d<2){
            const x=-L*.383;
            b.box(x,5.312,1.169,.186,2.343,2.118,blue);
            for(const k of both)b.in(x,5.381,1.175,k*Math.PI/2,()=>{
              wordBoard(b,0,.66,.117,2.127,.764,'BOSCH',red,0xfffcf7,d);
              words(b,0,-.362,.115,1.987,.396,'Car Service',snow,1,1.38);
            });
          }
        }
      }
    });
  }
  shed(w,533483953,8.781,2.148,dove,0xe2ded3,{panels:[0],decorate:sofaShops,roofLights:[-898.3,1534.3,83,12,2.147,7]});
}

function serviceGarage(b,w,h,d,L,i,X,Z,A){
  const H=h.height;
  const n=Math.max(2,Math.round(L/3.326));
  const top=H-1.681;
  b.panel(0,top*.5,.103,L,top,graphite);
  for(let j=0;j<n;j++){
    const u=(j+.5-n/2)*L/n;
    const y=w.floor(X+Math.cos(A)*u,Z+Math.sin(A)*u,null)-h.ground;
    const W=L/n;
    for(let k=0;k<2;k++){
      const lo=k===0?y+.089:top*.685;
      const hi=k===0?top*.674:top-.048;
      b.panel(u,(hi+lo)/2,.186,W-.127,hi-lo,k===0?0x385d71:0x426577,S.glass,W/3.213,1.24);
    }
    b.box(u-W*.5,top*.5,.164,.149,top+.138,.203,concrete);
    if(j%4===0)b.box(u-W*.5,H*.478,.21,.328,H*1.2,.326,ivory);
    if(d===0){
      b.panel(u,1.143,.21,W,.059,ivory);
      b.panel(u,top*.653,.211,W,.06,0x80999f);
    }
  }
  b.box(0,H-.83,.222,L+.267,1.767,.526,0xdde0dd,S.limestone,4.233);
  const gold=0xffc715;
  const front=i===2&&h.id===0;
  if(front){
    wordBoard(b,4.554,H-.864,.523,15.931,1.515,'RENAULT',0x222528,china,d);
    wordBoard(b,-9.434,H-.803,.534,6.293,1.375,'Confiauto',0x282e37,china,d);
    b.box(2.971,2.585,.31,5.993,5.963,.773,gold);
    b.box(2.969,2.478,.757,4.984,5.171,.267,graphite);
    if(d<=1){
      slidingDoors(b,2.979,.096,.908,4.331,3.146,graphite);
      words(b,2.972,4.458,.918,4.465,.568,'RECEÇÃO',ivory,1);
    }
  }else if(h.id===0&&i===1){
    wordBoard(b,0,H-.782,.614,L-.172,1.294,'RENAULT',anthracite,china,d);
  }
  if(d<2)b.box(0,top-.24,.107,L,.271,.581,graphite);
}
function confiauto(w){
  for(const id of [596677543,596677544,596677546])shed(w,id,5.289,.655,quartz,ivory);
  shed(w,596677545,6.873,-.927,0x33363b,concrete,{
    panels:[1,3],trim:graphite,decorate(b,w,h,d,L,i){
      curtain(b,0,.133,.224,L-.11,4.155,Math.round(L/1.557),1,graphite,0x404952);
      b.box(0,5.497,.193,L+.061,2.431,.451,0x2d3034);
      if(i===3)wordBoard(b,0,5.382,.48,L-2.327,1.452,'paulaarte',snow,0x23252b,d);
      b.box(0,4.278,.207,L+.071,.08,.51,0xffca26);
    }
  });
  const gates={panels:[1,6],decorate(b,w,h,d,L){
    curtain(b,0,.367,.312,L-.383,4.077,Math.max(3,Math.round(L/2.5)),1,anthracite,0x47535d);
    b.box(0,5.644,.137,L+.199,2.625,.545,0x282e34);
    wordBoard(b,0,5.743,.427,Math.min(L-.246,17.386),1.31,'gardengate',0xfed62d,0x262c34,d);
    for(let j=0;j<Math.ceil(L/4.347);j++){
      const u=(j+.5)*4.347-L*.5;
      if(u+1>L*.5)break;
      b.box(u,4.446,.484,1.871,.063,.323,snow);
    }
  }};
  shed(w,596677551,7.021,.651,graphite,ivory,{...gates,roofLights:[-980.717,1524.994,40,17,.651,5]});
  shed(w,596677550,7.026,.653,graphite,ivory,gates);
  for(const [id,W,D] of [[596682370,51,11],[596682371,51,10]]){
    const h=w.byId.get(id);
    shed(w,h,7.782,.641,ivory,china,{panels:id===596682370?[3]:[1],doors:[5],decorate:serviceGarage,
      roofLights:[h.x,h.z,W,D,.64,7]});
  }
  const front=infill(w,-970,1575);
  if(front)shed(w,front,8.642,-.976,china,quartz,{panels:[1,2],decorate:serviceGarage});
}

function satelite(w){
  for(let [id,long] of [[596682369,false],[163833036,true]]){
    installBlock(w,id,{floors:4,base:3.791,rise:3.028,wall:0xe7e5cd,tex:S.stucco,trim:snow,rail:'iron',sash:graphite,
      reach:1.04,podium:limestone,shop:long?[3,9]:[2,3],blank:long?[2,4,5,6,7,8]:[4],
      shopSpan:4.129,balcony:snow,entry:long?{3:6}:{3:2},garage:long?[1]:[0],
      faces:long?{0:'bbw',1:'bbwppbwwpfwwbb',3:'bwpbwbwwb',9:'bf'}:{0:'wwbppwwb',1:'bwwp',2:'wbf',3:'wbppwb'},
      shops:long?{3:[[.07,8.453,'GIDA  CARNES',0xb61d22,snow,0xe04b37,1,'G']]}:
        {3:[[-.321,6.962,'Fidelidade',red,snow,ivory,1,'F']]},
      decorate(b,w,h,d,L,i,X,Z,A){
        if(i!==3||!long)return;
        if(d===0){
          for(let u of [-12.64,-8.612]){
            const y=w.height(X+u*Math.cos(A)-Math.sin(A)*1.871,Z+u*Math.sin(A)+Math.cos(A)*1.871)-h.ground;
            const start=b.tex.length;
            parasol(b,u,y+.172,1.935,snow,1.591);
            b.cutaway(start);
          }
        }
        if(d>=2)return;
        for(let u of [-.406,2.403,5.212]){
          b.face([u-1.393,2.552,.315],[u+1.393,2.552,.315],[u+1.393,2.135,1.234],[u-1.393,2.135,1.234],wine);
          b.panel(u,2.03,1.234,2.786,.245,wine);
        }
      }});
  }
  for(const id of [596682343,596682344,596682345])installBlock(w,id,{floors:id===596682345?1:2,wall:ivory,
    base:2.842,trim:quartz,tex:S.stucco,pitch:1.381,angle:.607,entry:{0:1}});
  shed(w,infill(w,-1031,1656),3.955,.617,graphite,concrete,{doors:[2,3,4],blank:[0]});
}

