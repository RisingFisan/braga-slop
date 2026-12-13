import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {world as w,obstruction} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {HOME,HOME_CAR} from '../src/game/drive.js';
import {fits} from '../src/vehicles/placement.js';
import {MODELS} from '../src/vehicles/models.js';
import {distance,dSegment2,frame,inside} from '../src/core/math.js';
import {Router,totalLength} from '../src/world/navigation.js';

const asset=new URL('../assets/services.json.gz',import.meta.url);
const services=JSON.parse(gunzipSync(readFileSync(asset)));
const byId=new Map(services.map(q=>[q.id,q]));
const fuel=services.filter(q=>q.kind==='fuel');
const gyms=services.filter(q=>q.kind==='gym');
const stays=services.filter(q=>q.kind==='hotel');
const label=q=>q.id+' / '+q.name;
const pumpFrame=q=>frame(q.canopyX,q.canopyZ,q.canopyA);

setupLandmarks(w);
const router=new Router(w);

test('service directory keeps hotel wings, shared shops and real branches distinct',()=>{
  assert.deepEqual(w.services,services,'Repack the service directory with node tools/pack-services.mjs');
  assert.equal(services.length,byId.size);
  assert.deepEqual(new Set(services.map(q=>q.kind)),new Set(['fuel','hotel','gym']));
  assert.ok(fuel.length>=57&&gyms.length>=34);
  assert.ok(stays.filter(q=>q.type==='hotel').length>=34);
  assert.equal(stays.filter(q=>q.type==='motel').length,1);
  assert.equal(stays.filter(q=>q.name.startsWith('Hotel do ')&&q.street==='Bom Jesus do Monte').length,4);
  assert.equal(stays.filter(q=>q.brand==='Vila Galé').length,1);
  assert.equal(stays.filter(q=>q.name.startsWith('INNSiDE')).length,1);
  for(const name of ['Meliá Braga Hotel & Spa','B&B HOTEL Braga Lamaçães','Basic Braga by Axis',
    'Hotel Dona Sofia','Hotel da Estação','Holiday Inn Braga','ibis budget Braga Centro',
    'Sports Place','Holmes Place Braga','VivaGym Braga','Gym Tónico','Dynamic Gym','Kalorias Braga',
    'Fitness UP Braga Parque','Plenergy','Shell','Repsol','Galp','BP','PRIO','Intermarché']){
    assert.ok(services.some(q=>q.name===name),name);
  }
  assert.ok(byId.get('n3839570030').aliases.includes('Fitness Hut'));
  assert.ok(byId.get('w1353955404').dedicated);
  assert.equal(byId.get('w107971560').stars,'2');
  for(const q of services){
    const who=label(q);
    assert.ok(q.name&&q.street&&/^(?:[nwr]|dgeg)\d+$/.test(q.id),who);
    const shop=w.businesses.find(b=>b.id===q.id);
    assert.equal(!!q.sharedShop,!!shop,who);
    if(shop)assert.equal(q.kind,'fuel',who);
    for(const k of ['x','z','osmX','osmZ','tx','tz','a','width','building']){
      assert.ok(Number.isFinite(q[k]),who+' / '+k);
    }
    const [west,north,east,south]=w.bounds;
    assert.ok(q.x>west&&q.x<east&&q.z>north&&q.z<south,who);
    if(q.hub){
      const hub=w.businesses.find(b=>b.hub===q.hub);
      assert.ok(hub&&q.kind==='gym'&&q.width===0,who);
      for(const key of ['x','z','tx','tz','a','building'])assert.equal(q[key],hub[key],who+' / '+key);
    }else{
      assert.ok(Math.hypot(q.tx-q.osmX,q.tz-q.osmZ)<41,who+' / source displacement');
    }
    const dx=q.x-q.tx,dz=q.z-q.tz;
    const ahead=dz*Math.cos(q.a)-dx*Math.sin(q.a);
    assert.ok(ahead>1.3&&ahead<4&&Math.abs(dx*Math.cos(q.a)+dz*Math.sin(q.a))<.002,who);
    assert.ok(!w.blocked(q.x,q.z,.59)&&!w.water(q.x,q.z)&&!w.infra.openCut(q.x,q.z),who);
    // The west Órfãos service area sits on the far side of a divided highway.
    const walkingLimit=q.id==='w170673652'?135:110;
    assert.ok(router.nearestLinks(q,false,true)[0]?.length<walkingLimit,who+' / walking link');
  }
});

test('each hotel or gym has an exposed wall interval clear of food shops and adjacent buildings',()=>{
  const walls=services.filter(q=>q.bIndex!=null);
  const all=[...walls,...w.businesses];
  assert.ok(walls.length>=65);
  for(const q of walls){
    const b=w.allBuildings[q.bIndex],who=label(q);
    assert.ok(b&&b.id===q.building,who);
    const ring=(q.part==null?b.rings:b.parts[q.part])[0];
    const i=q.edge,j=(i+ring.length-2)%ring.length;
    const edge=[ring[i],ring[i+1],ring[j],ring[j+1]];
    const half=q.width*.5,at=frame(q.tx,q.tz,q.a);
    assert.ok(q.width>=2.73,who);
    for(const u of [-half,half])assert.ok(dSegment2(...at(u,0),...edge)<.002**2,who+' / wall fit');
    for(let n=0,samples=Math.ceil(q.width/.18);n<=samples;n++){
      assert.ok(!w.blocked(...at(n*q.width/samples-half,.415),.22),who+' / exposed frontage');
    }
    const [x,z]=at(0,.485);
    assert.ok(router.lineClear(q,{x,z},.34,8),who+' / access to door');
    for(const b of all){
      if(b===q||b.bIndex!==q.bIndex||b.part!==q.part||b.edge!==q.edge)continue;
      assert.ok(Math.hypot(b.tx-q.tx,b.tz-q.tz)>half+b.width/2+.24,who+' / '+b.name);
    }
  }
});

test('fuel islands fit under their roofs, face a full car bay and leave other businesses reachable',()=>{
  assert.ok(fuel.filter(q=>q.canopy).length>=41);
  assert.equal(new Set(fuel.map(q=>q.canopy).filter(Boolean)).size,fuel.filter(q=>q.canopy).length);
  for(const q of fuel){
    const who=label(q),at=pumpFrame(q);
    for(const key of ['driveX','driveZ','driveA','canopyA','canopyX','canopyZ','canopyW','canopyD']){
      assert.ok(Number.isFinite(q[key]),who+' / '+key);
    }
    assert.ok(q.canopyRing.length>=6&&q.canopyRing.length%2===0&&q.pumps.length>=1,who);
    for(const i of q.coverIndices||[]){
      assert.ok(w.allBuildings[i].special,who+' / duplicate shell '+i);
      assert.ok(!w.businesses.some(b=>b.bIndex===i),who+' / occupied building '+i);
    }
    const [tx,tz]=at(...q.pumps[0]);
    assert.ok(Math.hypot(tx-q.tx,tz-q.tz)<.002,who+' / active pump');
    const d=Math.hypot(tx-q.driveX,tz-q.driveZ);
    assert.ok(d>=2.23&&d<2.74,who+' / refuelling distance');
    assert.ok(fits(w,MODELS[0],q.driveX,q.driveZ,q.driveA),who+' / vehicle clearance');
    const car={x:q.driveX,z:q.driveZ};
    assert.ok(router.nearestLinks(car,true,true)[0]?.length<120,who+' / driving link');
    assert.ok(!w.water(car.x,car.z)&&!w.infra.openCut(car.x,car.z),who);
    for(const [u,v] of q.pumps){
      const [x,z]=at(u,v);
      assert.ok(w.blocked(x,z,.24),who+' / solid pump');
      for(const du of [-.54,.54])for(const dv of [-.84,.84]){
        assert.ok(inside(...at(u+du,v+dv),[q.canopyRing]),who+' / pump outside canopy');
      }
      for(const b of w.businesses){
        assert.ok(Math.hypot(x-b.x,z-b.z)>2.73,who+' / shop '+b.name);
      }
      for(const seg of w.segments.query(x,z,24)){
        const r=seg.road;
        if(r.underground||r.flags&2)continue;
        const inset=r.kind===4||r.kind===5?Math.min(r.width*.497,1.169):r.width*.5+.197;
        for(const shift of [-.578,0,.578]){
          const d2=dSegment2(...at(u,v+shift),seg.ax,seg.az,seg.bx,seg.bz);
          assert.ok(d2>(inset+.709)**2,who+' / clearance on '+r.name);
        }
      }
    }
  }
});

test('every service has a walkable route and every fuel stop has a driveable route from Porta Nova',()=>{
  for(const q of services){
    const routes=[[HOME,q,false]];
    if(q.kind==='fuel')routes.push([HOME_CAR,{x:q.driveX,z:q.driveZ},true]);
    for(const [source,dest,drive] of routes){
      const path=router.route(source,dest,drive),who=label(q)+(drive?' / car':' / foot');
      assert.ok(path.length>=2&&Number.isFinite(totalLength(path)),who);
      assert.ok(distance(source,path[0])<.001&&distance(dest,path.at(-1))<.001,who);
      assert.equal(obstruction(path,drive,.28),null,who);
    }
  }
});
