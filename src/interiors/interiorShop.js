import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {hash,rng} from '../core/math.js';
import {tint} from '../render/geometry.js';
import {chrome,steel,ivory,frame,register} from './interiorObjects.js';

const products=[
  ['LEITE',0x3169ad,0xe9f0e2,'milk'], ['SUMO',0xffb33b,0x276d42,'milk'],
  ['CAFÉ',0x863f22,0xffd18e,'bag'], ['AVEIA',0xb23b21,0xffe6bc,'box'],
  ['ARROZ',0xf3ecd4,0x426fa6,'bag'], ['MASSA',0x264f88,0xffcb43,'box'],
  ['CHÁ',0x415c33,0xe3cc73,'box'], ['CACAU',0x86513d,0xf4ca6b,'box'],
  ['ATUM',0xb7d2c8,0x2a4662,'tin'], ['TOMATE',0xc84331,0xffe995,'tin'],
  ['MANTEIGA',0xf9cb39,0xad4f35,'tub'], ['IOGURTE',0xe8e5db,0xd64441,'tub'],
  ['QUEIJO',0xf4d484,0x41865a,'tub'], ['SOPA',0x62954f,0xf7ecc9,'tub']
];

// Each copy fills one shelf between the uprights. The back stock is a single
// block, with separate units, folds, caps, can lids and labels at the front.
function packages(g,index){
  const [name,base,logo,kind]=products[index];
  const tin=kind==='tin',milk=kind==='milk',tub=kind==='tub';
  const n=milk?7:tub?5:6,step=1/n;
  const h=tub?.095:tin?.12:kind==='bag'?.214:.266;
  const levels=tin||tub?2:1;
  g.box(0,h*levels*.5,-.206,.982,h*levels-.008,.193,tint(base,.77));
  for(let i=0;i<n;i++){
    const x=(i+.5)*step-.5;
    const c=tint(base,i%3===0?.926:1);
    for(let j=0;j<levels;j++){
      if(j===levels-1&&hash(i,index)%13===1)continue;
      const y=j*h;
      if(tin){
        g.cyl(x,y+.059,0,.071,.071,.116,c,7);
        g.cyl(x,y+.115,0,.074,.074,.01,chrome,7);
      }else{
        const H=milk?h-.051:h;
        g.box(x,y+H*.5,-.021,step-.012,H-.004,.19,c);
        if(milk){
          g.box(x,y+H-.005,-.021,step-.009,.024,.191,ivory);
          g.box(x,y+H+.014,-.021,step-.042,.031,.083,ivory);
          g.cyl(x+.024,y+.241,.031,.024,.024,.021,logo,6);
        }else if(tub)g.box(x,y+h-.011,-.021,step-.004,.02,.205,logo);
        else if(kind==='bag')g.box(x,y+h+.006,-.022,step-.023,.019,.079,tint(c,.87));
      }
      const Y=y+h*(milk?.546:tub?.444:.592);
      g.panel(x,Y,.076,step*.813,h*.306,logo);
      words(g,x,Y,.079,step*.716,.022,name,c,0);
      if(!tin&&!tub){
        g.panel(x,y+.054,.075,step*.636,.024,ivory);
        g.panel(x,y+.056,.077,step*.478,.006,0x493e32);
        g.panel(x,y+.013,.076,step-.021,.011,logo);
      }
    }
  }
}

function bay(b,w,type,seed,cold){
  const count=Math.max(1,Math.round(w/1.065)),span=w/count;
  for(let i=0;i<count;i++){
    const x=(i+.5)*span-w*.5;
    for(let j=0;j<4;j++){
      const index=type[(i+j*2+Math.floor(hash(seed,i*7+j)%5))%type.length];
      b.copy('stock'+index,x,.214+j*(cold?.423:.367),-.124,0,g=>packages(g,index),(span-.056),cold?1.12:1,1);
    }
  }
  for(let i=0;i<=count;i++)b.box(i*span-w*.5,.92,-.424,.031,1.682,.053,chrome);
  for(let j=0;j<4;j++){
    const y=.188+j*(cold?.423:.367);
    b.box(0,y,-.211,w,.044,.467,cold?0xd4e6ed:0xd9d3c8);
    b.box(0,y,.024,w,.039,.013,0x4d5659);
    for(let i=0;i<count*2;i++){
      const x=w*((i+.5)/(2*count)-.5);
      b.box(x,y,.035,.126,.041,.013,(i+j+seed)%7===1?0xffcb1a:ivory);
      b.panel(x,y,.043,.073,.012,steel);
    }
  }
}

const lanes=[
  ['Cereais · Café',[2,3,6,7]],['Arroz · Massas',[4,5,8,9]],
  ['Leite · Sumos',[0,1,7,3]],['Conservas',[8,9,13,5]]
];
function aisle(b,p,q,H){
  const d=p.d,w=p.w;
  const [title,type]=lanes[(p.number+p.section+2)%lanes.length];
  b.box(0,.093,0,w,.185,d,steel);
  b.box(0,.949,0,.085,1.598,d-.114,0xb7b8b2);
  for(const s of [-1,1]){
    b.in(s*(w*.5-.027),0,0,-s*Math.PI*.5,()=>bay(b,d-.083,type,p.number+s+q.seed,false));
    b.in(0,0,s*(d*.5-.041),s>0?0:Math.PI,()=>{
      b.box(0,.945,0,w,1.627,.061,q.base);
      b.panel(0,1.441,.034,w-.133,.416,q.accent);
      words(b,0,1.439,.04,w-.214,.087,title,q.base,1);
      const n=(p.number+q.seed+1)%3;
      b.panel(0,.715,.036,w-.147,.922,tint(q.base,.682));
      b.copy('end'+n,0,.415,.052,0,g=>packages(g,[1,5,3][n]),.887,1.71,.075);
      words(b,0,1.011,.095,w-.191,.107,q.name,q.ink,q.font);
      b.box(0,.183,.034,w-.071,.036,.056,q.accent);
    });
  }
  b.box(0,1.742,0,w+.022,.045,d+.017,0xededde);
  const Y=q.big?2.764:2.508;
  for(const x of [-.451,.451])b.box(x,(H+Y)*.5,d*.5-.231,.018,H-Y,.017,steel);
  b.box(0,Y,d*.5-.231,1.401,.41,.068,q.base);
  b.panel(-.508,Y,d*.5-.194,.334,.328,q.accent);
  words(b,-.508,Y,d*.5-.184,.312,.194,String(p.number).padStart(2,'0'),q.base,1);
  words(b,.141,Y,d*.5-.184,.901,.095,title,q.ink,1);
}

function fridge(b,p,q){
  const w=p.w,front=p.d*.5;
  b.box(0,1.133,-.267,w,2.266,.201,0x58605d);
  for(const s of [-1,1])b.box(s*w*.5,1.14,0,.048,2.249,p.d,steel);
  b.box(0,.094,.001,w,.188,p.d,0xa5aaa7);
  const cold=p.side===1;
  // Make a dark recess behind the glass and the individual chilled rows.
  b.box(0,1.013,front-.613,w,1.769,.082,0x82999b);
  b.in(0,0,front-.138,0,()=>bay(b,w-.077,cold?[0,11,0,10,12]:[1,0,13,1,11],q.seed,true));
  const n=Math.max(1,Math.round(w/.974));
  for(let i=0;i<=n;i++){
    const x=(i/n-.5)*w;
    b.box(x,1.044,front-.03,.042,1.747,.054,steel);
    if(i>0)b.box(x-.08,1.121,front+.037,.026,.566,.047,chrome);
  }
  b.pane(0,1.046,front-.013,w,1.724);
  b.box(0,2.095,0,w,.362,p.d,q.base);
  b.box(0,1.908,front-.091,w,.03,.127,0xe4f7ff,S.lamp);
  const departments=cold?['LEITE','IOGURTES','QUEIJOS','LATICÍNIOS']:['FRESCOS','SUMOS','BEBIDAS','REFRIGERADOS'];
  const count=Math.max(1,Math.floor(w/3.19));
  for(let i=0;i<count;i++){
    const x=w*((i+.5)/count-.5);
    words(b,x,2.09,front+.009,w/count-.476,.131,departments[i%4],q.ink,1,4.2);
  }
}

const fruit=[
  ['Laranjas',0xfa8d1c],['Maçãs',0xd83421],['Limões',0xf6d335],['Peras',0xa3bc3b],
  ['Tomate',0xea3c24],['Alface',0x6ea23c],['Pêssegos',0xe56934],['Ameixas',0x693749]
];
function crate(g,index){
  const r=rng(507+index),c=fruit[index][1];
  g.box(0,.056,0,.546,.116,.509,0x63442b);
  for(const s of [-1,1])for(let i=0;i<2;i++){
    g.box(0,.078+i*.058,s*.25,.554,.044,.018,0xc1894b);
    g.box(s*.262,.081+i*.058,0,.023,.042,.489,0xa06834);
  }
  const n=index===5?3:4;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*.49,z=((j+.5)/n-.5)*.47,y=.141+.014*r();
    const tone=tint(c,.86+.271*r());
    if(index===3){
      g.cyl(x,y+.019,z,.019,.059,.096,tone,7);
      g.ell(x,y-.025,z,.057,.048,.056,tone,6,3);
    }else if(index===5){
      g.ell(x,y,z,.081,.079,.081,tone,7,4);
      g.ell(x+.031,y+.039,z,.054,.064,.05,tint(tone,1.12),6,4);
    }else g.ell(x,y,z,.057,index===2?.071:.059,.056,tone,7,4);
    if((index===1||index===3||index===4)&&r()<.623){
      g.box(x,y+.062,z,.007,.031,.009,0x71431e);
      g.ell(x+.016,y+.067,z,.025,.008,.015,0x568b3d,6,3);
    }
  }
}

function produce(b,p,q){
  const d=p.d,w=p.w,n=Math.floor(d/.571);
  b.box(0,.061,0,w-.096,.12,d-.11,steel);
  b.box(0,.432,0,w-.06,.757,d-.036,0x674529);
  for(let j=0;j<4;j++)b.box(0,.19+j*.164,0,w,.141,d,tint(q.wood,1-.054*(j%2)));
  b.box(0,.832,0,w+.024,.073,d+.021,0x364b31);
  for(const s of [-1,1]){
    for(let i=0;i<n;i++){
      const type=(i+(s>0?4:0)+q.seed)%fruit.length;
      const z=((i+.5)/n-.5)*d;
      b.copy('fruit'+type,s*w*.25,.865,z,Math.PI*.5,g=>crate(g,type),(d/n-.009)/.554,1,w*.5/.528);
      b.in(s*(w*.5+.018),0,z,-s*Math.PI*.5,()=>{
        b.box(0,.784,0,.355,.141,.032,0x25382d);
        words(b,0,.784,.02,.294,.047,fruit[type][0],ivory,0);
      });
    }
  }
  if(n>4){
    b.box(0,1.267,0,.041,.88,.041,steel);
    b.box(0,1.693,0,.988,.289,.039,q.base);
    words(b,0,1.69,.023,.905,.074,'FRUTA FRESCA',q.ink,1);
  }
}

function basket(b,p,q){
  for(let i=0;i<12;i++){
    const y=.1+i*.054;
    b.box(0,y,0,.579,.061,.383,i%2?q.base:tint(q.base,.78));
    b.box(0,y+.031,0,.602,.025,.409,q.accent);
  }
  b.box(0,.733,0,.53,.012,.342,tint(q.base,.53));
  b.box(0,.048,0,.589,.096,.384,steel);
}

function carts(b,q){
  for(let i=-1;i<=1;i++)for(let j=0;j<4;j++){
    b.copy('cart',i*.596,0,j*.366-.567,0,g=>{
      const c=0x9ea8aa;
      for(const s of [-1,1]){
        for(const z of [-.34,.34]){
          g.ell(s*.187,.067,z,.022,.063,.065,steel,7,5);
          g.box(s*.186,.144,z,.017,.106,.031,c);
        }
        g.beam([s*.176,.179,-.379],[s*.202,.179,.37],.032,.032,c);
        g.beam([s*.209,.179,.367],[s*.228,.998,.476],.023,.022,c);
        g.beam([s*.196,.394,-.398],[s*.239,.774,-.41],.022,.022,c);
        g.beam([s*.2,.383,-.392],[s*.224,.383,.339],.028,.028,c);
        g.beam([s*.235,.783,-.419],[s*.262,.87,.363],.024,.024,c);
        for(let k=0;k<=7;k++){
          const z=k*.106-.394;
          g.beam([s*.217,.397,z],[s*.24,.783+.011*k,z],.007,.007,c);
        }
        for(let k=1;k<=3;k++)g.beam([s*.229,.397+k*.096,-.394],[s*.229,.397+k*.115,.354],.007,.007,c);
      }
      for(let j=0;j<=4;j++)g.box(0,.394+j*.097,-.397,.465,.009,.009,c);
      g.box(0,.391,0,.427,.019,.736,c);
      g.box(0,.768,.346,.486,.176,.027,q.base);
      g.box(0,.994,.475,.55,.033,.036,q.accent);
    });
  }
}

function checkout(b,p,q,H){
  const w=p.w;
  b.box(0,.465,.792,w,.928,.763,q.base);
  b.box(0,.081,.791,w,.164,.77,steel);
  b.box(0,.902,.831,w+.041,.103,.779,chrome);
  b.box(0,.772,1.176,w,.066,.059,q.accent);
  b.box(0,.428,1.191,w*.413,.451,.026,tint(q.base,.854));
  words(b,0,.441,1.209,w*.352,.175,q.name,q.ink,q.font);
  for(const s of [-1,1]){
    const x=w*.311*s;
    b.box(x,.956,.817,w*.289,.027,.598,steel);
    b.box(x,.956,1.161,w*.276,.077,.032,chrome);
    b.box(x,1.727,-.793,w*.304,2.111,.604,q.wood);
    b.in(x,0,-.394,0,()=>bay(b,w*.304-.04,[2,6,7,9],q.seed+s,false));
    b.box(x,2.11,-.62,w*.32,.283,.61,q.base);
    words(b,x,2.113,-.301,w*.296,.104,s<0?'CAFÉ E CHÁ':'CHOCOLATES',q.ink,1);
    if(s>0)register(b,x-.226,.977,.976,q);
    else{
      b.box(x,1.069,.778,.283,.199,.193,0xdeb262);
      b.box(x+.2,1.087,.736,.109,.233,.136,0xe7dcb5);
      b.box(x+.2,1.21,.736,.081,.015,.118,q.accent);
      b.ell(x-.259,1.053,.917,.084,.085,.081,0xc93c25,7,4);
      b.ell(x-.207,1.037,.75,.076,.073,.074,0xf98b21,7,4);
    }
  }
  register(b,-.384,.955,1.006,q);
  b.box(0,1.331,-1.16,w*.368,2.661,.062,0xf2f1e7);
  b.panel(0,1.81,-1.12,w*.357,1.283,q.base);
  words(b,0,2.007,-1.106,w*.321,.211,q.name,q.ink,q.font);
  words(b,0,1.616,-1.099,w*.271,.086,'BRAGA',q.accent,1,6);
  const y=q.big?3.161:2.76;
  for(const x of [-.901,.901])b.box(x,(H+y)*.5,.74,.018,H-y,.018,steel);
  b.box(0,y,.74,2.483,.546,.137,q.base);
  b.panel(-.934,y,.814,.462,.442,q.accent);
  words(b,-.934,y,.824,.398,.237,'01',q.base,1);
  words(b,.18,y,.826,1.537,.226,'CAIXA',q.ink,1,4);
  frame(b,0,y,.816,2.48,.546,ivory,.015,.021);
  b.box(0,y-.279,.748,2.451,.017,.071,0xfff5dc,S.lamp);
}

export function marketFixtures(b,p,q,H){
  switch(p.kind){
    case 'aisle':aisle(b,p,q,H);break;
    case 'produce':produce(b,p,q);break;
    case 'cold':fridge(b,p,q);break;
    case 'service':checkout(b,p,q,H);break;
    case 'carts':carts(b,q);break;
    case 'baskets':basket(b,p,q);break;
    case 'special':
      b.box(0,.29,0,p.w,.572,p.d,q.wood);
      for(let j=0;j<2;j++)for(let i=0;i<5;i++)
        b.copy('stock'+(2+(i%3)),0,.585+j*.311,i*.321-.56,0,g=>packages(g,2+i%3),1.27,1.11,1);
      b.box(0,.382,p.d*.5,1.307,.339,.052,q.base);
      words(b,0,.382,p.d*.5+.031,1.244,.113,'DESTAQUES',q.ink,1);
      break;
  }
}
