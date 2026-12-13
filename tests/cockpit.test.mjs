import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CARS,MODELS} from '../src/vehicles/models.js';
import {PROFILES,Vehicle} from '../src/vehicles/vehicles.js';
import {carCockpit} from '../src/vehicles/cockpit/cockpit.js';
import {updateMirrors} from '../src/vehicles/cockpit/cockpitMirror.js';

const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const road={floor:()=>12,infra:{spawn:()=>null}};
const lens=(aspect=16/9)=>new T.PerspectiveCamera(60,aspect,.065,6000);
function vehicle(model=0){
  // The exterior uses one cached canvas for a soft shadow. Only that
  // texture needs a DOM stub. The cockpit itself supports headless tests.
  const doc=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
  })})};
  try{
    const car=new Vehicle(mat,model);
    car.occupied=true;
    return car.set(112,-34,1.31,road);
  }finally{
    if(doc)globalThis.document=doc;
    else delete globalThis.document;
  }
}
function enter(car,camera=lens(),yaw=0,pitch=0){
  assert.equal(carCockpit(car,true,camera,car.a+yaw,pitch,1/60,true),true);
  car.root.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  return car.cockpit;
}

test('every car has a clear windshield and one compact cabin on its own body',()=>{
  const cast=new T.Raycaster();
  for(let i=0;i<CARS.length;i++){
    const car=vehicle(i),camera=lens(),c=enter(car,camera);
    assert.equal(c.root.parent,car.body);
    assert.equal(c.shell.visible,false);
    assert.ok(car.wheels.every(({m})=>!m.visible));
    const local=car.body.worldToLocal(camera.position.clone());
    assert.ok(local.x<0&&local.x>-.5);
    assert.ok(local.y>PROFILES[i].belt+.16&&local.y<CARS[i].roof);
    assert.ok(local.z>PROFILES[i].roofFront&&local.z<PROFILES[i].roofRear);
    let tris=0,meshes=0;
    c.root.traverse(m=>{
      if(!m.isMesh)return;
      meshes++;
      const g=m.geometry;
      tris+=g.index.count/3;
      for(const field of Object.values(g.attributes))assert.ok(field.array.every(Number.isFinite));
      assert.ok(g.index.array.every(p=>p<g.attributes.position.count));
      assert.ok(!m.castShadow);
    });
    assert.ok(meshes<=14&&tris<15000);
    for(const aspect of [16/9,9/16,21/9]){
      camera.aspect=aspect;
      camera.updateProjectionMatrix();
      for(const steer of [-1,0,1]){
        car.speed=Math.abs(steer)*car.spec.top;
        car.steer=steer;car.pose(road,1);
        enter(car,camera);
        for(const [x,y] of [[0,0],[0,.16],[-.12,.16],[.12,.16]]){
          cast.setFromCamera(new T.Vector2(x,y),camera);
          assert.equal(cast.intersectObject(c.root,true).length,0,car.spec.name+' windshield');
        }
      }
    }
  }
});

test('the eye follows suspension and slopes while mouse yaw can turn a full circle',()=>{
  const car=vehicle(2),camera=lens();
  car.root.rotation.set(.16,-car.a,.092,'YXZ');
  car.body.rotation.set(-.03,0,-.071);
  const inverse=car.body.getWorldQuaternion(new T.Quaternion()).invert();
  for(const yaw of [-4.18,-Math.PI/2,0,.7,Math.PI,4*Math.PI+.2]){
    const pitch=.2,c=enter(car,camera,yaw,pitch);
    const dir=camera.getWorldDirection(new T.Vector3()).applyQuaternion(inverse);
    assert.ok(Math.cos(Math.atan2(dir.x,-dir.z)-yaw)>1-1e-8);
    assert.ok(dir.y>0);
    const eye=car.body.worldToLocal(camera.position.clone());
    assert.ok(eye.distanceTo(new T.Vector3(c.k.eyeX,c.k.eyeY,c.k.eyeZ))<1e-8);
  }
  car.speed=car.spec.top;car.braking=true;
  const c=enter(car,camera);
  const pos=car.body.worldToLocal(camera.position.clone());
  assert.ok(c.brake>0&&pos.z<c.k.eyeZ&&c.k.eyeZ-pos.z<.04);
});

test('the digital speed, selector and analog needles follow motion without rebuilding textures',()=>{
  const car=vehicle(),camera=lens(),d=enter(car,camera).dials;
  const map=d.screen.material.map,version=map.version;
  const zero=d.speedNeedle.rotation.z,idle=d.revNeedle.rotation.z;
  assert.equal(d.last.join(''),'000N');
  const read=(speed,brake=false)=>{
    car.speed=speed;car.braking=brake;
    carCockpit(car,true,camera,car.a,0,1/60);
    return d.last.join('');
  };
  assert.equal(read(17.4),'063D');
  assert.ok(d.speedNeedle.rotation.z<zero&&d.revNeedle.rotation.z<idle);
  const uv=d.screen.geometry.attributes.uv,v=uv.version;
  read(17.4);
  assert.equal(uv.version,v);
  assert.equal(read(40),'144D');
  assert.ok(uv.version>v);
  assert.equal(read(-8),'029R');
  assert.equal(read(0,true),'000P');
  assert.equal(d.speedNeedle.rotation.z,zero);
  assert.equal(d.screen.material.map,map);
  assert.equal(map.version,version);
});

test('hands stay on the rim through both locks, sleeves meet elbows and outfit changes are live',()=>{
  const car=vehicle(3),camera=lens(),{wheel}=enter(car,camera);
  const original=wheel.hands.geometry;
  for(const s of [-1,-.4,0,.291,1]){
    car.steer=s;enter(car,camera);
    assert.ok(Math.abs(wheel.turn.rotation.z+s*1.081)<1e-6);
    for(const arm of wheel.arms){
      const grip=wheel.turn.localToWorld(arm.wrist.clone());
      const at=arm.mesh.localToWorld(new T.Vector3());
      const end=arm.mesh.localToWorld(new T.Vector3(0,0,1));
      assert.ok(grip.distanceTo(at)<1e-7);
      assert.ok(wheel.base.localToWorld(arm.elbow.clone()).distanceTo(end)<1e-7);
    }
    assert.equal(wheel.hands.geometry,original);
  }
  let disposed=0;
  original.addEventListener('dispose',()=>disposed++);
  car.pilotLook={skin:5,jacket:2,shirt:3,pants:2,frame:1};
  enter(car,camera);
  assert.equal(disposed,1);
  const changed=wheel.hands.geometry;
  assert.notDeepEqual(changed.attributes.color.array.slice(0,3),original.attributes.color.array.slice(0,3));
  enter(car,camera);
  assert.equal(wheel.hands.geometry,changed);
});

test('camera switches restore the shell, and getting out frees only cockpit resources',()=>{
  const car=vehicle(1),camera=lens();
  const off=()=>carCockpit(car,false,camera,car.a,0);
  assert.equal(off(),false);
  assert.equal(car.cockpit,undefined);
  car.braking=true;
  const c=enter(car,camera);
  assert.equal(car.brakes.visible,false);
  assert.equal(off(),false);
  assert.ok(c.shell.visible&&car.brakes.visible&&!c.root.visible);
  assert.ok(car.wheels.every(({m})=>m.visible));
  assert.equal(enter(car,camera),c);
  let glass=0,dials=0,geometry=0,shared=0;
  c.glass.map.addEventListener('dispose',()=>glass++);
  c.dials.screen.material.map.addEventListener('dispose',()=>dials++);
  c.wheel.hands.geometry.addEventListener('dispose',()=>geometry++);
  const touch=()=>shared++;
  mat.addEventListener('dispose',touch);
  car.occupied=false;
  off();off();
  mat.removeEventListener('dispose',touch);
  assert.equal(c.root.parent,null);
  assert.equal(car.cockpit,null);
  assert.ok(c.shell.visible&&!car.brakes.visible);
  assert.deepEqual([glass,dials,geometry,shared],[1,1,1,0]);
  for(const spec of MODELS.slice(CARS.length))assert.equal(carCockpit({spec},true,camera),false);
});

test('rear panorama reflects actual nearby traffic and limits redraw frequency',()=>{
  const car=vehicle(),c=enter(car);
  car.speed=14;
  const fleet=[[-12,0xff1410],[-21,0x228eef],[14,0x55aa1c],[-109,0xc0c3ce]].map(([dist,color])=>({
    spec:CARS[1],a:car.a,y:car.y,x:car.x+Math.sin(car.a)*dist,z:car.z-Math.cos(car.a)*dist,color
  }));
  const colors=new Set(),ctx={
    createLinearGradient:()=>({addColorStop(){}}),beginPath(){},moveTo(){},lineTo(){},ellipse(){},closePath(){},
    fill(){colors.add(this.fillStyle)},fillRect(){colors.add(this.fillStyle)}
  };
  const view={ctx,map:{},time:0,frames:0};
  const paint=(dt,snap=false)=>updateMirrors(view,road,car,c.k,fleet,dt,snap);
  paint(.016,true);
  assert.equal(view.frames,1);
  assert.ok(colors.has('#ff1410')&&colors.has('#228eef'));
  assert.ok(!colors.has('#55aa1c')&&!colors.has('#c0c3ce'));
  paint(.016);
  assert.equal(view.frames,1);
  paint(.08);
  assert.equal(view.frames,2);
  colors.clear();
  car.a+=Math.PI;
  paint(.016,true);
  assert.ok(colors.has('#55aa1c')&&!colors.has('#ff1410'));

  // The same space can contain an elevated road or a covered passage.
  // The reflection must use the active road layer.
  car.a=0;car.level=0;
  const point=s=>({x:car.x,z:car.z+s,h:car.y,rx:1,rz:0,half:4,road:{lanes:2},s});
  const route={id:0,tunnel:true};
  const segment={x:car.x,z:car.z+10,h:car.y,a:point(8),b:point(12),route,bore:true};
  route.segments=[segment];
  const w={infra:{routes:[route]}};
  colors.clear();
  updateMirrors(view,w,car,c.k,[],.08,true);
  assert.ok(colors.has('#303744')&&colors.has('#3d424a'));
  segment.bore=route.tunnel=false;
  colors.clear();
  updateMirrors(view,w,car,c.k,[],.08,true);
  assert.ok(!colors.has('#303744')&&colors.has('#878d93'));
});

