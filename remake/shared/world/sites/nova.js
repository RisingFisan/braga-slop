import {layout} from './gymLayout.js';
// Nova Arcada. Local +v faces the car park. The OSM podiums share a
// party line, while the top gallery follows the smaller white roof.
import {frame,inside,extents,rect,TAU,mix,smoothstep} from '../../core/math.js';
import {Spatial} from '../spatial.js';

export const X=-434.1,Z=-3225.7,A=2.573,xy=frame(X,Z,A);
const inverse=frame(0,0,-A);
export const local=(x,z)=>inverse(x-X,z-Z);
export const mall=827832125,ikea=827832124,crown=827832127,tower=1330426025;
export const base=-97.3,rise=6.6,levels=[null,-3,-4];
export const floorNo=level=>level===-4?2:level===-3?1:0;
export const point=(u,v,l=0)=>{
  const [x,z]=xy(u,v);
  return {x,z,level:levels[l]};
};
export const nearNova=(x,z)=>x> -635&&x< -215&&z> -3370&&z< -3000;
export const inNova=(w,x,z)=>nearNova(x,z)&&!!w?.nova&&
  inside(x,z,w.nova.podium);
export const atNova=(w,p)=>floorNo(p.level)===2?nearNova(p.x,p.z)&&!!w?.nova&&
  (inside(p.x,p.z,w.byId.get(crown).rings)||onBalcony(w,p.x,p.z)):inNova(w,p.x,p.z);
export function underNova(w,p){
  if(!p||!atNova(w,p))return false;
  if((floorNo(p.level)===2||p.y>=base+2*rise-.1)&&onBalcony(w,p.x,p.z))return false;
  return p.y<base+(inside(p.x,p.z,w.byId.get(crown).rings)?21:13.3);
}
export const cx=13.5,cz=-62.6;
export const ellipse=(x,z,rx,rz,n=48)=>Array.from({length:n},(_,i)=>
  [x+rx*Math.cos(i*TAU/n),z+rz*Math.sin(i*TAU/n)]).flat();
const atrium=ellipse(cx,cz,17.8,17.8);
export const courts=[[],[atrium],[atrium,ellipse(-86,-54,3.8,8.5),ellipse(-37,-71,9,3.1)]];
// The open terrace occupies the crescent over IKEA, outside the upper
// curtain wall. The two door bays stay clear at both ends.
export const terraceDoors=[39,44];
export function balcony(w){
  const r=outline(w,crown);
  const rim=[...r.slice(74,76),29,-99,36,-93,42,-84,46,-74,47,-62,46,-51,43,-42,38,-34,30,-28,25,-25,...r.slice(92,94)];
  const deck=rim.slice();
  for(let i=45;i>37;i--)deck.push(r[i*2],r[i*2+1]);
  return {rim,deck};
}
export function onBalcony(w,x,z){
  return !!w?.nova&&nearNova(x,z)&&inside(...local(x,z),[w.nova.deck]);
}
export function edges(r,fn){
  for(let i=0;i<r.length;i+=2){
    const j=(i+2)%r.length,x=r[i],z=r[i+1],u=r[j],v=r[j+1];
    fn((x+u)/2,(z+v)/2,Math.hypot(u-x,v-z),Math.atan2(v-z,u-x)+Math.PI,i/2);
  }
}
export function outline(w,id){
  const ring=w.byId.get(id).rings[0],r=[];
  for(let i=0;i<ring.length;i+=2)r.push(...local(ring[i],ring[i+1]));
  return r;
}
// Both switchbacks have separate openings through each slab. A traveller
// remains on the ramp through the change of collision index at half height.
export const runs=[
  {u:cx,v:-42.5,l:0,dir:1,stairs:true},{u:cx,v:-38.5,l:1,dir:-1,stairs:true},
  {u:-33,v:-51,l:0,dir:1},{u:-63,v:-69,l:1,dir:-1}
];
export function onRun(u,v,l){
  return runs.find(q=>(q.l===l||q.l+1===l)&&Math.abs(v-q.v)<1.76&&Math.abs(u-q.u)<=7);
}
export function novaLevel(x,z,level){
  const [u,v]=local(x,z),l=floorNo(level),q=onRun(u,v,l);
  return levels[q?q.l+Number((u-q.u)*q.dir>=0):l];
}
export function novaFloor(x,z,level){
  const [u,v]=local(x,z),l=floorNo(level),q=onRun(u,v,l);
  return base+rise*(q?q.l+.5+q.dir*(u-q.u)/14:l);
}
// The white retaining wall follows the upper apron, inside the ring road.
export const apron=[151,7,166,10,177,7,186,1,193,-8,199,-19,202,-35,202,-53,
  199,-73,194,-91,188,-100,178,-108,165,-112,151,-110];
export function novaGrade(x,z,y){
  const [u,v]=local(x,z);
  if(u>150&&v<11&&v> -113&&inside(u,v,[apron]))return base-4.1;
  if(Math.abs(u-7)>24||v>19||v< -36)return y;
  const edge=Math.max(Math.abs(u-7)-12,v-9,-26-v);
  return mix(base-.14-2.7*smoothstep(-14,8,v),y,smoothstep(0,10,edge));
}

// Storefront front centres and inward depths. Shopfronts, fixtures and
// interactable counters share the same local coordinates.
export const fixtures=[[],[],[]],counters=new Map();
function fit(l,kind,u,v,w,d,a=0,style=0,name){
  fixtures[l].push({kind,u,v,w,d,a,style,name});
}
function counter(l,id,u,v,a=0){
  const [tx,tz]=xy(u,v);
  counters.set(id,{...point(...frame(u,v,a)(0,1.65),l),tx,tz,a:A+a,inWorld:true});
}
function shop(l,u,v,w,d,a,style,id,name){
  const at=frame(u,v,a);
  const add=(kind,x,z,width,depth)=>fit(l,kind,...at(x,z),width,depth,a,style,name);
  if(name==="Levi's"||name==='Vilanova')add('showcase',0,.32-d,w,.84);
  else if(style!=='cinema')add('wall',0,-d,w,.2);
  const gap=style==='ikea'?14:style==='market'?20:style==='cinema'?12:Math.min(5,w-1.6);
  fit(l,'lintel',u,v,w,.4,a,style,name);
  Object.assign(fixtures[l].at(-1),{gap,depth:d});
  for(const k of [-1,1]){
    add('wall',k*(w/2-.1),-d/2,.2,d);
    add('window',k*(w+gap)/4,-.45,(w-gap)/2,.9);
  }
  if(name==='Primor'||name==='Rituals')add('tree',w*.29,-3,.82,.82);
  if(style==='gym'||name==='WC')return;
  if(style==='play'){
    for(const k of [-1,1])add('play',k*5,-7,7,7);
    return;
  }
  if(style==='bowling'){
    for(let i=-2;i<=2;i++)add('lane',i*3.1,-10,2.45,12);
    return;
  }
  if(style==='cinema'){
    add('tickets',0,-4.5,10,1.22);
    for(const k of [-1,1])for(let i=0;i<3;i++)add('screen',k*(3+i*1.25),-2,1.12,.25);
    return;
  }
  const large=style==='market'||style==='ikea',till=large?-5:2-d;
  if(id)counter(l,id,...at(0,till),a);
  if(style==='market')counters.get(id).checkouts=Array.from({length:7},(_,i)=>xy(...at((i-3)*5,till)));
  if(style!=='ikea')add('till',0,till,3.8,.88);
  for(const k of [-1,1]){
    if(large&&style==='market')for(let i=1;i<=3;i++)add('till',k*i*5,till,2.4,.9);
    const step=style==='ikea'?9:4.7;
    for(let x=large?5:3;x<w/2-1.6;x+=step)
      for(let z=large?-12:-4;z>4-d;z-=large?10:6)
        if(style!=='ikea'||!l||Math.abs(x)<20){
          const kind=style==='ikea'?'room':large||id?'rack':'display';
          add(kind,k*x,z,style==='ikea'?5:1.55,large?6:2.4);
          const fixture=fixtures[l].at(-1);
          // Keep the deep flat-pack racks on the lower floor and the
          // furnished sets near the entrance and upstairs restaurant.
          if(kind==='room'){
            const row=(x-5)/9,col=(-z-12)/10;
            const sets=['living','kitchen','bedroom','dining','office','storage'];
            fixture.range=!l&&col>=7?'warehouse':sets[(col+2*row+(k>0?1:0)+l)%sets.length];
          }else if(name==='Worten'){
            const bay=Math.round((x-3)/step);
            fixture.range=z===-4?(bay===0?'devices':'tv'):['washer','oven','fridge'][bay];
          }
        }
  }
}
// Public entrances and neighbours from the centre's directory plan
// https://www.novaarcada.pt/mapa/ (Pisos 0–2). Fit the aisles to the
// footprint and lantern, allowing for the offsets between published plans.
// Depths behind the shopfronts and the fit-out are approximate.
const pi=Math.PI,east=-pi/2,west=pi/2;
export const units=[[],[],[]];
function unit(l,name,u,v,w,d,a,style,id){
  units[l].push({name,u,v,w,d,a});
  shop(l,u,v,w,d,a,style||1+units[l].length%6,id,name);
}
function row(l,a,line,start,depth,items){
  for(const [end,name,d=depth] of items){
    const mid=(start+end)/2,vertical=a===east||a===west;
    unit(l,name,vertical?line:mid,vertical?mid:line,end-start,d,a);
    start=end;
  }
}
// Piso 0. Continente fronts the transverse passage, opposite the island
// containing Celeiro. The children's shops continue towards the IKEA end.
unit(0,'Continente',-68,-41,64,61,east,'market','n4061487620');
unit(0,'Worten',-87,-84,30,16,0,'electronics');
unit(0,'Celeiro',-8,-40,15,12,east,1,'n11648477321');
unit(0,'IKEA',40,-62,54,112,west,'ikea');
row(0,pi,-21,-49,12,[[-29,'Espaço Casa'],[-20,'La Casa de las Carcasas'],[-15,'CBWEED'],[-4,'Opticália',8]]);
row(0,pi,-26,23,19,[[43,'JD Sports',11],[52,'Natura'],[76,'Pepco'],[85,'Flying Tiger'],[94,'Mayoral'],[104,'Colchaonet'],[110,'WC'],[139,'Normal']]);
row(0,west,-54,-74,9,[[-66,'iServices'],[-61,'Aurya'],[-53,'O Boticário'],[-45,'NOS'],[-38,'Pluricosmética'],[-33,'NP4Game'],[-28,'1920 Barber Shop']]);
unit(0,'TOUS',0,-30,6,7,pi);
unit(0,'Seaside',-32,-32,23,6.6,pi);
row(0,0,-55,-44,10,[[-24,'Perfumes & Companhia'],[-16,'KIKO Milano']]);
row(0,0,-78,-44,12,[[-34,'MO'],[-25,'Intimissimi'],[-16,'Lugar da Jóia'],[-6,'iStore',11]]);
row(0,0,-93,-69,15,[[-60,'Sanjam'],[-51,'Vodafone'],[-41,'MEO'],[-29,'WC',10],[-20,'MultiOpticas',9],[-11,'Bertrand',5],[-3,'Rituals',5]]);
// Piso 1. Fashion anchors occupy the curved end. The small units by
// the round atrium sit in front of the upper IKEA showroom.
row(1,pi,-29,-100,27,[[-77,'New Yorker'],[-62,'Sport Zone'],[-52,"Women'secret"],[-36,'Springfield'],[-15,'Cortefiel',18],[-3,'Salsa',14],[5,'SMK',7]]);
row(1,0,-82,-98,20,[[-76,'Pull & Bear'],[-49,'Bershka'],[-34,'Sacoor Blue'],[-5,'Stradivarius',13]]);
row(1,east,-99,-78,26,[[-54,'Lefties',18],[-31,'H&M']]);
row(1,0,-55,-70,10,[[-62,'Secret Pack'],[-53,'Zippy'],[-43,'Lanidor'],[-16,'Parfois']]);
row(1,pi,-39,-68,6.4,[[-51,"Levi's"],[-16,'Vilanova']]);
row(1,west,-80,-66,9,[[-56,'Prof'],[-47,"D'Oro Jóias"]]);
row(1,west,37,-83,9,[[-70,'Forte Store'],[-62,'B Strong'],[-54,'Forte Kids'],[-46,'Pandora'],[-38,'Cavalinho']]);
unit(1,'Primor',21,-87,27,6,0);
unit(1,'Tiffosi',30,-31,17,15,pi);
unit(1,'IKEA',51,-62,54,101,west,'ikea');
// Piso 2. At the end of the restaurant row the counters turn the corner
// towards the bowling alley, with the cinema lobby between the two runs.
unit(2,'Cinebox',-100,-65,18,7,east,'cinema');
// Six screens behind the ticket desk. The two banks of rooms, aisles
// and seat counts are estimates within the published cinema footprint.
export const auditoriums=[];
for(const k of [-1,1]){
  const front=-65+2*k,a=k<0?0:pi;
  for(let i=0;i<3;i++){
    const u=-111.5-i*9,sofas=i===0&&k<0;
    auditoriums.push({u,v:front,k});
    fit(2,'acoustic',u+4.5,front+k*6.4,.22,12.8);
    fit(2,'acoustic',u+.98,front,7.04,.22);
    fit(2,'projection',u,front+12.65*k,9,.28,a);
    for(let j=0;j<(sofas?6:8);j++)
      fit(2,'seats',u+.33,front+k*(2+j*(sofas?1.66:1.27)),6.1,sofas?.86:.54,a,sofas);
  }
}
fit(2,'acoustic',-134,-65,.22,29.6);
// Return walls join the cinema to the concessions and bowling wing.
// Keep the public aisle along the light well clear of the waiting seats.
for(const [u,v,w,d] of [
  [-95,-74,10,.3],[-90,-75.5,.3,3.3],[-98,-56,4.3,.3],
  [-101,-40.5,.3,31],[-97.7,-25,6.8,.3],[-97.5,-39.75,3,.54],
  [-97,-32.3,4,.5],[-92,-25.5,5,1.1],[-74.75,-25,1.7,.32],
  [-37,-15.86,.35,4.4],[-49,-27,2.3,.3],[-25,-25,5.5,.3]
])fit(2,'acoustic',u,v,w,d);
for(const u of [-96.9,-93.1]){
  fit(2,'lounge',u,-73.25,3.35,1);
  fit(2,'poster',u,-73.77,2.35,.1);
}
for(const v of [-60,-70])fit(2,'palm',-98.7,v,1.3,1.3);
unit(2,'Sould Park',-85,-25,19,17,pi,'bowling');
unit(2,'Luna Kids',-62,-29,24,13,pi,'play');
row(2,pi,-29,-48,11,[[-38,'VIP Clinic'],[-28,'Solário Paredão']]);
unit(2,'Kalorias',-7,-31,31,16,pi,'gym');
// The studio faces the gallery. The machine rig, map and collision grid
// use the same local centres, including the offset press weight stack.
export const studio={
  ...point(-7,-23,2),a:A+pi,y:base+2*rise+.056,
  position:(x,z)=>point(-7-x,-23-z,2),
  local(p){const [u,v]=local(p.x,p.z);return {x:-7-u,z:-23-v}},
  furniture:[
    ['lockers',-10,6,4.62,.6,pi],['bench',-10,4.5,3.44,.58,0],
    ['rack',10,1,2.28,1.77,pi/2],['rack',-10,1,2.28,1.77,-pi/2],
    ['kettles',0,-6,2.25,.56,0],
    ...[-1,1].flatMap(k=>[['weightsRack',k*5,-6,3.72,.86,0],['freeBench',k*8,-3,.64,1.69,pi/2]])
  ]
};
for(const [id,,,x,z,a,,,w,d] of layout)
  fit(2,'machine',-7-x-(id==='press'?.223:0),-23-z,w,d,pi+a);
for(const [,x,z,w,d,a] of studio.furniture)fit(2,'equipment',-7-x,-23-z,w,d,pi+a);
export const gym={...point(-7,-28,2),tx:xy(-7,-31)[0],tz:xy(-7,-31)[1],a:A+pi};
// Map labels share the counter geometry, including the island kiosks.
export const concessions=[[],[],[]];
function food(l,u,v,id,i,name,a=0,w=9.9){
  const [x,z]=frame(u,v,a)(0,-2.5);
  fit(l,'food',x,z,w,5,a,i,name);
  concessions[l].push({name,u:x,v:z,w,a});
  if(id)counter(l,id,u,v,a);
}
for(const [i,[u,v,w,id,name]] of [
  [-86,-77,9,null,'Tentações do Norte'],[-76,-76,10,'n11648477346','Taco Bell'],
  [-66,-75,9,null,'Vitaminas'],[-56,-75,10,'n11648477350','Wok to Walk'],
  [-46,-76,9,'shop-nova-copafood','Copafood'],[-37,-77,8,null,'La Rotisserie'],
  [-28,-77,9,'n5478501353','KFC'],[-18,-81,9,'n11648477313','Burger King'],
  [-6,-84,14,'n11648477314','Pizza Hut']
].entries())food(2,u,v,id,i,name,0,w-.12);
food(2,-96,-52,'shop-nova-tomatino',4,'Tomatino',east,7);
food(2,-96,-44,null,3,'Hebe Gyros',east,8);
food(2,-94,-36,'shop-nova-hima',0,'Himá',east,7);
food(2,-90,-29,'shop-nova-h3',5,'h3',east,6);
for(const [l,name,u,v,id] of [
  [0,'Arcádia',-59,-86,'shop-nova-arcadia'],[0,'Coffee & Soft',0,-51],
  [0,'Acium',21,-69],[0,'Açaí Natura',26,-39],
  [2,'Quinta do Carmo',-11,-74,'shop-nova-carmo'],[2,'Oakberry',-49,-65],
  [2,'Casa das Bolas de Berlim',-51,-49],[2,'Mundo do Café',-33,-50]
]){
  fit(l,'kiosk',u,v,6.6,3,0,l?2:1,name);
  concessions[l].push({name,u,v,w:6.6,a:0});
  if(id)counter(l,id,u,v+1.5);
}
food(1,131,-62,'shop-nova-ikea',6,'Restaurante IKEA',west);
for(let i=0;i<9;i++)for(const v of [-85,-39])fit(1,'table',57+i*9,v,2,2.8);
for(let i=0;i<11;i++)for(const v of [-60,-42]){
  const u=-77+i*5.5;
  fit(2,'table',u,v,2,2.8);
  fit(2,'table',u,v===-60?-55:-37,2,2.8);
}
for(let j=-2;j<=2;j++){
  const t=j*.222;
  const radius=j<0?20.84:22.4;
  fit(2,'table',cx+radius*Math.cos(t),cz+radius*Math.sin(t),2,2.8,t);
}
for(const u of [-80,-58,-40,-23])fit(2,'column',u,-52,.82,.82);
for(let l=0;l<3;l++){
  for(const [u,v] of [[-5,-58],[-7,-72],[21,-82],[28,-43]])fit(l,'palm',u,v,1.3,1.3);
}

for(const [u,v] of [[35,-87],[39,-81],[42,-75],[44,-63],[44,-56],[43,-50],[35,-36],[31,-32]])
  fit(2,'outside',u,v,2,2.8);
for(const [u,v] of [[40,-78],[44,-59],[41,-44],[33,-34]])fit(2,'pot',u,v,1.3,1.3);
for(let j=0;j<8;j++){
  const t=(j+.5)*TAU/8;
  fit(0,'foot',cx+13*Math.cos(t),cz+13*Math.sin(t),1.2,1.2,t);
}
fit(0,'info',cx,cz,5,2.3);
// Paired seats with planted ends, set back from the circulation lanes.
for(const [l,u,v,a] of [
  [0,-57,-48,west],[0,-30,-70,0],[0,59,-30,0],[0,91,-30,0],[0,122,-30,0],
  [1,-89,-43,west],[1,-56,-46,0],[1,-29,-73,0],[1,-10,-61,west],
  [1,11,-83,0],[2,-16,-53,west],[2,-74,-49,0]
])fit(l,'island',u,v,5.6,1.9,a);
export function novaBounds(w){
  if(!w.byId.has(mall))return;
  const main=w.byId.get(mall).rings[0],wing=w.byId.get(ikea).rings[0];
  const podium=[[...main.slice(0,2),...wing.slice(2),...main.slice(4)]];
  w.nova={podium,...balcony(w),barriers:[],[-3]:new Spatial(),[-4]:new Spatial()};
  function solid(l,u,v,width,depth,a=0,height=6){
    w.nova.barriers.push([l,u,v,a,width/2,depth/2]);
    if(!l)return w.solid(...xy(u,v),width,depth,A+a,height);
    const ring=rect(...xy(u,v),width,depth,A+a);
    add(l,ring,height);
  }
  function add(l,ring,height=7){
    const q={rings:[ring],height,...extents(ring)};
    w.nova[levels[l]].add(q,q.minX,q.minZ,q.maxX,q.maxZ);
  }
  edges(w.nova.rim,(u,v,d,a,i)=>{
    if(i<w.nova.rim.length/2-1)solid(2,u,v,d+.1,.22,a);
  });
  edges(apron,(u,v,d,a,i)=>{
    if(i<apron.length/2-1)solid(0,u,v,d+.07,.25,a);
  });
  for(const u of [1.9,12.1])solid(0,u,-3,.086,22);
  for(const u of [-3,17])solid(0,u,-3,.49,.49);
  for(let l=0;l<=2;l++){
    for(const id of l===2?[crown]:[mall,ikea])edges(outline(w,id),(u,v,d,a,i)=>{
      if(id===crown&&terraceDoors.includes(i))return;
      if(id===mall&&(i===0||!l&&i===5)||id===ikea&&i===27)return;
      solid(l,u,v,d+.15,.3,a);
    });
    // Match the tops of the counters, seat backs and tables in novaInterior.
    const heights={table:.86,outside:.86,lounge:1.115,seats:1.3,info:1.134,till:1.134,tickets:1.134};
    for(const f of fixtures[l])if(f.kind!=='lintel')solid(l,f.u,f.v,f.w,f.d,f.a,heights[f.kind]);
    for(const r of courts[l]){
      const ring=[];
      for(let i=0;i<r.length;i+=2)ring.push(...xy(r[i],r[i+1]));
      add(l,ring);
      edges(r,(u,v,d,a)=>w.nova.barriers.push([l,u,v,a,d/2,.08]));
    }
  }
  for(const {u,v,l,dir,stairs} of runs)for(const n of [l,l+1]){
    for(const offset of stairs?[-1.73,1.73]:[-1.73,0,1.73])solid(n,u,v+offset,14.18,.15);
    solid(n,u+(n===l?7:-7)*dir,v,.16,3.6);
  }
}
