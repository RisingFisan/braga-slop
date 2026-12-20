import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {WaterView} from '../src/render/water.js';
import {POOL,RESERVOIR} from '../src/world/hydrology.js';

test('moving and turning refresh the reflection immediately while a static view reuses it',()=>{
  let renders=0,target=null;
  const camera=new T.PerspectiveCamera(60,1.6,.1,240);
  camera.position.set(45,4,50);camera.lookAt(45,0,40);
  const lake={kind:RESERVOIR,minX:20,maxX:70,minZ:20,maxZ:55,y:0};
  const renderer={
    shadowMap:{autoUpdate:true},getRenderTarget:()=>target,
    setRenderTarget:t=>target=t,render:()=>renders++
  };
  const game={
    camera,renderer,t:1,data:{},scene:{fog:{color:new T.Color()}},driver:{position:camera.position},
    w:{hydro:{cell:(x,z)=>x===0&&z===0?[lake]:null}},
    atmo:{uniforms:{},sun:{shadow:{needsUpdate:true}},sky:new T.Object3D()},
    mat:{uniforms:{}},markers:{group:{visible:true}},guide:{mesh:{visible:true}}
  };
  const water=new WaterView(game);
  const frame=()=>{
    game.t+=.005;camera.updateMatrixWorld(true);water.update();
    assert.equal(target,null);
    assert.ok(renderer.shadowMap.autoUpdate&&game.markers.group.visible&&game.guide.mesh.visible);
  };
  frame();frame();
  assert.equal(renders,1);
  const uv=water.uv.clone();
  camera.rotateY(.15);frame();
  assert.equal(renders,2);
  assert.ok(!uv.equals(water.uv));
  camera.position.x+=.12;frame();
  assert.equal(renders,3);
  camera.fov=75;camera.updateProjectionMatrix();frame();
  assert.equal(renders,4);
  game.data.low=true;frame();
  game.data.low=false;game.software=true;frame();
  assert.equal(renders,4);
  assert.ok(water.uniforms.planeY.value< -1000);
  game.software=false;frame();
  assert.equal(renders,5);
  game.data.reflections=0;frame();
  assert.equal(water.buffer,null);
  assert.equal(water.uniforms.reflectionMap.value,null);
  game.data.low=true;game.data.reflections=1;frame();
  assert.equal(renders,6);
  water.buffer.dispose();game.mat.water.dispose();water.uniforms.ripples.value.dispose();
});

test('water reflections hide street clutter and skip small pools during high flight',()=>{
  const camera=new T.PerspectiveCamera(60,1.6,.1,240);
  camera.position.set(45,4,50);camera.lookAt(45,0,40);camera.updateMatrixWorld(true);
  const pool={kind:POOL,lake:{area:220},minX:35,maxX:55,minZ:30,maxZ:45,y:0};
  const ped={root:{visible:true}},crowd={visible:true},pigeon={visible:true},grass={visible:true},detail={visible:true};
  let sawHidden=false,renders=0;
  const renderer={
    shadowMap:{autoUpdate:true},getRenderTarget:()=>null,setRenderTarget(){},
    render(){
      renders++;
      sawHidden=!ped.root.visible&&!crowd.visible&&!pigeon.visible&&!grass.visible&&!detail.visible;
      if(renders===2)throw new Error('mirror failure');
    },
  };
  const game={
    camera,renderer,t:1,data:{},scene:{fog:{color:new T.Color()}},driver:{position:camera.position},
    w:{hydro:{cell:(x,z)=>x===0&&z===0?[pool]:null}},
    atmo:{uniforms:{},sun:{shadow:{needsUpdate:true}},sky:new T.Object3D()},
    mat:{uniforms:{}},markers:{group:{visible:true}},guide:{mesh:{visible:true}},
    traffic:{people:[ped],crowd:{group:crowd}},pigeons:{bodies:pigeon,wings:pigeon},
    city:{agl:0,scenery:{grass:{mesh:grass},types:{tree0:{detail:{mesh:detail}}}}},
  };
  const water=new WaterView(game);
  water.update();
  assert.equal(renders,1);
  assert.ok(sawHidden,'planar water reflection must hide pedestrians, crowd, pigeons, grass and tree sprays');
  assert.ok(ped.root.visible&&crowd.visible&&pigeon.visible&&grass.visible&&detail.visible);
  // Restore visibility even on render throw.
  game.t=2;camera.position.x+=1;camera.updateMatrixWorld(true);
  assert.throws(()=>water.update(),/mirror failure/);
  assert.ok(ped.root.visible&&crowd.visible&&pigeon.visible&&grass.visible&&detail.visible);
  // Small pools above 22 m flight altitude should not trigger a full planar reflection pass.
  game.t=3;game.city.agl=28;camera.position.set(45,28,50);camera.lookAt(45,0,40);camera.updateMatrixWorld(true);
  water.update();
  assert.equal(renders,2);
  assert.ok(water.uniforms.planeY.value< -1000);
  water.buffer.dispose();game.mat.water.dispose();water.uniforms.ripples.value.dispose();
});
