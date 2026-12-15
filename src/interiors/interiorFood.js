import {TAU,choose,rng} from '../core/math.js';
import {tint} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {chrome,ivory,gold} from './interiorObjects.js';

const toast=0xe69736,yolk=0xffb521,cream=0xffedb5,lettuce=0x75a33c,tomato=0xd03820;
export const menu={
  almôndegas:['Almôndegas','Salmão','Puré de batata','Bolo de chocolate'],
  massa:['Massa salteada','Caldo de legumes','Gyoza','Chá verde'],
  sopa:['Sopa de legumes','Caldo verde','Pão de mistura','Sumo de laranja'],
  salada:['Salada de frango','Salada verde','Fruta da época','Sumos naturais'],
  sandes:['Sandes da casa','Tosta mista','Salada','Sumos'],
  café:['Café expresso','Meia de leite','Torrada','Pastel de nata'],
  cookie:['Chocolate Chip','Double Choc','Red Velvet','Cinnamon Rolls'],
  tíbias:['Tíbias de creme','Tíbias de chocolate','Pudim Abade de Priscos','Café expresso'],
  frigideira:['Frigideiras','Toucinho do céu','Café expresso','Vinho verde'],
  gelado:['Baunilha','Chocolate','Morango','Pistácio'],
  nata:['Pastel de nata','Pão de Deus','Bola de Berlim','Café expresso'],
  burger:['Hambúrguer','Batatas fritas','Salada','Refrigerante'],
  pizza:['Margherita','Quatro queijos','Pepperoni','Pão de alho'],
  francesinha:['Francesinha','Prego no prato','Batatas fritas','Cerveja artesanal'],
  taco:['Tacos','Burritos','Nachos','Churros'],
  frango:['Frango crocante','Asas de frango','Batatas fritas','Salada'],
  sushi:['Sushi misto','Ebi tempura','Sopa miso','Chá verde'],
  bife:['Bife à casa','Rojões à minhota','Caldo verde','Pão e azeitonas'],
  bacalhau:['Bacalhau à Braga','Arroz de pato','Sopa do dia','Pudim caseiro']
};

export function espresso(b,x,y,z,a=0){
  b.copy('coffee',x,y,z,a,g=>{
    g.cyl(0,.009,0,.069,.061,.013,ivory,12);
    g.cyl(0,.041,0,.037,.026,.057,0xfffcf4,11);
    g.cyl(0,.055,0,.037,.036,.009,0x793824,11);
    g.cyl(0,.07,0,.032,.032,.003,0x632c16,11);
    g.cyl(0,.072,0,.027,.027,.003,0xb96b32,11);
    g.ell(.043,.047,0,.017,.017,.007,ivory,8,4);
    g.box(-.045,.019,.015,.006,.003,.082,chrome);
    g.ell(-.046,.019,-.028,.009,.002,.013,chrome,7,3);
  });
}

export function soda(b,x,y,z,q){
  b.copy('soda',x,y,z,0,g=>{
    g.cyl(0,.079,0,.052,.041,.158,ivory,10);
    g.cyl(0,.081,0,.051,.047,.093,q.base,10);
    g.cyl(0,.156,0,.055,.055,.014,0xf2eee3,11);
    g.beam([0,.16,0],[.016,.226,0],.007,.007,q.accent);
    g.panel(0,.078,.052,.038,.038,q.accent);
  });
}

export function wine(b,x,y,z){
  b.copy('wine',x,y,z,0,g=>{
    g.cyl(0,.005,0,.037,.038,.009,chrome,9);
    g.cyl(0,.051,0,.005,.005,.095,chrome,6);
    g.cyl(0,.119,0,.044,.014,.049,0xb9c6c7,10);
    g.cyl(0,.155,0,.041,.043,.043,0x752b28,10);
    g.cyl(0,.179,0,.041,.041,.006,0xd1dad6,10);
  });
}

function pastry(g,type){
  if(type==='cookie'||type==='double'||type==='velvet'){
    const dough=type==='velvet'?0xac3130:type==='double'?0x653422:0xd08b41;
    g.lathe(0,0,0,[[0,.044],[.012,.052],[.023,.047],[.029,.035]],dough,11);
    for(let i=0;i<8;i++){
      const r=.013+.026*(i%3)*.5;
      g.cyl(r*Math.cos(i*2.4),.028,r*Math.sin(i*2.4),.004,.008,.01,type==='velvet'?ivory:0x402216,5);
    }
  }else if(type==='tíbias'||type==='chocolate'){
    // Long split choux pastry dusted with sugar, filled from end to end.
    g.ell(0,.026,0,.091,.026,.032,0xb76427,9,5);
    g.ell(0,.049,0,.082,.021,.036,cream,10,5);
    for(let i=-3;i<=3;i++)g.ell(i*.023,.048,.022,.018,.014,.014,cream,6,3);
    g.ell(0,.068,0,.091,.025,.032,0xd8812b,9,5);
    g.ell(.003,.084,0,.081,.013,.027,type==='chocolate'?0x713619:0xffe6bc,8,5);
  }else if(type==='frigideira'){
    g.lathe(0,0,0,[[0,.047],[.017,.06],[.042,.059],[.056,.036]],toast,11);
    g.cyl(0,.024,0,.061,.061,.006,0xaa5725,11);
    for(let i=-1;i<=1;i++)g.box(i*.015,.056,0,.005,.004,.046,0x974422);
  }else if(type==='nata'){
    g.cyl(0,.019,0,.051,.033,.037,0xd48938,13);
    g.cyl(0,.039,0,.042,.044,.006,0xffc64a,12);
    for(let i=0;i<6;i++)g.ell(.027*Math.cos(i*2.35),.043,.024*Math.sin(i*2.35),.004+i*.001,.002,.007,0x8e421c,5,3);
  }else if(type==='fruit'){
    g.cyl(0,.021,0,.055,.047,.042,toast,10);
    g.cyl(0,.042,0,.049,.048,.009,cream,11);
    for(let i=0;i<6;i++)g.ell(.032*Math.cos(i*TAU/6),.059,.032*Math.sin(i*TAU/6),.017,.022,.014,0xd7282b,7,4);
    g.ell(0,.069,0,.019,.019,.019,0x42436c,7,4);
  }else if(type==='bun'){
    g.ell(0,.035,0,.065,.037,.048,0xc87223,10,5);
    g.ell(0,.061,0,.051,.014,.035,cream,8,4);
    g.cyl(0,.073,0,.034,.036,.006,0xffbb27,10);
  }else if(type==='gelado'){
    g.cyl(0,.043,0,.063,.029,.081,0xe39a41,11);
    for(let i=0;i<3;i++)g.ell(.027*Math.cos(i*2.21),.091+i*.022,.027*Math.sin(i*2.21),.044,.043,.044,[0xebb2b9,0xc3de92,0xffebb2][i],8,5);
    g.beam([-.021,.088,-.03],[-.056,.203,-.051],.025,.012,0xc5914e);
  }else{
    const c=type==='pistachio'?0x9dbc5a:0xdf768b;
    g.ell(0,.016,0,.038,.016,.038,c,9,4);
    g.cyl(0,.03,0,.033,.033,.012,cream,10);
    g.ell(0,.044,0,.038,.017,.038,c,9,4);
  }
}

// A patisserie tray fits in a 42 cm display module. Variants deliberately
// leave a few places empty rather than filling the case to a perfect grid.
export function tray(b,x,y,z,type){
  b.copy('tray'+type,x,y,z,0,g=>{
    g.box(0,.008,0,.396,.016,.326,ivory);
    g.box(0,.008,.163,.396,.013,.006,gold);
    const count=/tíbias|chocolate/.test(type)?2:/rose|pistachio/.test(type)?4:3;
    for(let j=0;j<3;j++)for(let i=0;i<count;i++){
      if(j===0&&i===0&&count!==2)continue;
      g.in(.381*((i+.5)/count-.5),.016,(j-1)*.104,.071*(i-j),()=>pastry(g,type));
    }
  });
}

function fries(g,x,y,z){
  for(let i=0;i<13;i++)g.in(x+Math.sin(i*4.29)*.021,y+i*.003,z+Math.cos(i*2.44)*.017,Math.sin(i*4.27),()=>{
    g.box(0,0,0,.013,.012,.077,i%3?0xffc63f:0xf0a42a);
  });
}

function egg(g,x,y,z){
  g.ell(x,y,z,.056,.007,.047,ivory,9,4);
  g.ell(x+.006,y+.009,z,.025,.013,.025,yolk,9,4);
}

function mainDish(g,dish){
  const r=rng(1134);
  if(dish==='sushi'){
    g.box(0,.019,0,.329,.037,.206,0x282f30);
    for(let j=-1;j<=1;j++)for(let i=0;i<2;i++){
      const X=j*.084,Z=(i-.5)*.084;
      if(j<0){
        g.cyl(X,.062,Z,.032,.032,.049,0x244634,9);
        g.cyl(X,.086,Z,.026,.026,.004,0xffead1,9);
        g.cyl(X,.091,Z,.013,.013,.006,0xf28559,8);
      }else{
        g.ell(X,.055,Z,.036,.018,.024,ivory,8,4);
        g.box(X,.076,Z,.076,.015,.048,j===0?0xea7645:0xb83c36);
        for(let k=-1;k<=1;k++)g.box(X+k*.019,.084,Z,.004,.002,.047,0xffcd93);
      }
    }
    for(const z of [-.126,-.14])g.box(0,.006,z,.24,.009,.009,gold);
    return;
  }
  g.lathe(0,0,0,[[.001,.115],[.018,.16],[.029,.163],[.034,.159]],ivory,16);
  if(menu[dish]&&['tíbias','frigideira','nata','gelado','café','cookie'].includes(dish)){
    g.in(0,.034,0,0,()=>pastry(g,dish==='café'?'nata':dish));
  }else if(dish==='massa'||dish==='sopa'||dish==='salada'){
    g.lathe(0,.034,0,[[0,.071],[.061,.132],[.092,.137]],dish==='massa'?0x323d44:ivory,14);
    g.cyl(0,.126,0,.129,.129,.003,dish==='sopa'?0x678833:dish==='salada'?lettuce:0xae5e2e,14);
    if(dish==='massa'){
      for(let i=0;i<12;i++){
        const a=i/12*TAU;
        g.beam([.069*Math.cos(a),.13,.069*Math.sin(a)],[.05*Math.cos(a+1.092),.13,.049*Math.sin(a+1.092)],.004,.003,cream);
      }
      for(const z of [-.126,-.14])g.box(0,.016,z,.24,.009,.009,gold);
    }
    for(let i=0;i<17;i++){
      const radius=.093*Math.sqrt(r()),a=i*2.35,v=dish==='sopa'?.013:.024;
      g.ell(Math.cos(a)*radius,.132+i*.0008,Math.sin(a)*radius,v,v*.53,v*.78,
        choose(r,[0x54833d,lettuce,0xbbd75e,tomato,cream]),6,3);
    }
  }else if(dish==='sandes'){
    for(let i=0;i<4;i++)g.ell(0,.058+i*.029,0,.129,.023,.076,[toast,lettuce,tomato,toast][i],10,5);
    for(let i=0;i<4;i++)g.box(.046*(i-1.5),.167,0,.01,.004,.072,cream);
  }else if(dish==='almôndegas'){
    g.ell(-.071,.055,.014,.055,.041,.092,0xffdc91,10,5);
    for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)g.ell(.008+j*.068,.058,i*.059,.031,.029,.03,0x985223,8,4);
    g.ell(-.039,.056,-.091,.034,.018,.023,0xbd272d,8,4);
  }else if(dish==='francesinha'){
    g.cyl(0,.037,0,.145,.145,.009,0xc54116,15);
    g.box(0,.087,0,.142,.091,.13,0xc87628);
    g.box(0,.122,0,.148,.026,.139,0xffb522);
    g.box(.024,.101,.072,.052,.037,.006,0xffb522);
    egg(g,0,.14,0);
    fries(g,-.093,.048,.013);
  }else if(dish==='burger'){
    const x=-.041;
    g.cyl(x,.056,0,.079,.077,.037,0xb76622,12);
    g.cyl(x,.081,0,.085,.089,.014,lettuce,10);
    g.cyl(x,.097,0,.077,.076,.021,0x67412a,11);
    g.box(x,.111,0,.139,.007,.138,yolk);
    g.cyl(x,.122,0,.074,.073,.017,tomato,11);
    g.ell(x,.14,0,.081,.038,.079,toast,12,5);
    for(let i=0;i<8;i++)g.ell(x+.036*Math.cos(i*2.34),.174,.036*Math.sin(i*2.34),.003,.002,.006,cream,5,3);
    fries(g,.085,.048,.009);
  }else if(dish==='pizza'){
    for(const [y,R,c] of [[.055,.149,toast],[.063,.132,tomato],[.067,.129,0xffd468]])g.cyl(0,y,0,R,R,.013,c,16);
    for(let i=0;i<11;i++){
      const a=i*2.11,R=.034+i*.007;
      g.cyl(Math.cos(a)*R,.078,Math.sin(a)*R,.018,.018,.007,i%3?0xca4225:lettuce,9);
    }
    for(let i=0;i<3;i++)g.in(0,.081,0,i*Math.PI/3,()=>g.box(0,0,0,.275,.001,.003,0x964722));
  }else if(dish==='taco'){
    for(let k=-1;k<=1;k++){
      g.ell(0,.057,k*.071,.103,.049,.017,0x8f4c27,9,4);
      for(const s of [-1,1])g.ell(0,.072,k*.071+s*.02,.107,.053,.008,0xf3be46,9,4);
      for(let i=-2;i<=2;i++)g.ell(i*.031,.115,k*.071,.021,.013,.014,i%2?lettuce:tomato,6,3);
    }
  }else{
    const fish=dish==='bacalhau';
    g.ell(-.047,.063,-.012,.077,.028,.079,fish?0xe8c88b:0x924724,10,4);
    if(fish){
      for(let i=0;i<6;i++)g.ell(-.052+r()*.086,.09,.079-r()*.137,.015,.014,.018,0x423e24,7,3);
    }else if(dish==='bife')egg(g,-.051,.095,-.011);
    else for(let i=0;i<3;i++)g.ell(-.05+r()*.044,.102,.046-r()*.102,.036,.024,.024,0xe5a442,7,4);
    fries(g,.074,.063,.033);
    for(let i=0;i<7;i++)g.ell(.078*r(),.046+i*.002,-.092+r()*.033,.029,.014,.029,choose(r,[lettuce,tomato,0xa0bc45]),6,3);
  }
}
export function plate(b,x,y,z,a,dish){
  b.copy('plate'+dish,x,y,z,a,g=>mainDish(g,dish));
}

export function placeSetting(b,x,y,z,a,q,served){
  const small=q.cafe&&!q.pastry;
  b.in(x,y,z,a,()=>{
    b.box(0,.003,0,.521,.005,.308,q.fast?0x55453c:q.belga?0xe6cc9a:q.white?0xd4cab8:q.base);
    if(served&&!small)plate(b,-.029,.008,0,0,q.dish);
    if(q.cafe)espresso(b,small?0:.174,.009,0,.5);
    else if(served){
      if(q.fast)soda(b,.19,.007,-.081,q);
      else wine(b,.181,.009,-.092);
    }
    if(!q.fast)b.copy('cutlery',-.224,.012,-.008,0,g=>{
      g.box(0,0,0,.047,.008,.185,ivory);
      g.box(-.014,.009,.007,.008,.009,.152,chrome);
      g.box(.009,.009,.009,.007,.009,.163,chrome);
      g.ell(.009,.009,-.069,.012,.004,.021,chrome,7,4);
      g.box(-.014,.01,-.064,.017,.01,.04,chrome);
    });
  });
}

export function chalk(b,x,y,z,w,h,q){
  const border=q.heritage?gold:q.wood;
  b.box(x,y,z,w,h,.043,border);
  b.panel(x,y,z+.024,w-.084,h-.084,0x243330);
  for(const s of [-1,1])b.box(x,y+s*(h*.5-.088),z+.033,w-.166,.009,.008,0xe2c37f);
  words(b,x,y+h*.289,z+.037,w*.85,h*.104,q.saga?'COOKIES':q.pastry||q.bakery?'Pastelaria':q.cafe?'Cafetaria':'Ementa',ivory,2);
  b.box(x,y+h*.181,z+.034,w*.441,.016,.008,gold);
  const items=q.brasileira?['Café de saco','Mazagran de café','Pastel de nata','Meia de leite']:menu[q.dish];
  for(let i=0;i<4;i++)words(b,x,y+h*(.081-.124*i),z+.038,w*.833,h*.065,items[i],ivory,q.heritage?2:0);
}
