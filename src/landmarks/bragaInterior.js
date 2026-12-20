import {mobileWall} from '../scenery/homeRetail.js';
import {aisle,register,marketWindow,pingoDoce} from '../scenery/supermarket.js';
import {rect,rng,extents,pointInRing} from '../core/math.js';
import {Batch,tint} from '../render/geometry.js';
import {retailProfile,retailSign,foodSigns,foodSign,fasciaTrim} from '../scenery/retailAssets.js';
import {merchandiseProfile,merchandise,stock as islandStock,wallBay} from '../scenery/merchandise.js';
import {words,italic,regular} from '../render/lettering.js';
import {S} from '../render/surfaces.js';
import {horizontal} from '../scenery/modernkit.js';
import {id,X,Z,A,xy,base,rise,parkingY,parkingWalls,parkingBays,perimeter,banks,voids,guardHeight} from '../world/sites/bragaParque.js';
import {floors,fixtures,halls,seatPitch,rowPitch,rowHeight} from '../world/sites/bragaRetail.js';

const cream=0xf5f2ea,steel=0xa9b8bc,ink=0x20232b,wood=0xb48050,warm=0xffefcf,
  glass=0x719597,graphite=0x404550,both=[-1,1],half=Math.PI/2;
const stock=[0xde7549,0x337da0,0x587f61,0xecc356,0xefe9e2,0xa03948,0xb99f79,0x33394d];
function glow(b,x,y,z,r=6.9){
  (b.indoorLights??=[]).push([...b.xyz(x,y,z),r]);
}
function pane(b,...corners){
  (b.panes??=new Batch()).face(...corners.map(p=>b.xyz(...p)),0xffffff);
}
function seat(b,u,v,k,cinema=false){
  const [x,y,z]=b.xyz(u,0,v);
  (b.benches??=[]).push({x,y,z,c:k*b.cs,s:k*b.sn,chair:true,cinema});
}
function edge(b,x,y,z,w){
  b.box(x,y-.51,z,w,1.04,.22,graphite);
  for(let i=0;i<6;i++)b.box(x,y-.99+i*.084,z,w,.032,.29,0x242e34);
  b.box(x,y-.26,z,w,.049,.31,warm,S.lamp);
  b.box(x,y-.08,z,w,.15,.25,steel);
  b.box(x,y+guardHeight-.043,z,w,.086,.091,glass);
  for(let i=0;i<=Math.floor(w/1.6);i++)b.box(x+w*(i/Math.floor(w/1.6)-.5),y+.52,z,.037,1.12,.044,steel);
  b.box(x,y+.085,z,w,.17,.067,steel);
  const l=x-w/2,r=x+w/2;
  pane(b,[l,y+.16,z],[r,y+.16,z],[r,y+1.1,z],[l,y+1.1,z]);
}
function escalator(b,q){
  const d=q.length,L=-d/2,R=d/2;
  b.in(q.u,0,q.v,q.a,()=>{
    for(const k of both){
      b.in(0,0,2*k,0,()=>edge(b,0,rise,0,d));
      b.box(k*R,rise-.51,0,.2,1.02,4,graphite);
      if(k<0)b.in(L,0,0,half,()=>edge(b,0,rise,0,4));
      b.box(k*(R+.64),k<0?.035:rise+.035,0,1.3,.07,3.8,steel);
      for(let j=0;j<7;j++)b.box(k*(R+.2+j*.14),k<0?.08:rise+.08,0,.023,.02,3.72,graphite);
    }
    b.beam([L,-.45,0],[R,rise-.45,0],.72,3.84,0x67636a);
    for(const z of [-1.94,0,1.94]){
      pane(b,[L,0,z],[R,rise,z],[R,rise+1,z],[L,1,z]);
      for(const [h,w,col] of [[-.23,.74,0x6a6360],[.19,.25,steel],[.91,.094,glass],[1,.105,ink]])
        b.beam([L,h,z],[R,h+rise,z],w,.135,col);
      for(let j=0;j<=9;j++){
        const x=L+d*j/9;
        b.box(x,rise*j/9+.58,z,.028,.8,.046,glass);
      }
      for(const k of both){
        const h=k<0?0:rise;
        b.box(k*(R+.46),h+1,z,1.02,.105,.136,ink);
        b.box(k*(R+.95),h+.55,z,.11,.93,.14,ink);
      }
    }
    const n=39;
    for(let i=0;i<n;i++){
      const x=L+i*d/n,y=(i+.5)*rise/n;
      b.box(x+d/n/2,y-.106,0,d/n+.004,.209,3.76,q.stairs?0xb7af9e:graphite);
      b.box(x+.02,y+.002,0,.041,.016,3.76,q.stairs?cream:0xe9b052);
    }
    if(!q.stairs)for(const k of both){
      const z=k*.97;
      b.face([L,.106,z-.82],[L,.106,z+.82],[R,rise+.106,z+.82],[R,rise+.106,z-.82],
        0x879293,S.ribbed,[0,0,1,0,1,-k*d/.62,0,-k*d/.62]);
    }
  });
}
function sails(b){
  // Pale, tensioned triangular shades suspended below the glazed barrel.
  for(let i=0;i<10;i++){
    const v=-64+i*8.6,k=i%2?1:-1;
    const corners=[[40+9*k,12.05,v-6],[40-7*k,11.86,v],[40+5*k,11.9,v+6]];
    const p=[40+1.4*k,10.94,v+.8];
    for(const [j,a] of corners.entries()){
      const c=corners[(j+1)%3];
      b.tri(p,a,c,[0xd3c6b3,0xfff8ea,0xe6dccf][j]);
      b.beam(a,c,.046,.039,0xad9d8b);
      b.beam(a,[a[0],12.64,a[2]],.025,.025,ink);
    }
  }
}
function atrium(b){
  for(const [x,z,w,d] of voids){
    for(const k of both){
      edge(b,x,rise,z+k*d/2,w);
      b.in(x+k*w/2,0,z,half,()=>edge(b,0,rise,0,d));
    }
  }
  for(const q of banks)escalator(b,q);
  for(let i=0;i<11;i++){
    const x=29.4+2.17*i;
    // The soffit of a box is untextured; face the lit panes downwards.
    b.face([x-1.08,12.65,-71.5],[x+1.08,12.65,-71.5],[x+1.08,12.65,19.5],[x-1.08,12.65,19.5],
      i%3?0x9dcadf:0x71aeca,S.lamp);
    b.box(x-1.08,12.53,-26,.088,.22,91,graphite);
  }
  for(let z=-71;z<=20;z+=3.5){
    b.box(40,12.44,z,23.8,.13,.15,steel);
    b.box(40,12.37,z,23.8,.045,.086,graphite);
    for(const k of both)glow(b,40+k*6,11.8,z);
  }
  sails(b);
  // Slatted ceiling of the high food hall with paired pendant lights.
  b.box(65,12.58,-137,58,.28,82,0x7d7776,S.woodDeck,2.4);
  for(let x=37;x<=93;x+=.73)b.box(x,12.39,-137,.067,.14,82,0x514948);
  for(const x of [37,93])b.box(x,12.27,-137,1,.21,82,0xd4eefb,S.lamp);
  for(const x of [40,50,62,72,82,92])for(let v=-173;v< -98;v+=8){
    b.box(x,11.63,v,.026,1.64,.026,ink);
    b.cyl(x,10.68,v,.25,.39,.45,cream,9,S.lamp);
    b.cyl(x,10.45,v,.34,.34,.022,warm,9,S.lamp);
    glow(b,x,10.37,v);
  }
  // Track lighting follows the public circulation, leaving the voids clear.
  for(const [x,start,end] of [[39.6,-71,31],[85.5,-93,65],[46.3,-174,-78],[67,-132,-100],[86,-172,-112]]){
    for(let v=start;v<end;v+=4.5){
      if(bankOrVoid(x,v))continue;
      b.box(x,5.34,v,.74,.15,.74,steel);
      b.box(x,5.24,v,.55,.084,.55,warm,S.lamp);
      glow(b,x,4.36,v);
    }
  }
  for(const [x1,x2,v] of [[6,30,-1.7],[42,85,31],[49,85,-54],[44,85,-97],[38,88,-173]])
    for(let x=x1;x<x2;x+=4){
      b.box(x,5.31,v,3.6,.18,.22,warm,S.lamp);
      glow(b,x,4.12,v);
    }
  for(const k of both){
    for(const x of [40.4+k*5,85.5+k*3.1]){
      for(let v=-70;v<21;v+=1.2)b.box(x,.018,v,.31,.022,1.14,0x9b8374);
    }
    b.box(40.4+k*9.7,rise+.018,-25,.32,.022,87,0xaaa79d);
  }
  // Turquoise runner and suspended pebble forms in the northern atrium.
  b.box(44,.024,-118,3.8,.022,25,0x2698a4);
  for(let i=0;i<8;i++){
    const x=44+(i%2?1.64:-1.64),z=-127+i*2.7,y=4.2+i%3*.65;
    b.beam([x,y,z],[x,12.39,z],.018,.018,steel);
    b.ell(x,y,z,.92,.29,.62,i%2?0xc2a987:0xe9c593,9,5,.25);
  }
}
function bankOrVoid(x,z){
  return voids.some(([u,v,w,d])=>Math.abs(x-u)<w/2+1&&Math.abs(z-v)<d/2+1)||
    banks.some(q=>Math.abs(x-q.u)<q.length/2+1&&Math.abs(z-q.v)<3);
}
export function parqueInterior(b,w){
  const rings=w.byId.get(id).rings;
  const holes=voids.map(([x,z,width,depth])=>rect(...xy(x,z),width,depth,A));
  for(const q of banks)holes.push(rect(...xy(q.u,q.v),q.length,4,A+q.a));
  horizontal(b,rings,base+.008,0xdcc4a5,S.marble,3.68);
  const [outline]=rings;
  const deck=[...outline.slice(0,2),...xy(0,11.7),...xy(3,11.7),...xy(3,-11.7),...xy(0,-11.7),...outline.slice(2)];
  horizontal(b,[deck,...holes],base+rise-1.01,cream);
  horizontal(b,[deck,...holes],base+rise+.008,0xe6dfd1,S.marble,3.84);
  horizontal(b,rings,base+12.82,cream);
  b.in(X,base,Z,A,()=>{
    perimeter(w,(u,v,d,a)=>b.in(u,0,v,a,()=>b.panel(0,6.42,.09,d+.08,12.86,cream,S.stone,4,3)));
    b.box(3,rise+3.1,0,.2,6.4,23.5,cream);
    b.box(62,rise*.5,-197,6.2,rise,.3,cream);
    b.box(62,11.78,-197,6.3,1.94,.37,cream);
    // Recessed lighting and timber ribs along the east lift approach.
    for(let x=108;x<=148;x+=2){
      b.box(x,5.32,-75.3,.15,.23,3.86,wood);
      b.box(x,5.18,-75.3,.09,.04,2.7,warm,S.lamp);
      if(x%6===0)glow(b,x,4.35,-75.3);
    }
    atrium(b);
  });
}

const red=0xc83036,green=0x114638;
const brands={
  'ZARA':[cream,ink,2],'ZARA HOME':[cream,ink,2],'ZARA MAN':[cream,ink,2],'H&M':[cream,red,italic],
  'PRIMARK':[cream,0x009eb7,regular],'C&A':[cream,ink,2],'Massimo Dutti':[cream,ink,2],
  'KFC':[red,cream,2],'McDonald’s':[green,0xffce36],'Wok to Walk':[0xe87524,cream],
  'Pizza Hut':[0xaf1f2c,cream,italic],'h3':[0x1183ac,cream],'Taco Bell':[0x602490,cream],
  'fnac':[0xd29913,cream],'Cinemas NOS':[ink,cream],'pingo doce':[0x1b201d,cream,italic],
  'MEO':[0x008ca7,cream],'Celeiro':[cream,green],'vodafone':[red,cream],'abreu':[cream,0x005b92],
  'Chicco':[0x243b6b,cream],'Levi’s':[0xa42034,cream],'Fábrica dos Óculos':[0xd96121,cream],
  'SEPHORA':[ink,cream,regular],'KIKO':[ink,cream,regular],'ZIPPY':[cream,red],'Triumph':[cream,ink,regular],
  'PANDORA':[cream,ink,regular],'BERSHKA':[cream,ink],'PULL&BEAR':[cream,ink],'SKECHERS':[cream,0x263957,italic],
  'MANGO':[cream,ink,regular],'TOMMY HILFIGER':[0x192a47,cream,regular],
  'PERFUMES & COMPANHIA':[0xc92d49,cream,regular],'THE BODY SHOP':[green,cream],
  'Fitness UP':[0x15404d,cream],'La Casa de las Carcasas':[0x145732,cream],'worten':[cream,red],
  'UNITED COLORS OF BENETTON':[0x00845e,cream,regular],'Hanami Sushi':[0xdf1578,cream,italic],
  'Tomatino':[red,cream,italic],'Braza':[cream,0x482f23],'Bodegão':[0x561914,cream,italic],
  'llaollao':[cream,0x80b425],'Poke House':[0xf6c7d2,0x319cbe],'Companhia':[0x129b98,cream,italic]
};
const labels=new Map([['Cervejaria Braga Parque','parque'],['Parque Esplanada','parque'],
  ['Fitness UP','fitnessup'],['SC BRAGA',''],['Maria Bolacha',''],
  ['Fuxia','FUXIA'],['Triumph','TRIUMPH'],['Springfield','SPRINGFIELD'],['Sintety','SINTETY'],
  ['tezenis','TEZENIS'],['Lefties','LEFTIES'],['Braza','BRAZA'],['La Casa de las Carcasas','LA CASA DE LAS CARCASAS'],
  ['Olá',''],['GMS STORE','GMS'],['Tutto Cars',''],['Aurya','AURYA'],['Xiaomi','']]);
// Preserve local colour schemes (including Worten Mobile) over chain defaults.
function palette(q){
  if(brands[q.name])return brands[q.name];
  const profile=retailProfile(q.name);
  if(profile)return [profile.face,profile.ink,profile.font];
  if(foodSigns[q.name])return [foodSigns[q.name][0],foodSigns[q.name][2]];
  return q.index%3?[q.index%2?ink:0x56493f,cream]:[cream,ink,regular];
}
function sign(b,q,width,y,z){
  const text=labels.get(q.name)??q.name;
  const [col,inkColor,font]=palette(q);
  const profile=retailProfile(q.name);
  if(foodSigns[q.name])return foodSign(b,q.name,width,y,z,{ink:inkColor});
  if(profile&&text!=='worten'){
    // Kiosks and local variants use the branch's shorter, single-line copy.
    const singleLine=q.kiosk||text!==profile.text||profile.name==="Levi's"||q.name==='KIKO';
    return retailSign(b,profile,width,y,z,{text,ink:inkColor,singleLine,
      height:Math.min(q.kiosk?.39:profile.height,width*.1)});
  }
  if(q.name==='pingo doce')b.box(0,y-.61,z,width,.19,.09,0x8dbd37);
  if(q.name==='McDonald’s'){
    for(const k of both)for(let j=0;j<12;j++){
      const p=i=>[k*(.44+.43*Math.cos(Math.PI*i/12)),y-.55+1.13*Math.sin(Math.PI*i/12),z];
      b.beam(p(j),p(j+1),.14,.14,inkColor);
    }
  }else if(text==='worten'){
    retailSign(b,profile,width,y+.24,z,{width:2.41,height:.331,ink:red});
    words(b,0,y-.34,z,2.41,.45,'Mobile',red);
  }else if(!text)b.ell(0,y,z,.35,.35,.13,tint(col,1.4),10,4);
  else words(b,0,y,z,width*.86,Math.min(q.kiosk?.39:.82,width*.076),text,inkColor,font??1,2.5);
}
function shop(b,q){
  const {w,d}=q,[col]=palette(q);
  b.box(0,4.85,-.09,w,1.6,.29,col);
  b.box(0,3.99,-.21,w,.12,.62,ink);
  b.box(0,3.9,-.35,w-.32,.052,.21,warm,S.lamp);
  const profile=retailProfile(q.name);
  if(profile&&profile.face===col)fasciaTrim(b,profile,w,4.85,.077,1.54);
  sign(b,q,Math.min(16,w),4.77,.13);
  for(const k of both){
    b.box(k*(w/2-.121),2,-.08,.24,4,.34,col);
    b.box(k*(w/2-.18),.18,-.08,.35,.36,.41,steel);
  }
  if(q.name==='worten'){
    for(const k of both)b.in(k*(w/2-.133),0,-d/2,k*half,()=>mobileWall(b,d-1.6));
    b.in(0,0,.138-d,0,()=>mobileWall(b,w-.42));
  }
  const depth=q.id&&q.name!=='pingo doce'&&q.name!=='Celeiro'?3:d;
  const ring=q.plan??[-w/2,0,w/2,0,w/2,-d,-w/2,-d],cinema=q.name==='Cinemas NOS';
  horizontal(b,[ring],cinema?5.95:5.56,cinema?ink:cream);
  horizontal(b,[ring],.036,cinema?0x40232a:0xe2d6c6,cinema?0:S.ceramic,3);
  const cols=Math.ceil(w/5);
  for(let i=0;i<cols;i++)glow(b,w*((i+.5)/cols-.5),3.89,-.27);
  const {minX,maxX,minZ,maxZ}=extents(ring);
  if(depth>3)for(let x=cinema?Math.max(-27,minX+2):minX+2;x<maxX-1;x+=4.8){
    for(let j=4-maxZ;j< -minZ;j+=7.8){
      if(!pointInRing(x-1.2,-j,ring)||!pointInRing(x+1.2,-j,ring))continue;
      b.box(x,5.5,-j,2.36,.1,.31,cream,S.lamp);
      if(j%2<1||depth<10)glow(b,x,4.83,-j);
    }
  }
}
function tree(b,r){
  b.box(0,.4,0,1.45,.8,2.8,graphite);
  b.box(0,.81,0,1.33,.06,2.69,0x49332a);
  for(let i=0;i<9;i++){
    const x=(r()-.5)*1.6,z=(r()-.5)*2.3,h=2.95+r()*1.63;
    b.beam([0,.71,z*.55],[x,h,z],.086,.072,0x765844);
    for(let j=0;j<4;j++){
      const a=j*1.57+r(),dx=x+.45*Math.sin(a),dz=z+.45*Math.cos(a);
      b.beam([x,h-.37,z],[dx,h+.12,dz],.037,.04,0x68523a);
      b.ell(dx,h+.36*r(),dz,.35+r()*.26,.39+r()*.39,.51,[0x325735,0x436e42,0x528350,0x638d50][j],8,5,.31);
    }
  }
}
function till(b,w){
  b.box(0,1.05,0,w,.09,1,cream);
  b.box(0,1.23,0,.11,.39,.12,ink);
  b.box(0,1.43,0,.58,.37,.09,ink);
  b.panel(0,1.43,.052,.51,.29,0x427584,S.screen);
  b.box(.43,1.15,.22,.21,.15,.28,graphite);
}
function stockRack(b,f,r){
  const {w,d}=f,col=wood;
  b.box(0,.12,0,w,.24,d,col);
  b.box(0,1,0,.1,1.61,d,cream);
  for(let j=0;j<4;j++){
    const y=.3+j*.47;
    b.box(0,y,0,w,.066,d,col);
    const n=Math.min(8,Math.ceil(d/.64));
    for(let i=0;i<n;i++){
      const z=d*((i+.5)/n-.5),h=.21+r()*.2;
      const c=stock[Math.floor(r()*stock.length)];
      for(const k of both)b.in(k*w*.44,y+h/2,z,k*half,()=>{
        b.panel(0,0,0,d/n*.93,h,c);
        b.panel(0,.039,.009,d/n*.82,.067,cream);
      });
    }
  }
}
function drawFixture(b,f,r){
  const {w,d,shop:q,kind}=f;
  const col=q?palette(q)[0]:ink;
  const profile=q&&merchandiseProfile(q.name,null,col);
  switch(kind){
    case 'wall':
      b.box(0,2.86,0,w,5.72,d,q?0xeee7db:cream);
      break;
    case 'column':
      b.cyl(0,3.14,0,.35,.35,6.28,cream,10);
      b.cyl(0,.3,0,.37,.37,.6,steel,10);
      break;
    case 'tree':tree(b,r);break;
    case 'lift':
      b.box(0,2.89,0,w,5.78,d,graphite);
      if(f.u===144.5&&fixtures[0].includes(f)){
        for(const j of both)b.box(j*.58,1.34,-d/2,1.13,2.68,.09,steel);
        b.box(0,3.06,-d/2,.45,.21,.09,0x5bb38d,S.lamp);
      }
      for(const j of both)b.box(j*.58,1.34,d/2,1.13,2.68,.09,steel);
      b.box(1.48,1.42,d/2,.12,.37,.1,ink);
      b.box(0,3.06,d/2,.45,.21,.09,0x5bb38d,S.lamp);
      break;
    case 'table':
      b.cyl(0,.38,0,.071,.11,.74,graphite,6);
      b.box(0,.777,0,1.21,.087,.89,cream);
      for(const k of both)for(const side of both)b.in(.31*side,0,0,0,()=>{
        const color=f.u<60?0x936a49:f.u<85?graphite:0xb04c38;
        b.box(0,.45,k*.76,.49,.072,.44,color);
        b.beam([0,.46,k*.96],[0,.91,k*1.048],.49,.07,color);
        for(const s of both)for(const j of both)b.beam([s*.22,0,k*.76+j*.21],[s*.17,.44,k*.76+j*.16],.038,.036,wood);
        if(f.guest!==k||side<0)seat(b,0,k*.76,-k);
        else{
          b.box(0,.84,k*.17,.57,.035,.36,graphite);
          b.cyl(0,.878,k*.17,.14,.12,.04,cream,10);
          b.cyl(.21,.97,k*.19,.052,.04,.22,red,8);
        }
      });
      break;
    case 'concession':
      b.box(0,.53,0,w,1.06,d,ink);
      till(b,w);
      for(let i=-2;i<=2;i++){
        b.box(i*1.34,2.85,-2.36,1.3,1.11,.1,ink);
        b.panel(i*1.34,2.85,-2.29,1.19,.99,cream,S.cafe);
      }
      break;
    case 'shelf':
      if(profile){
        const side=Math.sign((f.u-q.u)*Math.cos(q.a)+(f.v-q.v)*Math.sin(q.a));
        b.in(0,0,0,side*half,()=>wallBay(b,profile,d,w,r));
      }else stockRack(b,f,r);
      break;
    case 'grocery':{
      const section=f.u>155?'cold':f.u<107&&f.v<0?'produce':f.u<107&&f.v>43?'bakery':
        f.v>34?'drinks':f.u>135?'cans':'cartons';
      aisle(b,f,section,pingoDoce,r);
      break;
    }
    case 'treadmill':
      b.box(0,.15,0,1.11,.25,2.26,graphite);
      b.box(0,.28,.05,.79,.035,1.97,ink);
      for(const k of both){
        b.beam([k*.51,.21,-.57],[k*.51,1.3,-.82],.1,.08,steel);
        b.box(k*.51,1.07,-.44,.081,.094,.72,ink);
      }
      b.box(0,1.34,-.81,1.14,.44,.17,graphite);
      b.panel(0,1.39,-.71,.56,.27,cream,S.screen);
      break;
    case 'weights':
      b.box(0,.51,.28,.52,.13,1.55,ink);
      for(const k of both){
        b.box(0,.25,.28+k*.61,.17,.5,.13,steel);
        b.box(k*.47,.71,-.46,.079,1.42,.09,steel);
        b.in(k*.59,1.3,-.46,0,()=>b.ell(0,0,0,.1,.31,.31,graphite,10,6));
      }
      b.box(0,1.3,-.46,1.46,.05,.05,steel);
      break;
    case 'island':
      if(profile)islandStock(b,{profile,w,d},r);
      else{
        b.box(0,.48,0,w-.11,.96,d-.12,wood);
        b.box(0,.96,0,w,.082,d,cream);
        for(const k of both)for(const z of [-.78,0,.78]){
          b.box(k*.32,1.12,z,.31,.24,.42,stock[Math.floor(r()*8)]);
          b.box(k*.32,1.25,z,.32,.04,.43,cream);
        }
      }
      break;
    case 'display':{
      b.box(0,.16,0,w,.32,.47,col);
      if(profile?.type==='fashion'||profile?.type==='kids'){
        b.box(0,3.69,0,w,.09,.38,wood);
        for(let x=.75-w/2;x<w/2;x+=1.5)b.cyl(x,3.55,0,.074,.12,.19,warm,7,S.lamp);
      }
      pane(b,[-w/2,.32,.26],[w/2,.32,.26],[w/2,4,.26],[-w/2,4,.26]);
      b.box(0,2,.25,.053,4,.06,steel);
      if(q.name==='pingo doce'){
        const count=Math.ceil(w/2);
        for(let i=0;i<count;i++)b.in(w*((i+.5)/count-.5),0,0,0,()=>marketWindow(b,w/count,pingoDoce));
        break;
      }
      if(profile&&w>=.58){
        const bays=Math.min(4,Math.ceil(w/2));
        for(let i=0;i<bays;i++)b.in(w*((i+.5)/bays-.5),0,0,0,()=>
          merchandise(b,{profile,w:w/bays,d},r));
        break;
      }
      const n=Math.min(4,Math.floor(w/1.5));
      for(let i=0;i<n;i++){
        const x=w*((i+.5)/n-.5);
        b.box(x,1.79,0,1.29,2.89,.12,ink);
        b.panel(x,1.79,.07,1.19,2.79,cream,i%2?S.gallery:S.shop);
      }
      if(!n)b.box(0,.95,0,w,.07,d,steel);
      break;
    }
    case 'checkout':register(b,w,d,pingoDoce,f.v%3>0);break;
    case 'till':
      b.box(0,.5,0,w,1,d,col);
      b.in(0,0,d/2-.4,0,()=>till(b,w));
      break;
    case 'kitchen':case 'kiosk':{
      const island=kind==='kiosk';
      if(island){
        b.box(0,.5,0,w,1,d,col);
        for(const k of both)b.box(k*(w/2-.12),1.8,0,.13,2.8,.14,ink);
        b.box(0,3.13,0,w,.77,d,col);
        sign(b,q,w,3.11,d/2+.03);
        glow(b,2,2.91,0,5);
      }else{
        b.box(0,2.75,d/2-3.15,w,5.5,.25,0x615651);
        b.box(0,.63,d/2-2.62,w,1.26,.84,steel);
        b.box(0,1.95,d/2-2.93,w,.067,.41,wood);
        for(const k of both){
          b.box(k*(w/2-.1),2.7,d/2-1.6,.21,5.4,3.2,col);
          b.box(k*w*.32,1.58,d/2-2.56,w*.21,.65,.51,graphite);
          for(let j=0;j<4;j++)b.cyl(k*w*.31+j*.14,1.35,d/2-.5,.06,.048,.55-j*.05,cream,6);
        }
        b.box(0,.51,d/2-.42,w,1.02,.84,col);
        const n=Math.max(2,Math.floor(w/1.53));
        for(let i=0;i<n;i++){
          const x=w*((i+.5)/n-.5);
          b.box(x,2.88,d/2-2.83,w/n-.062,1.1,.2,ink);
          b.panel(x,2.88,d/2-2.715,w/n-.18,.97,i%2?0xe5b562:0xf5ebcf,S.lamp);
          b.ell(x,2.88,d/2-2.68,.37,.36,.034,cream,9,4);
          b.ell(x,2.88,d/2-2.63,.285,.28,.028,i%3?0xb75c2e:0x47834b,8,4);
          for(let j=0;j<5;j++)b.ell(x+.18*Math.cos(j*1.25),2.88+.18*Math.sin(j*1.25),d/2-2.59,.063,.071,.016,j%2?red:0xffd277,5,3);
        }
      }
      b.in(0,0,d/2-.38,0,()=>till(b,w));
      break;
    }
  }
}
export function parqueShops(b,l,north){
  const r=rng(774+l*23+Number(north));
  b.in(X,base+l*rise,Z,A,()=>{
    for(const q of floors[l]){
      if((q.v<-72)!==north||q.kiosk)continue;
      b.in(q.u,0,q.v,q.a,()=>shop(b,q));
    }
    for(const f of fixtures[l])if((f.v<-72)===north)b.in(f.u,0,f.v,f.a,()=>drawFixture(b,f,r));
  });
}

// Keep the dense seat rows in their own streamed batch at the east end.
export function parqueCinema(b){
  b.in(X,base+rise,Z,A,()=>{
    for(const k of both)b.box(181.8,5.79,-92+k*1.43,44.4,.14,.08,0xffb05e,S.lamp);
    for(let x=160.2;x<204;x+=5)glow(b,x,4.71,-92,5.8);
    for(const {u,v,k,width} of halls){
      const x=u-width/2+1;
      b.box(x,4.39,v-k*1.15,2.1,2.92,.23,ink);
      b.box(x,2.92,v-k*1.15,2,.055,.26,0xe29b52,S.lamp);
      for(let j=0;j<15;j++){
        const y=rowHeight(j),z=v+k*(.5+j*rowPitch);
        b.box(u,y-.065,z,width-.22,.23,rowPitch,0x442734);
        b.box(x,y+.059,z+.45*k,.7,.027,.063,0xf5bd69,S.lamp);
        for(const side of both)b.box(u+side*(width/2-.16),3.24,z,.12,4.2,.86,j%2?0x391e2c:0x552937);
      }
      for(let j=0;j<8;j++)b.box(x,(j+1)*1.05/8-.05,v+k*((j+.5)*1.145/8-1.15),1.78,.18,.15,ink);
    }
    for(const {kind,u,v,a,w,d,row} of fixtures[1]){
      if(kind==='acoustic')b.box(u,2.93,v,w,5.86,d,ink);
      if(kind==='screen')b.in(u,0,v,a,()=>{
        b.box(0,2.93,0,w,5.86,d,ink);
        b.panel(0,3.16,.19,w-.91,4.13,0xa7bfce,S.lamp);
      });
      if(kind==='seats')b.in(u,rowHeight(row),v,a,()=>{
        b.box(0,.24,0,w,.4,d,0x4a222b);
        for(let i=0;i<Math.round(w/seatPitch);i++){
          const x=(i+.5)*seatPitch-w/2;
          b.box(x,.79,.105,.56,.94,.13,0x962939);
          b.box(x+.26,.55,0,.081,.22,d,ink);
          seat(b,x,0,-1,true);
        }
      });
    }
  });
}

export function parqueParking(b,w){
  // Drape a short two-lane access over the sloping south forecourt.
  const road=(u,v,offset=0)=>{
    const [x,z]=xy(u,v);
    return [x,w.height(x,z)+.065+offset,z];
  };
  for(let u=62;u<131;u++)for(let v=95;v<104;v++){
    b.face(road(u,v),road(u,v+1),road(u+1,v+1),road(u+1,v),0x56595a);
    if(v===99&&u%6<3&&u<120)b.face(road(u,v,.016),
      road(u,v+.12,.016),road(u+1,v+.12,.016),road(u+1,v,.016),cream);
  }
  b.in(X,parkingY,Z,A,()=>{
    b.box(126,-.13,-5,60,.26,170,0x72787a);
    b.box(126,4.76,-5,60,.5,170,0xb5b6b3);
    b.box(126,-.13,88,10,.26,16,0x72787a);
    b.box(126,4.76,86,10,.5,12,cream);
    for(const [u,v,w,d] of parkingWalls){
      b.box(u,2.26,v,w,4.52,d,0xc3c5bf);
      b.box(u,1.23,v,w+.03,.61,d+.03,0x227e86);
      b.box(u,.26,v,w+.04,.52,d+.04,graphite);
    }
    for(const k of both)b.box(144.5+k*.58,1.34,-84.88,1.13,2.68,.09,steel);
    b.box(144.5,3.06,-84.86,.45,.21,.09,0x5bb38d,S.lamp);
    // Wall-mounted charging points near the pedestrian end of the deck.
    for(let j=0;j<6;j++){
      const v=-73+2.8*j;
      b.box(153,.008,v,5.2,.012,2.7,0x33786e);
      b.box(155.68,1.27,v,.26,1.08,.57,ink);
      b.box(155.53,1.39,v,.08,.23,.27,0x85eacf,S.lamp);
      b.beam([155.55,1.1,v-.2],[155.4,.36,v],.056,.056,ink);
      b.beam([155.4,.36,v],[155.53,1.24,v+.22],.056,.056,ink);
    }
    for(const [u,v] of parkingBays){
      b.box(u,.012,v-1.4,5.22,.022,.085,cream);
      b.box(u,.012,v+1.4,5.22,.022,.085,cream);
    }
    for(const u of [105,126,147]){
      for(const k of both)b.box(u+k*2.7,4.18,-5,.13,.14,169,k>0?red:steel);
      for(let v=-82;v<=79;v+=8.4){
        b.box(u,4.26,v,19.9,.45,.54,0x989d99);
        b.box(u,3.98,v,3.1,.12,.24,cream,S.lamp);
        b.box(u,.016,v,.12,.024,2.9,cream);
        glow(b,u,3.82,v,9);
      }
    }
  });
}
