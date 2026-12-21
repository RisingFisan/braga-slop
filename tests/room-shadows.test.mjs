import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {RoomShadows,roomShadowUniforms,roomFloorMaterial} from '../src/render/roomShadows.js';
import {updateLampGrid,updateRoomGrid} from '../src/render/lampGrid.js';
import {CarBatch} from '../src/vehicles/carBatch.js';
import {officeFittings} from '../src/interiors/criticalOffice.js';
import {officeX,officeZ} from '../src/world/sites/criticalOffice.js';
import {lowerDrop,kitchenLevel,vestibule} from '../src/world/sites/critical.js';

function setup(){
  const scene=new T.Scene(),group=new T.Group(),root=new T.Group();
  const table=new T.Mesh(),glass=new T.Mesh(),player=new T.Mesh(),street=new T.Mesh();
  glass.material.transparent=true;
  root.add(player);
  group.add(table,glass);
  scene.add(group,root,street);
  const target={},passes=[];
  const renderer={
    shadowMap:{enabled:true},target,
    setRenderTarget(o){this.target=o},
    getRenderTarget(){return this.target},
    render(s,cam){
      assert.equal(s.overrideMaterial.isMeshDepthMaterial,true);
      assert.equal(this.shadowMap.enabled,false);
      const visible=[];
      s.traverseVisible(mesh=>{if(mesh.isMesh&&mesh.layers.test(cam.layers))visible.push(mesh)});
      passes.push(visible);
    }
  };
  const game={
    visits:{active:false},driver:{position:{x:81,z:-7,level:0},walker:{root}},
    w:{floor:(x,z,level)=>8+level*3},city:{sites:[{mesh:group,indoor:true},{mesh:street}]},
    data:{shadows:true,shadowTier:1},renderer,t:1
  };
  const uniforms=roomShadowUniforms(),pass=new RoomShadows(uniforms);
  return {pass,game,scene,group,root,uniforms,table,player,passes,target};
}

test('walk-in room shadows follow the floor and clip out glass, roofs and the street',()=>{
  const {pass,game,scene,uniforms,table,player,passes,target}=setup();
  pass.update(game,scene,false);
  assert.equal(passes.length,0);
  pass.update(game,scene,true);
  assert.deepEqual(passes[0],[table,player]);
  assert.equal(game.renderer.target,target);
  assert.ok(game.renderer.shadowMap.enabled);
  assert.equal(scene.overrideMaterial,null);
  assert.equal(table.layers.mask,1);
  assert.ok(uniforms.roomDepth.value.isDepthTexture);
  const project=y=>new T.Vector3(81,y,-7).applyMatrix4(uniforms.roomProjection.value);
  assert.ok(project(8).z<1&&project(9.8).z> -1);
  assert.ok(project(10).z< -1&&project(7).z>1);
  assert.notEqual(project(8).x,project(9).x);
  pass.update(game,scene,true);
  assert.equal(passes.length,1,'reuse the cached map at rest');
  game.driver.position.level=1;
  pass.update(game,scene,true);
  assert.ok(project(8).z>1&&project(11).z<1);
  assert.equal(passes.length,2);
  game.driver.walker.root.visible=false;
  pass.update(game,scene,true);
  assert.deepEqual(passes[2],[table],'no leftover player shadow in first person or photos');
  pass.update(game,scene,false);
  assert.equal(uniforms.roomStrength.value,0);
  pass.reset();
  assert.equal(uniforms.roomDepth.value,null);
});

test('visit scenes, including canvas floors, share the shadow map without needing the outdoor shadow switch',()=>{
  const {pass,game,scene,group,table,passes,uniforms}=setup();
  game.visits={active:true,player:{x:1,z:2},room:{root:group}};
  game.city=null;
  game.data.shadows=false;
  game.renderer.shadowMap.enabled=false;
  pass.update(game,scene,true);
  assert.deepEqual(passes[0],[table]);
  assert.ok(uniforms.roomStrength.value>0);
  assert.equal(pass.target.width,512);
  assert.equal(pass.last.y,0);
  assert.equal(game.renderer.shadowMap.enabled,false);
  for(const type of [T.MeshPhongMaterial,T.MeshLambertMaterial]){
    const material=roomFloorMaterial(new type(),uniforms);
    const shader={vertexShader:'#include <project_vertex>',fragmentShader:'#include <opaque_fragment>',uniforms:{}};
    material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.roomDepth,uniforms.roomDepth);
    assert.match(shader.fragmentShader,/outgoingLight\*=roomShadow/);
    material.dispose();
  }
  pass.reset();
});

test('an interrupted depth pass restores the renderer, original material and layers',()=>{
  const {pass,game,scene,table,target}=setup();
  const original=scene.overrideMaterial=new T.MeshBasicMaterial();
  table.layers.enable(2);
  game.renderer.render=()=>{throw Error('interrupted')};
  assert.throws(()=>pass.update(game,scene,true),/interrupted/);
  assert.equal(table.layers.mask,5);
  assert.equal(game.renderer.target,target);
  assert.equal(scene.overrideMaterial,original);
  assert.ok(game.renderer.shadowMap.enabled);
  pass.reset();
});

test('Critical Manufacturing fittings illuminate the waiting area, vestibule, garden offices and both long floors',()=>{
  const {indoorLights}=officeFittings();
  for(const [x,z,floor] of [[vestibule.x,vestibule.z,0],[7,19,0],[13,17,0],[-1,0,0],[5.8,-7,0],
    [20,1,0],[-2.15,3,.3],[-2.15,8,0],[-19,17,kitchenLevel],[-19,17,-lowerDrop]]){
    const fixtures=indoorLights.filter(([u,v,w,r])=>v>floor+1.6&&v<floor+3.6&&
      Math.hypot(u+officeX-x,v-floor,w+officeZ-z)<r);
    assert.ok(fixtures.length,'missing light at '+[x,z,floor]);
  }
  assert.ok(indoorLights.every(light=>light.length===4&&light.every(Number.isFinite)&&light[3]>0&&light[3]<=7));
});

test('tight fixture lists retain every contributing lamp and aperture, and all marble reflections',()=>{
  const lights=[[8134.0002,2,-7,4.2],[8131,1.3,-4.5,-5.7],[8134.1,-.8,-7,7],[8137,3,-4.2,2],[8134+224,2,-7,6]];
  const compact={},broad={};
  updateRoomGrid(compact,lights);
  updateLampGrid(broad,lights,7);
  function lookup(grid,x,z,span,columns,channel){
    const {width,data}=grid.value.image;
    const mask=columns-1;
    const offset=4*((Math.floor(x/span)&mask)+(Math.floor(z/span)&mask)*width)+channel;
    return Array.from(data.subarray(data[offset]*4,data[offset+1]*4));
  }
  let tested=0,skipped=0;
  for(let x=8123;x<=8147;x+=.5)for(let z=-19;z<6;z+=.5){
    const near=lookup(compact,x,z,1.75,128,0),all=lookup(broad,x,z,7,32,0);
    const contributing=list=>{
      const active=[];
      for(let i=0;i<list.length;i+=4)if(Math.hypot(list[i]-x,list[i+2]-z)<Math.abs(list[i+3]))active.push(...list.slice(i,i+4));
      return active;
    };
    assert.deepEqual(contributing(near),contributing(all));
    assert.deepEqual(lookup(compact,x,z,7,32,2),all);
    skipped+=all.length-near.length;
    tested+=all.length;
  }
  assert.ok(skipped>tested*.4,'avoid scanning unreachable fixtures in the pixel shader');
  updateRoomGrid(compact,[]);
  assert.deepEqual(lookup(compact,8134,-7,1.75,128,0),[]);
  assert.deepEqual(lookup(compact,8134,-7,7,32,2),[]);
  compact.value.dispose();broad.value.dispose();
});

test('campus parking outside the view is skipped without removing edge cars, paint, shadow casters or other views',()=>{
  const batch=new CarBatch(new T.MeshBasicMaterial());
  const camera=new T.PerspectiveCamera(90,1,.05,160);
  const cars=[[0,65,0xff0000],[0,-72,0x33cc33],[72,-71,0x1111ff],[4,10,0x666666]].map(([x,z,color])=>{
    const root=new T.Group();
    root.position.set(x,0,z);
    return {x,z,model:0,color,root,body:new T.Group(),instancedCar:true};
  });
  batch.update(cars,0,0,true);
  const mesh=batch.far.get(0),mat=new T.Matrix4(),col=new T.Color();
  const visible=()=>{
    const instances=[];
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,mat);mesh.getColorAt(i,col);
      instances.push([mat.elements[12],mat.elements[14],col.getHex()]);
    }
    return instances.sort((a,b)=>a[1]-b[1]);
  };
  const all=visible();
  batch.selectView(camera);
  assert.deepEqual(visible(),[[0,-72,0x33cc33],[72,-71,0x1111ff]]);
  assert.equal(batch.near.get(0).count,1);
  batch.restoreView();
  assert.deepEqual(visible(),all);
  camera.rotation.y=Math.PI;
  batch.selectView(camera);
  assert.deepEqual(visible(),[[0,65,0xff0000]]);
  batch.restoreView();
  assert.deepEqual(visible(),all);
  camera.rotation.y=Math.PI/2;
  batch.selectView(camera);
  assert.equal(mesh.visible,false);
  batch.restoreView();
  assert.equal(mesh.visible,true);
  assert.deepEqual(visible(),all);
  batch.mat.dispose();
});
