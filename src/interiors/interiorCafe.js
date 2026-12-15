import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {words} from '../render/lettering.js';
import {ivory,chrome,gold,steel,frame,bottle,bottleShelf,cabinet,register} from './interiorObjects.js';
import {menu,plate,espresso,placeSetting,tray,chalk,soda} from './interiorFood.js';
import {coffeeRoaster,colours} from './interiorHeritage.js';

function chair(b,x,z,a,q){
  const c=q.saga?q.base:q.bira?colours[Math.abs(Math.round(b.oZ*13+x*31+z*2))%4]:q.white?0xf9f3de:q.wood;
  b.copy('chair'+c,x,0,z,a,g=>{
    for(const i of [-1,1])for(const j of [-1,1]){
      g.beam([i*.186,.015,j*.198],[i*.168,.433,j*.16],.038,.041,c);
      if(j===1)g.beam([i*.164,.362,.151],[i*.174,.917,.218],.048,.043,c);
    }
    g.box(0,.416,0,.406,.049,.409,c);
    g.box(0,.451,0,.389,.036,.381,q.bira?c:q.white?0xd4b067:q.belga?0x5f3224:q.base);
    if(q.belga)g.box(0,.676,.198,.361,.397,.05,c);
    else if(q.heritage){
      g.arc(0,.778,.218,.153,.039,.037,c,12);
      for(let j=-2;j<=2;j++)g.box(j*.058,.658,.2,.018,.387,.019,c);
    }else{
      g.box(0,.853,.211,.375,.117,.037,c);
      for(let j=-1;j<=1;j++)g.box(j*.081,.642,.194,.026,.325,.025,c);
    }
  });
}

export function diningTable(b,p,q){
  const marble=q.white||q.heritage||q.saga;
  const w=p.seats===1?.812:1.415,c=marble?ivory:q.fast?0xdfb57b:tint(q.wood,1.203);
  const surface=marble?S.marble:0;
  if(p.round){
    b.cyl(0,.735,0,.46,.452,.056,c,20,surface);
    b.cyl(0,.704,0,.452,.439,.017,q.trim,20);
  }else{
    b.box(0,.734,0,w,.059,.783,c,surface);
    b.box(0,.698,0,w-.032,.02,.751,q.trim);
  }
  for(const u of p.seats===1?[0]:[-.36,.36]){
    b.cyl(u,.372,0,.035,.051,.685,q.trim,8);
    b.cyl(u,.036,0,.187,.212,.059,q.trim,12);
  }
  for(const side of [-1,1]){
    if(p.booth){
      const cover=q.vianna?0xb32932:q.fast?q.base:tint(q.wood,.819);
      b.box(0,.222,side*.73,w+.032,.415,.46,tint(cover,.72));
      b.box(0,.403,side*.702,w+.05,.113,.487,cover);
      b.box(0,.732,side*.89,w+.046,.721,.152,cover);
      b.box(0,1.069,side*.89,w+.068,.065,.167,q.wood);
      for(let i=1;i<Math.round(w/.183);i++)
        b.box(w*(i/Math.round(w/.183)-.5),.765,side*.811,.009,.526,.013,tint(cover,1.31));
    }else for(const u of p.seats===1?[0]:[-.318,.318])chair(b,u,side*.64,side>0?0:Math.PI,q);
    const served=p.guests>(side===-1?0:1);
    if(served||!q.fast&&p.decor<.71)
      placeSetting(b,p.seats===1?0:p.sign*.317,.766,side*.177,side===1?0:Math.PI,q,served);
  }
  const X=(p.seats===1?.29:.456)*-p.sign;
  if(q.fast){
    if(p.decor>.67)soda(b,X,.766,0,q);
    return;
  }
  if(q.cafe||q.heritage){
    b.copy('rose',X,.766,0,0,g=>{
      g.lathe(0,0,0,[[0,.047],[.059,.047],[.104,.025],[.127,.022]],q.white?gold:q.base,9);
      for(let i=-1;i<=1;i++){
        const Y=.197+.034*(i===0),x=i*.039;
        g.beam([0,.08,0],[x,Y,0],.006,.006,0x537a3b);
        g.ell(x,Y,0,.024,.022,.035,i===0?ivory:0xcf5343,8,4);
        g.ell(x*.7,.156,.013,.012,.021,.022,0x65943e,6,3);
      }
    });
  }else{
    b.copy('seasoning',X,.766,0,0,g=>{
      g.box(0,.01,0,.201,.02,.119,q.wood);
      for(const i of [-1,1]){
        g.cyl(i*.041,.068,0,.023,.029,.108,i===-1?ivory:0x633922,8);
        g.cyl(i*.041,.124,0,.024,.031,.023,chrome,8);
      }
      g.box(0,.083,-.042,.157,.128,.025,ivory);
      g.box(0,.058,-.025,.172,.07,.009,q.trim);
    });
  }
}

function coffeeMachine(b,x,y){
  b.in(x,y,-.811,0,()=>{
    b.box(0,.031,0,.938,.071,.478,steel);
    b.box(0,.236,-.14,.924,.401,.194,chrome);
    b.box(0,.389,0,.911,.202,.465,0xb63b2b);
    b.box(0,.34,.231,.902,.074,.032,chrome);
    b.box(0,.491,0,.934,.032,.484,steel);
    for(let i=-1;i<=1;i++){
      const X=i*.248;
      b.cyl(X,.266,.112,.066,.061,.071,steel,10);
      b.beam([X,.261,.162],[X+.071,.252,.296],.029,.026,steel);
      b.box(X,.395,.243,.124,.047,.014,steel);
      for(let j=-1;j<=1;j++)b.box(X+j*.034,.395,.253,.023,.024,.012,j===1?0xbfe271:ivory,S.lamp);
      espresso(b,X,.069,.127);
    }
    for(let j=0;j<7;j++){
      const X=(j-3)*.116;
      b.cyl(X,.548,.123,.032,.046,.09,ivory,9);
      b.cyl(X,.548,-.046,.032,.046,.09,ivory,9);
    }
    b.box(.613,.157,.041,.191,.317,.243,steel);
    b.cyl(.611,.409,.04,.109,.066,.21,0x78462b,10);
    b.cyl(.611,.53,.04,.113,.115,.027,chrome,10);
    b.cyl(.611,.39,.04,.095,.086,.093,0x4a271c,10);
  });
}

function pastryCase(b,x,w,q,index){
  if(w<.44)return;
  const c=q.white?gold:chrome;
  b.in(x,0,.835,0,()=>{
    b.box(0,.539,0,w,.056,.727,0x493423);
    b.box(0,.589,0,w,.039,.724,ivory);
    b.box(0,1.309,0,w,.029,.753,c);
    b.box(0,1.29,.168,w-.032,.019,.342,0xffe6a1,S.lamp);
    b.pane(0,.941,.373,w,.697);
    b.pane(0,1.29,0,w,.012,.706);
    const count=Math.floor(w/.439);
    for(const sign of [-1,1]){
      b.box(sign*w*.5,.949,.356,.023,.723,.027,c);
      b.box(sign*w*.5,.949,-.347,.021,.723,.018,c);
      b.pane(sign*w*.5,.946,0,.008,.683,.691);
    }
    if(q.gelato){
      for(let i=0;i<count*2;i++){
        const X=w*((i+.5)/(2*count)-.5);
        const t=(i+index)%6,tone=[0x9c5e39,0xefafbd,0x99b654,0xffdb7d,ivory,0xd55970][t];
        b.box(X,.758,0,w/(2*count)-.01,.31,.566,chrome);
        for(let j=0;j<4;j++)b.ell(X,.934,j*.121-.188,.099,.063,.104,tint(tone,1-j*.034),7,4);
        b.box(X,.869,.307,.157,.086,.016,ivory);
        words(b,X,.868,.32,.141,.029,['Chocolate','Morango','Pistácio','Manga','Baunilha','Framboesa'][t],0x383330,1);
      }
      return;
    }
    const recipes=q.saga?['cookie','double','velvet']:
      [q.dish==='café'?'nata':q.dish,'fruit','nata','rose','bun',q.dish==='tíbias'?'chocolate':'pistachio'];
    for(let j=0;j<3;j++){
      const y=.637+.214*j;
      const front=.31-j*.07;
      b.box(0,y-.012,front-.207,w,.021,.432,q.white?ivory:0xd9d3be);
      b.box(0,y-.015,front+.011,w,.024,.019,c);
      for(let i=0;i<count;i++){
        const X=((i+.5)/count-.5)*w,type=recipes[(j*2+i+index)%recipes.length];
        tray(b,X,y,front-.183,type);
        b.box(X+.052,y+.029,front+.028,.123,.059,.012,0x3c3028);
        words(b,X+.052,y+.03,front+.036,.106,.022,
          ({cookie:'Chocolate Chip',double:'Double Choc',velvet:'Red Velvet',fruit:'Fruta',bun:'Bolo',pistachio:'Pistácio',rose:'Rosa',nata:'Nata',frigideira:'Frigideira',chocolate:'Cacau',tíbias:'Tíbias'})[type],ivory);
      }
    }
  });
}

function breadRack(b,x,w,q){
  b.in(x,1.13,-1.053,0,()=>{
    b.box(0,.71,0,w,1.426,.095,q.white?ivory:0x754123);
    const n=Math.max(1,Math.floor(w/.524));
    for(let i=0;i<n;i++){
      const X=w*((i+.5)/n-.5);
      b.box(X,.015,.218,w/n-.037,.081,.397,q.wood);
      b.copy('bread',X,.064,.186,0,g=>{
        for(let j=0;j<4;j++){
          g.box(0,j*.339,.022,.504,.039,.384,0xcb8d51);
          g.box(0,j*.339+.052,.189,.509,.071,.023,0xb47c43);
          for(let k=0;k<2;k++){
            const Y=j*.339+.115+k*.102,Z=.01-k*.019;
            g.ell(0,Y,Z,.213,.069,.096,k?0xd79536:0xe9a64c,10,5);
            for(let u=-2;u<=2;u++)g.beam([u*.058-.019,Y+.051,Z+.064],[u*.058+.019,Y+.009,Z+.092],.014,.009,0xffd68e);
          }
        }
      },w/n/.531,1,1);
    }
    frame(b,0,.694,.279,w,1.431,q.wood,.059,.067);
  });
}

function barBack(b,p,q){
  const w=p.w,span=w*.305;
  b.box(0,.449,-.919,w,.899,.531,tint(q.wood,.94));
  b.box(0,.924,-.903,w,.053,.629,q.heritage?ivory:chrome,S.marble);
  const fronts=Math.ceil(w/.613);
  for(let i=0;i<fronts;i++)cabinet(b,((i+.5)/fronts-.5)*w,.464,-.651,w/fronts-.014,.792,.027,q.wood,q.trim);
  const inset=Math.min(3.21,w*.37);
  b.box(0,2.117,-1.185,w,2.11,.12,q.white?ivory:q.wood,S.stucco);
  for(const side of [-1,1]){
    const x=side*span;
    if(q.bakery||q.cafe&&side===1&&!q.white)breadRack(b,x,w*.304,q);
    else if(q.asian){
      b.panel(x,1.883,-1.078,w*.317,1.654,0xf5c580,S.lamp);
      for(let i=-4;i<=4;i++)b.box(x+i*.223,1.883,-1.037,.018,1.703,.028,q.trim);
      for(let i=-2;i<=2;i++)b.box(x,1.883+i*.351,-1.037,w*.317,.017,.031,q.trim);
    }else bottleShelf(b,x,1.838,-.949,w*.302,1.423,4,q);
  }
  chalk(b,0,1.859,-1.022,inset*.721,1.437,q);
  if(q.cafe){
    coffeeMachine(b,-span,.955);
    b.box(span,.998,-.741,.871,.085,.401,chrome);
    for(let j=0;j<4;j++)b.cyl(span+.17*(j-1.5),1.201,-.731,.068,.071,.374,[0xe9a225,0xe28535,0xd24d23,0xa63d27][j],10);
    b.box(span,1.394,-.731,.83,.079,.226,steel);
  }else{
    for(const side of [-1,1]){
      b.box(side*w*.311,1.025,-.787,1.351,.121,.253,0x393e3d);
      for(let i=-3;i<=3;i++)bottle(b,side*w*.311+i*.163,1.091,-.802,3*i+9,1.1);
    }
  }
  for(const sign of [-1,1])b.box((w*.5-.056)*sign,1.583,-.919,.108,3.126,.565,q.trim);
}

function coffeeBar(b,p,q,H){
  barBack(b,p,q);
  const r=p.register,w=p.w,base=q.white?0xfff9e9:q.wood;
  const sections=[[-w*.5,r-.733],[r+.733,w*.5]];
  const h=q.cafe?.574:.971;
  b.box(0,.062,.811,w-.099,.123,.622,tint(q.trim,.72));
  b.box(0,h*.5+.051,.819,w,h-.093,.714,base);
  const count=Math.round(w/(q.white?.581:.469));
  for(let j=0;j<count;j++){
    const X=w*((j+.5)/count-.5);
    cabinet(b,X,h*.5+.044,1.178,w/count-.014,h-.153,.039,base);
  }
  b.box(0,.154,1.199,w,.022,.018,q.white?gold:q.trim);
  if(q.cafe){
    for(let i=0;i<sections.length;i++){
      const [x0,x1]=sections[i];
      pastryCase(b,(x0+x1)*.5,x1-x0-.033,q,i*3);
    }
    b.box(r,.737,.819,1.464,.487,.721,base);
    b.box(r,.965,.84,1.483,.075,.811,ivory,S.marble);
  }else{
    b.box(0,.955,.841,w+.03,.097,.842,ivory,S.marble);
    for(const [x0,x1] of sections){
      const x=(x0+x1)*.5;
      if(q.asian){
        b.box(x,1.2,.747,x1-x0-.13,.031,.471,q.trim);
        b.pane(x,1.111,.979,x1-x0-.137,.228);
        for(let j=-1;j<=1;j++)plate(b,x+j*.481,1.007,.739,0,'sushi');
      }else{
        plate(b,x-.226,1.007,.877,.37,q.dish);
        plate(b,x+.226,1.007,.877,0,q.dish);
        for(let i=0;i<3;i++)bottle(b,x+(x<r?-.762:.762),1.004,.698+i*.099,i+1);
      }
    }
    if(q.belga||q.heritage){
      for(let i=-1;i<=1;i++){
        const x=-w*.271+i*.174;
        b.cyl(x,1.25,1.019,.033,.052,.494,gold,9);
        b.box(x,1.44,.95,.083,.101,.171,gold);
        b.cyl(x,1.574,.899,.024,.021,.202,steel,8);
      }
    }
  }
  register(b,r-.376,1.003,1.015,q);
  espresso(b,r+.396,1.007,.882);
  // A projecting canopy keeps the point of service legible from the door.
  b.box(0,H-.317,-.484,w,.616,1.432,base);
  b.box(0,H-.604,.228,w,.068,.073,q.trim);
  b.box(0,H-.634,.098,w-.146,.031,.089,0xffe5b7,S.lamp);
  if(!q.saga){
    b.panel(0,H-.326,.235,w-.184,.421,q.base);
    words(b,0,H-.323,.244,w-.738,.229,q.name,q.ink,q.font,2.16);
  }
  if(!q.cafe){
    b.box(r,.561,1.219,1.366,.497,.054,q.base);
    frame(b,r,.561,1.25,1.318,.447,q.accent,.014,.017);
    words(b,r,.571,1.265,1.234,.087,q.name,q.ink,q.font);
  }
}

function foodIcon(b,x,y,z,size,dish){
  b.copy('menu'+dish,x,y,z,0,g=>{
    if(dish==='pizza'){
      g.ell(0,0,0,.444,.444,.008,0xe68c23,19,8);
      g.ell(0,0,.009,.388,.388,.008,0xffd668,19,8);
      for(let j=0;j<12;j++){
        const a=j*2.444,r=.09+j*.021;
        g.ell(Math.cos(a)*r,Math.sin(a)*r,.018,.062,.062,.008,j%3?0xcf3520:0x719530,8,4);
      }
    }else if(dish==='taco'){
      for(let i=0;i<5;i++)g.ell((i-2)*.164,.127-(i-2)**2*.037,.013,.13,.169,.01,i%2?0xa9c132:0xc83616,7,5);
      g.poly([[-.463,-.234],[-.381,-.002],[-.151,.149],[.174,.178],[.394,-.044],[.458,-.234]],.026,.018,0xfac755);
    }else if(dish==='salada'||dish==='sopa'||dish==='massa'||dish==='sushi'){
      for(let i=0;i<8;i++)g.ell((i-3.5)*.084,.124+.049*Math.cos(4.44*i),.011,.127,.118,.008,i%2?0xaac33c:0xed7733,6,3);
      g.poly([[-.162,-.341],[.162,-.341],[.329,-.216],[.434,.111],[-.434,.111],[-.327,-.216]],.022,.018,0xf3bd31);
      g.panel(0,.088,.044,.863,.041,ivory);
    }else if(dish==='frango'){
      for(let i=-1;i<=1;i++)g.ell(i*.242,.123,.012,.162,.287,.012,0xf2a83c,8,5);
      g.poly([[-.309,-.398],[.309,-.398],[.43,.152],[-.43,.152]],.032,.008,ivory);
      g.panel(0,-.139,.048,.29,.489,0xc43126);
    }else if(dish==='fries'){
      for(let i=-3;i<=3;i++)g.panel(i*.092,.112+Math.cos(i*2.04)*.061,.012,.069,.624,0xffc124);
      g.poly([[-.31,-.42],[.31,-.42],[.363,.062],[0,-.061],[-.363,.062]],.022,.013,0xcf3122);
    }else{
      g.ell(0,.134,.01,.439,.226,.01,0xf5a534,16,6);
      g.ell(0,-.222,.01,.426,.117,.01,0xe69423,16,4);
      g.panel(0,-.105,.023,.829,.127,0x6f311d);
      g.panel(0,-.009,.026,.841,.051,0xe96023);
      g.tri([-.36,-.016,.031],[.023,-.17,.031],[.271,-.016,.031],0xffda28);
      for(let i=-3;i<=3;i++)g.ell(i*.122,.069,.037,.113,.059,.009,0x8dbb38,7,4);
      for(let i=-3;i<=3;i++)g.ell(i*.088,.242+Math.sin(2.42*i)*.048,.029,.03,.017,.007,ivory,6,3);
    }
  },size,size,1);
}

function fastCounter(b,p,q,H){
  const w=p.w;
  b.box(0,.464,.832,w,.93,.736,q.wood);
  const panels=Math.floor(w/.121);
  for(let j=0;j<panels;j++)b.box(w*((j+.5)/panels-.5),.516,1.215,.103,.778,.039,tint(q.wood,1.11+.072*Math.sin(j*713)));
  b.box(0,.071,.832,w,.133,.74,steel);
  b.box(0,.966,.832,w+.041,.1,.821,ivory,S.marble);
  b.box(0,.901,1.231,w,.033,.02,0xffe6a3,S.lamp);
  for(const s of [-1,0,1]){
    const x=s*w*.316;
    if(s!==1)register(b,x-.371,1.016,1.04,q);
    else{
      b.box(x,1.038,.86,.557,.038,.345,steel);
      plate(b,x-.086,1.061,.865,.05,q.dish);
      soda(b,x+.168,1.059,.84,q);
    }
    const label=s===-1?'PEDIDOS':s===0?q.name:'LEVANTAR';
    b.box(x,.533,1.252,w*.281,.51,.035,q.base);
    words(b,x,.529,1.278,w*.247,s===0?.194:.146,label,s===0?q.ink:q.accent,s===0?q.font:0);
  }
  b.box(0,.451,-.91,w,.895,.574,0x69787e);
  b.box(0,.91,-.892,w,.055,.673,0xced3d1);
  b.panel(0,1.741,-1.181,w,1.655,0x829093,S.slabs,w/1.76,.91);
  for(let i=-2;i<=2;i++){
    const x=i*w*.191;
    if(Math.abs(i)===2){
      b.box(x,1.521,-.881,1.64,1.148,.55,steel);
      b.box(x,1.891,-.59,1.564,.318,.053,q.base);
      for(let j=0;j<5;j++){
        const X=x+(j-2)*.274;
        b.box(X,1.698,-.551,.104,.128,.145,0x272f31);
        b.box(X,1.871,-.539,.176,.175,.064,[0x008e77,0xce381c,0x133471,0xffbf22,0xab312b][j],S.lamp);
      }
      b.box(x,1.216,-.564,1.519,.094,.271,chrome);
    }else{
      b.box(x,1.447,-.903,1.54,.951,.483,chrome);
      for(let j=0;j<3;j++){
        b.box(x,1.14+j*.292,-.647,1.418,.236,.065,steel);
        b.panel(x,1.168+j*.292,-.61,1.278,.121,0xec9226,S.lamp);
        b.box(x,1.231+j*.292,-.587,1.348,.019,.053,chrome);
      }
      b.box(x,2.104,-.862,1.756,.272,.74,steel);
    }
  }
  b.box(0,H-.534,-.318,w,1.075,1.764,q.base);
  const N=5,section=w/N;
  for(let i=0;i<N;i++){
    const x=section*(i+.5-N*.5),white=i%2;
    const y=H-.603,screen=white?ivory:0x202426,c=white?steel:ivory;
    b.box(x,y,.596,section-.037,.925,.081,steel);
    b.panel(x,y,.642,section-.101,.862,screen,S.lamp);
    if(i===2){
      words(b,x,y+.147,.655,section-.267,.19,q.name,q.accent,q.font);
      words(b,x,y-.144,.655,section-.391,.101,'MENU',q.ink,0,8);
    }else{
      foodIcon(b,x-.429,y+.01,.648,.736,i===3?'fries':q.dish);
      const title=menu[q.dish][i===0?0:i===3?1:i===1?2:3];
      words(b,x+.34,y+.148,.661,.886,.116,title,c,1);
      for(let j=0;j<3;j++){
        const text=menu[q.dish][(i+j)%4];
        words(b,x+.347,y-.021-j*.094,.668,.823,.055,text,c,0);
      }
    }
  }
  b.box(0,H-1.09,.371,w,.023,.091,0xfff0ce,S.lamp);
}

export function diningFixtures(b,p,q,H){
  if(p.kind==='roaster')coffeeRoaster(b);
  if(p.kind==='stool'){
    b.cyl(0,.041,0,.191,.209,.071,steel,12);
    b.cyl(0,.397,0,.031,.044,.681,steel,9);
    b.cyl(0,.709,0,.189,.176,.065,q.wood,11);
    b.box(0,.851,.159,.319,.183,.034,q.wood);
    b.box(0,.768,.166,.049,.169,.054,steel);
    b.box(0,.289,-.102,.297,.029,.209,steel);
  }
  if(p.kind==='table')diningTable(b,p,q);
  if(p.kind==='service'){
    if(q.fast)fastCounter(b,p,q,H);
    else coffeeBar(b,p,q,H);
  }
  if(p.kind==='kiosk'){
    b.box(0,.049,0,.579,.098,.524,q.trim);
    b.box(0,.541,-.054,.348,.922,.195,0xebedea);
    b.box(0,1.329,0,.622,1.201,.232,0xedece5);
    b.panel(0,1.435,.119,.527,.891,steel);
    b.panel(0,1.435,.122,.469,.824,ivory,S.lamp);
    b.panel(0,1.741,.125,.456,.189,q.base);
    words(b,0,1.742,.13,.39,.069,q.name,q.ink,q.font);
    foodIcon(b,0,1.463,.133,.379,q.dish);
    b.panel(0,1.156,.128,.369,.113,q.base);
    words(b,0,1.159,.136,.284,.038,'PEDIR',ivory,1);
    b.box(0,.867,.124,.246,.112,.091,steel);
    b.box(0,.871,.174,.165,.066,.013,0xaed1ca);
  }
  if(p.kind==='bin'){
    b.box(0,.666,0,1.274,1.331,.612,q.wood);
    b.box(0,1.338,0,1.301,.04,.631,ivory);
    for(const s of [-1,1]){
      b.box(s*.314,.881,.31,.527,.301,.025,steel);
      b.box(s*.314,.91,.328,.473,.223,.022,0x4a5354);
      words(b,s*.314,1.157,.319,.505,.057,s===1?'EMBALAGENS':'RESÍDUOS',steel,1);
    }
  }
}

