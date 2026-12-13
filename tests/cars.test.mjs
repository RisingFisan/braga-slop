import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {CARS} from '../src/vehicles/models.js';
import {Vehicle} from '../src/vehicles/vehicles.js';

const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
function car(spec){
  // The exterior shares one cached canvas for its drop shadow; only that
  // texture needs a DOM stub in the headless suite.
  const doc=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
  })})};
  try{
    const v=new Vehicle(mat,CARS.indexOf(spec),0xe83225,false);
    v.rolling=true;v.level=null;
    return v;
  }finally{
    if(doc)globalThis.document=doc;
    else delete globalThis.document;
  }
}
const lip={floor:(x,z)=>z<0?.144:0};

test('driven cars roll up a raised kerb without snapping their attitude',()=>{
  for(const spec of CARS){
    const v=car(spec);
    Object.assign(v,{x:0,z:2.2,a:0,speed:1});
    v.pose(lip,1);
    assert.ok(Math.abs(v.y)<.001);
    for(let i=1;i<=700;i++){
      const y=v.y,pitch=v.root.rotation.x,roll=v.root.rotation.z;
      v.z=2.2-i*.006;v.pose(lip,.006);
      assert.ok(v.y>=y-1e-6,'pavement entry must not dip');
      assert.ok(v.y-y<.026,spec.name+' stepped '+v.y+' above '+y);
      assert.ok(Math.abs(v.root.rotation.x-pitch)<.03,spec.name+' pitched too sharply');
      assert.ok(Math.abs(v.root.rotation.z-roll)<.03,spec.name+' rolled too sharply');
    }
    assert.ok(Math.abs(v.y-.144)<.001,spec.name+' did not settle on the pavement');
  }
});

test('a diagonal pavement entry shares the climb between pitch and roll',()=>{
  const v=car(CARS[0]);
  Object.assign(v,{x:-2,z:2,a:.5,speed:1});
  v.pose(lip,1);
  for(let i=1;i<=1200;i++){
    const y=v.y,pitch=v.root.rotation.x,roll=v.root.rotation.z;
    v.x=-2+i*.006*Math.sin(.5);
    v.z=2-i*.006*Math.cos(.5);
    v.pose(lip,.006);
    assert.ok(Math.abs(v.y-y)<.03);
    assert.ok(Math.abs(v.root.rotation.x-pitch)<.03);
    assert.ok(Math.abs(v.root.rotation.z-roll)<.03);
  }
  assert.ok(Math.abs(v.y-.144)<.001);
});

test('the chassis absorbs a kerb over several frames instead of snapping',()=>{
  const v=car(CARS[0]),spec=v.spec;
  Object.assign(v,{x:0,z:2.2,a:0,speed:1});
  v.pose(lip,1);
  assert.ok(Math.abs(v.y)<.001);
  // Teleport so the front axle is already on the pavement and the rear is not.
  v.z=1;
  v.pose(lip,1/60);
  assert.ok(v.y>.002&&v.y<.05,'height must ease in over time');
  assert.ok(v.root.rotation.x>.002&&v.root.rotation.x<.035,'pitch must ease in over time');
  for(let i=0;i<120;i++)v.pose(lip,1/60);
  assert.ok(Math.abs(v.y-.072)<.002);
  assert.ok(Math.abs(v.root.rotation.x-Math.atan2(.144,spec.front+spec.rear))<.004);
});
