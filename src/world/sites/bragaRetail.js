// Braga Parque. Metres east and south of the Fragata doors, before the
// rotation of the block. Adapted from OSM indoor ways 1415223088–3201,
// 1415243894–3946 and 1415262296, checked against the centre's public plan.
// The first edge of each outline is the public frontage. The rest follows
// the party walls, including returns behind adjoining shops. A straight row
// is [end of frontage, tenant, counter id, depth]. Fittings are estimates.
import {extents,frame,pointInRing} from '../../core/math.js';

export const floors=[[],[]],fixtures=[[],[]],counters=new Map();
const north=Math.PI,south=0,east=-Math.PI/2,west=Math.PI/2;
function fit(l,kind,u,v,w,d,a=0,shop){
  fixtures[l].push({kind,u,v,w,d,a,shop});
}
function outline(l,name,ring,id){
  const [x,z,X,Z]=ring,u=(x+X)/2,v=(z+Z)/2,a=Math.atan2(Z-z,X-x);
  const inverse=frame(0,0,-a),plan=[];
  for(let i=0;i<ring.length;i+=2)plan.push(...inverse(ring[i]-u,ring[i+1]-v));
  unit(l,name,u,v,Math.hypot(X-x,Z-z),-extents(plan).minZ,a,id,false,plan);
}
function unit(l,name,u,v,w,d,a,id,kiosk=false,plan){
  const q={l,name,u,v,w,d,a,kiosk,id,index:floors[l].length,plan};
  floors[l].push(q);
  const at=frame(u,v,a);
  const add=(kind,x,z,width,depth)=>fit(l,kind,...at(x,z),width,depth,a,q);
  const market=name==='pingo doce',food=id&&!market&&name!=='Celeiro';
  if(plan){
    for(let i=2;i<plan.length;i+=2){
      const j=(i+2)%plan.length,x=plan[i],z=plan[i+1],dx=plan[j]-x,dz=plan[j+1]-z;
      fit(l,'wall',...at(x+dx/2,z+dz/2),Math.hypot(dx,dz),.18,a+Math.atan2(dz,dx),q);
    }
  }
  if(kiosk||food){
    const depth=plan?3.2:d;
    add(kiosk?'kiosk':'kitchen',0,-depth/2,w,depth);
  }else{
    if(!plan)add('wall',0,-d,w,.18);
    const gap=Math.min(w*.71,market?48:w>20?11:4.7);
    for(const k of [-1,1]){
      if(!plan)add('wall',k*(w/2-.09),-d/2,.18,d);
      add('display',k*(w+gap)/4,-.23,(w-gap)/2,.46);
    }
    if(name==='Cinemas NOS')return;
    const {minX,maxX}=plan?extents(plan):{minX:-w/2,maxX:w/2};
    const contains=(x,z,h,k)=>{
      if(!plan)return true;
      // A notch can lie between two inside corners (e.g. behind Wells).
      for(let i=0;i<plan.length;i+=2)
        if(Math.abs(plan[i]-x)<h&&Math.abs(plan[i+1]-z)<k)return false;
      return [-1,1].every(i=>[-1,1].every(j=>pointInRing(x+i*h,z+j*k,plan)));
    };
    if(name==='Fitness UP'){
      add('till',2.45,-3,3.8,.87);
      for(const x of [-14,-10,-6,-2.7,2.7])for(let z=-7;z>-d+3;z-=3.5)
        if(contains(x,z,1,1.55))add(z>-21?'treadmill':'weights',x,z,1.35,2.4);
      return;
    }
    if(market){
      for(let x=-20;x<=20;x+=4)add('checkout',x,-5,1.52,4.6);
      for(let x=-38;x<maxX-1;x+=4)for(let z=-13;z>-d+5;z-=10)
        if(contains(x,z,1.5,4.7))add('grocery',x,z,1.23,7.8);
    }else{
      const width=Math.min(w*.48,4);
      let till=2-d;
      while(till< -2&&!contains(0,till,width/2+.24,.8))till+=.5;
      if(till<=-2)add('till',0,till,width,.84);
      for(const k of [-1,1]){
        const side=k>0?maxX:-minX;
        if(side>=2.25&&contains(k*(side-.55),-d*.55,.45,d*.35))add('shelf',k*(side-.55),-d*.55,.72,d*.69);
        for(let x=2.3;x<side-2.2;x+=4.4)for(let z=-3.6;z>3-d;z-=5.6)
          if(contains(k*x,z,1.55,2.21)&&(x>4||Math.abs(z-till)>2.6))add('island',k*x,z,1.24,2.52);
      }
    }
  }
  if(id){
    const z=market?-2.7:food?0:2-d;
    const [tx,tz]=at(0,z),[x,y]=at(0,z+1.55);
    const checkouts=market?Array.from({length:11},(_,i)=>at(i*4-20,z)):null;
    counters.set(typeof id==='string'?id:'w1415'+id,{l,tx,tz,u:x,v:y,a,checkouts});
  }
}
function row(l,a,line,start,depth,shops){
  for(const [end,name,id,d=depth] of shops){
    const mid=(start+end)/2,vertical=a===east||a===west;
    unit(l,name,vertical?line:mid,vertical?mid:line,end-start,d,a,id);
    start=end;
  }
}
function kiosk(l,name,u,v,id,a=0,w=3.2,d=3.2){
  unit(l,name,u-Math.sin(a)*d/2,v+Math.cos(a)*d/2,w,d,a,id,true);
}

// Piso 1: south anchor stores, parallel hypermarket and fashion galleries.
row(0,east,35.8,-71.7,19.7,[[-58.2,'Fuxia']]);
outline(0,'JD',[35.8,-42.4,35.8,-58.2,4.3,-58.2,4.3,-54.4,0,-55.2,0,-27.2,27.7,-27.2,27.7,-42.4]);
row(0,east,35.8,-42.4,8.1,[[-34.6,'Timberland'],[-27.2,'Pepe Jeans'],[-19.2,'intimissimi',null,15.8]]);
outline(0,'vodafone',[35.8,-14.7,35.8,-19.2,20,-19.2,20,-10.5,27.8,-10.5,27.8,-14.7]);
row(0,east,35.8,-14.7,8,[[-10.5,'Tea Shop']]);
outline(0,'Wells',[6,-10.5,12.6,-10.5,12.6,-27.2,10.8,-27.2,10.8,-22.5,9.5,-22.5,9.5,-23.5,0,-23.5,0,-11.8,6,-11.8]);
row(0,south,-10.5,12.6,16.7,[[20,'CeX']]);
outline(0,'Santa Madalena',[20,4,6,4,6,11.8,0,11.8,0,17.4,20,17.4]);
row(0,north,4,20,13.4,[[27.8,'NOS']]);
row(0,east,35.8,4,8,[[8.5,'THE BODY SHOP'],[12.8,'worten'],[17.4,'Wiñk']]);
outline(0,'Fábrica dos Óculos',[35.6,27.8,35.6,19.7,17,19.7,17,34.9,27.8,34.9,27.8,27.8]);
outline(0,'C&A',[43.7,35.1,35.6,35.1,35.6,27.8,27.8,27.8,27.8,34.9,0,34.9,0,58.9,
  6.3,58.9,6.3,67.2,11,67.2,11,72.9,27.9,74.7,43.7,74.7]);
outline(0,'Gato Preto',[64,35.1,43.7,35.1,43.7,72.3,57.1,72.3,57.1,71.5,59.9,71.5,59.9,59.2,62.3,59.2,62.3,58.5,64,58.5]);
row(0,west,43.7,-51,20.1,[[-42.6,'RITUALS...'],[-37.7,'Aurya',null,7.9]]);
outline(0,'UNITED COLORS OF BENETTON',[43.7,-37.7,43.7,-26.8,72.7,-26.8,72.7,-42.6,68.7,-42.6,
  68.7,-34.5,63.8,-34.5,63.8,-42.6,51.6,-42.6,51.6,-37.7]);
row(0,west,43.7,-24.8,15.9,[[-19.3,'IUMAN']]);
outline(0,'Flying Tiger Copenhagen',[43.7,-19.3,43.7,-11.6,72.7,-11.6,72.7,-26.8,63.7,-26.8,63.7,-19.3]);
outline(0,'PERFUMES & COMPANHIA',[43.7,-11.6,43.7,0,70.7,0,70.7,-7.4,72.7,-7.4,72.7,-11.6]);
outline(0,'MEO',[43.7,4.7,46.3,12.2,51.6,12.2,51.6,0,43.7,0]);
outline(0,'Centroxogo',[46.3,12.2,48.8,19.9,70.7,19.9,70.7,0,51.6,0,51.6,12.2]);
outline(0,'VISTA ALEGRE',[48.8,19.9,51.3,28,60.9,28,60.9,19.9]);
row(0,east,81.8,-54,9.1,[
  [-47,'Vein'],[-40,'Bijou Brigitte'],[-33.7,'iServices'],[-27.6,'Unicâmbio'],
  [-19.2,'Cortes de Lisboa'],[-15.9,'MISTER MINIT'],[-10.7,'5àsec'],[-4.1,'Seissete'],
  [1.5,'Opticalia'],[7.3,'WIDEX'],[12.9,'Lugar da Jóia'],[18.6,'PLURICOSMÉTICA'],[23.4,'Campo em Flor']
]);
row(0,east,81.8,35,9.4,[[48.3,'CALZEDONIA']]);
outline(0,'PRIMARK',[89,-72.4,89,-42.8,122.6,-42.8,122.6,-27,168.7,-27,168.7,-75,154.3,-75,154.3,-72.4]);
row(0,west,89,-42.8,33.6,[[-27,'SEASIDE']]);
outline(0,'pingo doce',[89,-27,89,61.5,96.6,61.5,96.6,68.3,89,68.3,89,74.6,95.7,74.6,
  95.7,79.1,84.1,80.8,96.2,80.8,96.2,90,168.7,77.1,168.7,-27],223201);
row(0,west,89,61.5,7.6,[[68.3,'ctt']]);
for(const [v,name,id] of [[-47.3,'Casa Bolas de Berlim',223163],[-17.3,'Meltino',223162],
  [-3.45,'Equivalenza'],[14.4,'Dom Brasil']])kiosk(0,name,85.6,v,id);
kiosk(0,'NATA Lisboa',43.15,27.8,223097,west);
kiosk(0,'La Casa de las Carcasas',39.7,-19.3);
kiosk(0,'NutryStore',66.55,-56.5);
kiosk(0,'Magnolia',43.8,-66.5);
row(0,west,51.7,-71.5,8.1,[[-66.4,'QUAD'],[-57.7,'OURO VIVO']]);
outline(0,'LACOSTE',[65.7,-93,59.1,-93,59.1,-78.1,61.3,-78.1,61.3,-74.1,75,-74.1,
  75,-78.7,72.6,-78.7,72.6,-82.9,65.7,-82.9]);
row(0,north,-93,65.7,10.1,[[72.6,'O Boticário']]);
row(0,east,80.6,-93,5.6,[[-72.8,'Natura']]);
row(0,east,81.7,-72.8,6.7,[[-66.4,'SWAROVSKI'],[-59.3,'Tabacaria Pais',null,5.9]]);
outline(0,'abreu',[90.5,-107.9,90.5,-100.1,95.8,-100.1,95.8,-97.9,98.9,-97.9,98.9,-107.9]);
outline(0,'beontime',[90.5,-100.1,90.5,-92.5,93.9,-92.5,93.9,-97.9,95.8,-97.9,95.8,-100.1]);
row(0,west,88.6,-92.5,17.7,[[-84.6,'JEAN LOUIS DAVID']]);
outline(0,'tezenis',[88.6,-84.6,88.6,-74.1,104.5,-74.1,104.5,-76.2,106.3,-76.2,106.3,-84.6]);
outline(0,'URBAN PROJECT',[43.9,-100.2,43.9,-108,21.8,-108,21.8,-94.5,35.6,-94.5,35.6,-100.2]);
row(0,east,43.9,-100.2,22.1,[[-94.5,'Samsonite',null,8.3],[-84,'GUESS'],[-74.3,'Salsa']]);
for(const [name,u,v] of [['llaollao',51.1,-80.6],['Pappa’Lab',53,-92.2],['Fotosport',85,-96.4],
  ['ACIUM',47.8,-111.2],['2Life',87.5,-128.5],['Chálála',47.8,-150]])kiosk(0,name,u,v);

// Northern loop and the cross gallery between the two lift lobbies.
row(0,east,37.5,-176.5,37,[[-164.1,'PULL&BEAR']]);
outline(0,'SMK',[37.5,-154.2,37.5,-164.1,17.3,-164.1,17.3,-139,27.8,-139,27.8,-154.2]);
row(0,east,37.5,-154.2,9.7,[[-146.7,'ALDO'],[-139,'BIMBA Y LOLA']]);
row(0,east,37.5,-131.5,15.7,[[-123.8,'PANDORA'],[-116,'ECCO'],[-108,'PACO MARTINEZ']]);
row(0,west,51.7,-131.9,5.3,[[-116.2,'PROF']]);
row(0,west,51.7,-108.4,5.3,[[-100.5,'Sunglass Hut']]);
row(0,east,62.3,-131.9,5.3,[[-116.2,'NESPRESSO']]);
outline(0,'PARFOIS',[62.3,-100.5,62.3,-116.2,51.7,-116.2,51.7,-108.4,57,-108.4,57,-100.5]);
row(0,west,72,-131.6,5.6,[[-124,'Merrell'],[-116,'Mr. Blue'],[-108,'Boutique dos Relógios']]);
row(0,east,83.2,-131.6,5.6,[[-124,'Top Atlântico'],[-108,'Celeiro',223114]]);
row(0,west,88.5,-126,7.5,[[-107.9,'MultiOpticas']]);
outline(0,'Stradivarius',[51.7,-171,51.7,-149.5,59.6,-149.5,59.6,-155.3,75.2,-155.3,75.2,-171]);
row(0,west,51.7,-149.5,7.9,[[-139,'TOUS']]);
row(0,east,83.4,-171,8.2,[[-159.2,'KIKO'],[-139,'SKECHERS']]);
row(0,west,89,-160.5,7.3,[[-145.3,'ERICEIRA']]);
outline(0,'Lefties',[83,-176.5,89,-176.5,89,-160.5,96.3,-160.5,96.3,-145.3,96.9,-145.3,
  96.9,-143.2,100.2,-143.2,100.2,-141,102.5,-141,102.5,-143.2,108.2,-143.2,108.4,-163.3,
  110.3,-163.3,110.6,-192,104.7,-192,104.7,-196.8,83,-197]);
outline(0,'BERSHKA',[37.5,-176.5,51,-176.5,51,-184.3,49.7,-184.3,49.7,-194.8,27.9,-194.8,
  27.9,-197.6,5.9,-197.6,5.9,-192.2,.5,-192.2,.5,-176.5]);
row(0,south,-176.5,59.5,20.5,[[71.1,'OYSHO',null,20.2],[83,'SEPHORA']]);
kiosk(0,'Maria Bolacha',55,-136,'n2052990204',0,3.8,2.4);

// Piso 2: the void over the main concourse widens between the two bridges.
outline(1,'H&M',[40.4,19.7,17,19.7,17,34.9,0,34.9,0,58.4,7.1,58.4,7.1,66,10.7,66,10.7,74.4,
  36.6,74.4,36.6,71.6,44.6,71.6,44.6,50.9,40.4,50.9]);
outline(1,'ZARA',[52.2,19.7,40.4,19.7,40.4,50.9,44.6,50.9,44.6,71.6,60.4,71.6,60.4,58.1,71.2,58.1,71.2,11.4,52.2,11.4]);
outline(1,'Massimo Dutti',[28.6,-42.8,28.6,-66.3,12.3,-66.3,12.3,-70.2,0,-70.2,3.7,-65.8,
  3.7,-59.2,0,-59.2,0,-50.5,3.7,-50.5,3.7,-42.8]);
outline(1,'Springfield',[28.6,-27.4,28.6,-38.8,9.8,-38.8,0,-20,20.6,-20,20.6,-27.4]);
row(1,east,28.6,-27.4,8,[[-20,'Triumph'],[-11.7,'women’secret',null,16.5]]);
outline(1,'ZARA MAN',[28.6,16.9,28.6,-11.7,12.1,-11.7,12.1,-20,0,-20,0,-11.7,3,-11.7,3,17.1]);
row(1,west,52.2,-71.8,19,[
  [-66.4,'Sintety',null,8.3],[-58.3,'ONE',null,8.3],[-51,'PUNT ROMA'],[-43.1,'Levi’s'],[-38.8,'NaturaPura',null,8.3]
]);
outline(1,'MANGO',[52.2,-38.8,52.2,-27.7,71.2,-27.7,71.2,-43.1,60.5,-43.1,60.5,-38.8]);
row(1,west,52.2,-25.5,8,[[-11.9,'Brownie']]);
outline(1,'ZARA HOME',[52.2,-11.9,52.2,11.4,71.2,11.4,71.2,-25.5,65,-25.5,65,-19.6,60.2,-19.6,60.2,-11.9]);
outline(1,'Kiosku',[30,-123.8,28.8,-131.5,22.1,-131.5,22.1,-125.9,20.5,-125.9,20.5,-123.8]);
outline(1,'SC BRAGA',[33.1,-116,30,-123.8,20.5,-123.8,20.5,-116]);
outline(1,'Stone by Stone',[36.5,-108.2,33.1,-116,28.5,-116,28.5,-108.2]);
outline(1,'Chicco',[36.5,-100.4,36.5,-108.2,28.5,-108.2,28.5,-116,20.5,-116,20.5,-100.4]);
row(1,east,36.5,-97.7,14.1,[[-83.3,'ZIPPY']]);
outline(1,'BOSS',[36.5,-66.3,36.5,-83.3,20.8,-83.3,20.8,-74.5,19.4,-74.5,19.4,-71.7,12.3,-71.7,12.3,-66.3]);
row(1,north,-95,60.1,20.4,[[68.6,'GMS STORE']]);
outline(1,'Lion of Porches',[76.3,-95,68.6,-95,68.6,-74.6,73,-74.6,73,-83.3,76.3,-81.7]);
outline(1,'BlueBird',[84,-95,76.3,-95,76.3,-81.7,84,-79.1]);
outline(1,'SACOOR',[92.4,-95,84,-95,84,-79.1,92.4,-77.2]);
outline(1,'DECENIO',[99.8,-95,92.4,-95,92.4,-77.2,99.8,-76.7]);
outline(1,'SUITS INC',[107.3,-95,99.8,-95,99.8,-76.7,107.3,-77.2]);
outline(1,'TOMMY HILFIGER',[123.8,-95,109.2,-95,109.2,-80,116.2,-80,116.2,-84.7,123.8,-84.7]);
row(1,south,-106.5,84.2,5.5,[[92.2,'IQOS']]);
outline(1,'GANT',[92.2,-106.5,105.9,-106.5,105.9,-116.2,93.8,-116.2,93.8,-114.5,92.2,-114.5]);
row(1,south,-106.3,107.8,23.4,[[124.1,'adidas']]);
outline(1,'TIFFOSI',[124.1,-106.3,132,-106.3,148.3,-106.3,148.3,-129.7,124.1,-129.7]);
outline(1,'fnac',[132,-106.3,132,-92.6,149.3,-92.6,149.3,-76.7,159.3,-76.7,159.3,-111.3,148.3,-111.3,148.3,-106.3]);
outline(1,'Cinemas NOS',[139.7,-84.7,123.8,-84.7,116.2,-84.7,116.2,-80,112.3,-80,112.3,-69.9,
  153.8,-69.9,153.8,-72.9,204.3,-72.9,204.3,-111.3,159.3,-111.3,159.3,-76.7,149.3,-76.7,149.3,-84.7]);
row(1,west,84.2,-128.1,8,[[-117.7,'Italian Republic',243912],[-112,'Delta']]);
kiosk(1,'Parque Esplanada',98.05,-100.8,262296,east,3.3,3.22);
kiosk(1,'Hummy',43.5,-96,243916);
kiosk(1,'Tutto Cars',43.4,-72.9);
kiosk(1,'Meltino',40.2,-54.2);

// Food court: the former cinema end and the freestanding island counters.
outline(1,'Braza',[36.6,-176.1,45.1,-176.1,45.1,-194.7,24.5,-194.7,24.5,-180.5,36.6,-180.5],243925);
outline(1,'h3',[45.1,-176.1,52.6,-176.1,52.6,-184.2,50.6,-184.2,50.6,-194.7,45.1,-194.7],223191);
row(1,south,-178.3,65,18.7,[[76,'McDonald’s',243922],[84.9,'Pizza Hut',243923]]);
outline(1,'Taco Bell',[84.9,-178.3,92.3,-178.3,92.3,-194.5,104.8,-194.5,104.8,-196.9,84.9,-196.9],243924);
outline(1,'Asiático',[100,-186.2,100,-178.4,110.5,-178.4,110.5,-190.1,104.8,-190.1,
  104.8,-194.5,92.3,-194.5,92.3,-186.2],223181);
row(1,west,100,-178.4,10.4,[[-174.5,'Cervejaria Braga Parque',223182],
  [-170.4,'Ali Baba Kebab Haus',223183],[-163,'Vitaminas',223184]]);
outline(1,'Tomatino',[100,-163,100,-155,110.4,-155,110.4,-159,107.6,-159,107.6,-163],223185);
outline(1,'Brasa Rio',[100,-155,100,-142.3,101.6,-142.3,101.6,-141.1,110.4,-141.1,110.4,-155],223186);
row(1,north,-147.8,93.5,5.5,[[100,'Trincas',243913]]);
row(1,east,36.6,-180.5,12.1,[[-170.8,'Bodegão',223192],[-163.2,'Malandrinho de Pombal',243927]]);
outline(1,'KFC',[32.6,-154.8,36.6,-161.7,24.6,-161.7,24.6,-147.4,30.1,-147.4],223180);
outline(1,'Wok to Walk',[28.9,-139.9,30.1,-147.4,22.9,-147.4,22.9,-139.9],223179);
outline(1,'Fitness UP',[12.3,-145.6,22.9,-145.6,22.9,-197.6,5.9,-197.6,5.9,-192.2,.5,-192.2,.5,-153.8,12.3,-153.8]);
outline(1,'Companhia',[84.2,-147.7,84.2,-131.2,90.3,-131.2,90.3,-139.9,92.5,-139.9,92.5,-147.7],223187);
kiosk(1,'Hanami Sushi',54.9,-163,243921,west,15.6,5.3);
kiosk(1,'Olá',54.9,-151.3,null,west,7.8,5.3);
kiosk(1,'Arcádia',54.9,-118.3,243918,north,5.5,11.4);
kiosk(1,'Poke House',54.9,-106.6,243917,south,5.5,12);

export const diners=[];
function table(u,v){
  fit(1,'table',u,v,1.24,2.18);
  if(fixtures[1].length%6===0){
    const side=u%2?1:-1;
    fixtures[1].at(-1).guest=side;
    diners.push({u:u+.31,v:v+side*.76,a:side>0?0:Math.PI});
  }
}
// Four places per table, with a cross aisle between the two banks.
// Leave the queue at Trincas and the approaches to both flights clear.
for(const u of [39.5,41.5,43.5,45.6,47.6,49.6,59.5,63.8,71,73,75,78,80,84,86,88,90,93,95,97]){
  for(const v of [-172,-168.8,-165.6,-162.4,-159.2,-155,-151.8,-148.6,-145.4,-142.2])
    if(u<84||v<=-151.8)table(u,v);
}
for(const u of [66,68])for(const v of [-172,-168.8,-165.6,-162.4,-159.2])table(u,v);
for(const u of [61.6,72,74,77,79,81])for(const v of [-126,-122.8,-119.6,-116.4,-113.2,-110])table(u,v);
for(const u of [33,35,37])for(const v of [-151.8,-148.6,-145.4,-142.2])table(u,v);
for(let u=65;u<=89;u+=2)table(u,-175.2);
for(const u of [34,48])for(const v of [-64,-46,-26,-10,9])fit(1,'tree',u,v,1.45,2.8);
for(const u of [31.3,50])for(let v=-63;v<19;v+=12)
  if(v!==-3||u>42)fit(1,'column',u,v,.7,.7);
for(const u of [39.8,59])for(const v of [-127,-114,-85])fit(1,'column',u,v,.74,.74);
export const lifts=[[14.8,-142.3,1],[95.2,-136,1],[9.2,28.5,-1],[55.6,-74.7,-1],[55.6,-193,1],[144.5,-87.1,-1]];
for(const [u,v,k] of lifts)
  for(const l of [0,1])fit(l,'lift',u,v,4.1,4.4,k>0?0:Math.PI);

// Back-of-house boundaries. Keep the public cinema lobby open to the
// screening rooms beyond the concession counter.
for(const [l,u,v,w,d] of [
  // Close the service yard behind Primark around the east lift lobby.
  [0,125,-94,50,.3],[0,150,-83.2,.3,21.6],
  [0,122,-78,31.6,.3],[0,137.8,-86,.3,16],
  [0,100,-125.5,.4,35],[0,100,-95.2,.4,5.4],[0,99.5,-103.9,1,8.2],[0,76.5,72,25,.4],
  [0,21,-119,.3,25],[0,21.8,-73,10,.3],[0,8.4,-71.7,17,.3],
  [1,71.4,.3,.3,147],[1,91.8,-73,41,.4],[1,100,-129.7,16,.4],
  [1,98,-136,.4,12.6],[1,8.3,35,16.6,.3],[1,20,-101,.3,54],
  [1,52.6,-188,.3,19],[1,65,-188,.3,19]
])fit(l,'wall',u,v,w,d);
for(const u of [121,142])fit(1,'concession',u,-74,7,1.3,north);

// NOS publishes nine rooms and 1,800 seats. The division into two
// banks off the foyer and the individual seating plans are estimates.
export const halls=[],seatPitch=.58,rowPitch=1.01;
export const rowHeight=j=>(14-j)*.075;
export function cinemaHeight(u,v){
  for(const h of halls){
    if(Math.abs(u-h.u)>=h.width/2)continue;
    const t=(v-h.v)*h.k+1.15;
    if(t>0&&t<16.45)return rowHeight(Math.max(0,Math.round((t-1.65)/rowPitch)))*Math.min(1,t/1.14);
  }
  return 0;
}
for(const k of [-1,1]){
  const n=k<0?5:4,width=42.5/n,v=-92+2*k;
  for(let i=0;i<=n;i++){
    const left=161.3+i*width;
    fit(1,'acoustic',left,v+8.35*k,.22,16.7);
    if(i===n)break;
    const u=left+width/2;
    halls.push({u,v:v+1.15*k,k,width});
    fit(1,'acoustic',u+1,v,width-2,.22);
    fit(1,'screen',u,v+16.45*k,width,.32,k<0?0:Math.PI);
    for(let j=0;j<15;j++){
      const count=k<0?12:15;
      fit(1,'seats',u+.56,v+k*(1.65+j*rowPitch),count*seatPitch,.34,k<0?0:Math.PI);
      fixtures[1].at(-1).row=j;
    }
  }
}
fit(1,'acoustic',203.8,-92,.22,4);
