import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {world as w,router,simulatedCar} from './world.mjs';
import {distance,mix,heading,clamp,angDif} from '../src/core/math.js';
import {ceilingHeight} from '../src/world/infrastructure/tunnelfit.js';
import {ASPHALT,CHANNEL} from '../src/world/paving.js';
import {S} from '../src/render/surfaces.js';
import {moveCar} from '../src/game/drive.js';
import * as T from 'three';
import {crossingTile} from '../src/scenery/crossings.js';
import {MODELS} from '../src/vehicles/models.js';

const byOsm=id=>w.infra.byOsm.get(id);
test('João Paulo II flyover casts no building footprint or walls on the roundabout',()=>{
  const x=1532.8,z=-292.45;
  const phantom=b=>!b.id&&Math.hypot(b.x-x,b.z-z)<.35;
  assert.ok(byOsm(220809989));
  assert.ok(!w.allBuildings.some(b=>phantom(b)&&(!b.special||b.height||b.roof)));
  for(const index of [w.buildings,w.colliders,w.tops])
    assert.ok(!index.query(x,z,25).some(phantom));
});

test('Robert Smith climbs to a shared street and pavement grade above the lower avenue',()=>{
  assert.ok(w.height(1755,945)-w.height(1691,951)>2);
  // From the southwest loop the grass climbs to the street without a wall.
  for(const x of [1742,1746,1750]){
    const foot=w.height(x,988);
    assert.ok(w.height(x,950)-foot>3);
    let last=foot;
    for(let z=987;z>=950;z--){
      const h=w.height(x,z);
      assert.ok(h>=last-.03&&h-last<.4,`bank at ${x}, ${z}`);
      last=h;
    }
  }
  const spans=[147268406,147268407,1463242653,1467468538].map(byOsm);
  const heights=spans.flatMap(r=>r.points.map(p=>p.h));
  assert.ok(Math.max(...heights)-Math.min(...heights)<.3);
  for(const path of spans){
    for(const p of [path.points[0],path.points.at(-1)])
      assert.ok(Math.abs(p.h-w.height(p.x,p.z)-(path.walk?.11:0))<.08,`${path.osm} at ${p.x}`);
    for(const p of path.points.filter(p=>Math.abs(p.x-1784)<12))
      assert.ok(p.delta>5.9);
  }
});

test('each road and walking crossing has a continuous, traversable centre line',()=>{
  let count=0;
  for(const path of w.infra.routes){
    if(path.rail)continue;
    if(path.underDeck){
      // These covered ways use the ground pavement and keep the original
      // passage IDs. They have no second deck or excavation of their own.
      assert.ok(path.roads.every(r=>r.underDeck&&!r.underground));
      assert.equal(path.segments.length,0);
      count++;
      continue;
    }
    const start=path.points[0];
    let actor={x:start.x,z:start.z,level:path.startLinks.length?path.id:null};
    let y=w.floor(actor.x,actor.z,actor.level);
    for(let s of path.segments){
      const samples=Math.ceil(s.len/.42);
      for(let j=0;j<=samples;j++){
        const f=j/samples,x=mix(s.a.x,s.b.x,f),z=mix(s.a.z,s.b.z,f);
        const q=w.infra.move(actor,x,z,path.walk?.31:.88,path.walk?undefined:s.dir);
        actor={x:q.x,z:q.z,level:q.level};
        const height=w.floor(q.x,q.z,q.level),target=mix(s.a.h,s.b.h,f);
        if(q.wall||Math.abs(height-y)>.54||Math.abs(height-target)>.44){
          assert.fail(path.name+' OSM '+path.osm+' near '+x+', '+z+' expected '+target+', got '+height+' after '+y);
        }
        if(Math.abs(q.delta)<1.07)assert.equal(w.blocked(q.x,q.z,path.walk?.31:1.034),false,
          'Building blocks the approach to '+path.osm+' near '+q.x+', '+q.z);
        y=height;
      }
    }
    count++;
  }
  assert.ok(count>=470);
});

test('surface links clear the motorway bores and the lower turning ramps actually join',()=>{
  const spec=MODELS[3];
  for(const id of [8302,3132,3129,4760,9504]){
    const r=w.roads[id];
    for(let i=2;i<r.p.length;i+=2){
      const x=r.p[i-2],z=r.p[i-1],X=r.p[i],Z=r.p[i+1];
      const n=Math.ceil(Math.hypot(X-x,Z-z)/.3),dir=heading(X-x,Z-z);
      for(let j=0;j<=n;j++){
        const a=mix(x,X,j/n),b=mix(z,Z,j/n);
        const q=w.infra.move({x:a,z:b,spec,level:null},a,b,spec.w*.49,dir);
        assert.ok(!q.wall,'surface link '+id+' at '+a+', '+b);
      }
    }
  }
  for(const osm of [582860781,470173907]){
    const main=byOsm(osm);
    const branch=[...main.links].map(i=>w.infra.routes[i]).find(r=>r.fork);
    assert.ok(branch);
    const start=branch.points[0];
    let actor={x:start.x,z:start.z,spec,level:main.id},previous=start.h;
    for(const s of branch.segments){
      const n=Math.ceil(s.len/.2);
      for(let j=0;j<=n;j++){
        const x=mix(s.a.x,s.b.x,j/n),z=mix(s.a.z,s.b.z,j/n);
        const q=w.infra.move(actor,x,z,spec.w*.49,s.dir);
        assert.ok(!q.wall&&Math.abs(q.y-previous)<.38);
        assert.ok(Math.abs(q.y-mix(s.a.h,s.b.h,j/n))<.38);
        previous=q.y;actor={x,z,spec,level:q.level};
      }
    }
    assert.equal(actor.level,branch.id);
    assert.ok(Math.abs(previous-w.height(actor.x,actor.z))<.1);
  }
});

// Steer with real accelerator, steering and collision logic. No repositioning
// after spawn. Continue onto the main carriageway at each feeder junction.
function testDrive(osm,model,reverse=false){
  const road=byOsm(osm),main=byOsm(153640791);
  const pts=road.points.slice();
  if(road.branch){
    const join=pts.at(-1),node=main.points.findIndex(q=>distance(join,q)<.1);
    assert.ok(node>0);
    pts.push(...main.points.slice(node+1));
  }
  if(reverse)pts.reverse();
  const start=pts[0],end=pts.at(-1);
  const car=simulatedCar(MODELS[model]);
  car.set(start.x,start.z,start.angle+(reverse?Math.PI:0));
  car.level=null;car.y=w.floor(car.x,car.z,null);
  let index=0,levels=new Set(),last=car.y;
  for(let f=0;f<60*200&&distance(car,end)>1.65;f++){
    while(index+1<pts.length&&distance(pts[index+1],car)<distance(pts[index],car))index++;
    let next=index;
    while(next+1<pts.length&&distance(car,pts[next])<3+car.speed*.28)next++;
    const p=pts[next];
    const angle=angDif(car.a,heading(p.x-car.x,p.z-car.z));
    const turn=clamp(angle*4.08,-1,1);
    const target=11.6/(1+Math.abs(angle)*1.78);
    moveCar(w,car,{forward:car.speed<target?1:0,back:car.speed>target+1?1:0,turn,brake:0},[],1/60,{});
    if(Number.isInteger(car.level))levels.add(car.level);
    assert.ok(Math.abs(car.y-last)<.35,'vertical discontinuity at '+car.x+', '+car.z);
    last=car.y;
  }
  assert.ok(distance(car,end)<1.76,'Stopped at '+car.x+', '+car.z+' at vertex '+index+' of '+pts.length);
  assert.ok(levels.has(road.id),'crossed via the mapped road');
  if(road.branch)assert.ok(levels.has(main.id),'merged onto the main line');
  assert.ok(Math.abs(car.y-w.floor(car.x,car.z,null))<.32,'rejoined the surface');
}

for(let [id,name] of [
  [153640791,'Via da Liberdade'],
  [170673608,'Praça Conde de Agrolongo feeder'],
  [132951671,'Avenida Central feeder'],
  [8387467,'Circular Norte northbound'],
  [8387472,'Circular Norte southbound'],
  [404553653,'Nova Arcada access'],
  [20320014,'Júlio Fragata southbound'],
  [170673581,'Júlio Fragata northbound'],
  [220809989,'João Paulo II'],
  [235607452,'Caires towards Avenida Conde Dom Henrique'],
  [570488988,'Caires towards the station'],
  [220804197,'Liberdade underpass towards Imaculada Conceição'],
  [132951672,'Liberdade underpass towards João XXI'],
  [132953488,'João XXI single-lane bore'],
  [220804784,'João XXI two-lane bore'],
  [122249969,'Frei Bartolomeu dos Mártires northbound'],
  [372275034,'Frei Bartolomeu dos Mártires southbound'],
  [467549548,'Padre Júlio Fragata beside the lower walkway'],
  [95453435,'Santos da Cunha underpass to Rua Cidade do Porto'],
  [371203787,'Rua Cidade do Porto flyover to Maximinos'],
  [144904078,'Hospital de Braga exit viaduct'],
  [144904083,'Hospital de Braga emergency ramp'],
  [183928085,'Palmeira circuit access']
]){
  test('drive the full length of '+name,()=>{
    testDrive(id,0);
    testDrive(id,3);
  });
}

test('João Paulo II retaining walls stop before both surface footways',()=>{
  const deck=byOsm(220809989);
  const ends=deck.segments.filter(s=>s.abutment);
  assert.equal(ends.length,2);
  for(const s of ends){
    assert.ok(w.blocked(s.x,s.z,.3));
    const p=s.abutment,sign=p===s.b?1:-1;
    assert.ok(!w.blocked(p.x+sign*s.dx,p.z+sign*s.dz,.3));
  }
  for(const s of deck.segments)if(s.a.s>78&&s.b.s<154)
    assert.ok(!s.retained);
});

test('João Paulo II descends continuously across the island in both driving lanes',()=>{
  const span=byOsm(220809989).points.filter(q=>q.s>=90&&q.s<=150);
  assert.ok(span.length>=15);
  for(let i=1;i<span.length;i++){
    const a=span[i-1],b=span[i],grade=(b.h-a.h)/(b.s-a.s);
    assert.ok(grade<=0&&grade>-.04,'unexpected deck grade at '+b.s);
  }
  testDrive(220809989,0,true);
  testDrive(220809989,3,true);
});

test('the Caires underpass remains covered beneath the roundabout',()=>{
  for(const id of [235607452,570488988]){
    const tunnel=byOsm(id);
    assert.equal(tunnel.skywell,undefined);
    assert.ok(tunnel.sharedBore,'Caires lanes share one bore');
    assert.ok(tunnel.segments.some(s=>s.bore));
    for(const s of tunnel.segments){
      if(s.a.s>=tunnel.portalA-.001&&s.b.s<=tunnel.portalB+.001)
        assert.ok(s.bore,'unroofed Caires segment '+id+' at '+s.a.s);
    }
  }
  const a=byOsm(235607452),b=byOsm(570488988);
  for(const [i,q] of b.points.entries()){
    const p=a.points.at(-1-i);
    const aEdge={x:p.x-p.rx*p.half,z:p.z-p.rz*p.half};
    const bEdge={x:q.x-q.rx*q.half,z:q.z-q.rz*q.half};
    assert.ok(distance(aEdge,bEdge)<.001,'Caires lane edges meet through both ramps');
    assert.ok(Math.abs(p.h-q.h)<.001,'no step between opposing lanes');
  }
  for(const s of [110,116,184]){
    const p=a.points.reduce((best,p)=>Math.abs(p.s-s)<Math.abs(best.s-s)?p:best,a.points[0]);
    const q=b.points.reduce((best,q)=>distance(q,p)<distance(best,p)?q:best,b.points[0]);
    const x=(p.x-p.rx*p.half+q.x-q.rx*q.half)*.5;
    const z=(p.z-p.rz*p.half+q.z-q.rz*q.half)*.5;
    assert.ok(w.infra.openCut(x,z),'Caires ramp has a terrain sliver at s='+s);
  }
  for(const [x,z] of [[-700,590],[-679,637]])
    assert.equal(w.paving.typeAt(x,z),ASPHALT,'the shared three-lane mouth is paved through its splitter');
});

test('the Caires bus stop approach is paved and clear of tunnel railings',()=>{
  for(let z=469.3;z<508;z+=.25)for(let x=-726.4;x<-718.2;x+=.1)
    assert.ok([ASPHALT,CHANNEL].includes(w.paving.typeAt(x,z)),`gap or kerb at ${x}, ${z}`);
  const group=new T.Group();
  for(const tz of [4,5])crossingTile(w,{main:new T.MeshStandardMaterial()},group,-8,tz,0);
  for(const mesh of group.children){
    const pos=mesh.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      if(x>-727&&x<-718&&z>469&&z<507)
        assert.ok(pos.getY(i)<w.height(x,z)+.15,'raised barrier on flat road');
    }
  }
});

test('street paving does not hang above any road tunnel ramp',()=>{
  for(const t of w.infra.routes){
    if(!t.tunnel||t.walk||t.rail||t.underDeck)continue;
    for(const s of t.segments){
      if(!s.open)continue;
      for(const f of [.05,.33,.66,.95])for(const u of [-.97,-.8,-.4,0,.4,.8,.97]){
        const {a,b}=s;
        const x=mix(a.x+a.rx*a.half*u,b.x+b.rx*b.half*u,f);
        const z=mix(a.z+a.rz*a.half*u,b.z+b.rz*b.half*u,f);
        assert.equal(w.paving.typeAt(x,z),-1,`surface paving above ${t.osm} at ${x}, ${z}`);
      }
    }
  }
});

test('cars can cross the Caires centre line in both directions but not the outer walls',()=>{
  for(const id of [235607452,570488988]){
    const road=byOsm(id),peer=w.infra.routes[road.sharedBorePeer];
    for(const s of road.segments.filter(s=>s.a.delta<-.4)){
      const a=s.a,b=peer.points.reduce((best,p)=>distance(a,p)<distance(a,best)?p:best);
      let car={x:a.x,z:a.z,level:road.id};
      for(let i=1;i<=30;i++){
        car=w.infra.move(car,a.x+(b.x-a.x)*i/30,a.z+(b.z-a.z)*i/30,.9,s.dir);
        assert.ok(!car.wall&&car.level!=null,`blocked at ${id} station ${a.s}`);
      }
      assert.equal(car.level,peer.id);
      const outer=w.infra.move({level:road.id},a.x+a.rx*a.half,a.z+a.rz*a.half,.9,s.dir);
      assert.ok(outer.wall);
    }
  }
});

test('the Caires shared-bore geometry builds in the roundabout tile',()=>{
  const group=new T.Group();
  crossingTile(w,{main:new T.MeshStandardMaterial()},group,-8,6,0);
  const mesh=group.children.find(m=>m.name==='Crossings · -8 6');
  assert.ok(mesh?.geometry.attributes.position.count>1000);
  const tunnel=byOsm(235607452),peer=byOsm(570488988);
  const p=tunnel.points.reduce((a,b)=>Math.abs(b.s-154.3)<Math.abs(a.s-154.3)?b:a);
  const q=peer.points.reduce((a,b)=>distance(b,p)<distance(a,p)?b:a);
  const seam={x:(p.x-p.rx*p.half+q.x-q.rx*q.half)*.5,
    z:(p.z-p.rz*p.half+q.z-q.rz*q.half)*.5};
  const pos=mesh.geometry.attributes.position,index=mesh.geometry.index;
  for(let k=0;k<pos.count;k++){
    const nearSeam=Math.hypot(pos.getX(k)-seam.x,pos.getZ(k)-seam.z)<1.05;
    const lampHeight=Math.abs(pos.getY(k)-(p.h+ceilingHeight(tunnel)-.233))<.3;
    if(mesh.geometry.attributes.surface.getX(k)===S.lamp&&nearSeam&&lampHeight)
      assert.fail('Caires shared bore has duplicate inner ceiling lights');
  }
  for(let i=0;i<index.count;i+=3){
    const v=[0,1,2].map(j=>index.getX(i+j));
    const y=v.map(k=>pos.getY(k)),cx=v.reduce((n,k)=>n+pos.getX(k),0)/3,cz=v.reduce((n,k)=>n+pos.getZ(k),0)/3;
    if(Math.max(...y)-Math.min(...y)>3.5&&Math.hypot(cx-seam.x,cz-seam.z)<2.7)
      assert.fail('Caires shared bore has an internal divider wall');
  }
});


test('climb out of Rua Cidade do Porto onto Avenida Imaculada Conceição',()=>{
  const tunnel=byOsm(95453435);
  assert.ok(tunnel.start<=-82&&tunnel.end-tunnel.length>=71);
  for(const car of [0,3])testDrive(95453435,car,true);
});

test('passing beneath a viaduct keeps the car and chase camera below its slab',()=>{
  for(const [osm,x,z,a] of [
    [20320014,1453.49,-1134.54,-1.92],
    [151254453,934.61,25.42,-2.05],
    [170673222,115,-868.41,.99],
    [95460366,-444.17,-406.2,-.39]
  ]){
    const deck=byOsm(osm);
    const top=w.infra.pick(x,z,deck.id);
    assert.ok(top.delta>5.5);
    const base=w.floor(x,z,null);
    assert.ok(w.infra.ceiling(x,z,null,base)>base+4.4);
    assert.ok(w.infra.ceiling(x,z,null,base)<top.y);
    const car=simulatedCar(MODELS[3]);
    car.set(x-Math.sin(a)*8,z+Math.cos(a)*8,a);
    car.level=null;
    for(let i=0;i<230;i++){
      moveCar(w,car,{forward:car.speed<7?1:0,back:0,turn:0,brake:0},[],1/60,{});
      assert.notEqual(car.level,deck.id);
      assert.ok(Math.abs(car.y-w.height(car.x,car.z))<.42,'stay on lower level');
    }
    assert.ok(car.mileage>16);
  }
});

test('route, camera and recovery use the correct side of the tunnel ceiling',()=>{
  const tunnel=byOsm(153640791),p=tunnel.points[80];
  const here={x:p.x,z:p.z,level:tunnel.id};
  const ground=w.floor(p.x,p.z,null);
  assert.ok(ground-w.floor(p.x,p.z,tunnel.id)>5);
  assert.equal(w.infra.spawn(p.x,p.z,null),null);
  assert.equal(w.infra.spawn(p.x,p.z,tunnel.id),tunnel.id);
  const ahead=router.route(here,tunnel.points.at(-1),true);
  assert.ok(ahead.length>7);
  assert.ok(ahead.slice(1,7).every(t=>t.level===tunnel.id));
  const free=w.infra.camera(here,p.x+p.rx*8,p.z+p.rz*8,1.3);
  assert.ok(free>.16&&free<.52,'stop before the wall');
  assert.equal(w.infra.camera(here,p.x+Math.sin(p.angle)*9,p.z-Math.cos(p.angle)*9,1.3),1);
});


test('camera height clears portal signs, tunnel lights and fans well before each roof',()=>{
  let bores=0,portals=0;
  for(const t of w.infra.routes){
    if(!t.tunnel||t.rail||t.underDeck)continue;
    let last;
    const min=t.walk?1.99:3.47;
    for(const s of t.segments){
      const samples=Math.ceil(s.len/.12);
      for(let j=0;j<=samples;j++){
        const f=j/samples,y=mix(s.a.h,s.b.h,f);
        const limit=w.infra.tunnelLimit({route:t,s,t:f,y})-y;
        if(s.bore){
          assert.ok(Math.abs(limit-min)<.00001,t.id+' should clear the ceiling fixtures');
          bores++;
        }
        if(last!==undefined)assert.ok(Math.abs(Math.min(7,last)-Math.min(7,limit))<.094,'camera snap on '+t.id);
        last=limit;
      }
      if(s.entry||s.exit)portals++;
    }
  }
  assert.ok(bores>25000&&portals>100);
  const t=byOsm(95453435);
  for(const s of t.segments.filter(q=>q.bore)){
    for(const sign of [-1,1]){
      const x=s.x+sign*s.rx*1.6,z=s.z+sign*s.rz*1.6;
      const q=w.infra.pick(x,z,t.id);
      assert.ok(q.s.bore);
      assert.ok(w.infra.tunnelLimit(q)-q.y<3.48);
    }
  }
});


const edge=(p,side)=>({x:p.x+p.rx*p.half*side,z:p.z+p.rz*p.half*side});
const footprint=s=>[edge(s.a,-1),edge(s.a,1),edge(s.b,1),edge(s.b,-1)];

// The floor quads are clockwise in map coordinates. A separating edge
// of either one must leave room for both inner kerbs and their railings.
function clears(a,b){
  return a.some((p,i)=>{
    const end=a[(i+1)%4],x=end.x-p.x,z=end.z-p.z;
    return b.every(q=>x*(q.z-p.z)-z*(q.x-p.x)>.2*Math.hypot(x,z));
  });
}
test('independent tunnel lanes have distinct walls, even at their curved approaches',()=>{
  let checked=0;
  for(const t of w.infra.routes){
    if(!t.tunnel||t.rail)continue;
    for(const s of t.segments){
      for(const sign of [-1,1]){
        const a=edge(s.a,sign),b=edge(s.b,sign);
        assert.ok((b.x-a.x)*s.dx+(b.z-a.z)*s.dz>0,'fold in way '+t.osm);
      }
      const a=footprint(s);
      for(const f of w.infra.at(s.x,s.z)){
        const other=f.route;
        if(!other.tunnel||other.rail||other.id<=t.id||t.links.has(other.id))continue;
        if(t.sharedBore&&other.sharedBore)continue;
        // Two separate bores can pass at different depths (the Clermont
        // Ferrand underpass runs beneath the open Areal cut). Only routes
        // whose linings share the same vertical band can collide.
        const floorA=Math.min(s.a.h,s.b.h)-.17,roofA=Math.max(s.a.h,s.b.h)+ceilingHeight(t);
        const floorB=Math.min(f.a.h,f.b.h)-.17,roofB=Math.max(f.a.h,f.b.h)+ceilingHeight(other);
        if(floorA>roofB+.02||floorB>roofA+.02)continue;
        const b=footprint(f);
        assert.ok(clears(a,b)||clears(b,a),'wall conflict '+t.osm+' and '+other.osm);
        checked++;
      }
    }
  }
  assert.ok(checked>500);
});

test('roofs and portal lintels fit below the entire width of the crossing street',()=>{
  let count=0;
  for(const t of w.infra.routes)for(const s of t.segments){
    if(!s.bore)continue;
    for(const d of [-1,-.5,0,.5,1]){
      const a=edge(s.a,d),b=edge(s.b,d);
      for(let f=0;f<=1;f+=.25){
        const y=w.floor(mix(a.x,b.x,f),mix(a.z,b.z,f),null);
        assert.ok(y>mix(s.a.h,s.b.h,f)+ceilingHeight(t)+.03,'ceiling of '+t.osm);
      }
    }
    for(const p of [s.entry&&s.a,s.exit&&s.b]){
      if(!p)continue;
      count++;
      assert.ok(p.roof>p.h+ceilingHeight(t));
      const c=Math.cos(p.angle),d=Math.sin(p.angle);
      for(let j=-12;j<=12;j++)for(const v of [-.42,0,.42]){
        const u=(p.half+.31)*j/12;
        const y=w.floor(p.x+c*u-d*v,p.z+d*u+c*v,null);
        assert.ok(y-p.roof>.03,'portal of '+t.osm+' at '+p.s);
      }
    }
  }
  assert.ok(count>=180);
});

test('the pedestrian ramp, stairs and Areal pavements meet at their shared underground levels',()=>{
  for(const [x,y,reverse] of [[1455072153,1455072154,true],[1479336058,1491368291,false]]){
    const from=byOsm(x),to=byOsm(y),a=from.points.at(-1),b=to.points.at(reverse?-1:0);
    assert.ok(from.links.has(to.id)&&to.links.has(from.id));
    assert.ok(a.delta< -2.5&&Math.abs(a.h-b.h)<.001);
    for(const k of [-1,1])assert.ok(distance(edge(a,k),edge(b,reverse?-k:k))<.001);
    let p={x:a.x,z:a.z,level:from.id};
    const next=to.points.at(reverse?-2:1);
    for(let i=1;i<=16;i++){
      p=w.infra.move(p,mix(a.x,next.x,i/16),mix(a.z,next.z,i/16),.31);
      assert.ok(!p.wall&&p.delta< -2.45);
    }
    assert.equal(p.level,to.id);
  }
});

test('landmark foundations and the backdrop stay clear of outlying bores without flattening nearby scenery',()=>{
  const s=byOsm(467549548).segments.find(s=>s.bore);
  const pts=[s.x,s.h-3,s.z,s.x,s.h+10,s.z,s.x,s.h-3,s.z-27];
  w.infra.clipBases(pts);
  assert.ok(pts[1]>s.h+ceilingHeight(s.route));
  assert.equal(pts[4],s.h+10);
  assert.equal(pts[7],s.h-3);
  const heights=new Map();
  w.infra.lowerBackdrop({getY:i=>heights.get(i)??Infinity,setY:(i,h)=>heights.set(i,h)},768,24);
  for(const t of w.infra.routes)for(const {x,z,h,bore} of t.segments){
    if(!bore)continue;
    for(const a of [Math.floor(x/24),Math.ceil(x/24)])for(const b of [Math.floor(z/24),Math.ceil(z/24)])
      assert.ok(heights.get((b+384)*769+a+384)<h);
  }
});

test('ground-level tunnel-overpass bridge ways remain on ground paving without deck segments',()=>{
  for(const osm of [239609145,1306116538,1306116539,23412430,109267121,1491368167,1491368168]){
    const route=byOsm(osm);
    assert.ok(route&&route.underDeck,'expected underDeck on OSM '+osm);
    assert.equal(route.segments.length,0,'expected no bridge deck segments on OSM '+osm);
  }
});

test('portal headwall fascias at Mercure and João Paulo II seal cleanly up to terrain height',()=>{
  const mats={main:new T.MeshStandardMaterial()};
  let checked=0;
  for(const [tx,tz] of [[3,4],[4,4],[23,-8]]){
    const grp=new T.Group();
    crossingTile(w,mats,grp,tx,tz,0);
    const pos=grp.children[0]?.geometry?.attributes?.position;
    assert.ok(pos&&pos.count>100);
    for(const s of w.infra.parts(tx,tz)||[]){
      if(!s.route.tunnel||s.route.underDeck)continue;
      for(const p of [s.entry&&s.a,s.exit&&s.b]){
        if(!p||Math.floor(p.x/96)!==tx||Math.floor(p.z/96)!==tz)continue;
        checked++;
        const c=Math.cos(p.angle),d=Math.sin(p.angle);
        for(let i=0;i<=6;i++){
          const u=mix(-p.half,p.half,i/6),wx=p.x+c*u,wz=p.z+d*u;
          let maxY=-Infinity;
          for(let k=0;k<pos.count;k++){
            if(Math.hypot(pos.getX(k)-wx,pos.getZ(k)-wz)<.85)maxY=Math.max(maxY,pos.getY(k));
          }
          assert.ok(maxY>=w.height(wx,wz)-.025,'headwall sky gap at OSM '+s.route.osm+' '+wx.toFixed(1)+','+wz.toFixed(1));
        }
      }
    }
  }
  assert.ok(checked>=6,'expected >=6 checked portals, got '+checked);
});

test('Hospital de Braga perimeter roads stay level and north viaducts meet the roof deck cleanly',()=>{
  for(const id of [2060,2061,6996,1792,20481,9125,4069,3960]){
    const p=w.roads[id].p;
    for(let i=2;i<p.length;i+=2){
      const x0=p[i-2],z0=p[i-1],x1=p[i],z1=p[i+1],len=Math.hypot(x1-x0,z1-z0);
      const n=Math.max(1,Math.ceil(len/2));
      for(let k=0;k<n;k++){
        const h0=w.height(mix(x0,x1,k/n),mix(z0,z1,k/n));
        const h1=w.height(mix(x0,x1,(k+1)/n),mix(z0,z1,(k+1)/n));
        assert.ok(Math.abs(h1-h0)/(len/n)<.25,'steep hospital road '+id);
      }
    }
  }
  assert.ok(w.height(2054.6,-2084.8)<65,'west garage entrance stays at ground level');
  assert.equal(w.floor(2092.6,-2057.1,null),w.hospitalDeck);
  assert.equal(w.paving.typeAt(2092.6,-2057.1),-1);
  const ramp=byOsm(144904083),exit=byOsm(144904078);
  assert.ok(Math.abs(ramp.points.at(-1).h-w.hospitalDeck)<.15);
  assert.ok(Math.abs(exit.points[0].h-w.hospitalDeck)<.15);
  assert.ok(Math.max(...exit.points.map(q=>q.h))<85,'no vertical hump on exit viaduct');
  for(const q of [ramp,exit]){
    const lo=q===exit?2:2,hi=q===exit?15:q.length-2;
    const span=q.points.filter(p=>p.s>lo&&p.s<hi);
    assert.ok(span.length&&span.every(p=>p.h-w.height(p.x,p.z)>5.4),'viaduct clearance on '+q.osm);
  }
});

test('an open-cut lip eases the walker sideways instead of teleporting',()=>{
  // This point on the Avenida Padre Júlio Fragata ramp used to snap 4.3 m to
  // the lane edge in one step when a pedestrian approached the cut.
  const p={x:957,z:-1337.2,level:null};
  const q=w.infra.move(p,957,-1337.25,.308);
  assert.ok(q.wall);
  assert.ok(Math.hypot(q.x-957,q.z+1337.25)<.3,'the lip moved the walker '+q.x+', '+q.z);
});
