// Rua Cidade do Porto · EN 14 from Praça Santos da Cunha to Ferreiros.
// Frontage schedules follow individual footprint edges, in metres. Model
// uses the newer occupancy information where the street surveys differ.
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {tint} from '../../render/geometry.js';
import {frame,hash,mix,clamp} from '../../core/math.js';
import {building,curtain,slidingDoors,roofServices,railing,streetLight,horizontal,frontage} from '../../scenery/modernkit.js';
import {installBlock,photoWindow,shopBay,apartmentDoor,snow,ivory,brick,concrete,quartz,anthracite,aluminium,dark,rail,sand,apartment,bronze} from '../../scenery/blocks.js';
import {orangeTree,bench,planter,bollard} from '../../scenery/props.js';
const both=[-1,1],wine=0xbc3e35,red=0xda292b,navy=0x143968,teal=0x187577,ochre=0xd6ac7d,
  china=0xdee0e1,limestone=0xd1beb1,pink=0xe0b595,graphite=0x46474a,
  clay=0xb76445,cavity=0x31383e,dove=0xcdc6ba,blue=0x205486,sage=0x859272,lemon=0xe5ca80;

import {portoLanes} from './portolanes.js';
import {portoFerreiros} from './portoferreiros.js';
import {portoHalls} from './portohalls.js';
import {warehouse} from '../../scenery/shops.js';

// Consecutive apartment lots in the source occasionally represent every
// horizontal property as a building. Retain the original collision rings
// and address indices while drawing the exterior wall only once.
const empty=()=>{};
function ensemble(w,ids,perimeter,o){
  const sections=ids.map(id=>w.byId.get(id)).filter(Boolean);
  if(!sections.length)return;
  const h=sections[0];
  const body={...o,model:empty};
  for(let v of sections)installBlock(w,v,body);
  const x=sections.reduce((s,h)=>s+h.x,0)/sections.length;
  const z=sections.reduce((s,h)=>s+h.z,0)/sections.length;
  const shell={...h,x,z,size:19,rings:[perimeter],block:o};
  h.exteriorModel=(b,w,_,level,low,compact)=>apartment(b,w,shell,level,low,compact);
}

function towerFace(b,w,h,d,L,i,X,Z,A){
  const H=h.height;
  if(L<1.46)return;
  if(i===2||i===12||i===7||i===17){
    for(let k of both){
      const x=(L*.5-.211)*k;
      b.panel(x,H*.536,.074,.417,H*.92,dove,S.ceramic,.21,10);
      if(!d)b.box(x,H*.528,.146,.114,H*.913,.111,concrete);
    }
    b.box(0,H-.251,.099,L+.43,.464,.42,concrete);
    b.box(0,3.722,.106,L+.13,.391,.282,snow);
  }
  if(i===0||i===4||i===10||i===14){
    b.panel(0,H*.5,.02,L+.074,H,sage,S.stucco,L/4,H/4);
    for(let j=0;j<13;j++)photoWindow(b,0,5.48+j*2.821,.076,1.31,1.303,hash(i,j+1),d,ivory);
  }
  if(d<2&&[2,12].includes(i)){
    for(let j of [1,3,7,10]){
      const x=L*(j===3||j===10?.24:-.136),y=4.315+j*2.821;
      b.box(x,y,.23,1.16,.63,.443,china);
      b.panel(x,y,.46,.91,.464,0x768088,S.blind);
    }
  }
}

function torre(w){
  // The white and sage tower looking across the curved viaduct has
  // projecting balconies at both ends and a single glazed setback.
  installBlock(w,163831952,{
    floors:14,base:3.853,rise:2.821,wall:snow,podium:sage,baseTex:S.stucco,parapet:.76,
    trim:concrete,sash:snow,rail:'iron',balcony:ivory,reach:1.04,
    faces:{0:'-',2:'wwww',4:'-',7:'bwwwwb',10:'-',12:'wwwww',14:'-',17:'bwwwwb'},
    entry:{17:2},blank:[1,3,5,6,8,9,11,13,15,16,18,19],
    attic:[-566.55,979.49,14.61,18.55,2.63,2.289],atticColor:concrete,decorate:towerFace
  });
  installBlock(w,1257535466,{
    floors:7,wall:ivory,tex:S.limestone,base:4.255,bands:true,trim:snow,
    podium:quartz,baseTex:S.stone,shop:[0,1,2,3,4,5,6,10,11,14,17,18,19],garage:[21],
    faces:{0:'wwb',2:'bb',4:'bwwb',5:'wb',10:'bw',11:'wf',14:'p',17:'ww',18:'wf',19:'wwcb',
      20:'fbwrccbwf',21:'bfbpwwfbfbpwpfb'},rail:'smoke',balcony:concrete,sash:anthracite,
    entry:{20:3,4:2},attic:[-635,846.1,14.2,46.6,-.01,2.343],
    decorate(b,w,h,d,L,i){
      if(i===20&&d<2){
        b.box(3.38,4.542,.137,10.384,.914,.36,anthracite);
        words(b,3.38,4.532,.324,9.34,.425,'O CONDESTÁVEL',ivory,2);
      }
    }
  });
  installBlock(w,588762218,{
    floors:7,wall:ivory,base:3.845,trim:snow,podium:limestone,baseTex:S.stone,sash:graphite,
    rail:'smoke',reach:1.07,bands:true,balcony:snow,angle:-1.146,
    faces:{0:'bb',1:'bbwbb',2:'bp',4:'fbb',5:'pc',10:'wc',11:'wwb',12:'bbww'},entry:{1:1},shop:[0,1,2]
  });
  installBlock(w,588762221,{floors:6,wall:limestone,bands:true,faces:{0:'-',1:'b',2:'bbw',3:'c'},sash:graphite,shop:[1,2]});
  for(let id of [588762214,588762216])installBlock(w,id,{
    floors:1,base:3.532,wall:ivory,baseTex:S.stone,blank:[0],garage:[2,3],shop:[1,5]
  });
}

function fastFood(b,w,h,d,low){
  warehouse(b,w,h,d,low);
  if(d>2)return;
  const mac=h.id===591846380,accent=mac?0xffc124:0xff7c28;
  // Timber fins, deep floating canopy and a separate collection window.
  frontage(b,h.rings,h.ground,(L,i,X,Z,A)=>{
    const drive=mac?i===3:i===0;
    if(L<5)return;
    const H=h.height;
    const base=w.height(X,Z)-h.ground;
    b.box(0,H-.19,.212,L+.369,.177,.542,anthracite);
    b.box(0,H-.957,.327,L+.422,.14,.821,accent);
    if(!drive||d>=2)return;
    const x=-L*.231,src=b.tex.length;
    b.box(x,base+1.828,.125,5.55,3.787,.201,anthracite);
    b.panel(x,base+1.729,.238,3.782,1.382,0x4c6069,S.glass);
    b.box(x,base+.962,.334,4.015,.094,.59,aluminium);
    b.panel(x,base+1.729,.252,.071,1.413,quartz);
    b.box(x,base+2.486,.437,4.229,.112,.786,anthracite);
    words(b,x,base+3.031,.235,4.46,.431,mac?'McDrive':'King Drive',accent,1);
    for(const k of both)for(let j=0;j<6;j++){
      b.box(x+k*(2.077+j*.116),base+1.821,.27,.078,3.699,.136,j%3===0?0xaf6e3f:0x99572d);
    }
    b.cutaway(src);
  });
}

function fuelShop(w){
  for(const id of [591846380,401194345]){
    const h=w.byId.get(id);
    installBlock(w,h,{floors:1,base:4.916,wall:graphite,
      model:(b,w,h,d,low,...rest)=>h.store?fastFood(b,w,h,d,low):apartment(b,w,h,d,low,...rest)});
  }
  for(const id of [170673477,19997831]){
    let h=id===19997831?w.allBuildings.find(h=>h.id===id&&h.z<1024):w.byId.get(id);
    if(!h)continue;
    installBlock(w,h,{floors:1,base:3.86,wall:ivory,tex:S.limestone,trim:0xf9ce25,
      shop:id===170673477?[1,2,3]:[0,1],blank:id===170673477?[0]:[3,4],lintel:0xffc925,
      decorate(b,w,h,d,L,i){
        b.box(0,3.75,.141,L+.131,.332,.35,0xfed226);
        b.panel(0,3.548,.323,L+.018,.079,red);
        if(d>1||i!==0||h.id!==19997831)return;
        b.box(0,3.169,.167,6.372,.664,.381,ivory);
        words(b,0,3.168,.363,5.97,.421,'Shell Select',0xc53329,1);
      }
    });
  }
  for(const id of [588734038,588734039,588734009,588734004])installBlock(w,id,{
    floors:1,wall:ivory,tex:S.ribbed,base:3.306,trim:id===588734038?0xf9c923:anthracite,
    garage:[0,1,2],blank:[3]
  });
  installBlock(w,588734060,{floors:2,wall:ivory,base:3.188,shop:[1],faces:{1:'wwfw',2:'bww'},
    sash:snow,pitch:1.732,angle:1.35});
}


function senhorDaVeiga(w){
  // Stone cladding, chimney entries and the black return around the roof
  // of the block behind the Cidade Porto I shelter.
  ensemble(w,[588734015,163832450,588734012,588734013,588734014,588734016,
    588734017,588734018,588734019,588734020,588734021,588734022],
    [-720.1,1091.1,-720.2,1102.5,-718.2,1102.5,-718.3,1114.2,-696.5,1114.4,
      -696.4,1102.8,-693.9,1102.8,-693.7,1091.5],{
      floors:7,wall:ivory,trim:quartz,base:3.721,rail:'iron',sash:graphite,
      reach:1.074,balcony:concrete,accent:0xb8a990,podium:dove,bands:true,
      faces:{0:'bww',2:'wbf',3:'xwbbwx',4:'pff',6:'bwb',7:'bwwccwwb'},
      blank:[1,5],entry:{3:2,7:3},shop:[4,6],garage:[0,2],
      attic:[-707.2,1101.3,7.144,7.639,.011,2.1],atticColor:graphite,
      decorate(b,w,h,d,L,i){
        b.box(0,h.height-.423,.091,L+.073,.932,.198,graphite);
        if(i===3)for(let k of both)b.panel(k*(L*.46),h.height*.5,.221,1.959,h.height,graphite);
      }
    });
  const kiosk=w.allBuildings.find(h=>!h.id&&Math.abs(h.x+690)<1.9&&Math.abs(h.z-1103)<2);
  if(kiosk)installBlock(w,kiosk,{floors:1,wall:concrete,shop:[0,1,2],base:3.52});
  // Newly mapped plot beside Rua das Portas. No public shop name on the
  // footprint. Use an unbranded contemporary street front at this address.
  installBlock(w,1524395143,{floors:5,wall:ivory,tex:S.limestone,base:3.877,accent:snow,trim:snow,
    rail:'smoke',balcony:snow,reach:1.154,sash:anthracite,podium:graphite,
    faces:{0:'bwbbacwb',1:'bbwccwbb',2:'bwwbawwb',3:'wwwcwff'},entry:{2:4,1:3},shop:[1,2],
    garage:[0],attic:[-633,1107,23.12,19.5,-.51,2.5]});
  for(const id of [588817341,588817342,588817343]){
    installBlock(w,id,{floors:id===588817343?2:1,base:3.076,wall:sand,sash:ivory,pitch:id===588817343?2.16:0,angle:-.155,
      entry:{1:1},garage:[2]});
  }
  // Two attached parcels, serviced from Rua de Cabanas and looking onto
  // the rotunda. Keep the rounded glass storefront separate from the flats.
  ensemble(w,[588817369,588817367,588817368,588817370,588817372,588817373,
    163832451,588817366,588817371,588817365],
    [-772.8,1159.1,-781.1,1160.4,-781.4,1158.2,-782.8,1158.4,-783.6,1153.5,
      -793.7,1155.1,-792,1166.1,-790.8,1165.9,-790.2,1169.2,-744.3,1162,
      -739.2,1152.3,-740.6,1143.3,-745.5,1144.1,-745.7,1143,-755.4,1144.5,
      -754.9,1148,-760.9,1149,-760.8,1149.9,-773.9,1152],{
      floors:7,base:4.256,wall:0x97a68b,tex:S.ceramic,podium:quartz,trim:snow,
      accent:lemon,rail:'aqua',balcony:lemon,sash:snow,reach:.87,
      faces:{0:'fb',3:'w',4:'bww',5:'wwn',8:'wwbxpbbpxbww',9:'xbw',10:'bwx',13:'www',15:'bw',17:'wwb',18:'wf'},
      attic:[-761.43,1155.1,32,8.5,-.157,2.632],atticColor:snow,blank:[1,2,6,7,11,12,14,16],
      decorate(b,w,h,d,L,i){
        if(i===8||i===9||i===10)for(let j=0;j<6;j++){
          const y=4.347+j*3.022;
          b.box(0,y-.113,.018,L+.141,.18,.137,concrete);
        }
      }
    });
  ensemble(w,[588817353,588817350,588817351,588817352,588817354,588817355,588817356,
    588817357,588817358,588817359,588817360],
    [-736.6,1134.8,-756.7,1137.4,-756.3,1138.7,-797.5,1145.3,-792.6,1175.9,
      -747.6,1168.6,-744.2,1167.4,-741.1,1165.4,-738.2,1162.3,-735,1155.6,-734.5,1153.1],{
      floors:1,base:4.273,wall:ivory,podium:ivory,trim:lemon,baseTex:S.limestone,shop:[4,5,6,7,8,9,10],
      blank:[1],garage:[2,3],shopSpan:4.028,lintel:lemon,entry:{4:3},shops:{
        4:[[-.26,9.89,'ÓPTICA',0x448287,snow],[.113,8.187,'Cabeleireiro',ivory,graphite,teal,2]]
      },
      decorate(b,w,h,d,L,i,X,Z,A){
        if(i<4)return;
        b.box(0,3.825,.174,L+.073,.942,.428,lemon,S.stone,2.8);
        b.box(0,4.339,.105,L+.083,.089,.654,aluminium);
        if(i===8){
          b.box(0,3.807,.424,L-.146,.972,.154,navy);
          if(d<2)words(b,0,3.81,.507,L-.637,.557,'NUANCE',snow,1,1.36);
        }else if(i===10&&d<2){
          b.box(-4.622,3.821,.433,6.821,.921,.146,china);
          words(b,-4.622,3.828,.51,5.938,.49,'Conforto',graphite,1);
        }
        if(d>1)return;
        const n=Math.max(1,Math.round(L/4.924));
        for(let j=0;j<n;j++){
          const u=(j/n-.5)*L,dY=w.height(X+Math.cos(A)*u,Z+Math.sin(A)*u)-h.ground;
          b.cyl(u,(dY+3.377)*.5,.269,.124,.145,3.807-dY,snow,10);
        }
        if(i===9){
          const y=w.floor(X,Z,null)-h.ground;
          curtain(b,0,y+.151,.176,L-.174,3.113-y,2,1,quartz,0x59707a);
        }
      }
    });
}


function classcasa(b,w,h,d){
  // The glass corner at no. 48 is a raised podium below a white-tiled gable.
  const g=h.ground,top=g+h.height;
  const rings=[[-741,1185.8,-734.55,1190.61,-733.48,1191.66,-732.87,1192.82,-732.7,1194.08,
    -732.92,1195.49,-733.38,1196.41,-737.7,1203.7]];
  horizontal(b,rings,top,0xc0b8ad,S.stone,2.4);
  frontage(b,rings,g,(L,i,X,Z,A)=>{
    const y=h.height;
    b.panel(0,y*.5-1.6,0,L+.03,y+3.2,0xd7cec0,S.stone,L/2.5,y/2.5);
    if(i===7)return;
    const k=hash(861,i);
    b.panel(0,y-2.27,.022,L+.017,2.948,k%2?0x527077:0x516f71,S.glass,L/3,1.083);
    b.box(0,y-.421,.054,L+.053,.853,.228,limestone,S.stone,2.45);
    b.box(0,y-3.791,.125,L+.087,.136,.346,ivory);
    b.cyl(-L*.5,y-2.265,.137,.128,.139,2.98,snow,12);
    if(L>6)b.cyl(0,y-2.265,.137,.146,.146,2.98,ivory,12);
    if(d>=2)return;
    const n=Math.max(1,Math.floor(L/1.94));
    for(let j=0;j<n;j++){
      const u=(j/n-.5)*L;
      b.box(u,y+.51,.076,.053,1.013,.061,graphite);
      if(j)b.panel(u,y-2.219,.063,.029,2.833,dove);
    }
    for(let j=0;j<4;j++)b.box(0,y+.254+j*.248,.076,L+.026,.034,.038,graphite);
    if(!i||i===6){
      b.box(0,y-.436,.203,4.783,.726,.078,0xe6efeb);
      words(b,0,y-.407,.246,4.248,.434,'CLASSCASA',0x6a685b,0,1.21);
      for(let s of both)b.box(s*(L*.411),y-.352,.224,1.252,.038,.113,ivory);
    }
  });
}

function rotunda(w){
  for(const [id,floors] of [[158910680,5],[158910697,5],[1026564123,3],[1026564124,3]]){
    const first=id===158910697;
    installBlock(w,id,{floors,wall:ivory,tex:S.limestone,base:3.817,rise:3.031,trim:snow,
      podium:concrete,sash:0x898581,rail:'iron',balcony:concrete,accent:0xbca992,
      faces:first?{0:'bwpwpwb',1:'nwbbb',2:'wawwpww',3:'bwwb'}:{0:'wpppb',1:'wpwc',2:'wwwww',3:'bwbw'},
      blank:id===158910680?[3]:first?[1]:[],shop:[0,3],garage:[2],entry:{0:1,1:1},
      attic:first?[-670.4,1184.8,11.222,16.788,1.05,1.871]:null
    });
  }
  for(const id of [597012662,597012663]){
    const corner=id===597012662;
    installBlock(w,id,{floors:7,wall:snow,base:4.639,tex:S.ceramic,podium:limestone,baseTex:S.limestone,trim:quartz,
      accent:limestone,sash:graphite,rail:'iron',balcony:concrete,reach:.894,
      faces:corner?{0:'-',1:'bwwbb',2:'bw-b',3:'ww',5:'cb',7:'wf'}:{0:'-',1:'ww',3:'bb',5:'ww',6:'bbw',7:'bwwfb'},
      entry:corner?{1:[1,182]}:{7:[1,178]},shop:corner?[1,2]:[7],blank:corner?[0,4,6]:[0,2,4],
      decorate(b,w,h,d,L,i){
        if(!corner||i!==2)return;
        b.panel(-1.37,h.height*.585,.067,3.664,h.height-4.439,snow,S.ceramic,1.59,7.15);
      }
    });
  }
  const corner=w.allBuildings.find(h=>!h.id&&Math.abs(h.x+737)<1.9&&Math.abs(h.z-1195)<2);
  if(corner)installBlock(w,corner,{floors:1,base:4.603,wall:limestone,model:classcasa});
  for(const id of [597012660,597012661]){
    installBlock(w,id,{floors:1,wall:concrete,base:4.665,tex:S.limestone,
      blank:id===597012660?[0,3,4,5,6,7]:[4,5,6,7,8,9],shop:[0,1,2,3],lintel:quartz});
  }
  installBlock(w,597012658,{floors:2,wall:0xe9e3d8,tex:S.limestone,base:4.019,
    rise:3.473,podium:graphite,shop:[0],garage:[1],blank:[2,3],faces:{0:'cnwnnnn',1:'pwwwwpwx'},
    accent:0x404547,trim:china,sash:bronze,
    decorate(b,w,h,d,L,i){
      if(i!==0)return;
      for(let j=0;j<2;j++)b.box(0,3.93+3.457*j,.158,L+.081,.203,.429,anthracite);
      if(d<2)for(let k of both)b.panel((L*.5-.092)*k,3.816,.113,.181,7.782,ivory);
    }
  });
  installBlock(w,158910692,{floors:2,wall:0xb97f6c,podium:0x9f6254,tex:S.stucco,base:3.224,trim:ivory,rail:'iron',sash:ivory,
    faces:{3:'wfw',2:'wwb',0:'wwb'},entry:{3:[1,29]},garage:[2],pitch:2.332,angle:-1.026,roof:0xaf633e});
  installBlock(w,158910704,{floors:2,wall:ochre,podium:quartz,tex:S.stucco,base:3.075,trim:ivory,sash:snow,
    faces:{3:'fww',4:'fw',6:'w'},entry:{4:1},garage:[3],pitch:1.946,angle:-1.072});
}

export function setupCidadeDoPorto(w,sites){
  portoLanes(w);
  torre(w);
  fuelShop(w);
  senhorDaVeiga(w);
  rotunda(w);
  portoHalls(w);
  portoFerreiros(w,sites);
}

