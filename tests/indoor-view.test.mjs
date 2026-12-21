import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {IndoorView} from '../src/render/indoorView.js';
import {Batch} from '../src/render/geometry.js';
import {Fittings} from '../src/interiors/interiorObjects.js';
import {S} from '../src/render/surfaces.js';
import {CarBatch} from '../src/vehicles/carBatch.js';

const material=new T.MeshBasicMaterial({side:T.DoubleSide});
const box=(x,y,z)=>new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(.5,.5,.5));

test('only whole bounds behind opaque room panels disappear, including across floors',()=>{
  const b=new Batch(),view=new IndoorView(),eye=new T.PerspectiveCamera(90,1,.05,200);
  b.panel(-2,0,-4,2,4,0xffffff);
  b.panel(2,0,-4,2,4,0xffffff);
  b.panel(0,0,-4,2,4,0xffffff,S.words);
  b.box(0,-2,-5,10,.1,10,0xffffff);
  const shell=b.mesh(material);
  view.begin(eye);
  view.addShell(shell);
  assert.ok(view.hidden(box(4,0,-8)));
  assert.ok(view.hidden(box(-4,0,-8)));
  assert.ok(view.hidden(box(0,-4,-8)));
  assert.ok(!view.hidden(box(0,0,-8)),'cutout over the opening');
  assert.ok(!view.hidden(box(2,0,-8)),'partly visible past the jamb');
  assert.ok(!view.hidden(box(1,0,-2)),'in front of the wall');
  for(const key of ['transparent','changing']){
    const obj=key==='changing'?shell.userData:material;
    obj[key]=true;
    view.begin(eye);view.addShell(shell);
    assert.equal(view.count,0);
    obj[key]=false;
  }
  eye.position.z=-4;
  view.begin(eye);view.addShell(shell);
  assert.ok(!view.hidden(box(4,0,-8)),'no stale occluder across a threshold');
  eye.position.z=0;eye.near=5;eye.updateProjectionMatrix();
  view.begin(eye);view.addShell(shell);
  assert.ok(!view.hidden(box(4,0,-8)),'near-clipped panels cannot hide objects');
});

test('room fittings and scenery keep every transform across view, shadow and probe passes',()=>{
  const view=new IndoorView(),camera=new T.PerspectiveCamera(90,1,.05,200);
  const root=new T.Group(),b=new Fittings();
  b.panel(-2,0,-4,2,4,0xffffff);
  for(const x of [-4,0,4,11])b.copy('desk',x,0,-8,0,g=>g.box(0,0,0,.4,.4,.4,0xffffff));
  b.finish(root,material);
  root.position.set(8100,1.4,6);
  root.rotation.y=.4;
  camera.position.copy(root.position);camera.rotation.copy(root.rotation);
  const desks=root.children.find(m=>m.isInstancedMesh);
  const xs=()=>Array.from({length:desks.count},(_,i)=>desks.instanceMatrix.array[i*16+12]).sort((a,b)=>a-b);
  const game={visits:{active:true,room:{root}}};
  view.apply(game,camera);
  assert.deepEqual(xs(),[0,4]);
  view.restore();
  assert.deepEqual(xs(),[-4,0,4,11]);
  const trees=desks.clone();
  trees.castShadow=true;
  trees.position.copy(root.position);trees.rotation.copy(root.rotation);
  game.visits.active=false;
  game.city={sites:[{indoor:true,mesh:root}],scenery:{types:{trees:{mesh:trees}}}};
  game.renderer={shadowMap:{enabled:true}};
  game.atmo={sun:{castShadow:true,shadow:{needsUpdate:true}},sunFar:{castShadow:false}};
  view.apply(game,camera);
  assert.equal(trees.count,4);
  view.restore();
  game.atmo.sun.shadow.needsUpdate=false;
  view.apply(game,camera);
  assert.equal(trees.count,2);
  view.restore();
  camera.rotation.y+=Math.PI;
  view.apply(game,camera);
  assert.equal(trees.visible,false);
  view.restore();
  assert.ok(trees.visible&&desks.visible);
  assert.equal(trees.count,4);
  assert.deepEqual(xs(),[-4,0,4,11]);
});

test('a wall hides distant cars without changing window views, paint or the near shadow batch',()=>{
  const view=new IndoorView(),camera=new T.PerspectiveCamera(90,1,.05,200);
  const b=new Batch(),batch=new CarBatch(material);
  b.panel(0,0,-8,4,6,0xffffff);
  view.begin(camera);view.addShell(b.mesh(material));
  batch.update([[0,-65],[39,-65],[0,-30]].map(([x,z])=>{
    const root=new T.Group();
    root.position.set(x,0,z);
    return {root,body:new T.Group(),model:0,x,z,instancedCar:true,color:x?0xff8800:0x00ff00};
  }),0,0,true);
  const mesh=batch.far.get(0),color=new T.Color();
  batch.selectView(camera,view);
  assert.equal(mesh.count,1);
  mesh.getColorAt(0,color);
  assert.equal(color.getHex(),0xff8800);
  assert.equal(batch.near.get(0).count,1);
  batch.restoreView();
  assert.equal(mesh.count,2);
  mesh.getColorAt(1,color);
  assert.equal(color.getHex(),0x00ff00);
});

test('stationary views reuse visibility until a shell, instance transform or eye changes',()=>{
  const view=new IndoorView(),camera=new T.PerspectiveCamera(90,1,.05,200);
  const root=new T.Group(),b=new Fittings();
  b.panel(0,0,-4,4,4,0xffffff);
  b.copy('desk',0,0,-8,0,g=>g.box(0,0,0,.4,.4,.4,0xffffff));
  b.finish(root,material);
  const shell=root.children.find(m=>m.userData.roomShell);
  const desk=root.children.find(m=>m.isInstancedMesh);
  let reads=0;
  const get=desk.getMatrixAt;
  desk.getMatrixAt=function(...args){reads++;return get.apply(this,args)};
  const frame=()=>{
    view.apply({visits:{active:true,room:{root}}},camera);
    const count=desk.count;
    view.restore();
    return count;
  };
  assert.equal(frame(),0);
  assert.equal(frame(),0);
  assert.equal(reads,1);
  shell.visible=false;
  assert.equal(frame(),1);
  shell.visible=true;
  assert.equal(frame(),0);
  shell.position.x=6;
  assert.equal(frame(),1);
  shell.position.x=0;
  desk.setMatrixAt(0,new T.Matrix4().makeTranslation(6,0,-8));
  desk.instanceMatrix.needsUpdate=true;
  assert.equal(frame(),1);
  camera.rotation.y=Math.PI;
  assert.equal(frame(),0);
  assert.ok(desk.visible&&desk.count===1);
});
