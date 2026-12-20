import {words,regular,italic,brand} from '../render/lettering.js';
import {S} from '../render/surfaces.js';

const black=0x1e1e22,white=0xfffdf7,oak=0xc59969,silver=0xaaa9a5,red=0xc91830,
  blush=0xf5dfd9,gold=0xd6ac60,cream=0xeee7d9,navy=0x172b47,green=0x82be32;
const sides=[-1,1];
// Match the copy on the fascia, which often differs from the directory.
// [face, lettering, ink, font, merchandise, letter spacing, height]
const fronts={
  Acium:[black,'ACIUM',white,regular,'jewels',6,.43],
  'Arcádia':[navy,'Arcádia',white,italic,'chocolate',1.6,.42],
  Oakberry:[0x50276f,'OAKBERRY',white,2,'bowls',1.6,.48],
  'Açaí Natura':[oak,'açaí',0xee4492,1,'bowls',1.6,.54],
  SEPHORA:[black,'SEPHORA',white,regular,'beauty'],
  Wells:[0x138c88,'Wells',white,1,'beauty'],
  'Bijou Brigitte':[0x2d2335,'Bijou Brigitte',white,1,'jewels'],
  'Suits Inc':[0x242631,'Suits Inc',white,2,'fashion'],
  Equivalenza:[0x4c4845,'Equivalenza',white,1,'beauty'],
  'Jean Louis David':[black,'Jean Louis David',white,1,'salon'],
  '5àsec':[0xe37926,'5àsec',white,1,'service'],
  'Mister Minit':[red,'Mister Minit',white,1,'service'],
  Worten:[red,null,white,1,'tech'],
  Celeiro:[cream,'CELEIRO',0x467c36,1,'pantry'],
  'Espaço Casa':[red,'casa',white,1,'home'],
  'La Casa de las Carcasas':[0x279651,'CARCASAS',white,1,'cases'],
  CBWEED:[0x155557,'CBWEED',white,1,'pantry'],
  'Opticália':[0x888a88,'OPTICALIA',white,regular,'optics',4],
  'JD Sports':[black,'JD',white,italic,'shoes',-2,.98],
  Natura:[cream,'natura',0x428239,italic,'fashion'],
  Pepco:[0x16458b,'pepco',white,1,'home'],
  'Flying Tiger':[blush,'flying tiger',black,1,'home'],
  Mayoral:[white,'mayoral',0x4974a7,1,'kids'],
  Colchaonet:[0x204587,'Colchao',white,2,'beds'],
  Normal:[0x53c6c1,'Normal',white,1,'beauty'],
  iServices:[black,'iServices',white,1,'tech'],
  Aurya:[0x363339,'AURYA',white,2,'jewels',7],
  NOS:[white,'NOS',black,1,'tech',7],
  'Pluricosmética':[0x363439,'PLURI',white,regular,'beauty',6],
  '1920 Barber Shop':[black,'1920',white,2,'salon'],
  TOUS:[cream,'TOUS',black,1,'jewels',5],
  Seaside:[black,'SEASIDE',white,0,'shoes'],
  'Perfumes & Companhia':[silver,'PERFUMES & COMPANHIA',red,1,'beauty',1,.51],
  'KIKO Milano':[white,'KIKO',black,regular,'beauty'],
  MO:[white,'MO',black,italic,'fashion'],
  Intimissimi:[0x5c5753,'intimissimi',white,regular,'fashion',6],
  iStore:[white,'iStore',black,regular,'tech'],
  Vodafone:[red,'vodafone',white,1,'tech'],
  MEO:[0x32b8c5,'MEO',white,regular,'tech'],
  MultiOpticas:[black,'MultiOpticas',0xfed338,1,'optics'],
  Bertrand:[black,'BERTRAND',white,2,'books'],
  Rituals:[black,'RITUALS...',white,1,'beauty',4],
  'New Yorker':[0x39383a,'New Yorker',red,0,'fashion'],
  'Sport Zone':[0x313236,'SPORT ZONE',0xff722c,italic,'shoes'],
  "Women'secret":[0x948f88,"women'secret",white,1,'fashion'],
  Springfield:[0x373231,'SPRINGFIELD',white,regular,'fashion'],
  Cortefiel:[black,'CORTEFIEL',white,regular,'fashion',7],
  Salsa:[black,'Salsa',white,regular,'fashion',2,.82],
  SMK:[silver,'SMK',white,italic,'fashion'],
  'Pull & Bear':[white,'PULL&BEAR',black,1,'fashion'],
  Bershka:[cream,'Bershka',black,regular,'fashion'],
  'Sacoor Blue':[0x614d43,'SACOOR BLUE',white,regular,'fashion'],
  Stradivarius:[0x534137,'Stradivarius',white,regular,'fashion'],
  Lefties:[white,'lefties',0x377f84,regular,'fashion'],
  'H&M':[white,'H&M',red,italic,'fashion',-2,.92],
  Zippy:[white,'ZIPPY',red,1,'kids'],
  Lanidor:[black,'LANIDOR',white,regular,'fashion'],
  Parfois:[0x9e9c97,'PARFOIS',white,regular,'bags',9],
  "Levi's":[silver,"Levi's",white,1,'fashion'],
  Vilanova:[0x775844,'Vilanova',white,regular,'bags',5],
  "D'Oro Jóias":[silver,"D'ORO",white,1,'jewels'],
  'Forte Store':[black,'FORTE',white,regular,'fashion'],
  'B Strong':[navy,'B',white,1,'shoes'],
  'Forte Kids':[black,'FORTE',white,regular,'kids'],
  Pandora:[0x363334,'PANDORA',white,1,'jewels',3],
  Cavalinho:[0xab202b,'Cavalinho',white,italic,'bags'],
  Primor:[0x795442,'PRIMOR',white,2,'beauty'],
  Tiffosi:[black,'TIFFOSI',white,regular,'fashion',8],
  'Sould Park':[0x282044,'Sould Park',white,italic,'play'],
  'Luna Kids':[0x2074bf,'LUNA KIDS',white,1,'play'],
  'O Boticário':[0x195343,'O BOTICÁRIO',white,1,'beauty',1,.51],
  'Lugar da Jóia':[black,'LUGAR',white,1,'jewels'],
  NP4Game:[black,'NP4',gold,regular,'tech'],
  Prof:[black,null,white,1,'shoes'],
  'Secret Pack':[white,null,black,1,'parcels'],
  'VIP Clinic':[cream,null,black,1,'clinic'],
  'Solário Paredão':[0x30213e,null,white,1,'salon'],
  WC:[0x47474a,null,white,1,'washroom'],
  Sanjam:[white,'SANJAM',black,regular,'salon',7]
};
// Only fold spelling differences. Separate concepts such as Sacoor Blue
// and SACOOR, or Cinemas NOS and NOS, must remain distinct.
const key=name=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[ ’'.]/g,'');
const profiles=new Map();
for(const [name,[face,text,ink,font,type,spacing=1.6,height=.64]] of Object.entries(fronts))
  profiles.set(key(name),Object.freeze({name,face,text,ink,font,type,spacing,height}));
for(const [alias,name] of Object.entries({JD:'JD Sports',KIKO:'KIKO Milano','Flying Tiger Copenhagen':'Flying Tiger'}))
  profiles.set(key(alias),profiles.get(key(name)));
export const retailProfile=name=>profiles.get(key(name));

// Branches supply the fascia anchor and may override documented local copy,
// colours or sizing. All artwork is drawn into the caller's existing batch.
export function fasciaTrim(b,profile,w,y,z,h){
  const {name,face}=profile;
  const ribs=['Sport Zone',"Levi's",'Vilanova','Stradivarius','Primor'].includes(name);
  const trim=name==='JD Sports'?0xffd321:name==='Primor'?white:name==='Zippy'?red:face;
  if(ribs)for(let x=.08;x<w;x+=.155)b.box(x-w/2,y,z,.032,h,.058,name==="Levi's"?white:0x503c2f);
  if(trim!==face)b.box(0,y+h/2-.05,z+.05,w,.084,.085,trim,S.lamp);
  return {ribs,trim};
}
export function retailSign(b,profile,w,y,z,options={}){
  const {name,spacing,font}=profile;
  const {text=profile.text,ink=profile.ink,height:h=profile.height,width=Math.min(w*.8,8.4)}=options;
  if(name==='Worten')return brand(b,'worten',0,y,z,Math.min(width,6.1),Math.min(1.02,h*1.6),ink);
  if(options.singleLine)return words(b,0,y,z,width,h,text,ink,font,spacing);
  if(!text){
    // Leave unverified lettering off the glass. Use the same materials
    // and case lighting as the rest of the tenant's interior.
    const c=name==='Solário Paredão'?0x71d6ff:name==='VIP Clinic'?gold:oak;
    for(const k of sides)b.box(0,y+k*.56,z-.11,w-.2,.038,.045,c,S.lamp);
    return;
  }
  if(text==='FORTE'){
    for(let i=0;i<4;i++)b.panel(-2.2+i%2*.38,y+(i<2?.19:-.19),z,.34,.34,i===1?green:white);
    words(b,0,y,z,3,.65,text,ink,font);
    const kids=name==='Forte Kids';
    if(kids)words(b,2.4,y,z,1.4,.51,'kids',green,1);
    else for(const [i,c] of [...'store'].entries())words(b,1.75,y+.32-.16*i,z,.21,.17,c,green,1);
    return;
  }
  if(name==='Colchaonet'){
    words(b,-.65,y,z,3.2,.65,text,white,2);
    words(b,1.65,y,z,1.36,.63,'Net',red,1);
    return;
  }
  if(name==='Normal')b.box(0,y,z-.09,4.52,1.18,.12,black);
  if(name==='Pepco')b.box(0,y,z-.09,3.77,1.15,.12,0xdb2773);
  if(name==="Levi's"){
    b.box(w*.36,y,z-.07,2.64,1.23,.12,red);
    words(b,w*.36,y,z,2.34,.59,text,ink,font);
    return;
  }
  const lines={
    NP4Game:'GAME','Lugar da Jóia':'DA JÓIA','Flying Tiger':'copenhagen','KIKO Milano':'MILANO','B Strong':'STRONG',
    'Sould Park':'BOWLING   ARCADE','1920 Barber Shop':'BARBERSHOP',
    'Espaço Casa':'espaço','La Casa de las Carcasas':'LA CASA DE LAS'
  };
  const above=['Espaço Casa','La Casa de las Carcasas'].includes(name);
  if(lines[name])words(b,0,y+(above?.41:-.43),z,Math.min(width,3.5),.23,lines[name],ink,1,4);
  words(b,0,y+(lines[name]?above?-.16:.18:0),z,width,h,text,ink,font,spacing);
  if(name==='Pandora')for(const k of [-1,0,1])
    b.beam([.54+.11*k,y+.37,z],[.54+.18*k,y+.53,z],.05,.05,ink);
  if(name==='Primor')for(const k of sides)b.beam([0,y-.47,z],[k*1.63,y-.36,z],.035,.035,white);
  if(name==='Tiffosi')b.panel(2.39,y,z,.42,.42,red);
}

export const foodSigns={
  'Tentações do Norte':[black,'TENTAÇÕES',white,italic],
  'Taco Bell':[0x522380,'TACO',white,1],
  Vitaminas:[0x91b948,'vitaminas',white,regular], 'Wok to Walk':[black,'WOK TO WALK',0xff7926,0],
  'La Rotisserie':[0x282421,'LA RÔTISSERIE',white,2],
  KFC:[0x99142a,'KFC',white,2],
  'Burger King':[cream,'BURGER KING',0x663223,1],
  'Pizza Hut':[0xb22026,'Pizza Hut',white,italic],
  Tomatino:[cream,'TOMATINO',red,1],
  'Hebe Gyros':[black,'HeBe',0xffb03d,1],
  h3:[navy,'new hamburgology',white,regular]
};
export function foodSign(b,name,w,y,z,{ink,height=.77,width=w*.74}={}){
  const [,copy,c,font]=foodSigns[name]||[];
  if(!copy)return;
  if(name==='Wok to Walk')return words(b,-.24,y,z,w*.7,height,copy,ink??c,font);
  if(name==='Vitaminas'){
    b.ell(-1.91,y,z,.31,.26,.09,0xd5481f,10,5);
    return words(b,.55,y,z,w*.48,.6,copy,c,font);
  }
  if(name==='Taco Bell'){
    words(b,-1.96,y,z,2.4,.63,copy,c,font);
    words(b,1.96,y,z,2.4,.63,'BELL',c,font);
    b.ell(0,y,z,.42,.49,.05,white,16,8);
    b.box(0,y-.23,z+.02,1.03,.12,.08,white);
  }else if(name==='Tentações do Norte'){
    words(b,-1.42,y,z,3.54,.56,copy,c,font);
    b.box(1.84,y,z,2.97,.78,.073,green);
    words(b,1.84,y,z+.05,2.64,.52,'NORTE',black,1);
  }else if(name==='h3'){
    b.box(-2.16,y,z,.82,.82,.075,0x1955dc);
    words(b,-2.16,y,z+.05,.69,.32,'h3',white,1);
    words(b,.45,y,z,4.08,.41,copy,c,font);
  }else if(name==='Hebe Gyros'){
    words(b,-.78,y,z,2.29,.62,copy,c,font);
    words(b,1.27,y,z,1.59,.34,'gyros',white,regular);
  }else words(b,0,y,z,width,height,copy,ink??c,font);
}
