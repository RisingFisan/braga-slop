import {S} from '../render/surfaces.js';
import {retailProfile} from './retailAssets.js';

const black=0x1e1e22,white=0xfffdf7,oak=0xc59969,silver=0xaaa9a5,blush=0xf5dfd9,
  gold=0xd6ac60,cream=0xeee7d9,navy=0x172b47,sides=[-1,1];
export const cloth=[0xc69277,0x343b53,0xede3ce,0x7e3947,0x758384,0x23252a,0xd7b47e,0x53624c];
// A known shop type can use the same fixtures without supplying any
// lettering or overriding the branch's colours.
const byType={
  fashion:['ZARA','ZARA MAN','C&A','PRIMARK','Massimo Dutti','MANGO','BOSS','GUESS','Pepe Jeans',
    'UNITED COLORS OF BENETTON','adidas','GANT','TOMMY HILFIGER','SACOOR','OYSHO','Triumph',
    'DECENIO','Lion of Porches','PUNT ROMA','tezenis','CALZEDONIA','Brownie','IUMAN','LACOSTE','Mr. Blue'],
  kids:['Chicco','NaturaPura'],shoes:['ECCO','ALDO','SKECHERS','Timberland','Merrell'],
  tech:['Xiaomi','CeX','GMS STORE','fnac'],optics:['Sunglass Hut','Fábrica dos Óculos'],
  bags:['Samsonite','PACO MARTINEZ','BIMBA Y LOLA'],
  jewels:['SWAROVSKI','OURO VIVO','BlueBird','Magnolia','Stone by Stone','Boutique dos Relógios','beontime'],
  beauty:['THE BODY SHOP'],home:['ZARA HOME','Gato Preto','VISTA ALEGRE']
};
const types=new Map(Object.entries(byType).flatMap(([type,names])=>names.map(name=>[name,type])));
const categories={fashion:'fashion',sport:'shoes',shoes:'shoes',beauty:'beauty',books:'books',
  jewellery:'jewels',optics:'optics',phones:'tech',electrical:'tech',home:'home'};
export function merchandiseProfile(name,kind,face){
  const chain=retailProfile(name);
  if(chain)return ['service','salon'].includes(chain.type)?null:chain;
  const type=types.get(name)??categories[kind];
  return type?{name,type,face}:null;
}
// Product selection belongs to the chain. Branches place and size the
// fixtures independently. All items use a bottom-centre anchor facing +Z.
const selections={
  "Levi's":['denim','folded'],Tiffosi:['denim','folded'],Salsa:['denim','folded'],
  'Forte Kids':['folded','cap'],Zippy:['folded','cap'],Mayoral:['folded','shoes'],
  'H&M':['folded','bags'],Bershka:['denim','cap'],Stradivarius:['bags','folded'],
  Parfois:['bags','purse','jewels'],Vilanova:['bags','purse','optics'],
  Cavalinho:['bags','purse'],Pandora:['jewels','ring'],TOUS:['ring','jewels'],
  'JD Sports':['shoes','shoes','cap'],'Sport Zone':['shoes','cap','folded'],
  Seaside:['shoes','boot'],Prof:['boot','shoes'],
  'KIKO Milano':['lipstick','beauty'],SEPHORA:['beauty','lipstick'],
  Primor:['beauty','lipstick','perfume'],'Perfumes & Companhia':['perfume','beauty'],
  'O Boticário':['perfume','beauty'],Worten:['tech','phone','laptop'],
  iStore:['laptop','phone'],NOS:['phone','tech'],Vodafone:['phone'],MEO:['phone'],
  iServices:['phone','cases'],Natura:['folded','bags'],Pepco:['folded','home'],
  'Flying Tiger':['home','books','pantry'],Normal:['beauty','pantry'],
};
export function productFor(profile,i){
  const items=selections[profile.name];
  return items?items[i%items.length]:profile.type;
}
export function garment(b,x,y,z,c,kid=false){
  const s=kid?.74:1;
  b.box(x,y-.082,z,.029,.164,.03,silver);
  for(const k of sides){
    b.beam([x,y-.12,z],[x+k*.22*s,y-.23,z],.024,.025,oak);
    b.beam([x+k*.19*s,y-.245,z],[x+k*.324*s,y-.17-.34*s,z],.145*s,.097,c);
  }
  b.box(x,y-.19-.31*s,z,.45*s,.62*s,.114,c);
  b.box(x,y-.204,z+.059,.148*s,.043,.018,cream);
}
export function mannequin(b,x,y,z,c,kid){
  const s=kid?.71:1;
  b.in(x,y,z,x*.25,()=>{
    b.cyl(0,.96*s,0,.24*s,.17*s,.59*s,c,8);
    b.cyl(0,1.33*s,0,.23*s,.24*s,.23*s,c,8);
    b.ell(0,1.61*s,0,.115*s,.16*s,.12*s,cream,8,5);
    for(const k of sides){
      b.beam([k*.1*s,.76*s,0],[k*.165*s,.08*s,k*.08],.14*s,.16*s,navy);
      b.box(k*.165*s,.064*s,k*.08+.05,.15*s,.125*s,.27*s,white);
      b.beam([k*.21*s,1.37*s,0],[k*.32*s,.89*s,.085],.1*s,.115*s,c);
      b.box(k*.32*s,.82*s,.085,.081,.16,.09,cream);
    }
  });
}
export function shelf(b,x,y,z,profile,c,i){
  const type=productFor(profile,i);
  if(type==='denim'){
    for(let j=0;j<3;j++){
      b.box(x,y+.039+j*.08,z,.45,.074,.29,[navy,0x597390,0x314460][j]);
      b.box(x+.124,y+.04+j*.08,z+.146,.096,.051,.014,oak);
    }
  }else if(type==='folded'||type==='fashion'||type==='kids'){
    for(let j=0;j<3;j++)b.box(x,y+.04+j*.083,z,.44,.078,.304,j===1?cream:c);
    b.box(x,y+.254,z,.17,.018,.095,c);
  }else if(type==='ring'){
    b.box(x,y+.038,z,.43,.075,.26,navy);
    for(const k of sides){
      b.arc(x+k*.098,y+.124,z,.061,.014,.017,gold,9,.061,0,Math.PI*2);
      b.box(x+k*.098,y+.19,z,.039,.036,.035,white);
    }
  }else if(type==='purse'){
    b.box(x,y+.109,z,.38,.218,.14,c);
    b.box(x,y+.144,z+.079,.366,.13,.025,black);
    b.box(x,y+.091,z+.094,.059,.046,.017,gold);
    b.arc(x,y+.216,z,.103,.015,.022,gold,8,.112,0,Math.PI);
  }else if(type==='chocolate'){
    for(let j=-1;j<=1;j++)b.box(x+j*.15,y+.055,z,.13,.11,.14,j===0?0x9a5832:0x512b22);
  }else if(type==='bowls'){
    b.cyl(x,y+.13,z,.127,.089,.256,0x52254d,8);
    b.ell(x,y+.27,z,.11,.053,.11,i%2?0xd58a98:cream,6,3);
  }else if(type==='home'){
    b.cyl(x,y+.105,z,.153,.104,.21,c,8);
    b.cyl(x,y+.255,z,.076,.153,.09,c,8);
    b.cyl(x,y+.337,z,.077,.077,.078,c,8);
  }else if(type==='cap'){
    b.ell(x,y+.08,z,.155,.132,.131,c,7,4);
    b.box(x,y+.048,z+.116,.26,.026,.162,c);
  }else if(type==='perfume'||type==='lipstick'){
    const small=type==='lipstick';
    for(let j=-1;j<=1;j++){
      const u=x+j*.162;
      b.box(u,y+.085,z,small?.07:.133,.17,small?.07:.101,small?black:c);
      b.box(u,y+.19,z,.067,.041,.067,gold);
      b.box(u,y+.234,z,.057,.06,.058,small?0xb33c52:black);
    }
  }else if(type==='phone'||type==='cases'){
    for(const k of sides){
      const u=x+k*.11;
      b.box(u,y+.138,z,.148,.276,.037,type==='phone'?black:c);
      if(type==='phone')b.panel(u,y+.142,z+.021,.124,.227,white,S.display,.39,1,.305,0);
      else b.box(u-.036,y+.231,z+.022,.045,.052,.014,black);
    }
  }else if(type==='laptop'){
    b.box(x,y+.018,z,.475,.036,.31,silver);
    b.box(x,y+.184,z-.129,.474,.306,.031,black);
    b.panel(x,y+.182,z-.111,.439,.271,white,S.display);
    b.box(x,y+.04,z-.017,.387,.01,.134,black);
  }else if(type==='bags'){
    b.box(x,y+.14,z,.46,.28,.19,c);
    b.box(x,y+.17,z+.1,.061,.05,.02,gold);
    for(const k of sides)b.beam([x+k*.105,y+.26,z],[x,y+.42,z],.027,.035,c);
  }else if(type==='shoes'||type==='boot'){
    if(type==='boot')b.box(x-.127,y+.225,z,.178,.297,.18,c);
    b.box(x,y+.04,z,.43,.075,.19,white);
    b.box(x-.08,y+.14,z,.23,.15,.18,c);
    b.beam([x,y+.145,z],[x+.18,y+.092,z],.085,.17,c);
  }else if(type==='tech'){
    b.box(x,y+.18,z,.36,.36,.06,black);
    b.panel(x,y+.19,z+.034,.32,.29,c,S.lamp);
  }else if(type==='optics'){
    for(const k of sides){
      b.box(x+k*.092,y+.071,z,.16,.126,.036,black);
      b.panel(x+k*.092,y+.071,z+.019,.128,.088,i%2?0x718094:0xb8ced2);
      b.box(x+k*.166,y+.123,z-.071,.016,.018,.15,c);
    }
    b.box(x,y+.098,z,.047,.021,.029,black);
  }else if(type==='jewels'){
    b.cyl(x,y+.136,z,.154,.09,.26,i%2?black:cream,7);
    for(const k of sides)b.beam([x+k*.1,y+.24,z+.1],[x,y+.096,z+.114],.014,.016,gold);
  }else if(['beauty','pantry','books'].includes(type)){
    for(let j=0;j<4;j++){
      const h=.18+.042*((j+i)%4),u=x+(j-1.5)*.136;
      b.box(u,y+h/2,z,.125,h,.17,j===2?white:c);
      if(type==='beauty')b.box(u,y+h+.031,z,.066,.062,.088,gold);
    }
  }else b.box(x,y+.165,z,.46,.33,.32,c);
}

export function merchandise(b,{name,w,d=.9,profile=retailProfile(name)},rand){
  const {face,type}=profile;
  if(profile.name==='Worten'&&w<.8){
    b.box(0,1.5,0,w-.048,2.38,.13,white);
    for(let i=0;i<4;i++){
      b.box(0,.65+i*.539,0,w-.03,.041,.407,black);
      shelf(b,0,.68+i*.539,.103,profile,black,1);
    }
    return;
  }
  const clothes=type==='fashion'||type==='kids',n=Math.max(1,Math.floor(w/.68));
  if(['clinic','salon','washroom'].includes(type)){
    b.box(0,1.96,0,w,3.38,.13,type==='washroom'?silver:0x9ca9ad,S.glass);
  }else if(clothes){
    b.box(0,.45,0,w*.84,.23,Math.min(d,.68),face);
    mannequin(b,0,.57,0,cloth[Math.floor(rand()*8)],type==='kids');
    if(w>1.85)mannequin(b,-.54,.35,.03,cloth[Math.floor(rand()*8)],type==='kids');
  }else{
    const cases=type==='jewels'||type==='tech';
    if(cases)b.box(0,.65,0,w-.06,.6,Math.min(d,.71),type==='jewels'?blush:oak);
    for(let j=0;j<(cases?1:4);j++){
      const y=cases?.97:.56+j*.54;
      b.box(0,y,0,w-.06,.052,Math.min(d,.57),white);
      for(let i=0;i<n;i++)shelf(b,((i+.5)/n-.5)*w,y+.03,0,profile,cloth[Math.floor(rand()*8)],i+j);
    }
  }
}

export function stock(b,{name,w,d,profile=retailProfile(name)},rand){
  const {type}=profile;
  if(type==='salon'||type==='clinic'){
    b.cyl(0,.37,0,.13,.43,.65,silver,10);
    b.box(0,.76,0,1.11,.26,1,black);
    b.box(0,1.27,-.41,1.11,.85,.19,black);
    return;
  }
  if(type==='parcels'){
    b.box(0,.48,0,w,.96,d,oak);
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      b.box((i-1)*.48,1.17,(j-1.5)*.57,.46,.41,.54,0xc39d75);
      b.box((i-1)*.48,1.382,(j-1.5)*.57,.08,.012,.54,cream);
    }
    return;
  }
  if(type==='fashion'||type==='kids'){
    for(const k of sides)b.box(0,.91,k*(d/2-.08),.065,1.8,.065,black);
    b.box(0,1.81,0,.07,.07,d,black);
    b.box(0,.154,0,w,.115,d,oak);
    for(let i=0;i<4;i++)shelf(b,0,.213,d*(i-1.5)/4,profile,cloth[i],i);
    const start=Math.floor(rand()*6);
    for(let i=0;i<12;i++){
      const z=(i-5.5)*.177;
      const c=cloth[start+Math.floor(i/4)];
      if(i===0||i===11)b.in(0,0,z,i===0?Math.PI:0,()=>garment(b,0,1.81,0,c,type==='kids'));
      else{
        b.box(0,1.65,z,.03,.35,.036,silver);
        b.box(0,1.31,z,.49,type==='kids'?.55:.67,.15,c);
      }
    }
    return;
  }
  b.box(0,.5,0,w,1,d,type==='tech'?oak:cream);
  b.box(0,1.04,0,w+.09,.08,d+.08,white);
  if(type==='beds'){
    b.box(0,1.21,0,w,.27,d,cream);
    b.box(0,1.43,-.83,1.21,.19,.53,white);
  }else for(const k of sides)for(let i=0;i<4;i++)
    b.in(k*w*.24,1.08,(i-1.5)*d*.22,k*Math.PI/2,()=>shelf(b,0,0,0,profile,cloth[Math.floor(rand()*8)],i));
}


// A wall bay's local X runs along the wall, +Z points into the shop.
export function wallBay(b,profile,width,depth,rand){
  const n=Math.max(1,Math.min(12,Math.floor(width/.86)));
  b.box(0,1.24,-depth*.41,width,2.4,.065,profile.type==='shoes'?black:cream);
  for(const k of sides)b.box(k*(width/2-.035),1.24,0,.067,2.4,depth,silver);
  b.box(0,2.43,0,width,.048,depth,white,S.lamp);
  if(profile.type==='fashion'||profile.type==='kids'){
    b.box(0,2.13,0,width,.05,.05,silver);
    for(let i=0;i<n;i++)garment(b,width*((i+.5)/n-.5),2.13,0,cloth[Math.floor(rand()*8)],profile.type==='kids');
  }
  const rows=profile.type==='fashion'||profile.type==='kids'?1:3;
  for(let j=0;j<rows;j++){
    const y=.43+j*.66;
    b.box(0,y,0,width,.052,depth,oak);
    for(let i=0;i<n;i++)shelf(b,width*((i+.5)/n-.5),y+.029,0,profile,cloth[Math.floor(rand()*8)],i+j);
  }
}
