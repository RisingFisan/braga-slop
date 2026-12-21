import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {world as w,places,place} from './world.mjs';
import {heading,angDif,clamp,distance} from '../src/core/math.js';
import {HELICOPTER as spec} from '../src/vehicles/models.js';
import {AIRFIELD,HELIPAD,FLIGHT_CEILING,canExitFlight,flightCamera,flightFloor,flightSurface,findLanding,moveHelicopter,setFlight} from '../src/vehicles/flight.js';
import {PRADO,deckY} from '../src/world/sites/prado.js';

const at=(p=AIRFIELD,y)=>setFlight({spec,occupied:true},w,p.x,p.z,p.a,y);
function fly(c,seconds,input={},fps=60){
  for(let i=0;i<Math.round(fps*seconds);i++)moveHelicopter(w,c,input,[],1/fps);
  return c;
}

test('airfield has a clear stand, spin-up, collective, steady hover and vertical landing',()=>{
  const spot=findLanding(w,place('air'));
  assert.ok(distance(spot,place('air'))<5.35);
  const c=at(spot);
  const ground=c.y;
  assert.ok(canExitFlight(c));
  fly(c,1,{forward:1});
  assert.equal(c.rpm,1);
  assert.equal(c.y,ground);
  assert.equal(c.mileage,0);
  fly(c,2.4,{sprint:1});
  assert.ok(c.airborne&&c.agl>26);
  assert.ok(!canExitFlight(c));
  fly(c,1.3);
  const level=c.y;
  fly(c,2);
  assert.equal(c.y,level);
  assert.equal(c.vertical,0);
  fly(c,8,{brake:1});
  assert.ok(canExitFlight(c));
  assert.equal(c.y,ground);
  assert.equal(c.agl,0);
});

test('hover yaw, translation, bank, strafe and in-flight restore preserve the airframe position',()=>{
  const c=at(AIRFIELD,142);
  fly(c,1,{turn:1});
  assert.ok(angDif(AIRFIELD.a,c.a)>1.35);
  assert.equal(c.mileage,0);
  fly(c,.9);
  const a=c.a,x=c.x,z=c.z;
  fly(c,1.26,{strafe:1});
  assert.ok((c.x-x)*Math.cos(a)+(c.z-z)*Math.sin(a)>7);
  assert.ok(c.bank<-.084);
  fly(c,2);
  fly(c,4.2,{forward:1,turn:-.5});
  assert.ok(c.speed>40&&c.pitch<-.1&&c.bank>0);
  const resumed=at(c,c.y);
  assert.equal(resumed.x,c.x);
  assert.equal(resumed.z,c.z);
  assert.equal(resumed.y,c.y);
  assert.equal(resumed.a,c.a);
  assert.equal(resumed.level,null);
  assert.ok(resumed.airborne&&!canExitFlight(resumed));
  fly(resumed,3);
  assert.equal(resumed.mileage,0);
  assert.equal(resumed.y,c.y);
});

test('a controlled 4.17 km flight reaches the real hospital pad at different frame rates',()=>{
  const deck=w.hospitalDeck??(w.height(HELIPAD.x,HELIPAD.z)+16.25);
  for(const fps of [15,60,144]){
    const c=at();
    for(let i=0;i<fps*114;i++){
      const dx=HELIPAD.x-c.x,dz=HELIPAD.z-c.z,range=Math.hypot(dx,dz);
      const forward=dx*Math.sin(c.a)-dz*Math.cos(c.a);
      const side=dx*Math.cos(c.a)+dz*Math.sin(c.a);
      const turn=range>44?clamp(angDif(c.a,heading(dx,dz))*1.89,-1,1):0;
      const before=c.y;
      // Only the same four axes as the keyboard and touch controls.
      moveHelicopter(w,c,{
        sprint:c.y<154&&range>210,turn,brake:range<210,
        forward:range<8?0:clamp(forward/55,-1,1),
        strafe:range<8||range>114?0:clamp(side/14,-1,1)
      },[],1/fps,{bump:()=>assert.fail('Unexpected collision')});
      assert.ok(Math.abs(c.y-before)<19/fps+.04);
      if(!c.airborne&&c.pad)break;
    }
    assert.ok(c.pad&&canExitFlight(c));
    assert.ok(distance(c,HELIPAD)<.8);
    assert.ok(Math.abs(c.y-(deck+.285))<.001);
    assert.ok(c.mileage>4100&&c.mileage<4300);
    assert.ok(!w.blocked(c.x,c.z,.48));
    const parked=at(c,c.y);
    assert.ok(parked.pad&&canExitFlight(parked));
    fly(parked,2.7,{sprint:1});
    assert.ok(parked.airborne&&parked.y>deck+23);
  }
});

test('airborne descent stops above open water, bridges, tunnel ramps and the Sameiro dome',()=>{
  const q={x:-3292,z:-4940,a:.91},surface=w.hydro.surface(q.x,q.z,Infinity);
  assert.ok(Number.isFinite(surface));
  const c=at(q,surface+48);
  fly(c,9,{brake:1});
  assert.ok(c.airborne&&!canExitFlight(c)&&c.overWater);
  assert.ok(c.y>=surface+2.6);
  assert.ok(flightSurface(w,PRADO.x,PRADO.z,PRADO.a).limit>deckY(w,0)+1.4);
  const bridge=w.infra.routes.find(r=>r.name==='Avenida Padre Júlio Fragata'&&!r.tunnel);
  const s=bridge.points[Math.floor(bridge.points.length*.5)];
  const raised=flightSurface(w,s.x,s.z,s.angle);
  assert.ok(!raised.landable&&raised.limit>s.h+1);
  const portal=w.infra.routes[0].points.find(p=>p.s<0&&p.delta<-2&&w.infra.openCut(p.x,p.z));
  assert.ok(!flightSurface(w,portal.x,portal.z,portal.angle).landable);
  const dome=place('sameiro');
  const top=flightSurface(w,dome.tx,dome.tz);
  assert.ok(top.limit>420&&top.limit<FLIGHT_CEILING);
  const high=at({x:dome.tx,z:dome.tz,a:0},525);
  fly(high,11,{brake:1});
  assert.ok(high.y>=top.limit-.1&&!canExitFlight(high));
  fly(high,22,{sprint:1});
  assert.equal(high.y,FLIGHT_CEILING);
});

test('parking at each destination clears buildings and stays on dry ground',()=>{
  for(const p of places){
    const spot=findLanding(w,p),c=at(spot);
    assert.ok(distance(p,spot)<170,p.id);
    assert.ok(!w.blocked(spot.x,spot.z,1.39)&&!w.hydro.at(spot.x,spot.z),p.id);
    assert.ok(canExitFlight(c),p.id);
    assert.ok(distance(spot,c)<.01,p.id);
  }
  const obstruction={...AIRFIELD,y:w.floor(AIRFIELD.x,AIRFIELD.z),spec:{len:4,roof:1.55}};
  const next=findLanding(w,AIRFIELD,[obstruction]);
  assert.ok(distance(next,obstruction)>4.92);
});

test('streamed arches and overhangs retain flight clearance after mesh eviction',()=>{
  const {x,z,a}=AIRFIELD;
  const ground=w.floor(x,z);
  const temp=Object.create(w);
  const geometry=new T.BoxGeometry(28,1,29).translate(x,ground+32,z);
  temp.flightSites=[{x,z,r:124,mesh:{geometry}}];
  const q=flightSurface(temp,x,z,a);
  assert.ok(!q.landable&&q.limit>ground+32);
  temp.flightSites[0].mesh=null;
  geometry.dispose();
  assert.equal(flightSurface(temp,x,z,a).limit,q.limit);
});

test('cockpit, orbit and high chase cameras respect the pilot and aerial height',()=>{
  const c=at(AIRFIELD,108),camera=new T.PerspectiveCamera(60,1.7778,.065,6240);
  c.body=new T.Group();c.body.position.set(c.x,c.y,c.z);c.body.rotation.y=-c.a;
  c.pilot={visible:true};
  const orbit=(mode,yaw,pitch)=>flightCamera(w,c,camera,yaw,pitch,mode,1,1/60,true);
  orbit(1,c.a,-.03);
  assert.ok(!c.pilot.visible&&distance(camera.position,c)<1.2);
  assert.ok(camera.position.y>c.y+1.5);
  orbit(0,c.a,-.24);
  assert.ok(c.pilot.visible);
  const chase=distance(camera.position,c);
  assert.ok(chase>13&&camera.position.y>c.y+6);
  orbit(2,c.a+Math.PI,-.37);
  assert.ok(distance(camera.position,c)>chase+4);
  assert.ok(camera.position.toArray().every(Number.isFinite));
});

test('flight respects the edge of the city and can reverse out from it',()=>{
  const edge=w.bounds[2]-7;
  const c=at({x:edge-20,z:0,a:Math.PI*.5},480);
  fly(c,6,{forward:1});
  assert.equal(c.x,edge);
  assert.ok(Math.abs(c.speed)<.02);
  fly(c,1.3,{back:1});
  assert.ok(c.x<edge-8&&c.speed<0);
});

test('landing clearance follows refreshed tree instances rather than the whole park',()=>{
  const {x,z,a}=AIRFIELD;
  const temp=Object.create(w);
  const instance=new T.Matrix4().makeTranslation(x,w.height(x,z)+3,z);
  const tree={geo:new T.BoxGeometry(1,6,1),instances:[instance]};
  const scenery=temp.flightScenery={last:{x,z},types:{tree}};
  assert.ok(!flightSurface(temp,x,z,a).landable);
  tree.instances.length=0;
  scenery.last={x:x+23,z};
  assert.ok(flightSurface(temp,x,z,a).landable);
  tree.geo.dispose();
});

test('a close wall pulls the chase camera above the tail without pushing through the building',()=>{
  const c=at(),camera=new T.PerspectiveCamera(60,1.7778,.065,6240);
  const temp=Object.create(w);
  const x=c.x-Math.sin(c.a)*10,z=c.z+Math.cos(c.a)*10;
  const geometry=new T.BoxGeometry(3,27,3).translate(x,c.y+13,z);
  temp.flightSites=[{x,z,r:96,mesh:{geometry}}];
  flightCamera(temp,c,camera,c.a,-.24,0,1,.016,true);
  assert.ok(distance(c,camera.position)<9.5);
  assert.ok(camera.position.y>c.y+10);
  camera.updateMatrixWorld(true);
  const point=new T.Vector3(c.x,c.y+1.6,c.z).project(camera);
  assert.ok(Math.abs(point.x)<.1&&Math.abs(point.y)<.2);
  geometry.dispose();
});

test('flight sweeps retain the full landmark radius and retry a late mesh inside the cached area',()=>{
  const {x,z}=AIRFIELD,temp=Object.create(w);
  const landmark={x:x+260,z,r:130,mesh:null};
  temp.flightSites=[landmark];
  flightFloor(temp,x,z);
  const probe=x+120;
  const before=flightFloor(temp,probe,z);
  const geometry=new T.BoxGeometry(6,1,6).translate(probe,before+32,z);
  landmark.mesh={geometry};
  assert.ok(flightFloor(temp,probe,z)>before+31);
  geometry.dispose();
});
