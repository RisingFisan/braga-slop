// Rua Nova de Santa Cruz, Braga. The wall schedule runs west to east on
// each side of the street. Numbers refer to OSM buildings and the ending
// coordinate offset of a surveyed exterior wall. Each model participates in
// the ordinary city tile detail levels, including the distant roof outlines.
//
// Sections and exterior references:
// https://www.cm-braga.pt/pt/0201/home/noticias/item/item-1-5062
// https://www.cm-braga.pt/pt/0201/home/noticias/item/item-1-6922
// https://www.openstreetmap.org/way/191729451
// https://www.openstreetmap.org/way/1097492311
// https://snig.dgterritorio.gov.pt/rndg/srv/api/records/96d83932-f957-40d6-a2ea-3a25751c4b2d
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {streetHouse,shell,plate,ivory,white,stone,slate,black,blue,terra} from './santacruzkit.js';
import {chapel,factory,residence,factoryWall} from './santacruzheritage.js';
import {arcade,northRow,olympus,triangle,tyrePosts,awningName} from './santacruzfronts.js';
import {santaMarkings,santaScenery,westEnd,eastEnd,santaBounds} from './santacruzstreet.js';

const street='Rua Nova de Santa Cruz',warm=0xefe3c9,sand=0xdfceb3,grey=0xc9c9c4,umber=0xbeb39f,
      smoke=0x787c79,linen=0xf2eee4,wine=0x922f36,green=0x4b6457;
const cream={wall:warm,trim:ivory,roof:0xae5e41,old:true,pitched:true,rail:'iron',span:3.147};
const ivoryHouse={...cream,wall:ivory,sash:0x42645d};
const flats={wall:linen,trim:ivory,roof:0xafada5,vent:true,tower:true,rail:'glass',span:3.64};
const terrace={...flats,vent:false,rail:'iron',pitched:true,roof:terra,span:3.066};
const lobby={...flats,commercial:true,ribbon:true,vent:false,span:3.36};
const strip={...lobby,rail:'stone',portico:true,wall:0xf0e3c2,roof:0xbcbeb7,ground:4.349};
const shopBase={...strip,wall:0xf4f2e7,tower:false,rail:false,ground:3.983,span:3.019};
const sign=(name,c=blue,ink=white,font=0)=>[name,c,ink,font];
const extra=new Map([
  [483134488,{6:[sign('A.D.R. CULTURAL ÁGUIAS FUTEBOL CLUBE ASSOCIAÇÃO',ivory,black,1)]}],
  [483134511,{6:[sign('BARBEARIA 361',0x4c4945,ivory,0),sign('Joaquim Orlando',0x342c28,ivory,2)]}],
  [481697412,{6:[sign('VIDRARIA PEÕES',0x356572)]}],
  [468956752,{6:[sign('JIU-JITSU BRAGA',0x3d3b40)]}],
  [211430055,{2:[sign('MÓVEIS',ivory,0xa0262e),,sign('USADOS MÓVEIS',ivory,0xa0262e)]}],
]);

function wing(b,t){
  const {h,detail,edge,width:W,base,primary,c}=t;
  if(!primary||detail>1)return;
  if(c.arcade)arcade(b,t);
  if(h.id===484633353)tyrePosts(b,t);
  if(h.id===483134493&&edge===14){
    // Historical photograph of D. Frango opposite the factory. The playable
    // shop occupies its original wall bay, with a projecting red blade sign.
    const hatch=t.w.businesses.find(s=>s.id==='n8186842550');
    if(hatch){
      const u=(hatch.tx-t.x)*Math.cos(t.a)+(hatch.tz-t.z)*Math.sin(t.a);
      b.in(u+hatch.width*.5-.09,base+4.47,.555,Math.PI/2,()=>{
        b.box(0,0,0,.958,2.214,.11,wine);
        for(let side of [0,Math.PI])b.in(0,0,0,side,()=>{
          words(b,0,.439,.069,.842,.196,'D. FRANGO',white);
          words(b,0,.141,.069,.866,.095,'CHURRASQUEIRA',ivory);
          words(b,0,-.483,.069,.588,.591,'D',0xecd582,2);
        });
      });
    }
  }else if(h.id===484633358&&edge===10){
    const green=0x53904a;
    const H=base+3.908;
    b.box(0,H,.229,Math.min(W,8.107),.924,.325,ivory);
    words(b,.243,H,.413,Math.min(W-.29,6.12),.412,'Colégio Semear',green,1);
    b.beam([-3.042,H-.276,.428],[-3.042,H+.139,.428],.051,.045,green);
    for(const s of [-1,1])b.ell(-3.046+s*.154,H+.086,.429,.173,.113,.035,s>0?green:0xe7a342,8,4);
  }else if(h.id===107470320&&W>4.99){
    // The triangular apartment building follows the inside of the bend.
    // The original address numbers descend from 262 to 252 along this wall.
    const nums={26:['262','260','258'],22:['256','254'],20:['252']}[edge];
    if(nums)for(let i=0;i<nums.length;i++){
      plate(b,((i+.5)/nums.length-.5)*W,base+3.18,.215,.387,.229,nums[i],blue,ivory,1,true);
    }
  }else if(h.id===484144983){
    awningName(b,-W*.381,3.664,'ALICE',0x584741,ivory);
    plate(b,0,2.496,.213,1.121,.611,'Alice',ivory,black,2);
  }
  // Wayfinding fascia on the covered passages points to the actual shop
  // entrances inside. Keep every supporting pier off the ground openings.
  if(h.parts){
    let message;
    if(h.id===483134510&&edge===2)message='Sandra & Costa    ·    PATAGONIA    ·    BRABATATAS    ·    Unique Room';
    else if(h.id===468956777&&edge===4)message='SABOR DA FRUTA';
    else if(h.id===468956753&&edge===4)message='VÍDEO NORTE 2';
    else if(h.id===468956683&&edge===2)message='RENÉO';
    if(message)plate(b,0,c.ground+.338,.086,W-.125,.563,message,slate,ivory,0);
  }
  if(h.id===468915885&&edge===4){
    b.box(0,base+3.948,.749,W-.041,.149,1.61,0xe4ddca);
    if(!detail)for(let i=-5;i<=5;i++)b.box(i*3.761,base+3.86,1.315,.648,.084,.173,0xffdb9c,S.lamp);
  }
}
function streetWing(b,w,h,level){shell(b,w,h,level,wing)}

function assign(w,h,edges,skin,model=streetHouse){
  if(!h||h.special||h.cruz)return;
  const list=Array.isArray(edges)?edges:[edges];
  const r=h.rings[0],edge=list[0],j=(edge+r.length-2)%r.length;
  const A=Math.atan2(r[j+1]-r[edge+1],r[j]-r[edge]);
  const seed=Math.abs(h.id||Math.round(h.x*3+h.z*5))%337;
  const before=h.height;
  const n=skin.floors||h.floors;
  const ground=skin.ground||(skin.old?3.079:skin.commercial?3.731:3.31);
  const height=skin.height||ground+(n-1)*(skin.pitch||3.062)+.228;
  const rise=skin.pitched?Math.min(1.788,Math.max(.56,h.size*.115)):0;
  Object.assign(h,{floors:n,height,roof:!!skin.pitched,exteriorModel:model});
  h.cruz={seed,A,edges:list,edge,ground,rise,signs:extra.get(h.id),...skin};
  if(before!==height){
    for(const q of w.colliders.query(h.x,h.z,1))if(q.rings===h.rings||h.parts?.includes(q.rings))q.height=height;
  }
}
function catalogue(w){
  const add=(id,e,skin,model)=>assign(w,w.byId.get(id),e,skin,model);
  const infill=(x,z,e,skin)=>{
    const h=w.buildings.query(x,z,1).find(o=>!o.id&&Math.hypot(o.x-x,o.z-z)<.72);
    if(h)assign(w,h,e,skin);
  };

  // North side, from the São Vítor end to the former soap works.
  add(479545050,[16,2],{...flats,wall:linen,rail:'stone'});
  infill(1539.2,-580.1,[32,2],{...ivoryHouse,floors:2,rail:false,roof:0x95756a});
  add(484144991,[6,0],{wall:ivory,roof:terra,height:7.163},chapel);
  add(484144989,[0,4],{...ivoryHouse,rail:false,height:3.527});
  const west=[
    [971,8,0xe7b2ac,'358',false],[974,8,0xf5ebd7,'348',0x736047],
    [976,8,0xe1e6e1,'35',false],[983,8,0xded7c7,'37',false],
    [984,8,0xf4eee2,'',false],[981,8,0xd7d1c5,'',0x7d4237],
    [987,10,0x97c6b7],[986,12,0xded8c8],[965,4,0xd6cdac],
    [964,0,0xaea594],[962,6,0xb4805e],[961,0,0x9cc8b9],
    [960,2,0xbcc9c0,'79',green],[958,0,0xd3c2b9,'87'],
  ];
  for(const [suffix,edge,wall,number,shutters] of west){
    const aesthetic=suffix===976?terrace:suffix<=965?ivoryHouse:cream;
    add(484144000+suffix,edge,{...aesthetic,wall,number,shutters,
      rail:suffix===976?'glass':'iron',roof:suffix===962||suffix===961?0xac6d55:0xb66b4c,
      shutter:suffix===981||suffix===965,texture:suffix===961||suffix===987?S.sidewalk:S.stucco},
      suffix===983?streetWing:streetHouse);
  }
  add(484144947,[16,12,14],{wall:factoryWall,roof:0xa28b7e,trim:0xd9d3c3,height:9.081},factory);
  for(const [id,edge] of [[484144942,2],[484144944,6]])add(id,edge,{wall:factoryWall,roof:smoke,trim:stone,height:4.326});
  add(1579786614,[14,10,0],{wall:linen,roof:grey,height:21.918,floors:7},residence);
  add(1204022330,[2,6],{...flats,floors:6,wall:grey,rail:false,ribbon:true});

  // The triangular corner, old village edge and garden beyond the micampus.
  add(107470320,[24,26,22,20,18,16,14,12,28,2,4,0],{...lobby,ground:3.59,upper:triangle,
    wall:0xddd8cd,trim:0xb1aba1,roof:0x878a85,rail:'glass',span:3.73},streetWing);
  for(let i=0;i<3;i++)add(484633285+i,i===2?2:4,{...cream,wall:i===2?0xe2b09c:ivory,shutters:green,rail:false,roof:0x9b6653});
  add(484633288,[4,2],{...ivoryHouse,number:'234'});
  add(484633289,4,{...terrace,wall:0xe2ceb8});
  infill(1811.3,-592.6,2,{...cream,floors:1,rail:false,roof:0xccc8be});
  const garden=[
    [342,[4,6],0xefe2cb,'135'],[340,6,sand],[345,4,white,'145'],[346,4,0xbbad97,'147'],
    [347,4,0x87aca2],[348,4,0x988470],[349,2,0x547b70,'161'],[350,[2,4],0x68978c,'165'],
    [343,6,0xddd0b6],[352,4,0x7cbe76,'173'],[353,0,0xe8e5d9],
  ];
  for(const [i,e,wall,number] of garden)add(484633000+i,e,{...cream,number,wall,
    shutters:i===345||i===350?green:false,shutter:i===346||i===347||i===350,rail:i===353?false:'iron',
    texture:i===347||i===349||i===350||i===352?S.sidewalk:S.stucco},i===353?streetWing:streetHouse);
  add(484633358,[10,8],{...ivoryHouse,rail:false,ground:4.496,height:7.349,number:'179',garage:0x285e9a},streetWing);
  for(const id of [484633296,484633356])add(id,2,{...cream,rail:false,roof:smoke});
  // The long north row between Colégio Semear and Lusíadas. DGT 2025
  // shows grey, zinc, red and dark roof sections above the sloping street.
  const north=[
    [412,0x818788,0xe2dfd7],[413,0x818788,0xe2dfd7],[414,0x898d8d,0xe2dfd7],[415,0xe5e5e0,0xe2dfd7],
    [445,0x94948f,0xdfddd5],[446,0x777e81,0xe1dfd5],[447,0xc17b62,0xe1dfd5],[448,0xb46956,0xdfddd5],
    [449,0xa9755f,0xedebe1],[450,0xaa7361,0xedebe1],[456,0x636e78,0xe5e2dc],
  ];
  for(const [i,roof,wall] of north){
    add(481697000+i,6,{...lobby,floors:4,wall,span:3.806,trim:0xd1cec2,upper:northRow,pitch:2.821,
      rail:i<445?'stone':'glass',slab:0xeae5d8,roof,pitched:true,apartment:true});
  }
  add(211430056,6,{...lobby,wall:warm,floors:4,pitch:2.83,upper:northRow,pitched:true,apartment:true,roof:0x9b7361});
  add(211430055,2,{...lobby,wall:sand,floors:4,pitch:2.83,pitched:true,apartment:true,rail:'stone',roof:0xdfddd5});
  add(211430054,[10,6],{...lobby,wall:linen,floors:4});
  add(211430053,[6,10,14,18,22,4],{...shopBase,rail:'iron',wall:linen,floors:4});
  add(468915875,[6,8],{...lobby,wall:0xe9c9b2,rail:'iron',all:true});
  add(468915873,4,{...shopBase,ground:3.931,floors:2,height:7.654,trim:linen,ribbon:false,upper:olympus},streetWing);
  for(const id of [468915880,468915885])add(id,[0,4],{...lobby,rail:'stone',wall:0xe7dfc9,
    trim:0xfff8e9,ground:4.399,all:true,span:4.31,vent:true},streetWing);
  add(468915878,8,{...flats,wall:grey});
  add(468915869,6,{...lobby,wall:umber,height:4.237});
  add(466224152,[10,2],{...flats,wall:ivory,all:true,rail:'glass',ground:4.244,span:4.079});
  infill(2224.8,-913.3,[26,20,22,28],{...shopBase,floors:1,height:4.364,ribbon:false});

  // South side. Older terrace plots and arcades are separate footprints
  // from the apartment towers set back behind their ground-floor shops.
  add(482562391,2,{...flats,wall:ivory,rail:'stone'});
  add(482562407,[4,2],{...flats,wall:ivory,rail:'stone',span:3.58,ground:4.073});
  infill(1573,-476.8,10,{...flats,wall:ivory});
  add(483134488,6,{...shopBase,ground:3.547,span:4.021,wide:true});
  add(483134493,14,{...shopBase,ground:3.613,apartment:true},streetWing);
  add(483134495,[2,0],{...flats,wall:0xeeeae0,rail:'stone',all:true,span:4.26});
  add(483134496,2,{...flats,wall:ivory,rail:'stone'});
  add(483134492,4,{...flats,wall:0xe1d7c1,rail:'stone',slab:0xbab39f,span:5.53,all:true});
  for(const [id,edge] of [[508,4],[509,6],[510,2],[511,6],[512,6]]){
    add(483134000+id,edge,{...shopBase,wall:id===510?white:grey,ground:3.831,
      ...(id===510?{height:4.82,floors:1}:{})},streetWing);
  }
  add(483134526,12,{...flats,wall:0xe7e6df,all:true,span:3.494,slab:0xc0c2be,rail:'iron',tileSill:0xd5d3cf});
  add(483134525,2,{...flats,wall:0xe4e1da,all:true,rail:'stone'});
  add(482764971,4,{...lobby,trim:blue,wall:0x91b1af,rail:'blue',slab:0x2d6790,all:false});
  add(482764972,4,{...lobby,wall:0xd9d4c6,rail:'iron',pitched:true,roof:terra});
  const bend=[
    [990,6,0xd4c4a4],[992,2,0xd0bea8],[991,4,0xdbae78],[993,2,0xe1a96a],[995,2,0xd9ae79],
    [994,4,0xede4d3],[996,4,0xddd7cc],[997,4,0xd2c3ad],[998,2,0xe4e3df,'291'],
    [989,4,0xdddada,'30'],[988,2,0xe1bfb5,'36'],[987,2,0xb08066,'40'],[986,4,0xf7eee7,'42'],
  ];
  for(const [i,e,wall,number] of bend)add(482760000+i,e,{...terrace,wall,number,
    commercial:i===992||i===993||i===991||i===990||i===995,rail:i%4?'iron':'stone',
    shutter:i===987||i===997,old:i<990,garage:i===998||i===989||i===986?ivory:null,texture:i===998?S.blue:S.stucco,
    roof:i===993||i===991?0x7e8383:i===995?0xc6c7bc:terra});
  for(const [id,e] of [[482760979,2],[482760999,2],[482761012,6],[482761011,4],[482761017,0]]){
    add(id,e,{...ivoryHouse,rail:id===482761017?'iron':false,texture:id===482761011?S.blue:S.stucco,
      shutters:id===482761017?green:false,wall:id===482761017?0xe9afa7:id===482761012?0xf3eeeb:linen});
  }
  // A second line of buildings shows through narrow driveway gaps. Keep
  // its roofs and window divisions consistent with the main street row.
  infill(1885.7,-601,4,{...ivoryHouse,rail:false});
  infill(1873.95,-589.65,6,{...ivoryHouse,rail:false});
  add(484633355,[8,6],{...ivoryHouse,wall:ivory,rail:false,roof:0x9b9b93,height:4.381});
  add(484633278,4,{...ivoryHouse,wall:0xeadaac,rail:false});
  add(482761040,6,{...terrace,floors:4,wall:0xe2d8be,rail:'iron',number:'198'});
  add(1427078242,[2,4],{...flats,floors:9,wall:0xece9e2,rail:'stone',span:4.389,number:'547'});
  add(482761019,6,{...terrace,wall:0xe7d5b2,all:false,rail:false,tileSill:0xa77b64,vertical:true,texture:S.sidewalk});
  add(482761018,4,{...terrace,wall:0xe7d5b2,all:false,rail:false,tileSill:0xa77b64,vertical:true,texture:S.sidewalk});
  add(483327353,2,{...terrace,wall:warm,rail:'iron',commercial:true},streetWing);
  const plots=[352,351,350,349,348,347,346,345,344,343,342,341,338,337,336,335,334,333,331,330,277];
  const numbers=['54','58','66','','78','88','94','100','104','110','112'];
  const colors=[0xe8e8d8,0x9ab094,0x8b9b79,0xc2b59b,0x8f3939,0xc9d8d5,ivory,0xc7b48e,0xb9cca9,0x9eab8c,
    0xe7e0d4,0xbdb7a5,0xd6ac8a,0xe5dfcf,0xc0ad96,0xb3a38a,0x94afa1,0xe3dfd5,grey,0xeee4d7,linen];
  const garage={351:0x427357,346:0xb8c3c4,344:0x386953,341:0x8a9e85,338:0x377c75,336:0x845b44,334:0x396255};
  for(let j=0;j<plots.length;j++){
    const i=plots[j],edge=i===346||i===342?4:i===277?[2,4]:2;
    add(483327000+i,edge,{...cream,number:numbers[j],wall:colors[j],rail:j%4===0?'iron':false,
      shutters:j===5||j===7||j===12?green:false,shutter:j===8||j===18,span:j===17?3.857:2.914,
      garage:garage[i],deepTrim:true,texture:i===352?S.blue:[351,350,345,344,343,334].includes(i)?S.sidewalk:S.stucco,
      roof:j===17||j===15?smoke:j===11?0x965138:terra});
  }
  for(const [i,e] of [[279,14],[278,2],[332,2]])add(483327000+i,e,{...terrace,pitched:false,roof:grey});
  // Peões, repeated towers standing above the tiled shop arcade.
  for(const [id,e] of [[745,0],[749,6],[750,2],[759,0],[758,4],[757,6],[756,4],
      [755,0],[754,4],[752,6],[751,2],[753,4],[683,2]]){
    add(468956000+id,e,{...shopBase,wall:id===745?0xc76148:0xf2efdf,ground:4.425,arcade:true,floors:1,height:4.989},streetWing);
  }
  for(const id of [748,786,785,782,779,777,776]){
    add(468956000+id,id===748?[4,2]:id===776?[2,4,10]:[4,8,12],{...strip,
      wall:id===748?0xc45d45:id===776?linen:0xe8c897,arcade:id!==776,
      rail:'stone',slab:id===748?ivory:0xe9e5d6,all:id===748,span:3.759,trim:ivory,vent:true},streetWing);
  }
}

export function setupSantaCruz(w,sites){
  const roads=w.roads.filter(r=>r.name===street).sort((a,b)=>a.p[0]-b.p[0]);
  if(!roads.length)return;
  if(!sites.some(s=>s.fn===santaScenery))sites.push({x:1846,z:-613,r:244,fn:santaScenery},
    {x:1635,z:-546,r:195,fn:westEnd},{x:2147,z:-822,r:205,fn:eastEnd});
  if(roads[0].laneMarkings===santaMarkings)return;
  // Keep the Nova Santa Cruz stop pole clear of the Madrugadora fascia.
  for(const o of w.stops||[])if(o.stop?.ref==='0125'&&Math.hypot(o.x-1714.8,o.z+554)<3){
    const near=w.nearestRoad(o.x,o.z,{maxKind:4,limit:25});
    if(near){const a=near.segment.dir;o.x-=Math.sin(a)*2.8;o.z+=Math.cos(a)*2.8;}
  }
  let start=0;
  for(const r of roads){
    r.santaStart=start;r.laneMarkings=santaMarkings;
    for(let i=2;i<r.p.length;i+=2)start+=Math.hypot(r.p[i]-r.p[i-2],r.p[i+1]-r.p[i-1]);
  }
  // OSM w1097492311 runs opposite the one-way stretch. Its offset from
  // the car centreline varies enough for the generic edge stripe to cross
  // the middle of the cycle lane. The street painter already follows its
  // corrected paved boundaries, so omit the duplicate pair of stripes.
  const cycle=w.roads.find(r=>r.kind===7&&Math.abs(r.p[0]-2086.6)<.2&&
    Math.abs(r.p[1]+766.1)<.2&&Math.abs(r.p.at(-2)-1522.1)<.2);
  if(cycle)cycle.laneMarkings=()=>{};
  santaBounds(w);
  catalogue(w);
}
