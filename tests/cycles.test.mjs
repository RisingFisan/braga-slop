import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import * as T from 'three';
import {Walker} from '../src/game/actors.js';
import {CYCLES} from '../src/vehicles/models.js';
import {buildCycle,cycleDynamics,cycleTop,poseCycle,rideCycle,dismountCycle} from '../src/vehicles/cycles.js';

const flat={floor:()=>0};
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const init=spec=>({spec,x:0,z:0,a:0,speed:0,steer:0,roll:0,slide:0,level:null});
function rig(spec,detail=true){
  // The shared drop shadow lazily creates a CanvasTexture. No GPU or
  // document is needed to exercise the actual geometry and limb rig.
  const previous=globalThis.document;
  globalThis.document={
    createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})
  };
  try{
    const v={...init(spec),root:new T.Group(),body:new T.Group(),wheels:[],color:0x168893};
    v.root.add(v.body);
    buildCycle(v,mat,detail);
    return v;
  }finally{
    if(previous===undefined)delete globalThis.document;
    else globalThis.document=previous;
  }
}
function step(v,seconds,input,fps=60){
  const n=Math.ceil(90/fps),dt=1/(n*fps);
  let length=0;
  for(let i=0;i<Math.round(fps*seconds)*n;i++){
    Object.assign(v,cycleDynamics(v,input,dt));
    length+=v.speed*dt;
  }
  return length;
}
test('distinct bike handling, speed limits, coasting, braking and walk-back reverse',()=>{
  assert.deepEqual(CYCLES.map(m=>m.kind),['motorcycle','bicycle','scooter']);
  for(const spec of CYCLES){
    assert.ok(spec.bike);assert.equal(spec.price,0);
    const v=init(spec);
    step(v,10,{forward:1});
    if(spec.kind==='bicycle'){
      assert.ok(v.pedalling&&!v.sprinting);
      assert.ok(v.speed>8&&v.speed<spec.top);
      step(v,5,{forward:1,sprint:true});
      assert.ok(v.sprinting);
    }
    assert.equal(v.speed,spec.top);
    step(v,.4,{});
    assert.ok(v.speed>0&&v.speed<spec.top);
    assert.ok(!v.pedalling&&!v.braking);
    step(v,5,{forward:1,brake:1});
    assert.equal(v.speed,0);assert.ok(v.braking);
    step(v,3,{back:1,turn:1});
    assert.ok(v.speed<-.96&&v.speed>-2.25);
    assert.ok(v.a<0&&v.steer>0);
    step(v,2,{brake:1});assert.equal(v.speed,0);
    step(v,1,{forward:1});assert.ok(v.speed>0);
    step(v,.1,{back:1});assert.ok(v.braking);
    assert.ok(v.speed>0);
  }
  assert.ok(CYCLES[0].top>CYCLES[1].top&&CYCLES[1].top>CYCLES[2].top);
});

test('steering and stops are stable across frame rates and mirror left/right',()=>{
  for(const spec of CYCLES){
    let reference;
    for(const fps of [15,30,60,144]){
      for(const sign of [-1,1]){
        const v=init(spec);
        let distance=step(v,3,{forward:1,sprint:1},fps);
        distance+=step(v,1,{forward:1,turn:sign},fps);
        const heading=v.a*sign;
        const stop=step(v,4,{brake:1},fps);
        assert.equal(v.speed,0);assert.equal(v.steer,0);
        assert.ok(heading>.6&&heading<1.6);
        assert.ok(stop>1&&stop<40);
        reference??={distance,stop,heading};
        assert.ok(Math.abs(distance/reference.distance-1)<.01);
        assert.ok(Math.abs(stop/reference.stop-1)<.01);
        assert.ok(Math.abs(heading-reference.heading)<.012);
      }
    }
  }
});

test('both tyre meshes follow a hill even at full steering lock and lean',()=>{
  const p=new T.Vector3();
  for(const spec of CYCLES){
    const v=rig(spec);
    Object.assign(v,{x:23,z:-12,a:.753,ridden:true});
    for(const slope of [-.25,0,.26])for(const steer of [-1,-.38,0,1]){
      const world={floor:(x,z)=>12+slope*((x-v.x)*Math.sin(v.a)-(z-v.z)*Math.cos(v.a))};
      for(const speed of [0,2,3,7,spec.top]){
        Object.assign(v,{steer,speed});poseCycle(v,world,1);v.root.updateMatrixWorld();
        assert.equal(v.wheels.length,2);
        if(steer&&speed>=2)assert.ok(v.roll*steer<0);
        for(const {m} of v.wheels){
          const a=m.geometry.attributes.position;
          let gap=Infinity;
          for(let j=0;j<a.count;j++){
            p.fromBufferAttribute(a,j).applyMatrix4(m.matrixWorld);
            gap=Math.min(gap,p.y-world.floor(p.x,p.z));
          }
          assert.ok(Math.abs(gap)<.008,spec.kind+' contact error '+gap);
        }
      }
    }
  }
});

test('parked, ridden and braking models have working stands, instruments and headlamps',()=>{
  for(const spec of CYCLES)for(const detail of [true,false]){
    const v=rig(spec,detail);
    poseCycle(v,flat,1);
    assert.ok(v.cycle.stand.visible);
    assert.ok(v.roll>0);
    const lamp=v.cycle.lamp.getWorldPosition(new T.Vector3());
    assert.ok(lamp.z<-.24&&lamp.y>.7);
    if(detail)assert.equal(v.cycle.dial.last,0);
    Object.assign(v,{ridden:true,speed:5,steer:.67});
    poseCycle(v,flat,1,true);
    assert.equal(v.cycle.stand.visible,false);
    if(detail){
      assert.ok(v.brakes.visible);
      assert.equal(v.cycle.dial.last,18);
      assert.equal(v.cycle.dial.attr.updateRanges.length,1);
      const ver=v.cycle.dial.attr.version;
      poseCycle(v,flat,1/60,false);
      assert.equal(v.cycle.dial.attr.version,ver);
      assert.equal(v.brakes.visible,false);
    }
    v.root.traverse(m=>{
      if(!m.isMesh)return;
      const pos=m.geometry.attributes.position;
      assert.ok(pos.count>0&&pos.array.every(Number.isFinite));
    });
    for(const side of [-1,1])assert.ok(Math.abs(cycleTop(spec,side*spec.len*.5))<spec.roof);
    assert.ok(cycleTop(spec,.15)>.12&&cycleTop(spec,.15)<=spec.roof);
  }
});

test('all body builds reach the grips and pedals, then recover the exact walking rig',()=>{
  const a=new T.Vector3(),p=new T.Vector3();
  for(const spec of CYCLES){
    const v=rig(spec);v.ridden=true;
    for(const frame of [0,1,2]){
      const rider=new Walker(mat,true,8,{frame,cut:5,bag:4,jacket:2});
      const original=rider.head.children[0],shirt=rider.chest.children[0];
      const width=rider.chest.scale.x;
      for(const steer of [-1,0,1])for(const speed of [0,1.52,spec.top*.54,spec.top]){
        for(let j=0;j<24;j++){
          Object.assign(v,{steer,speed,sprinting:speed===spec.top,pedalling:speed>0});
          poseCycle(v,flat,1);
          v.cycle.phase=j*Math.PI/12;
          if(v.cycle.crank){
            v.cycle.crank.rotation.x=-v.cycle.phase;
            for(const pedal of v.cycle.pedals)pedal.rotation.x=v.cycle.phase;
          }
          rideCycle(v,rider,1/60);
          v.root.updateMatrixWorld();rider.root.updateMatrixWorld();
          assert.equal(rider.shadow.visible,false);
          assert.equal(original.visible,spec.kind!=='motorcycle');
          assert.equal(rider.chest.children[0],shirt);
          for(let i=0;i<2;i++){
            const palm=rider.arms[i].elbow.localToWorld(a.set(0,-.333,-.014));
            const grip=v.body.localToWorld(p.copy(v.cycle.hands[i]));
            assert.ok(palm.distanceTo(grip)<.001,spec.kind+' lost a hand grip');
            if(spec.kind==='bicycle'&&(i||speed>=1.52)){
              const sole=rider.legs[i].foot.localToWorld(a.set(0,-.104,-.097));
              const contact=v.cycle.pedals[i].localToWorld(p.set(0,.015,0));
              assert.ok(sole.distanceTo(contact)<.001,'foot detached from the pedal');
            }
          }
        }
      }
      dismountCycle(rider);
      assert.equal(rider.head.children.length,1);
      assert.equal(rider.head.children[0],original);assert.ok(original.visible&&rider.shadow.visible);
      assert.equal(rider.chest.scale.x,width);
      assert.equal(rider.root.rotation.x,0);assert.equal(rider.pivot.rotation.z,0);
      assert.equal(rider.legs[0].shin.rotation.y,0);assert.equal(rider.arms[0].elbow.rotation.z,0);
      dismountCycle(rider);
      rider.pose(.1,2.7);assert.ok(Number.isFinite(rider.legs[0].thigh.rotation.x));
    }
  }
});

test('pedalling drives the crank, the freewheel permits coasting and sprint lifts the hips',()=>{
  const v=rig(CYCLES[1]),rider=new Walker(mat,true);v.ridden=true;
  step(v,3,{forward:1});
  poseCycle(v,flat,.5);rideCycle(v,rider,.5);
  const height=rider.pelvis.position.y,phase=v.cycle.phase;
  assert.ok(Math.abs(phase)>.01);
  const previous=v.wheels[0].m.rotation.x;
  step(v,.1,{});poseCycle(v,flat,.1);
  assert.notEqual(v.wheels[0].m.rotation.x,previous);
  assert.equal(v.cycle.phase,phase);
  step(v,1,{forward:1,sprint:1});
  poseCycle(v,flat,1);rideCycle(v,rider,1);
  assert.ok(rider.pelvis.position.y>height+.025);
});


test('rolling tyres climb a raised kerb without snapping to the pavement height',()=>{
  const lip={floor:(x,z)=>z<0?.144:0};
  for(const spec of CYCLES){
    const v=rig(spec);Object.assign(v,{ridden:true,speed:1,z:1.2});
    poseCycle(v,lip,1);
    assert.ok(Math.abs(v.y)<.001);
    for(let i=1;i<=400;i++){
      const before=v.y,prior=v.root.rotation.x;
      v.z=1.2-i*.006;poseCycle(v,lip,.006);
      assert.ok(v.y>=before-1e-6&&v.y-before<.024);
      assert.ok(Math.abs(v.root.rotation.x-prior)<.044);
    }
    assert.ok(Math.abs(v.y-.144)<.001);
  }
});

test('rider fits are reversible for a pedestrian with a different scale and heading',()=>{
  const v=rig(CYCLES[0]),rider=new Walker(mat,false,44);
  const old=rider.root.scale.clone();
  Object.assign(v,{ridden:true,speed:9,a:2.739});
  poseCycle(v,flat,1);rideCycle(v,rider,1/60);
  const palm=rider.arms[0].elbow.localToWorld(new T.Vector3(0,-.333,-.014));
  const grip=v.body.localToWorld(v.cycle.hands[0].clone());
  assert.ok(palm.distanceTo(grip)<.001);
  dismountCycle(rider);
  assert.ok(rider.root.scale.equals(old));
  assert.ok(Math.abs(rider.root.rotation.y+v.a)<.001);
});

test('motorcycle suspension transfers weight while both wheels remain on the road',()=>{
  const v=rig(CYCLES[0]);v.ridden=true;
  step(v,1,{forward:1});poseCycle(v,flat,1);
  const accel=v.root.rotation.x;
  assert.ok(accel>.021&&v.cycle.sag>v.cycle.compression);
  assert.equal(v.grade,0);
  step(v,.1,{brake:1});poseCycle(v,flat,1,true);
  assert.ok(v.root.rotation.x<-.026&&v.cycle.sag<v.cycle.compression);
  assert.equal(v.grade,0);
  for(const {m} of v.wheels){
    const center=m.getWorldPosition(new T.Vector3());
    assert.ok(Math.abs(center.y-v.spec.tyre)<.004);
  }
  v.speed=0;v.ridden=false;poseCycle(v,flat,1);
  assert.ok(v.cycle.sag<.001&&v.cycle.compression<.001);
});

test('rolling resistance respects road grade without letting a parked cycle roll away',()=>{
  for(const spec of CYCLES){
    const up=init(spec),down=init(spec);
    up.grade=.208;down.grade=-.208;
    step(down,2,{});
    assert.equal(down.speed,0);
    step(up,.9,{forward:1});
    step(down,.9,{forward:1});
    assert.ok(up.speed<down.speed);
    step(down,6,{});
    assert.ok(down.speed>=0&&down.speed<=spec.top);
  }
  const v=init(CYCLES[0]);v.offroad=true;
  step(v,8,{forward:1});assert.ok(v.speed<=18.61);
  v.offroad=false;
  step(v,2,{forward:1});assert.ok(v.speed>28);
});
