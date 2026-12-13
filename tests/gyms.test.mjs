import test from 'node:test';
import {strict as assert} from 'node:assert';
import * as T from 'three';
import {Gym} from '../src/interiors/gyms.js';
import {Walker} from '../src/game/actors.js';
import {TAU,dist2} from '../src/core/math.js';

const materials={main:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})};
function room(name='Fitness UP Braga Parque'){
  // Walker lazily caches a canvas shadow. The machines, characters, lights,
  // geometry, contact checks and cameras otherwise run unchanged under Node.
  const document=globalThis.document;
  globalThis.document={createElement:()=>({
    getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})
  })};
  try{return new Gym(materials,{name,kind:'gym',id:'club'})}
  finally{
    if(document===undefined)delete globalThis.document;
    else globalThis.document=document;
  }
}
function setup(g,frame=0){
  const actor=new Walker(materials.main,true,4,{frame});
  g.scene.add(actor.root);
  return [actor,{...g.spawn,v:0,jump:0}];
}
const at=(object,x,y,z)=>object.localToWorld(new T.Vector3(x,y,z));
const foot=(a,i)=>at(a.legs[i].foot,0,-.104,-.097);
const palm=(a,i)=>at(a.arms[i].elbow,0,-.333,-.014);
const near=(a,b,message)=>assert.ok(a.distanceTo(b)<.001,message);

test('the entrance, four workout positions and exit are connected by walkable aisles',()=>{
  const g=room();
  assert.deepEqual(g.machines.map(m=>m.id),['treadmill','bike','rower','press']);
  for(const m of g.machines){
    let p=g.move(g.spawn.x,g.spawn.z,0,m.z-g.spawn.z);
    p=g.move(p.x,p.z,m.x-p.x,0);
    assert.ok(dist2(p.x,p.z,m.x,m.z)<1e-8,m.name);
    const blocked=g.move(p.x,p.z,(m.cx-m.x)*5,0);
    assert.ok(Math.abs(blocked.x)<Math.abs(m.cx),'machine stops the walker');
    const invalid=g.move(m.cx,m.cz,0,0);
    assert.deepEqual(invalid,{x:g.spawn.x,z:g.spawn.z});
    p=g.move(p.x,p.z,-p.x,0);
    p=g.move(p.x,p.z,0,g.exit.z-p.z);
    assert.ok(dist2(p.x,p.z,g.exit.x,g.exit.z)<1e-8,'walk back to exit');
  }
  g.dispose();
});

test('each body shape holds moving pedals, seat, handles and foot plates through the full stroke',()=>{
  const g=room('Solinca Braga');
  g.root.updateMatrixWorld(true);
  for(const frame of [0,1,2]){
    const [actor,p]=setup(g,frame);
    for(const m of g.machines){
      for(const effort of [0,.5,1])for(let n=0;n<120;n++){
        const phase=n*TAU/120;
        g.exercise(m,actor,p,1/60,phase,effort);
        for(let i=0;i<2;i++){
          const side=i*2-1;
          const goal=actor.root.localToWorld(m.pose.feet[i].clone());
          near(foot(actor,i),goal,m.name+' foot');
          if(m.id==='bike'){
            const pedal=at(m.pedals[i],0,0,0);
            pedal.y+=.013;
            near(foot(actor,i),pedal,'shoe on pedal');
            near(at(m.crank,.158*side,0,-side*.169),at(m.pedals[i],0,0,0),'pedal on crank');
            near(palm(actor,i),at(m.group,side*.224,1.192,-.421),'bike grip');
          }else if(m.id==='rower'){
            near(palm(actor,i),at(m.grip,side*.204,0,0),'rowing handle');
            near(at(m.chain,0,0,1),at(m.grip,0,0,0),'cable connected');
            near(at(actor.pelvis,0,0,0),at(m.seat,0,.534,0),'hips on moving seat');
          }else if(m.id==='press'){
            near(palm(actor,i),at(m.levers,side*.299,-.853,0),'moving press grip');
            assert.ok(Math.abs(m.cable.position.y-m.cable.scale.y-m.stack.position.y-1.189)<1e-6);
          }else{
            assert.ok(foot(actor,i).y>=.225,'shoe above belt');
          }
        }
      }
      g.exercise(null,actor,p);
      assert.equal(g.active,null);
      assert.equal(p.x,m.x);assert.equal(p.z,m.z);
      assert.equal(p.jump,0);assert.equal(p.v,0);
      assert.equal(actor.shadow.visible,true);
      assert.equal(actor.shadow.position.y,.026);
      assert.ok(actor.pivot.position.lengthSq()<1e-8);
      actor.pose(1/60,2.1);
      assert.ok(actor.pelvis.position.y>.8);
    }
    actor.root.removeFromParent();
  }
  g.dispose();
});

test('the belt follows the support foot and each lever, stack, seat and flywheel moves',()=>{
  const g=room('Kalorias Braga'),[a,p]=setup(g);
  const [runner,bike,rower,press]=g.machines;
  g.exercise(runner,a,p,0,.08,.75);
  const start=runner.belt.position.z,heel=foot(a,0);
  g.exercise(runner,a,p,1/60,.227,.75);
  const travel=runner.belt.position.z-start;
  assert.ok(travel>.025&&Math.abs(foot(a,0).z-heel.z-travel)<.001);
  g.exercise(bike,a,p,.01,Math.PI/2,.87);
  assert.ok(bike.pedals[0].position.y-bike.pedals[1].position.y>.33);
  assert.ok(Math.abs(bike.flywheel.rotation.x)>5);
  g.exercise(rower,a,p,0,0,.92);
  const seat=rower.seat.position.z,grip=rower.grip.position.z;
  g.exercise(rower,a,p,.05,.438*TAU,.92);
  assert.ok(rower.seat.position.z-seat>.46);
  assert.ok(rower.grip.position.z-grip>.9);
  g.exercise(press,a,p,0,Math.PI,1);
  assert.ok(press.stack.position.y>.4&&press.levers.rotation.x>.4);
  g.exercise(null,a,p);
  assert.equal(press.stack.position.y,0);
  g.dispose();
});

test('the workout cameras keep the player in view on portrait and landscape screens',()=>{
  const g=room('BE-FIT Braga'),[a,p]=setup(g);
  const c=new T.PerspectiveCamera(54,16/9,.06,110);
  for(const aspect of [16/9,.55]){
    c.aspect=aspect;c.updateProjectionMatrix();
    for(const m of g.machines){
      for(const phase of [.05,1.93,3.04,5.51]){
        g.exercise(m,a,p,.01,phase,.7);
        assert.equal(g.camera(c,p,m.yaw,m.pitch,0,1,.01,true),true);
        c.updateMatrixWorld();
        for(const v of [at(a.head,0,.281,0),foot(a,0),foot(a,1)]){
          v.project(c);
          assert.ok(Math.abs(v.x)<.974&&Math.abs(v.y)<.974&&Math.abs(v.z)<1,m.name);
        }
        assert.equal(g.camera(c,p,m.a,0,1,1,.01),false);
        assert.ok(c.position.y>.91&&c.position.y<2.1);
        for(const yaw of [0,1,2,3,4,5]){
          assert.ok(g.camera(c,p,yaw,-.45,2,1.067,.01));
          assert.ok(Math.abs(c.position.x)<g.sizeX&&Math.abs(c.position.z)<g.sizeZ);
          assert.ok(c.position.y>0&&c.position.y<g.height);
        }
      }
      g.exercise(null,a,p);
    }
  }
  g.dispose();
});

test('club colours vary and disposing the gym preserves the player and shared material',()=>{
  const palettes=new Set();
  for(const name of ['Fitness UP','Solinca','Spot Health Club','Kalorias','Via Pilates','BE-FIT']){
    const g=room(name),[a,p]=setup(g);
    palettes.add(g.style.accent);
    let tris=0,released=false,material=false,lightMap=false;
    const gone=()=>{material=true};
    materials.main.addEventListener('dispose',gone);
    a.torso.geometry.addEventListener('dispose',()=>{released=true});
    g.root.traverse(o=>{
      if(!o.isMesh)return;
      tris+=o.geometry.index.count/3;
      for(const attr of Object.values(o.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
      if(o.userData.ownMat&&o.material.map)o.material.map.addEventListener('dispose',()=>{lightMap=true});
    });
    assert.ok(tris>5000&&tris<95000);
    g.exercise(g.machines[1],a,p,.01,2,.831);
    g.dispose();
    assert.equal(g.root.parent,null);
    assert.equal(g.people.length,0);
    assert.ok(lightMap&&!released&&!material);
    assert.equal(a.root.parent,g.scene);
    materials.main.removeEventListener('dispose',gone);
  }
  assert.equal(palettes.size,6);
});
