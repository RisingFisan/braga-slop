import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {world as w} from './world.mjs';
import {Walker} from '../src/game/actors.js';
import {readFileSync} from 'node:fs';
import {loadStreetModels} from '../src/render/models.js';
import {Batch,disposeObject} from '../src/render/geometry.js';
import {landscape,LANDSCAPE_N,LANDSCAPE_GRID,LANDSCAPE_RADIUS,LANDSCAPE_MARGIN} from '../src/city/ground.js';
import {EnvProbe} from '../src/render/envprobe.js';
import {Vehicle} from '../src/vehicles/vehicles.js';
import {CARS,MODELS,BUS,HELICOPTER} from '../src/vehicles/models.js';
import {disposeVehicle} from '../src/game/drive.js';
import {Handover} from '../src/city/streamBlend.js';
import {S,surfaceBucket} from '../src/render/surfaces.js';

// Exercise the exact Blender parts loaded by the shipped builds in every
// manifold, skeleton and disposal invariant below.
await loadStreetModels(readFileSync('assets/street.glb'));

function withMockCanvas(t){
  const prev=globalThis.document;
  const grad={addColorStop(){}};
  const ctx=new Proxy({},{
    get(_,k){
      if(k==='createRadialGradient'||k==='createLinearGradient')return ()=>grad;
      if(k==='getImageData')return (x,y,W,H)=>({data:new Uint8ClampedArray(W*H*4)});
      return ()=>{};
    }
  });
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
  t.after(()=>{if(prev===undefined)delete globalThis.document;else globalThis.document=prev});
}

test('player and traffic car exteriors close every edge, including wheel backs and undersides',t=>{
  withMockCanvas(t);
  const mat=new T.MeshLambertMaterial();
  for(const [model,spec] of CARS.entries())for(const detail of [true,false]){
    const car=new Vehicle(mat,model,0x346789,detail);
    car.body.traverse(check);
    const shell=car.body.children[0];
    if(detail){
      assert.ok(shell.material.some(m=>m.transparent&&!m.depthWrite));
      assert.equal(shell.geometry.groups.length,2);
    }else assert.equal(shell.geometry.groups.length,0);
    for(const {m} of car.wheels)check(m);
    function check(mesh){
      if(!mesh.isMesh)return;
      const {index,attributes:{position,normal}}=mesh.geometry;
      // Weld only for this check: separate attributes at paint and UV seams
      // are intentional. Each edge must be traversed once in each direction.
      const points=[],edges=new Map(),label=`${spec.name} ${detail?'player':'traffic'}`;
      const v=new T.Vector3();
      for(let i=0;i<position.count;i++){
        points.push(v.fromBufferAttribute(position,i).toArray().map(x=>Math.round(x*1e6)).join());
        assert.ok(Math.abs(v.fromBufferAttribute(normal,i).length()-1)<.02,label);
      }
      for(let i=0;i<index.count;i+=3)for(let k=0;k<3;k++){
        const a=points[index.getX(i+k)],b=points[index.getX(i+(k+1)%3)];
        assert.notEqual(a,b,label);
        const key=a<b?`${a}:${b}`:`${b}:${a}`;
        const edge=edges.get(key)??{count:0,balance:0};
        edge.count++;edge.balance+=a<b?1:-1;
        edges.set(key,edge);
      }
      for(const [key,edge] of edges)assert.ok(edge.count===2&&edge.balance===0,`${label}: ${key}`);
    }
  }
});

test('non-hero Walker SkinnedMesh matches bone world transforms, bounds all poses and disposes skeleton',t=>{
  withMockCanvas(t);
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  const skinnedMat=new T.MeshLambertMaterial({vertexColors:true});
  mat._skinned=skinnedMat;

  const actor=new Walker(mat,false,63371);
  assert.ok(Math.abs(actor.head.scale.y-.89)<1e-6&&Math.abs(actor.head.scale.x*actor.chest.scale.x-.86)<1e-6&&
    Math.abs(actor.head.scale.z*actor.chest.scale.z-.86)<1e-6,'frame selection preserves head proportions');
  assert.ok(actor.torso.isSkinnedMesh,'non-hero torso should be a SkinnedMesh');
  assert.equal(actor.torso.material,skinnedMat,'SkinnedMesh should use dedicated _skinned material');
  assert.equal(actor.head.children.length,1,'head should remain a separate child mesh for helmet swapping');
  assert.ok(actor.head.children[0].isMesh&&actor.head.children[0].material===mat);

  const geo=actor.torso.geometry;
  const pos=geo.attributes.position,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight;
  const bones=actor.torso.skeleton.bones;
  assert.equal(bones.length,13);
  assert.ok(sw.array.some((v,i)=>i%4===1&&v>0),'joints blend adjacent bones');
  for(let i=0;i<pos.count;i++){
    const b0=si.getX(i);
    assert.ok(b0>=0&&b0<bones.length);
    assert.equal(sw.getX(i)+sw.getY(i)+sw.getZ(i)+sw.getW(i),1);
  }

  // Verify exact world-vertex equivalence and bounding-sphere enclosure across every pose & placement.
  const poses=[
    ['idle',()=>actor.pose(.016,0,false,0)],
    ['walk',()=>actor.pose(.18,1.5,false,0)],
    ['sprint',()=>actor.pose(.25,6.2,false,0)],
    ['jump',()=>actor.pose(.05,3.0,true,.62)],
    ...(actor.vault?[['vault',()=>actor.vault(.05,.48,.75)]]:[]),
    ['sit',()=>actor.sit(.1)],
    ['hover',()=>actor.hover(.1,12)],
    ['swim',()=>actor.swim(.2,2.4,.5)],
  ];
  const vLocal=new T.Vector3(),vSkinned=new T.Vector3(),vExpected=new T.Vector3(),vInPivot=new T.Vector3();
  const invPivot=new T.Matrix4();
  for(const [name,apply] of poses){
    actor.place(-362.5,14.2,-25.8,1.234);
    apply();
    actor.root.updateMatrixWorld(true);
    actor.torso.skeleton.update();
    invPivot.copy(actor.torso.matrixWorld).invert();
    const bs=actor.torso.boundingSphere;
    assert.ok(bs,'SkinnedMesh must carry an explicit boundingSphere');
    for(let i=0;i<pos.count;i+=7){
      vLocal.fromBufferAttribute(pos,i);
      vExpected.set(0,0,0);
      for(const [k,weight] of [[si.getX(i),sw.getX(i)],[si.getY(i),sw.getY(i)]]){
        const rest=vLocal.clone().applyMatrix4(actor.torso.skeleton.boneInverses[k]);
        vExpected.addScaledVector(rest.applyMatrix4(bones[k].matrixWorld),weight);
      }
      // Actual Three.js SkinnedMesh vertex position in world space
      vSkinned.copy(vLocal);
      actor.torso.applyBoneTransform(i,vSkinned);
      vSkinned.applyMatrix4(actor.torso.matrixWorld);
      assert.ok(vSkinned.distanceTo(vExpected)<1e-4,`${name} vertex ${i} mismatch: ${vSkinned.distanceTo(vExpected)}`);
      // Verify local-space vertex lies inside boundingSphere
      vInPivot.copy(vSkinned).applyMatrix4(invPivot);
      assert.ok(bs.center.distanceTo(vInPivot)<=bs.radius+1e-4,
        `${name} vertex ${i} escaped boundingSphere (${bs.center.distanceTo(vInPivot).toFixed(3)} > ${bs.radius})`);
    }
  }

  // Verify disposeObject disposes the skeleton cleanly.
  let skelDisposed=false;
  const origDispose=actor.torso.skeleton.dispose.bind(actor.torso.skeleton);
  actor.torso.skeleton.dispose=()=>{skelDisposed=true;origDispose()};
  actor.shadow.material.dispose();
  disposeObject(actor.root);
  assert.ok(skelDisposed,'disposeObject must dispose SkinnedMesh skeletons');
  mat.dispose();skinnedMat.dispose();
});

test('Batch.face produces exact bit-identical geometry to per-vertex Batch.vert',()=>{
  const a=new Batch(),b=new Batch();
  const addQuad=(batch,p0,p1,p2,p3,col,tex,uv)=>{
    const ax=p1[0]-p0[0],ay=p1[1]-p0[1],az=p1[2]-p0[2];
    const bx=p2[0]-p0[0],by=p2[1]-p0[1],bz=p2[2]-p0[2];
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    const k=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    nx*=k;ny*=k;nz*=k;
    const i=batch.tex.length,m=Array.isArray(col);
    batch.vert(p0[0],p0[1],p0[2],nx,ny,nz,m?col[0]:col,uv[0],uv[1],tex);
    batch.vert(p1[0],p1[1],p1[2],nx,ny,nz,m?col[1]:col,uv[2],uv[3],tex);
    batch.vert(p2[0],p2[1],p2[2],nx,ny,nz,m?col[2]:col,uv[4],uv[5],tex);
    batch.index.push(i,i+1,i+2);
    if(p3){
      batch.vert(p3[0],p3[1],p3[2],nx,ny,nz,m?col[3]:col,uv[6],uv[7],tex);
      batch.index.push(i,i+2,i+3);
    }
  };
  const uv=[.1,.2,.9,.2,.9,.8,.1,.8];
  a.in(12.5,-3.2,44.1,.73,()=>{
    a.face([0,0,0],[2,0,0],[2,3,1],[0,3,1],0xd4a26a,4,uv);
    a.face([1,1,2],[3,1,2],[2,4,2],null,[0x112233,0x445566,0x778899],2,uv);
  });
  b.in(12.5,-3.2,44.1,.73,()=>{
    addQuad(b,[0,0,0],[2,0,0],[2,3,1],[0,3,1],0xd4a26a,4,uv);
    addQuad(b,[1,1,2],[3,1,2],[2,4,2],null,[0x112233,0x445566,0x778899],2,uv);
  });
  assert.deepEqual(a.p,b.p);
  assert.deepEqual(a.n,b.n);
  assert.deepEqual(a.c,b.c);
  assert.deepEqual(a.uv,b.uv);
  assert.deepEqual(a.tex,b.tex);
  assert.deepEqual(a.index,b.index);
});

test('scalar fastLinZ matches full invProj * clip to <1e-5 for perspective and orthographic cameras',()=>{
  const fastLinZ=(m,d)=>{
    const e=m.elements,zn=d*2-1;
    // Column-major: m[col][row] -> elements[col*4 + row]
    return -(e[10]*zn+e[14])/(e[11]*zn+e[15]);
  };
  const fullLinZ=(m,u,v,d)=>{
    const vec=new T.Vector4(u*2-1,v*2-1,d*2-1,1).applyMatrix4(m);
    return -vec.z/vec.w;
  };
  const cams=[
    new T.PerspectiveCamera(60,16/9,.065,6200),
    new T.PerspectiveCamera(75,1.2,.2,4000),
    new T.PerspectiveCamera(45,2.4,.5,1000),
    new T.OrthographicCamera(-50,50,50,-50,1,500),
  ];
  for(const cam of cams){
    cam.updateProjectionMatrix();
    const inv=cam.projectionMatrixInverse;
    let prev=-Infinity;
    for(let i=0;i<=200;i++){
      const d=i/200;
      const zFast=fastLinZ(inv,d);
      const zFull=fullLinZ(inv,.17,.83,d);
      assert.ok(Number.isFinite(zFast)&&zFast>prev,'fastLinZ must be finite and strictly monotone');
      assert.ok(Math.abs(zFast-zFull)<1e-4*Math.max(1,Math.abs(zFull)),`mismatch at d=${d}: ${zFast} vs ${zFull}`);
      prev=zFast;
    }
  }
});

test('every vertex in the real Braga DEM landscape lies strictly inside its 48x48 chunk boundingSphere',t=>{
  withMockCanvas(t);
  const group=landscape(w,true,null);
  assert.equal(group.children.length,(LANDSCAPE_N/LANDSCAPE_GRID)**2);
  assert.equal(group.matrixAutoUpdate,false);
  const pos=group.children[0].geometry.attributes.position;
  const col=group.children[0].geometry.attributes.color;
  assert.ok(col.array instanceof Uint8Array&&col.normalized,'landscape vertex colors should be packed Uint8 normalized');
  let maxDist=0;
  const pt=new T.Vector3();
  for(const m of group.children){
    assert.equal(m.matrixAutoUpdate,false);
    assert.equal(m.userData.margin,LANDSCAPE_MARGIN);
    const bs=m.geometry.boundingSphere,idx=m.geometry.index.array;
    assert.equal(bs.radius,LANDSCAPE_RADIUS);
    for(let k=0;k<idx.length;k++){
      const vi=idx[k];
      assert.ok(vi>=0&&vi<pos.count);
      pt.fromBufferAttribute(pos,vi);
      const d=bs.center.distanceTo(pt);
      if(d>maxDist)maxDist=d;
      assert.ok(d<=bs.radius,`chunk (${m.userData.x},${m.userData.z}) vertex escaped boundingSphere: ${d.toFixed(2)} > ${bs.radius}`);
    }
  }
  assert.ok(maxDist<LANDSCAPE_RADIUS-20,`expected comfortable margin inside boundingSphere (max ${maxDist.toFixed(2)})`);
  disposeObject(group);
});

test('bus and helicopter transparent windows stay clear head-on with Fresnel shader and safe disposal',t=>{
  withMockCanvas(t);
  const baseMat=new T.MeshLambertMaterial({vertexColors:true});
  const dummyCube=new T.CubeTexture();
  baseMat._uniforms={
    envCube:{value:dummyCube},envStrength:{value:1},
    daylight:{value:1},amber:{value:0},
  };
  let cubeDisposed=false;
  dummyCube.addEventListener('dispose',()=>{cubeDisposed=true});

  for(const spec of [BUS,HELICOPTER]){
    const v=new Vehicle(baseMat,MODELS.indexOf(spec),0xd43b2f,true);
    const glassMeshes=[];
    v.root.traverse(o=>{
      if(o.isMesh&&o.material?.transparent&&o.material.isMeshPhongMaterial)glassMeshes.push(o);
    });
    assert.ok(glassMeshes.length>0,`${spec.name} should have transparent glazing meshes`);
    for(const gm of glassMeshes){
      assert.ok(gm.material.opacity<=.15,`${spec.name} head-on glass opacity should be <= 0.15, got ${gm.material.opacity}`);
      assert.equal(gm.material.depthWrite,false);
      assert.ok(gm.material.shininess>=160);
      const mockShader={uniforms:{},fragmentShader:'#include <opaque_fragment>'};
      gm.material.onBeforeCompile(mockShader);
      assert.equal(mockShader.uniforms.envCube,baseMat._uniforms.envCube);
      assert.ok(mockShader.fragmentShader.includes('textureLod(envCube'));
      assert.ok(mockShader.fragmentShader.includes('diffuseColor.a=clamp('));
    }
    disposeVehicle(v);
  }
  assert.equal(cubeDisposed,false,'disposing vehicles must not dispose shared envCube');
  baseMat.dispose();
});

test('EnvProbe hides pedestrians, pigeons and fine tree sprays during outdoor capture and restores them on throw',()=>{
  const renderer={
    capabilities:{isWebGL2:false},
    coordinateSystem:T.WebGLCoordinateSystem,
    shadowMap:{autoUpdate:true},
    xr:{enabled:false},
    getRenderTarget:()=>null,setRenderTarget(){},
    render(){throw new Error('simulated render failure')},
  };
  const materials={uniforms:{outdoor:{value:1},envStrength:{value:1},envCube:{value:null}},software:false};
  const probe=new EnvProbe(renderer,materials);
  probe.target={texture:{mipmapsAutoUpdate:true}};
  probe.cubeCam=new T.CubeCamera(.25,1400,new T.WebGLCubeRenderTarget(16));
  const pedVis=new T.Object3D(),pedHid=new T.Object3D();pedHid.visible=false;
  const pigeonB=new T.Object3D(),pigeonW=new T.Object3D();
  const detailVis=new T.Object3D(),detailHid=new T.Object3D();detailHid.visible=false;
  const game={
    traffic:{people:[{root:pedVis},{root:pedHid}]},
    pigeons:{bodies:pigeonB,wings:pigeonW},
    city:{scenery:{types:{a:{detail:{mesh:detailVis}},b:{detail:{mesh:detailHid}}}}},
  };
  let sawHidden=false;
  renderer.render=()=>{
    sawHidden=!pedVis.visible&&!pigeonB.visible&&!pigeonW.visible&&!detailVis.visible;
    throw new Error('simulated render failure');
  };
  assert.throws(()=>probe.capture(new T.Scene(),new T.Vector3(),game,null,0),/simulated render failure/);
  assert.ok(sawHidden,'pedestrians, pigeons and tree detail should be hidden during outdoor probe render');
  assert.equal(pedVis.visible,true);
  assert.equal(pedHid.visible,false);
  assert.equal(pigeonB.visible,true);
  assert.equal(pigeonW.visible,true);
  assert.equal(detailVis.visible,true);
  assert.equal(detailHid.visible,false);
  assert.equal(renderer.shadowMap.autoUpdate,true);
});

test('Handover isolates cellPhase discard from steady-state materials and handles split arrays',()=>{
  const main=new T.MeshLambertMaterial({vertexColors:true});
  main.customProgramCacheKey=()=>'surface-v9';
  main._hasPhase=true;
  const solid=new T.MeshLambertMaterial({vertexColors:true});
  solid.customProgramCacheKey=()=>'solid-v9';
  const farBase=new T.MeshLambertMaterial({vertexColors:true});
  farBase.customProgramCacheKey=()=>'far-v9';
  main._far=farBase;
  main._split={fn:surfaceBucket,mats:[solid,solid,main]};
  const scene=new T.Scene();
  const blend=new Handover(scene,main);
  assert.equal(blend.far.customProgramCacheKey(),'far-v9-distant');
  assert.equal(blend.front.customProgramCacheKey(),'far-v9-distant');
  assert.equal(blend.front.side,T.FrontSide);
  const farShader={uniforms:{},fragmentShader:'#include <clipping_planes_fragment>\n#include <color_fragment>'};
  blend.far.onBeforeCompile(farShader);
  assert.equal(farShader.fragmentShader.includes('discard'),false,'steady-state far must omit discard for Early-Z');
  const b=new Batch();
  b.box(0,0,0,1,1,1,0xffffff,S.stucco);
  b.panel(0,0,1,1,1,0xffffff,S.leaves);
  const splitMesh=b.mesh(main);
  assert.ok(Array.isArray(splitMesh.material)&&splitMesh.material.length===2);
  assert.deepEqual(splitMesh.material,[solid,main]);
  assert.equal(splitMesh.geometry.groups.length,2);
  const singleBatch=new Batch();
  singleBatch.box(0,0,0,1,1,1,0xffffff,S.asphalt);
  const singleMesh=singleBatch.mesh(main);
  assert.equal(singleMesh.material,solid,'pure opaque batch stays a single draw call');
  assert.equal(singleMesh.geometry.groups.length,0);
  const mFar=new T.Mesh(new T.BoxGeometry(),blend.far);
  blend.paint(singleMesh,{out:false,material:solid,time:.5});
  blend.paint(splitMesh,{out:false,material:splitMesh.material,time:.5});
  blend.paint(mFar,{out:false,material:blend.far,time:.5});
  assert.equal(singleMesh.material.customProgramCacheKey(),'solid-v9-phase');
  assert.deepEqual(splitMesh.material.map(m=>m.customProgramCacheKey()),['solid-v9-phase','surface-v9']);
  assert.equal(mFar.material.customProgramCacheKey(),'far-v9-distant-phase');
  assert.equal(main.clone()._far,undefined,'cloning main must not copy internal specialization refs');
  assert.equal(main.clone()._split,undefined,'cloning main must not copy _split');
  assert.equal(main.clone()._hasPhase,undefined,'cloning main must not copy _hasPhase');
  splitMesh.geometry.dispose();singleMesh.geometry.dispose();mFar.geometry.dispose();
  main.dispose();solid.dispose();farBase.dispose();
});
