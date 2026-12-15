import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,router,obstruction} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {HOME,HOME_CAR} from '../src/game/drive.js';
import {fits,findParking} from '../src/vehicles/placement.js';
import {CARS,MODELS} from '../src/vehicles/models.js';
import {distance,dSegment2,frame} from '../src/core/math.js';
import {totalLength} from '../src/world/navigation.js';

setupLandmarks(w);
const directory=w.businesses;
const byId=new Map(directory.map(q=>[q.id,q]));
const entrances=new Map(directory.map(q=>[[q.x,q.z].join('/'),q]));
const kinds=new Set(['restaurant','cafe','fast_food','bakery','pastry','ice_cream',
  'supermarket','convenience','greengrocer','confectionery']);
const label=q=>q.name+' / '+q.id;

test('food directory covers the city, local specialities and major chains',()=>{
  assert.ok(directory.length>=850&&entrances.size>=800);
  assert.equal(byId.size,directory.length);
  assert.ok(new Set(directory.map(q=>q.street)).size>=380);
  assert.deepEqual(new Set(directory.map(q=>q.kind)),kinds);
  for(const [chain,minimum] of Object.entries({
    "McDonald's":6,'Burger King':5,KFC:2,'Pingo Doce':7,Froiz:2,
    Lidl:3,ALDI:1,Mercadona:3,'Auchan Supermercado':3,
    'Continente Bom Dia':3,'Pizza Hut':3,'Taco Bell':2,'Taberna Londrina':2
  })){
    assert.ok(directory.filter(q=>q.brand===chain).length>=minimum,chain);
  }
  const names=new Set(directory.map(q=>q.name));
  for(const name of ['Café Vianna','Café Astória','A Brasileira','Frigideiras do Cantinho',
    'Tíbias de Braga','Taberna Belga','Restaurante Arcoense','Mercado São João',
    'Palatial','Inato Bistrô','O Filho da Mãe','Esperança Verde','E.Leclerc',
    'Supercor - El Corte Inglés','Intermarché','Starbucks'])assert.ok(names.has(name),name);
  assert.equal(byId.get('n673845089').kind,'restaurant');
  assert.equal(byId.get('shop-pingo-braga-shopping').street,'Rua Santo André');
  assert.equal(byId.get('n10254125616').street,'Rua de São Vicente');
});

test('each shop has a usable landing aligned with the door and close to a route',()=>{
  const [west,north,east,south]=w.bounds;
  for(const q of directory){
    const who=label(q);
    assert.ok(q.name&&q.street&&q.id,who);
    for(const k of ['x','z','osmX','osmZ','tx','tz','width','a','building']){
      assert.ok(Number.isFinite(q[k]),who+' / '+k);
    }
    assert.ok(q.x>west&&q.x<east&&q.z>north&&q.z<south,who);
    assert.ok(!w.blocked(q.x,q.z,.59)&&!w.water(q.x,q.z)&&!w.infra.openCut(q.x,q.z),who);
    const dx=q.x-q.tx,dz=q.z-q.tz;
    const ahead=dz*Math.cos(q.a)-dx*Math.sin(q.a);
    assert.ok(ahead>1.3&&ahead<3.6&&Math.abs(dx*Math.cos(q.a)+dz*Math.sin(q.a))<.002,who);
    assert.ok(router.nearestLinks(q,false,true)[0]?.length<120,who+' / public approach');
    if(q.hub)continue;
    assert.ok(Math.hypot(q.tx-q.osmX,q.tz-q.osmZ)<40,who+' / map displacement');
    const [x,z]=frame(q.tx,q.tz,q.a)(0,.485);
    assert.ok(router.lineClear(q,{x,z},.35,8),who+' / front clearance');
    if(q.compact){
      assert.ok(q.proxy&&q.width>=3&&q.depth>=2.5,who);
      assert.ok(w.blocked(...frame(q.tx,q.tz,q.a)(0,-q.depth*.5),.1),who+' / kiosk collision');
    }
    if(q.standalone)assert.equal(directory.filter(b=>b.bIndex===q.bIndex).length,1,who);
  }
});

test('every façade stays on its own exposed, non-overlapping wall span',()=>{
  const walls=new Map();
  let count=0;
  for(const q of directory){
    if(q.proxy||q.hub)continue;
    count++;
    const b=w.allBuildings[q.bIndex],who=label(q);
    assert.ok(b&&q.building===b.id,who);
    // Both restaurant models draw the business directory's door themselves.
    // The remaining hand-built exteriors reserve a bay for storefrontTile.
    if(b.special){
      const sites=new Map([['w108153355',108153355],['w162695731',162695731],
        ['shop-pingo-braga-shopping',121590171],
        ['n2328318478',184824979],['n2328326962',184824979],['n12529388703',1353955404],
        ['n2328339850',737049058],['w55604460',55604460],['n12526370217',167191940]]);
      assert.equal(sites.get(q.id),b.id,who);
      if(q.standalone)assert.equal(b.modelledDoor,q,who);
    }
    const ring=(q.part==null?b.rings:b.parts[q.part])[0];
    const i=q.edge,j=(i+ring.length-2)%ring.length;
    const ax=ring[i],az=ring[i+1],bx=ring[j],bz=ring[j+1];
    const length=Math.hypot(bx-ax,bz-az),half=q.width*.5;
    const point=frame(q.tx,q.tz,q.a);
    assert.ok(q.width>=2.2&&q.width<=length,who);
    for(const u of [-half,half]){
      assert.ok(dSegment2(...point(u,0),ax,az,bx,bz)<.002**2,who+' / wall alignment');
    }
    const samples=Math.ceil(q.width/.185);
    for(let n=0;n<=samples;n++){
      const [x,z]=point(q.width*n/samples-half,.415);
      assert.ok(!w.blocked(x,z,.21),who+' / adjacent building');
    }
    const key=[q.bIndex,q.part,q.edge].join('/');
    const center=Math.hypot(q.tx-ax,q.tz-az);
    const intervals=walls.get(key)||[];
    for(const {lo,hi,name} of intervals){
      assert.ok(center-half>hi+.17||center+half<lo-.17,who+' / '+name);
    }
    intervals.push({lo:center-half,hi:center+half,name:q.name});
    walls.set(key,intervals);
  }
  assert.ok(count>=750);
});

test('SAGA faces Lanchonete across the praceta and can be approached up the steps',()=>{
  const saga=byId.get('shop-saga'),opposite=byId.get('n2639911103');
  for(const [s,t] of [[saga,opposite],[opposite,saga]]){
    assert.equal(w.byId.get(s.building).modelledDoor,s);
    assert.ok((t.tz-s.tz)*Math.cos(s.a)-(t.tx-s.tx)*Math.sin(s.a)>10);
  }
  const at=frame(saga.tx,saga.tz,saga.a);
  let y=w.floor(saga.x,saga.z);
  const base=y;
  for(let d=2.7;d>.34;d-=.05){
    const [x,z]=at(0,d),next=w.floor(x,z);
    assert.ok(!w.blocked(x,z,.31)&&next>=y-.005&&next-y<.24);
    y=next;
  }
  assert.ok(y-base>.6);
  const passage=[{x:-5.9,z:-147.7},{x:17.1,z:-150.1},{x:33.8,z:-152.5},{x:48.7,z:-154.5}];
  assert.equal(obstruction(passage,false,.25),null);
});

test('indoor tenants share a reachable door and the two Arcada cafés stay distinct',()=>{
  for(const [hub,count] of Object.entries({nova:14,bragaparque:29,minho:5,market:9})){
    const tenants=directory.filter(q=>q.hub===hub);
    assert.ok(tenants.length>=count,hub);
    assert.equal(new Set(tenants.map(q=>[q.tx,q.tz,q.x,q.z,q.building].join('/'))).size,1,hub);
    assert.equal(new Set(tenants.map(q=>q.name)).size,tenants.length,hub);
    assert.ok(tenants.every(q=>q.width===0&&w.byId.has(q.building)),hub);
  }
  const vianna=byId.get('n1250319473'),astoria=byId.get('n1250319474');
  assert.ok(vianna.z>astoria.z&&distance(vianna,astoria)>30);
});

test('both covered Minho Center approaches remain open between their supports',()=>{
  const centre=directory.find(q=>q.hub==='minho');
  assert.equal(centre.building,41680182);
  assert.ok(w.byId.get(centre.building).special);
  const at=frame(centre.tx,centre.tz,centre.a);
  for(const [u,v] of [[0,0],[117.46,1.254]]){
    for(const side of [-1,1])assert.ok(w.blocked(...at(u+side*7.27,v+1.85),.2));
    for(const side of [-.61,0,.61])for(let d=2;d<25;d+=.22){
      const [x,z]=at(u+side,v+d);
      assert.ok(!w.blocked(x,z,.44)&&!w.water(x,z),[x,z].join(', '));
    }
    const [x,z]=at(u,v+3);
    for(const spec of CARS){
      const park=findParking(w,{x,z},spec);
      assert.ok(fits(w,spec,park.x,park.z,park.a),spec.name);
      assert.equal(obstruction(router.route(HOME_CAR,park,true),true,.28),null,spec.name);
    }
  }
});

test('food stops are reachable on foot and by car from Porta Nova',()=>{
  const regression=new Set(['n2320644181','n2808100904','n2808100905','n10254125616',
    'n6777140085','n1461824701','n1675021487','n8322874081','w170673462',
    'w670686268','w108153355','shop-pingo-braga-shopping','shop-sao-joao','shop-saga']);
  for(const q of entrances.values()){
    if(!process.env.CHECK_ALL_BUSINESSES&&!q.hub&&!q.standalone&&!regression.has(q.id))continue;
    const car=findParking(w,q,MODELS[0]);
    assert.ok(fits(w,MODELS[0],car.x,car.z,car.a),label(q)+' / parking');
    for(const [source,dest,drive] of [[HOME,q,false],[HOME_CAR,car,true]]){
      const path=router.route(source,dest,drive);
      const who=label(q)+(drive?' / car':' / foot');
      assert.ok(path.length>=2&&Number.isFinite(totalLength(path)),who);
      assert.ok(distance(source,path[0])<.001&&distance(dest,path.at(-1))<.001,who);
      assert.equal(obstruction(path,drive,.28),null,who);
    }
  }
});
