import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {world as w,place,simulatedCar} from './world.mjs';
import {Driver} from '../src/game/drive.js';
import {CARS,MODELS} from '../src/vehicles/models.js';
import {localXZ,carryRider,vehicleTop} from '../src/vehicles/platforms.js';
import {distance} from '../src/core/math.js';

function setup(model,side=-1,fps=60){
  const origin=place('primeiro'),car=simulatedCar(MODELS[model]);
  const a=origin.a;
  Object.assign(car,{model,root:{visible:true,rotation:{x:0,z:0}}});
  car.set(origin.x,origin.z,a);
  car.y=w.floor(car.x,car.z);
  const x=car.x+Math.cos(a)*side*(car.spec.w/2+.71),z=car.z+Math.sin(a)*side*(car.spec.w/2+.71);
  const d=Object.assign(Object.create(Driver.prototype),{
    w,car,walker:{place(){},pose(){}},external:[],events:{},support:null,contact:null,
    p:{x,z,a,y:w.floor(x,z)},vx:0,vz:0,jump:0,vy:0,step:0,walked:0,pitch:.1,yaw:a
  });
  const step=(t,options)=>{for(let i=0;i<Math.round(fps*t);i++)d.foot(1/fps,{...options,jump:i===0&&options?.jump},a)};
  return {d,car,step};
}
test('walk into each car, vault from either side, land on its roof and walk off',()=>{
  for(let m=0;m<CARS.length;m++)for(let side of [-1,1])for(let f of [15,30,60,144]){
    const {d,car,step}=setup(m,side,f),name=MODELS[m].name+' / '+side+' / '+f;
    step(.25,{turn:-side});
    assert.ok(Math.abs(localXZ(car,d.p.x,d.p.z).u)>car.spec.w/2,name);
    assert.ok(!d.support);
    step(.57,{turn:-side,jump:true});step(.78);
    assert.ok(d.support===car,name+' failed to land at '+JSON.stringify(localXZ(car,d.p.x,d.p.z)));
    assert.ok(Math.abs(d.p.y-car.y-car.spec.roof)<.04,name);
    assert.equal(d.jump,0);assert.equal(d.vy,0);
    step(1.05,{turn:-side});step(.2);
    assert.equal(d.support,null);assert.equal(d.p.y,w.floor(d.p.x,d.p.z));
    assert.ok(localXZ(car,d.p.x,d.p.z).u*side< -car.spec.w/2,name);
  }
});
test('a moving vehicle carries the rider in the local frame as it turns',()=>{
  const {d,car,step}=setup(2);
  step(.63,{turn:1,jump:true});step(.56);
  assert.ok(d.support===car);
  const local=localXZ(car,d.p.x,d.p.z);
  d.external=[car];d.car={root:{visible:false}};
  for(let i=0;i<60;i++){
    car.a+=.01;car.x+=Math.sin(car.a)*.1;car.z-=Math.cos(car.a)*.1;
    car.y=w.floor(car.x,car.z);carryRider(d);step(1/60);
    const q=localXZ(car,d.p.x,d.p.z);
    assert.ok(Math.hypot(q.u-local.u,q.s-local.s)<.04);
    assert.equal(d.p.y,vehicleTop(car,d.p.x,d.p.z));
  }
  car.speed=3;step(.1,{jump:true,turn:1});assert.ok(!d.support&&d.vy>0);
});
test('a jump from a moving roof keeps the vehicle velocity',()=>{
  const {d,car,step}=setup(2);
  step(.63,{turn:1,jump:true});step(.56);
  assert.ok(d.support===car,'failed to board the roof');
  d.external=[car];d.car={root:{visible:false}};
  car.speed=7;
  const dt=1/60;
  const tick=input=>{
    d.foot(dt,input,d.yaw);
    car.x+=Math.sin(car.a)*car.speed*dt;
    car.z-=Math.cos(car.a)*car.speed*dt;
    car.y=w.floor(car.x,car.z);
    carryRider(d);
  };
  tick({});
  const start=localXZ(car,d.p.x,d.p.z);
  tick({jump:true});
  let airborne=false,drift=0;
  for(let i=0;i<60;i++){
    tick({});
    const q=localXZ(car,d.p.x,d.p.z);
    drift=Math.max(drift,Math.hypot(q.u-start.u,q.s-start.s));
    if(d.support!==car)airborne=true;
  }
  assert.ok(airborne,'the rider never left the roof');
  assert.ok(drift<.2,'the rider drifted '+drift.toFixed(3)+' m off the moving roof');
  assert.equal(d.support,car,'the rider did not land back on the moving roof');
});
test('roofs and bonnets use the rendered profiles at arbitrary headings',()=>{
  for(let i=0;i<CARS.length;i++){
    let {car}=setup(i);
    for(let a of [0,.912,Math.PI,4.52]){
      car.a=a;
      const front=car.spec.len*.5-.28;
      const hood=vehicleTop(car,car.x+Math.sin(a)*front,car.z-Math.cos(a)*front);
      assert.ok(Math.abs(hood-car.y-car.spec.hood)<.12);
      assert.ok(Math.abs(vehicleTop(car,car.x,car.z)-car.y-car.spec.roof)<.04);
      assert.equal(vehicleTop(car,car.x+Math.cos(a)*1.3,car.z+Math.sin(a)*1.3),null);
    }
  }
});
