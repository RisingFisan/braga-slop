import {electronics,showroom,homeWindow} from '../scenery/homeRetail.js';
import {aisle,register,marketWindow,continente} from '../scenery/supermarket.js';
import {retail,kioskSign} from './novaRetail.js';
import {merchandise,stock,shelf} from '../scenery/merchandise.js';
import {foodSigns,foodSign,retailProfile} from '../scenery/retailAssets.js';
import {Gym} from '../interiors/gyms.js';
import {TAU,rect,rng,inside} from '../core/math.js';
import {S} from '../render/surfaces.js';
import {words,brand,regular} from '../render/lettering.js';
import {horizontal,letters} from '../scenery/modernkit.js';
import {X,Z,A,base,rise,mall,ikea,crown,outline,edges,ellipse,cx,cz,courts,runs,fixtures,studio} from '../world/sites/nova.js';
import {Batch} from '../render/geometry.js';

// Glazing uses a single additional transparent mesh per streamed site.
export function pane(b,x,y,z,width,height){
  const g=b.panes??=new Batch();
  const p=(u,v)=>b.xyz(x+u*width/2,y+v*height/2,z);
  g.face(p(-1,-1),p(1,-1),p(1,1),p(-1,1),0xffffff);
}


const both=[-1,1],white=0xfaf8f1,ivory=0xeae6db,metal=0xa9adaf,dark=0x26242b,light=0xfff1cf,
  timber=0xc5915c,amber=0xfabe6b,ink=0x4a4b50;
const palette=[0x33667d,0xaf3348,0x679282,0x34343c,0xf2dfa8,0xe68c47,0x925970,0x5674a2,0xf1f0ef];
function glow(b,x,y,z){
  (b.indoorLights??=[]).push([...b.xyz(x,y,z),6.95]);
}
function tile(b,x,y,z,w,d,c,tex=S.ceramic){
  b.face([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],
    c,tex,[0,0,0,d/3,w/3,d/3,w/3,0]);
}
function guard(b,d){
  b.box(0,.068,0,d,.135,.18,metal);
  b.box(0,1.14,0,d+.018,.081,.082,metal);
  pane(b,0,.595,0,d-.02,.97);
  b.box(-d/2,.61,0,.057,1.12,.073,metal);
}
function landing(b,q){
  b.in(q.u,rise*q.l,q.v,q.dir<0?Math.PI:0,()=>{
    b.beam([-7,-.34,0],[7,rise-.34,0],.47,3.54,metal);
    for(const k of both){
      b.box(0,rise-.52,k*1.77,14,1.05,.14,white);
      b.box(7*k,rise-.52,0,.14,1.05,3.62,white);
      b.in(0,rise,k*1.77,0,()=>guard(b,14));
    }
    b.in(-7,rise,0,Math.PI/2,()=>guard(b,3.52));
    for(const v of q.stairs?[-1.69,1.69]:[-1.69,0,1.69]){
      b.beam([-7,1,v],[7,rise+1,v],.089,.108,q.stairs?metal:dark);
      b.beam([-7,-.09,v],[7,rise-.09,v],.24,.146,metal);
      for(let j=0;j<=10;j++)b.box(-7+j*1.4,.51+j*rise/10,v,.061,1.07,.062,metal);
      for(let i=1;i<5;i++)b.beam([-7,i*.19,v],[7,rise+i*.19,v],.027,.028,metal);
    }
    for(let i=0;i<40;i++){
      const x=-7+(i+.5)*.35,y=rise*(i+.5)/40;
      b.box(x,y-.079,0,.35,.16,3.36,q.stairs?0xd4cabc:0x57595b);
      b.box(x-.15,y+.008,0,.045,.02,3.36,q.stairs?white:amber);
    }
    if(!q.stairs)for(const k of both){
      const v=.85*k;
      b.face([-7,.11,v-.75],[-7,.11,v+.75],[7,rise+.11,v+.75],[7,rise+.11,v-.75],
        metal,S.ribbed,[0,0,1,0,1,-k*14/.62,0,-k*14/.62]);
    }
  });
}
function lantern(b){
  for(let i=0;i<8;i++){
    const a=TAU*(i+.5)/8;
    b.in(cx,0,cz,a,()=>{
      b.cyl(13,.07,0,.97,1,.14,metal,12);
      b.beam([13,.1,0],[8.95,8.35,0],.93,1.1,metal);
      b.beam([8.95,8.12,0],[8.95,26.15,0],.9,1.1,metal);
      for(const k of both){
        b.beam([13,.1,k*.55],[8.95,8.35,k*.55],.99,.062,0x848786);
        b.beam([8.95,8.15,k*.55],[8.95,26.15,k*.55],.93,.062,0x888d90);
      }
      b.beam([8.95,22,0],[12.9,25.9,0],.16,.19,white);
      b.beam([0,25.94,0],[13,25.94,0],.16,.19,white);
    });
  }
  edges(ellipse(cx,cz,9,9),(u,v,d,a)=>b.in(u,0,v,a,()=>{
    for(const y of [5.8,11.9,21.5,24.5])b.box(0,y,0,d+.04,.16,.17,metal);
  }));
  edges(ellipse(cx,cz,12.9,12.9),(u,v,d,a,i)=>b.in(u,0,v,a,()=>{
    b.box(0,19.82,0,d+.15,1.51,1.82,white);
    b.box(0,19.06,0,d+.12,.049,.12,light,S.lamp);
    if(!(i%3))glow(b,0,19,0);
  }));
}
// The food court has softly lobed, backlit coves over the islands of seating.
function diningLights(b){
  for(const u of [-78,-60,-42,-24])for(const v of [-58,-39]){
    const rim=[];
    for(let i=0;i<36;i++){
      const t=i*TAU/36,r=1+.14*Math.sin(t*3+u);
      rim.push(u+6*r*Math.cos(t),v+3.8*r*Math.sin(t));
    }
    horizontal(b,[rim],19.9,0xfee8c7);
    edges(rim,(x,z,d,a)=>b.in(x,0,z,a,()=>{
      b.box(0,19.92,0,d+.04,.28,.18,white);
      b.box(0,19.76,0,d+.05,.069,.17,0xffd88a,S.lamp);
    }));
    glow(b,u,19.68,v);
    tile(b,u,2*rise+.02,v,u===-78?8:14,8.4,0xd4c4a6);
  }
}
function floor(b,w,l){
  const ring=outline(w,mall),wing=outline(w,ikea),upper=outline(w,crown);
  const podium=[...ring.slice(0,2),...wing.slice(2),...ring.slice(4)];
  const holes=l?[...courts[l],...runs.filter(q=>q.l===l-1).map(q=>rect(q.u,q.v,14,3.54,0))]:[];
  const outer=l===2?upper:podium;
  const h=l*rise;
  if(l)horizontal(b,[podium,...holes],h-1.07,0xe1d7c8);
  horizontal(b,[outer,...holes],h+.005,0x666567,S.stone,5.2);
  if(l===2){
    horizontal(b,[upper,ellipse(cx,cz,12.9,12.9)],20.08,0xf3e7d2);
    horizontal(b,[ring,...holes],h-.06,0x92969a);
  }
  if(l)for(const court of courts[l])edges(court,(u,v,d,a,i)=>b.in(u,h,v,a,()=>{
    b.box(0,-.619,0,d+.065,1.26,.24,white);
    b.box(0,-1.23,.04,d+.045,.045,.19,0xffdda1,S.lamp);
    if(!(i%2)){
      b.box(0,-.56,-.174,.135,.262,.111,metal);
      b.box(0,-.667,-.238,.105,.032,.018,light,S.lamp);
    }
    guard(b,d);
  }));
  // Large timber fields cut into graphite terrazzo with scattered colour keys.
  if(!l){
    tile(b,5,.026,-62,14,37,0xe1b07c,S.woodDeck);
    tile(b,22,.026,-61,8,27,0xd7aa7b,S.woodDeck);
    tile(b,cx,.043,cz,7.7,5.7,0x648741,S.grass);
  }
  for(const z of l===2?[-63,-34.5]:[-79,-27])for(let i=0;i<13;i++){
    const u=-107+i*7.7;
    if(l===2&&u< -79)continue;
    tile(b,u,h+.023,z,7.69,3.7,l===1?0xa35d49:0xd3a477,S.woodDeck);
    for(let j=0;j<3;j++)tile(b,u-3+j*.83,h+.032,z-1.2,.81,1.22,[ink,0x9ca84b,0xdb8546][(i+j)%3]);
  }
  for(let j=0;j<9;j++){
    const x=-7+j*4;
    tile(b,x,h+.021,-30,3.95,7.7,j%4?0xbb774c:0x988653);
  }
  // Long recessed light slots and stone borders carry through neighbouring bays.
  const spines=[
    [[82,-32,118,0],[-60,-53,47,Math.PI/2],[-29,-25,40,0],[-35,-74,39,0]],
    [[-48,-30.8,94,0],[-49,-77,92,0],[-92,-55,37,Math.PI/2],[34,-60,39,Math.PI/2]],
    [[-58,-46,61,0],[-52,-33,58,0]]
  ];
  for(const [x,z,len,a] of spines[l])b.in(x,h,z,a,()=>{
    const y=l===2?6.72:5.34;
    for(const k of both){
      b.box(0,y,k*1.52,len,.29,.74,ivory);
      b.box(0,y-.15,k*1.52,len,.025,.146,light,S.lamp);
      tile(b,0,.039,k*1.74,len,.22,0xc0ad94);
      tile(b,0,.04,k*1.94,len,.11,0x28272a);
    }
    for(let i=1.5;i<len;i+=3)b.box(i-len/2,y-.09,0,.14,.12,.14,white,S.lamp);
  });
  if(l===1){
    const edge=(t,r)=>[cx+r*Math.cos(t),h+.046,cz+r*Math.sin(t)];
    for(let i=0;i<96;i++){
      const t=i*TAU/96,end=(i+1)*TAU/96;
      for(const [r,R,c] of [[17.91,18.16,metal],[18.16,18.92,0xb59572],[18.92,19.1,0x39393b]])
        b.face(edge(t,r),edge(end,r),edge(end,R),edge(t,R),c);
    }
  }
  if(l===2){
    // Dining terrace along the bow window. Follow the curve of the balustrade.
    const edge=(t,r)=>[cx+r*Math.cos(t),h+.038,cz+r*Math.sin(t)];
    for(let i=-26;i<26;i++){
      const a=i*.056,z=a+.056;
      for(const [r,R,c] of [[17.9,19.5,0xd5b98b],[19.5,21,0x42454a],[21,22.2,0xd5b98b]])
        b.face(edge(a,r),edge(z,r),edge(z,R),edge(a,R),c);
    }
  }
  if(l<2){
    tile(b,90,h+.023,-62,105,52,0xdad7ca);
    tile(b,90,h+.03,-62,105,3.2,0x97979b);
    for(const k of both)tile(b,90,h+.032,-62+k*1.5,105,.085,0xffd961);
  }
  for(let u=-139;u<=163;u+=6)for(let v=-100;v<=3;v+=6){
    if(!inside(u,v,[outer])||courts[Math.min(2,l+1)].some(r=>inside(u,v,[r]))||runs.some(q=>q.l===l&&Math.abs(q.u-u)<8&&Math.abs(q.v-v)<2))continue;
    const y=l===2?20.01:h+5.46;
    b.box(u,y,v,u>40?2.3:.24,.074,.22,light,S.lamp);
    if(u<44||u%12===5)glow(b,u,y-.16,v);
  }
}
export function gallery(b,w){
  b.in(X,base,Z,A,()=>{
    for(let l=0;l<3;l++)floor(b,w,l);
    for(const q of runs)landing(b,q);
    lantern(b);
    diningLights(b);
  });
}

export function palm(b){
  b.cyl(0,.5,0,.68,.39,.91,0x201e24,14);
  b.cyl(0,.96,0,.59,.59,.043,0x503b28,14);
  for(let j=0;j<12;j++)b.in(0,.93,0,j*2.4,()=>{
    const h=1.36+(j%4)*.43,r=1.25-(j%4)*.24;
    b.beam([0,0,0],[r*.6,h*.82,0],.035,.035,0x587539);
    for(const k of both)b.face([r*.32,h*.57,0],[r*.68,h,-.21*k],[r*1.21,h*.9,0],[r*.72,h,.08*k],j%2?0x517742:0x315c39);
  });
}
export function table(b){
  tile(b,0,.044,0,2.38,3.7,0x719144,S.grass);
  b.cyl(0,.42,0,.078,.092,.74,metal,8);
  b.box(0,.82,0,1.24,.076,.88,ivory);
  for(const k of both){
    const [x,y,z]=b.xyz(0,0,k*.91);
    (b.benches??=[]).push({x,y,z,c:-k*b.cs,s:-k*b.sn,chair:true});
    b.box(0,.49,k*.91,.54,.093,.52,timber);
    b.box(0,.78,k*1.15,.54,.63,.066,timber);
    for(const j of both)for(const i of both)b.box(j*.21,.245,k*.91+i*.21,.053,.46,.046,dark);
  }
}
function terminal(b){
  b.box(0,1.21,0,.085,.38,.085,dark);
  b.box(0,1.43,0,.53,.34,.077,dark);
  b.panel(0,1.43,.05,.47,.29,0x537689);
  b.panel(0,1.43,.058,.33,.041,light,S.lamp);
}
function shopfront(b,f,l){
  const {w,style,name}=f;
  for(let x=2;x<w;x+=4)glow(b,x-w/2,3.49,.18);
  if(!['cinema','market','ikea','gym'].includes(style)){
    retail(b,f,l===2);
    if(name==='Bershka'){
      b.box(-w*.26,1.81,.1,2.43,3.62,.23,white);
      words(b,-w*.26,2.48,.24,2.29,.35,'Bershka',dark,regular);
      b.box(-w*.26,2.1,.24,1.17,.31,.05,dark);
      words(b,-w*.26,2.1,.28,1,.19,'STAGE',white,regular);
    }
    return;
  }
  const cinema=style==='cinema',market=style==='market',ikea=style==='ikea';
  const c=cinema?timber:market?0xb51b2c:ikea?0x134890:palette[style]||dark;
  b.box(0,4.59,0,w,1.9,.51,c);
  if(cinema||style==='gym')b.box(0,6.18,0,w,1.32,.52,dark);
  b.box(0,3.61,0,w,.062,.36,light,S.lamp);
  if(market||ikea){
    for(let x=3;x<w;x+=6)for(let z=4;z<f.depth-2;z+=10){
      b.box(x-w/2,5.27,-z,.307,.157,8.84,metal);
      b.box(x-w/2,5.18,-z,.224,.036,8.74,white,S.lamp);
    }
    if(market)b.box(0,.024,-f.depth/2,w-.45,.045,f.depth-.22,0xe3ded3,S.slabs);
  }
  if(cinema){
    for(let j=0;j<268;j++)b.box(j*w/268-w/2,4.61,.28,.044,1.82,.076,0x483324);
    words(b,0,4.86,.39,10,.89,'CINEBOX',white,1);
    words(b,0,4.08,.39,10,.31,'PREMIUM CINEMAS',white,1,22);
  }else if(market)brand(b,'continente',0,4.58,.29,11,1.34,white);
  else if(ikea)letters(b,0,4.58,.3,7.8,1.42,52,0xffcd28);
  else words(b,0,4.51,.3,6,.47,'KALORIAS',white,regular);
}
function display(b,f,rand){
  const {w,d,style,kind}=f;
  if(kind==='window'){
    b.box(0,.18,0,w,.34,d,ivory);
    pane(b,0,1.93,d/2,w,3.3);
    const n=Math.ceil(w/2);
    for(let j=0;j<=n;j++){
      const x=(j/n-.5)*w;
      b.box(x,1.9,d/2,.065,3.56,.078,metal);
      if(j===n)continue;
      const center=x+w/(2*n);
      if(style==='gym')continue;
      if(style==='cinema')b.panel(center,1.85,-.46,w/n-.04,3.4,dark);
      else if(style==='market')b.in(center,0,0,0,()=>marketWindow(b,w/n,continente));
      else if(style==='ikea')b.in(center,0,0,0,()=>homeWindow(b,w/n,j));
      else b.in(center,0,0,0,()=>merchandise(b,{name:f.name,w:w/n},rand));
      b.box(x+w/(2*n),3.49,0,.49,.09,.38,light,S.lamp);
    }
  }else if(kind==='rack'){
    const section=style!=='market'?'cartons':f.u< -115?'cold':f.u> -85&&f.v> -38?'produce':
      f.u> -85&&f.v< -54?'bakery':f.v< -50?'drinks':f.u< -95?'cans':'cartons';
    aisle(b,f,section,style==='market'?continente:0x507140,rand);
  }else if(kind==='room'){
    showroom(b,f.range,rand);
  }else if(f.name==='Worten'){
    electronics(b,w,d,f.range,rand);
  }else stock(b,f,rand);
}
function auditorium(b,f){
  const {kind,w,d,style}=f;
  if(kind==='acoustic')b.box(0,3.43,0,w,6.86,d,0x211c24);
  if(kind==='projection'){
    b.box(0,3.43,0,w,6.86,d,0x191820);
    b.box(0,3,.18,w-.86,3.62,.06,0x9eaab6,S.lamp);
    b.box(0,6.77,6.28,8.85,.12,12.6,0x1e1a20);
    for(const k of both)for(let j=0;j<6;j++)
      b.box(k*3.86,.04,1.5+2*j,.55,.036,.068,amber,S.lamp);
  }
  if(kind==='seats'){
    const n=style?6:8,pitch=w/n,c=style?0x593543:0x822636;
    for(let i=0;i<n;i++){
      const x=(i+.5)*pitch-w/2;
      b.box(x,.25,0,pitch-.035,.46,d,c);
      b.box(x,.84,d*.38,pitch-.054,.92,.19,c);
      b.box(x,1.16,d*.25,pitch-.18,.28,.16,c);
      if(!style||i%2)b.box(x+pitch*.45,.55,0,.1,.24,d,dark);
      const [X,y,z]=b.xyz(x,0,0);
      (b.benches??=[]).push({x:X,y,z,c:-b.cs,s:-b.sn,chair:true,cinema:true});
    }
  }
}
function kiosk(b,{style,name}){
  kioskSign(b,name);
  b.box(0,.52,0,6.6,1,3,style===1?0x543d31:ivory);
  b.box(0,1.05,0,6.7,.1,3.08,white);
  b.box(-.65,1.72,.88,4.9,.12,.97,metal);
  b.box(-.65,1.66,.88,4.9,.046,.8,light,S.lamp);
  pane(b,-.65,1.37,1.39,4.84,.56);
  for(const k of both)b.box(-.65+k*2.41,1.38,1.32,.059,.67,.06,metal);
  const profile=retailProfile(name),n=profile?8:13;
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){
    const x=(i+.5)*4.66/n-2.98,z=.66+j*.39;
    if(profile)shelf(b,x,1.1,z,profile,metal,i+j);
    else b.ell(x,1.19,z,.15,.105,.15,style===1?0x582e20:0xc88139,6,3);
  }
  b.in(2.58,0,.81,0,()=>terminal(b));
  glow(b,0,3.15,0);
}
function concession(b,f){
  const {w,d,style,name}=f;
  const c=foodSigns[name]?.[0]??palette[style];
  foodSign(b,name,w,4.75,d/2+.065);
  if(name!=='Restaurante IKEA')b.box(0,6.12,0,w,1.38,d,ivory);
  b.box(0,2.66,-d/2,w,5.32,.19,dark);
  b.box(0,4.76,0,w,1.4,d,c);
  b.box(0,4,0,w,.092,d,light,S.lamp);
  b.box(0,.53,2,w,1,.93,c);
  b.box(0,1.07,2,w,.11,1.1,ivory);
  for(const k of both){
    b.box(k*(w/2-.14),2.21,0,.26,4.4,d,metal);
    b.in(k*2,0,2,0,()=>terminal(b));
    glow(b,k*2,3.9,2.42);
  }
  const n=3+style%3,step=(w-1.42)/n;
  const fresh=name==='Vitaminas'||name==='Wok to Walk'||name==='Tomatino';
  b.box(0,.62,-1.69,w-.68,1.21,1.22,metal);
  b.box(0,1.25,-1.69,w-.61,.11,1.24,white);
  b.box(0,2.1,-2.36,w-.52,1.81,.16,fresh?ivory:0x58483c,S.ceramic);
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*step;
    b.box(x,3.14,.55,step-.04,1.17,.085,dark);
    const bg=(j+style)%3===0?c:fresh?0xf9ead0:0x292a30;
    b.panel(x,3.14,.601,step-.14,1.04,bg);
    const ink=bg===ivory||bg===0xf9ead0?dark:white;
    for(let i=0;i<5;i++)b.panel(x+step*.18,3.43-i*.135,.617,step*(i%2?.28:.34),.043,ink);
    b.ell(x-step*.2,3.12,.62,step*.19,.318,.018,white,10,5);
    b.ell(x-step*.2,3.12,.64,step*.148,.24,.017,[0xe39c42,0x86b443,0xdb5636][(j+style)%3],10,5);
    if(fresh){
      b.box(x,1.26,1.97,step-.17,.27,.68,metal);
      b.box(x,1.4,1.97,step-.24,.066,.58,[0x80ae46,0xd36534,0xecc15c][j%3]);
    }else{
      b.box(x,1.71,-1.73,step-.12,.89,.73,metal);
      b.panel(x,1.75,-1.34,step-.23,.56,dark);
      b.box(x,1.99,-1.28,step-.32,.053,.08,amber,S.lamp);
    }
  }
  if(fresh){
    pane(b,0,1.56,2.446,w-1.2,.87);
    b.box(0,1.99,2.21,w-1.2,.066,.57,metal);
  }
  for(let j=0;j<12;j++)b.box((j-5.5)*.177,.51,2.49,.088,.93,.062,fresh?timber:0x3c3031);
}
export function shops(b,l){
  const rand=rng(1415+l);
  if(l===2)b.installEquipment=(mesh,w,mat)=>{
    const gym=new Gym({main:mat.indoor},{name:'Kalorias'},studio);
    mesh.add(gym.root);
    w.nova.gym=gym;
    mesh.addEventListener('removed',()=>{
      if(w.nova.gym===gym)delete w.nova.gym;
    });
    return gym.root;
  };
  b.in(X,base+l*rise,Z,A,()=>{
    if(l===2){
      tile(b,-7,.047,-23,30.7,15.7,0x353942,S.stone);
      for(const k of both){
        tile(b,-7+k*1.35,.052,-23,.065,15,0xc3e153);
        tile(b,-7+k*9,.053,-23,6,12,0xb9895b,S.woodDeck);
        b.box(-7+k*8,2.4,-15.16,13.8,4.7,.1,0x25363b);
        for(let i=0;i<5;i++){
          b.box(-7+k*(3+i*2.7),2.26,-15.28,2.59,3.8,.11,0x80969b,S.glass);
          b.box(-7+k*(3+i*2.7),4.4,-15.3,2.65,.088,.13,0xb4dc53,S.lamp);
        }
      }
      for(let j=-3;j<=3;j++){
        b.box(-7+4*j,5.32,-23,.12,.08,12,white,S.lamp);
        glow(b,-7+4*j,5.21,-23);
      }
      tile(b,-95,.047,-65,9.9,17.7,0x50444c);
      for(const v of [-72,-58])b.box(-95,5.47,v,9.9,.12,.1,amber,S.lamp);
    }
    for(const f of fixtures[l]){
      const {kind,u,v,w,d,a,style}=f;
      if(['foot','machine','equipment'].includes(kind))continue;
      b.in(u,0,v,a,()=>{
        if(kind==='outside'||kind==='pot'||kind==='tree')return;
        if(kind==='poster'){
          b.box(0,2.96,0,w,3.16,d,dark);
          // Two graphic one-sheets. Keep the artwork free of invented film copy.
          const night=u< -95;
          b.panel(0,2.96,.07,w-.22,2.91,night?0x19234c:0xed8956);
          b.ell(night?.42:-.25,3.54,.085,.51,.51,.01,night?0xa9dce6:0xffde8a,24,8);
          if(night){
            for(let j=0;j<9;j++){
              const x=(j-4)*.23,h=.42+rand()*1.04;
              b.panel(x,1.52+h/2,.11,.235,h,0x101324);
              for(let k=0;k<6;k++)if(k*.22<h-.16&&rand()>.37)
                b.panel(x,1.62+k*.22,.12,.09,.081,amber,S.lamp);
            }
          }else for(let j=0;j<3;j++){
            const z=.11+j*.012;
            b.tri([-1.05,1.53,z],[1.05,1.53,z],[(j-1)*.86,3.3-.27*j,z],
              [0x9b3446,0x562b50,0x262646][j]);
          }
          b.box(0,4.6,.16,w,.07,.29,amber,S.lamp);
        }else if(kind==='island'){
          b.box(0,.26,0,w-.2,.41,1.73,timber,S.woodDeck);
          b.box(0,.79,0,3.32,.68,.39,0x315369);
          for(const k of both){
            b.in(k*2.15,0,0,0,()=>palm(b));
            for(const x of [-1.12,0,1.12]){
              b.box(x,.47,k*.56,1.1,.166,.75,0x507987);
              const [X,y,z]=b.xyz(x,0,k*.56);
              (b.benches??=[]).push({x:X,y,z,c:b.cs*k,s:b.sn*k,chair:true});
            }
          }
        }else if(kind==='lounge'){
          b.box(0,.27,0,w,.45,d,0x762737);
          b.box(0,.78,-.37,w,.67,.23,0x92364a);
          for(const x of [-1,0,1]){
            const [X,y,z]=b.xyz(x,0,0);
            (b.benches??=[]).push({x:X,y,z,c:b.cs,s:b.sn,chair:true});
          }
        }else if(['acoustic','projection','seats'].includes(kind))auditorium(b,f);
        else if(kind==='lane'){
          tile(b,0,.044,0,w,d,0xd7ae76,S.woodDeck);
          for(const k of both)b.box(k*w/2,.095,0,.22,.21,d,dark);
          for(let i=0;i<4;i++)for(let j=0;j<=i;j++){
            b.cyl((j-i/2)*.34,.27,-4-i*.38,.065,.114,.45,white,8);
            b.cyl((j-i/2)*.34,.41,-4-i*.38,.083,.086,.055,0xc93232,8);
          }
        }else if(kind==='play'){
          tile(b,0,.04,0,7,7,0x69a6b1);
          for(const k of both)for(const j of both){
            b.cyl(k*2.9,1.55,j*2.9,.16,.16,3.1,amber,8);
            b.box(k*2.9,2.91,0,.26,.26,6,0x448ca1);
            b.box(0,2.91,j*2.9,6,.26,.26,0x448ca1);
          }
          for(let j=0;j<20;j++)b.cyl(2.6*(rand()-.5),1.6,4.7*(rand()-.5),.14,.14,2.7,palette[j%9],8);
        }else if(kind==='column'){
          b.cyl(0,3.44,0,.37,.37,6.88,0xbfbcb4,12);
          b.cyl(0,.22,0,.39,.39,.45,metal,12);
        }else if(kind==='table')table(b);
        else if(kind==='palm')palm(b);
        else if(kind==='showcase'){
          // The shallow island between both galleries has two public faces.
          // Keep the rear glass closed and the original entrance clear.
          b.box(0,4.59,0,w,1.9,.26,ivory);
          b.box(0,3.68,-.32,w,.12,.32,light,S.lamp);
          b.box(0,.18,0,w,.36,d,timber);
          const bays=Math.round(w/2.5),span=w/bays;
          pane(b,0,1.99,-d/2,w,3.26);
          for(let j=0;j<bays;j++){
            const x=(j-(bays-1)/2)*span;
            b.box(x-span/2,1.98,-d/2,.08,3.34,.1,dark);
            b.in(x,0,0,Math.PI,()=>{
              if(j%3===0){
                b.box(0,1.97,-.31,span,3.28,.13,f.name==='Vilanova'?0xa76746:0x384556);
                for(let i=-5;i<=5;i++)b.box(i*.2,1.98,-.21,.06,3.32,.08,timber);
              }
              merchandise(b,{name:f.name,w:span-.1},rand);
            });
          }
        }else if(kind==='wall'){
          const h=l===2?6.86:5.56;
          b.box(0,h/2,0,w,h,d,style==='cinema'?dark:ivory);
          b.box(0,.17,0,w,.32,d+.06,metal);
        }else if(kind==='lintel')shopfront(b,f,l);
        else if(kind==='kiosk')kiosk(b,f);
        else if(kind==='food')concession(b,f);
        else if(kind==='screen'){
          b.box(0,1.28,0,.075,2.56,.09,dark);
          b.box(0,1.7,0,w,1.88,d,dark);
          b.panel(0,1.7,.14,1,1.76,0x283b7d);
          for(let j=0;j<6;j++){
            b.panel(-.32,1.03+j*.26,.16,.21,.23,palette[j]);
            b.panel(.09,1.09+j*.26,.16,.48,.034,white,S.lamp);
          }
        }else if(kind==='till'&&style==='market'){
          register(b,w,d,continente,v%2!==0);
        }else if(['tickets','info','till'].includes(kind)){
          const c=kind==='info'?white:kind==='tickets'?timber:
            f.name==='Pandora'?0xf7dfdc:f.name==='JD Sports'?dark:ivory;
          b.box(0,.56,0,w,1.08,d,c);
          b.box(0,.16,0,w+.02,.19,d+.02,metal);
          b.box(0,.98,d/2+.011,w,.034,.025,light,S.lamp);
          b.box(0,1.09,0,w+.13,.088,d+.11,ivory);
          terminal(b);
          if(kind==='tickets')for(let j=-3;j<=3;j++){
            b.panel(j*1.37,2.98,-.31,1.32,1.02,white,S.cafe);
            glow(b,j*1.37,3.95,0);
          }
        }else display(b,f,rand);
      });
    }
  });
}
