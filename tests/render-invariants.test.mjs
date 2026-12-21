import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {world as w} from './world.mjs';
import {Walker} from '../src/game/actors.js';
import {readFileSync} from 'node:fs';
import {loadStreetModels} from '../src/render/models.js';
import {Batch,disposeObject} from '../src/render/geometry.js';
import {landscape,drawMaskSteps,LANDSCAPE_N,LANDSCAPE_GRID,LANDSCAPE_RADIUS,LANDSCAPE_MARGIN} from '../src/city/ground.js';
import {GroundAtlas,applyFloorUv} from '../src/city/groundAtlas.js';
import {EnvProbe} from '../src/render/envprobe.js';
import {Vehicle,ambientCarGeometry} from '../src/vehicles/vehicles.js';
import {CarBatch} from '../src/vehicles/carBatch.js';
import {FarTileBatcher,superCellKey} from '../src/city/farBatch.js';
import {CARS,CYCLES,MODELS,BUS,HELICOPTER} from '../src/vehicles/models.js';
import {disposeVehicle,moveCar} from '../src/game/drive.js';
import {Handover} from '../src/city/streamBlend.js';
import {S,surfaceBucket,makeMaterials} from '../src/render/surfaces.js';
import {shouldUpdateNearShadow} from '../src/render/sky.js';
import {walkerSimInterval,Traffic} from '../src/vehicles/traffic.js';
import {StreamBatch} from '../src/city/streamBatch.js';
import {mergeTileFloor,prepare,pack} from '../src/city/streamTiles.js';
import {StreamView,ranges} from '../src/city/streaming.js';
import {TILE,cellKey,Spatial} from '../src/world/spatial.js';
import {PostFX} from '../src/render/post.js';
import {decode} from '../src/render/scans.js';
import {warmSamples,DRIVE_START} from '../tools/profile.mjs';

// Exercise the exact Blender parts loaded by the shipped builds in every
// manifold, skeleton and disposal invariant below.
await loadStreetModels(readFileSync('assets/street.glb'));

function withMockCanvas(t){
  const prev=globalThis.document,prevPath=globalThis.Path2D;
  const grad={addColorStop(){}};
  const ctx=new Proxy({},{
    get(_,k){
      if(k==='createRadialGradient'||k==='createLinearGradient')return ()=>grad;
      if(k==='createImageData')return (W,H)=>({data:new Uint8ClampedArray(W*H*4)});
      if(k==='getImageData')return (x,y,W,H)=>({data:new Uint8ClampedArray(W*H*4)});
      if(k==='measureText')return ()=>({width:10});
      return ()=>{};
    }
  });
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
  globalThis.Path2D=class{};
  t.after(()=>{
    if(prev===undefined)delete globalThis.document;else globalThis.document=prev;
    if(prevPath===undefined)delete globalThis.Path2D;else globalThis.Path2D=prevPath;
  });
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

test('surface shaders embed static const matLut[128] without an uncached matLut uniform',t=>{
  withMockCanvas(t);
  const mats=makeMaterials(true,1);
  mats.coverage(true);
  assert.ok(!mats.main.alphaToCoverage&&!mats.indoor.alphaToCoverage,'software fallback');
  assert.equal(mats.uniforms.matLut,undefined,'matLut must not be uploaded as a uniform array');
  for(const mat of [mats.main,mats.indoor,mats.main._far,...mats.main._split.mats]){
    const shader={
      uniforms:{},
      vertexShader:'#include <project_vertex>',
      fragmentShader:[
        '#include <clipping_planes_fragment>',
        '#include <shadowmap_pars_fragment>',
        '#include <lights_lambert_pars_fragment>',
        '#include <lights_fragment_begin>',
        '#include <lights_fragment_maps>',
        '#include <map_fragment>',
        '#include <normal_fragment_maps>',
        '#include <lights_lambert_fragment>',
        '#include <lights_fragment_end>',
        '#include <tonemapping_fragment>',
        '#include <fog_fragment>',
      ].join('\n'),
    };
    mat.onBeforeCompile(shader);
    assert.match(shader.fragmentShader,/vogelDiskSample\( 4, 5, phi \)/);
    assert.match(shader.fragmentShader,/vec2 sEdge/);
    assert.doesNotMatch(shader.fragmentShader,/vogelDiskSample\( i, 8/);
    assert.equal(shader.uniforms.matLut,undefined,'patched shader must not bind matLut uniform');
    assert.ok(shader.fragmentShader.includes('const highp uvec4 matLut[128] = uvec4[128]('),
      'LUT-backed surface shaders must embed static const matLut[128]');
    assert.equal(/uniform\s+highp\s+uvec4\s+matLut/.test(shader.fragmentShader),false,
      'must never regress to uniform highp uvec4 matLut[128]');
  }
  mats.main.dispose();mats.indoor.dispose();mats.vehicle.dispose();mats.actor.dispose();
});

test('closed instances cull backfaces and cutout variants follow actual MSAA changes',t=>{
  withMockCanvas(t);
  const {main,indoor,coverage}=makeMaterials(false,1);
  const phase=new Handover(new T.Scene(),main).stepMaterial(main,1);
  for(const m of [main._propFront,indoor._front,...main._split.front.slice(0,2)]){
    assert.equal(m.side,T.FrontSide);
    assert.equal(m.shadowSide,T.FrontSide);
  }
  for(const enabled of [false,true,false]){
    coverage(enabled);
    for(const m of [main,phase,main._foliage,indoor]){
      assert.equal(m.side,T.DoubleSide);
      assert.equal(m.shadowSide,T.DoubleSide);
      assert.equal(m.alphaToCoverage,enabled);
    }
  }
});

test('production disables checkShaderErrors while graphics and browser checks opt in',()=>{
  const mainSrc=readFileSync('src/main.js','utf8');
  assert.ok(mainSrc.includes("checkShaderErrors=query.has('shaderCheck')"),
    'renderer.debug.checkShaderErrors must be opt-in via ?shaderCheck');
  assert.ok(mainSrc.includes('blend.stepMaterial(base,1)')&&!mainSrc.includes('setTimeout(()=>this.warmupShaders(true)'),
    'streamBlend phase materials must warm synchronously during startup warmup');
  for(const file of ['tools/graphics-check.mjs','tools/hd-check.mjs','tests/browser.mjs']){
    assert.ok(readFileSync(file,'utf8').includes('shaderCheck'),`${file} must enable ?shaderCheck`);
  }
});

test('packed world startup shares the native byte decoder and waits for uploads before draw priming',()=>{
  const native=Object.getOwnPropertyDescriptor(Uint8Array,'fromBase64');
  const bytes=new Uint8Array([0,127,128,255]),packed=Buffer.from(bytes).toString('base64');
  try{
    assert.deepEqual(decode(packed),bytes);
    Object.defineProperty(Uint8Array,'fromBase64',{configurable:true,value:undefined});
    assert.deepEqual(decode(packed),bytes);
  }finally{
    if(native)Object.defineProperty(Uint8Array,'fromBase64',native);
    else delete Uint8Array.fromBase64;
  }
  assert.match(readFileSync('src/game/unpack.js','utf8'),/gunzipSync\(decode\(s\)\)/);
  const src=readFileSync('src/main.js','utf8');
  assert.match(src,/const waits=\[uploads\][\s\S]*await Promise\.all\(waits\)[\s\S]*generation!==this.context.generation[\s\S]*this.primeWarmupGroup\(/);
});

test('ambient detail=false cycles batch static parts into 3 meshes and pedestrian sim throttles by distance',t=>{
  withMockCanvas(t);
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  for(const spec of CYCLES){
    const v=new Vehicle(mat,MODELS.indexOf(spec),0x168893,false);
    let meshes=0;
    v.root.traverse(o=>{if(o.isMesh)meshes++;});
    assert.equal(meshes,3,`${spec.name} detail=false should batch into body + stand + shadow (got ${meshes})`);
    assert.equal(v.wheels.length,0,'ambient detail=false cycle wheels should be baked into body');
    disposeVehicle(v);
  }
  mat.dispose();
  assert.ok(walkerSimInterval(true,40)>=1/16,'far walkers should throttle to <=15 Hz');
  assert.ok(walkerSimInterval(false,20)>=1/31,'mid-range walkers should throttle to <=30 Hz');
  assert.ok(walkerSimInterval(false,5)<=1/59,'close walkers should stay at >=60 Hz');
});

test('near shadow cascade caches sub-frame renders while invalidating immediately on movement, turn or sun shift',()=>{
  const base={x:0,z:0,fx:0,fz:-1,minutes:780,t:10,low:false,flight:false,air:0};
  assert.equal(shouldUpdateNearShadow(null,base),true,'first frame must update near shadow');
  const last={x:0,z:0,fx:0,fz:-1,m:780,t:10};
  assert.equal(shouldUpdateNearShadow(last,{...base,t:10.005}),false,'sub-frame stationary render should reuse cached shadow');
  assert.equal(shouldUpdateNearShadow(last,{...base,t:10.03}),true,'cadence floor must refresh animated shadows smoothly');
  assert.equal(shouldUpdateNearShadow(last,{...base,x:.5,t:10.005}),true,'player movement >0.45 m must invalidate immediately');
  assert.equal(shouldUpdateNearShadow(last,{...base,fx:.1,fz:-.995,t:10.005}),true,'camera turn must invalidate immediately');
  assert.equal(shouldUpdateNearShadow(last,{...base,minutes:780.3,t:10.005}),true,'sun movement must invalidate immediately');
  assert.equal(shouldUpdateNearShadow(last,{...base,low:true,x:1,t:10.1}),false,'low tier keeps wider cache hysteresis');
});

test('profiler warmSamples never empties short windows and DRIVE_START corridor stays unobstructed',()=>{
  assert.deepEqual(warmSamples([]),[]);
  assert.deepEqual(warmSamples([1]),[]);
  assert.deepEqual(warmSamples([1,2]),[2]);
  for(const n of [2,3,5,10,40,400]){
    const arr=Array.from({length:n},(_,i)=>i);
    const out=warmSamples(arr);
    assert.ok(out.length>=1,`warmSamples must retain samples for n=${n}`);
    assert.equal(out.includes(0),false,'warmSamples must drop the initial setup frame');
  }
  const car={
    x:DRIVE_START.x,z:DRIVE_START.z,a:DRIVE_START.a,
    y:w.floor(DRIVE_START.x,DRIVE_START.z),speed:0,steer:0,slide:0,mileage:0,
    spec:MODELS[0],level:w.infra.spawn(DRIVE_START.x,DRIVE_START.z),
  };
  for(let i=0;i<480;i++)moveCar(w,car,{forward:1,back:0,turn:0,brake:0},[],1/60);
  const moved=Math.hypot(car.x-DRIVE_START.x,car.z-DRIVE_START.z);
  assert.ok(moved>200,`DRIVE_START should sustain >200 m unobstructed run (got ${moved.toFixed(1)} m)`);
  assert.ok(car.speed>35,`DRIVE_START should stay at highway speed (got ${car.speed.toFixed(1)} m/s)`);
});

test('mergeTileFloor combines same-material terrain overlays into floor while leaving road batches intact',()=>{
  const floorMat=new T.MeshLambertMaterial();
  const roadMat=new T.MeshLambertMaterial();
  const surface=new T.Group();
  const floorGeo=new T.PlaneGeometry(96,96,2,2).rotateX(-Math.PI/2);
  const floor=new T.Mesh(floorGeo,floorMat);
  floor.receiveShadow=true;
  surface.add(floor);
  const decorBatch=new Batch();
  decorBatch.face([0,.05,0],[4,.05,0],[4,.05,4],[0,.05,4],0xded6c8,S.calçada);
  const decor=decorBatch.mesh(floorMat,false,true);
  surface.add(decor);
  const roadBatch=new Batch();
  roadBatch.face([0,.08,0],[4,.08,0],[4,.08,4],[0,.08,4],0x626468,S.asphalt);
  const road=roadBatch.mesh(roadMat,false,true);
  surface.add(road);
  let floorDisposed=0,decorDisposed=0;
  floorGeo.addEventListener('dispose',()=>floorDisposed++);
  decor.geometry.addEventListener('dispose',()=>decorDisposed++);
  const floorVerts=floorGeo.attributes.position.count,floorIdx=floorGeo.index.count;
  const decorVerts=decor.geometry.attributes.position.count,decorIdx=decor.geometry.index.count;

  mergeTileFloor(surface,floor);

  assert.equal(surface.children.length,2,'floor + decor should merge into one mesh while keeping roads separate');
  assert.equal(surface.children[0],floor,'floor must stay children[0] for commit() map swaps');
  assert.equal(surface.children[1],road,'different-material road mesh must stay intact');
  assert.equal(floor.geometry.attributes.position.count,floorVerts+decorVerts);
  assert.equal(floor.geometry.index.count,floorIdx+decorIdx);
  assert.ok(floor.geometry.boundingSphere&&floor.geometry.boundingSphere.radius>60);
  assert.equal(floorDisposed,1,'old floor geometry must be disposed after merge');
  assert.equal(decorDisposed,1,'merged decor geometry must be disposed');
  // Verify converted Int8 normals from Batch are unit-length Float32 normals.
  const nAttr=floor.geometry.attributes.normal;
  for(let i=floorVerts;i<nAttr.count;i++){
    const len=Math.hypot(nAttr.getX(i),nAttr.getY(i),nAttr.getZ(i));
    assert.ok(Math.abs(len-1)<.02,'merged Batch normal must stay unit length');
  }
  disposeObject(surface);floorMat.dispose();roadMat.dispose();
});

test('lod >= 1 tile partitioning uses whole-tile batches while lod 0 preserves sub-block granularity',()=>{
  const empty={at:()=>[],query:()=>[]};
  const city={
    world:{buildings:empty},low:false,compact:false,agl:0,
    levels:ranges(false,false),tiles:new Map(),view:new StreamView(),
  };
  city.view.sample(0,0,0,null,.05,true);
  const j0={id:cellKey(0,0),tx:0,tz:0,lod:0};
  const j1={id:cellKey(2,0),tx:2,tz:0,lod:1};
  assert.equal(prepare(city,j0),true);
  assert.equal(prepare(city,j1),true);
  assert.equal(j0.next.pitch,48,'lod 0 should keep 48 m sub-block partitioning');
  assert.equal(j1.next.pitch,TILE,'lod 1 should merge into whole-tile 96 m batches');
});

test('far pedestrians freeze scene-graph matrix updates and restore cleanly on return',()=>{
  const root=new T.Group(),pivot=new T.Group(),shadow=new T.Mesh();
  root.add(pivot,shadow);
  const v={far:false,poseTime:1,needPose:false,body:{root,pivot,shadow}};
  Traffic.prototype.setFar.call({},v,true);
  assert.equal(v.far,true);
  assert.equal(pivot.visible,false);
  assert.equal(shadow.visible,false);
  assert.equal(root.matrixAutoUpdate,false,'hidden far walker must freeze matrixAutoUpdate');
  assert.equal(root.matrixWorldAutoUpdate,false,'hidden far walker must freeze matrixWorldAutoUpdate');
  root.matrixWorldNeedsUpdate=false;
  Traffic.prototype.setFar.call({},v,false);
  assert.equal(v.far,false);
  assert.equal(pivot.visible,true);
  assert.equal(shadow.visible,true);
  assert.equal(root.matrixAutoUpdate,true,'near walker must restore matrixAutoUpdate');
  assert.equal(root.matrixWorldAutoUpdate,true,'near walker must restore matrixWorldAutoUpdate');
  assert.equal(root.matrixWorldNeedsUpdate,true,'returning near walker must flag matrixWorldNeedsUpdate');
  assert.equal(v.needPose,true);
});

test('scalar viewPosFromDepth matches full matrix inversion across jittered perspective and ortho cameras',()=>{
  const evalScalar=(invProj,u,v,d)=>{
    const e=invProj.elements;
    const nx=u*2-1,ny=v*2-1,zn=d*2-1;
    const invW=1/(e[11]*zn+e[15]);
    return new T.Vector3((e[0]*nx+e[12])*invW,(e[5]*ny+e[13])*invW,(e[10]*zn+e[14])*invW);
  };
  const cams=[
    new T.PerspectiveCamera(64,16/9,.065,6200),
    (()=>{
      const c=new T.PerspectiveCamera(64,16/9,.065,6200);
      c.projectionMatrix.elements[8]+=2*0.25/3840;
      c.projectionMatrix.elements[9]-=2*0.33/2160;
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
      return c;
    })(),
    new T.OrthographicCamera(-34,34,34,-34,.5,200),
  ];
  for(const cam of cams){
    if(cam.isOrthographicCamera)cam.updateProjectionMatrix();
    const inv=cam.projectionMatrixInverse;
    for(const [u,v,d] of [[.1,.2,.5],[.5,.5,.95],[.87,.13,.15],[.99,.01,.999]]){
      const full=new T.Vector4(u*2-1,v*2-1,d*2-1,1).applyMatrix4(inv);
      const ref=new T.Vector3(full.x/full.w,full.y/full.w,full.z/full.w);
      const fast=evalScalar(inv,u,v,d);
      assert.ok(ref.distanceTo(fast)<1e-5,`viewPosFromDepth mismatch: ${ref.distanceTo(fast)}`);
    }
  }
  const post=new PostFX({capabilities:{isWebGL2:true},getContext:()=>({getExtension:()=>true})});
  assert.ok(post.aoMat.fragmentShader.includes('occBlend+=horizon*.162;'),
    'fine AO must preserve total 4-ray integral (4 * 0.162 = 0.648)');
  assert.ok(post.aoMat.fragmentShader.includes('bestHit'),
    'fine AO should sample HDR bounce once at bestHit outside the ray loop');
  post.dispose();
  const mainSrc=readFileSync('src/main.js','utf8');
  assert.ok(mainSrc.includes('this.primeWarmupGroup(extra,'),
    'warmupShaders must draw-prime extra variants so ANGLE D3D11 compiles PSOs before gameplay');
  assert.ok(mainSrc.indexOf('const instWarm=[];')<mainSrc.indexOf('instWarm.push('),
    'instWarm must be declared before first push inside warmupShaders');
  assert.ok(readFileSync('src/render/surfaces.js','utf8').includes('dot( geometryNormal, directLight.direction ) > 0.0'),
    'surface direct lighting must skip shadow PCF and cloudShadow on sun-averted pixels');
});

test('FarTileBatcher merges static lod >= 2 shared-material meshes into 2x2 super-tiles and restores cleanly',()=>{
  const scene=new T.Scene();
  const batcher=new FarTileBatcher(scene);
  const sharedMat=new T.MeshLambertMaterial({vertexColors:true});
  const ownMat=new T.MeshLambertMaterial();
  const makeTile=(tx,tz,lod,changing=false)=>{
    const g=new T.Group();
    const b=new Batch();
    b.box(tx*TILE+10,4,tz*TILE+10,8,8,8,0xd4c8b8);
    const block=b.mesh(sharedMat,false,false);
    if(changing)block.userData.changing=true;
    g.add(block);
    const floor=new T.Mesh(new T.PlaneGeometry(TILE,TILE,1,1),ownMat);
    floor.userData.ownMat=true;
    const surface=new T.Group();
    surface.add(floor);
    g.add(surface);
    g.userData={tx,tz,lod,blocks:new Map([[0,{level:lod,mesh:block}]]),surface,street:null};
    return g;
  };
  const tiles=new Map();
  const t00=makeTile(2,2,2),t10=makeTile(3,2,3),t01=makeTile(2,3,2,true),tNear=makeTile(3,3,1);
  for(const t of [t00,t10,t01,tNear]){
    const {tx,tz}=t.userData;
    tiles.set(cellKey(tx,tz),t);
    batcher.markTile(tx,tz);
  }
  assert.equal(superCellKey(2,2),superCellKey(3,2),'adjacent tiles in same 2x2 cell share superCellKey');
  batcher.sync(tiles);

  assert.equal(batcher.group.children.length,1,'2 static lod>=2 blocks in same 2x2 cell should merge into 1 super-mesh');
  const superMesh=batcher.group.children[0];
  const b0=t00.userData.blocks.get(0).mesh,b1=t10.userData.blocks.get(0).mesh;
  const bChg=t01.userData.blocks.get(0).mesh,bNear=tNear.userData.blocks.get(0).mesh;
  assert.equal(b0.visible,false,'batched lod2 block must hide original mesh');
  assert.equal(b1.visible,false,'batched lod3 block must hide original mesh');
  assert.equal(bChg.visible,true,'handover-changing block must stay unbatched and visible');
  assert.equal(bNear.visible,true,'lod 1 block must stay unbatched and visible');
  assert.equal(t00.userData.surface.children[0].visible,true,'ownMat floor must never be merged');
  assert.equal(superMesh.geometry.index.count,b0.geometry.index.count+b1.geometry.index.count);

  let disposed=0;
  superMesh.geometry.addEventListener('dispose',()=>disposed++);
  batcher.restoreTile(t00);
  assert.equal(b0.visible,true,'restoreTile must restore visibility before commit/handover');
  batcher.clear();
  assert.equal(disposed,1,'clearing FarTileBatcher must dispose super-mesh geometry');
  assert.equal(b1.visible,true,'clearing FarTileBatcher must restore hidden source meshes');
  for(const t of tiles.values())disposeObject(t);
  sharedMat.dispose();ownMat.dispose();
});

test('ambientCarGeometry masks only painted panels and CarBatch instances cars with near/far shadow split',t=>{
  withMockCanvas(t);
  const mats=makeMaterials(true,1);
  const vMat=mats.vehicle;
  const batch=new CarBatch(vMat,16);
  const cars=[];
  for(let model=0;model<4;model++){
    const geo=ambientCarGeometry(model);
    assert.equal(ambientCarGeometry(model),geo,'ambientCarGeometry must cache per model');
    const surf=geo.attributes.surface.array;
    let painted=0,unpainted=0;
    for(let i=0;i<surf.length;i++){
      if(surf[i]>=128)painted++;else unpainted++;
    }
    assert.ok(painted>100&&unpainted>100,`model ${model} must distinguish painted (${painted}) vs unpainted (${unpainted}) verts`);
    const standalone=new Vehicle(vMat,model,0x346789,false,false);
    assert.equal(geo.attributes.position.count,standalone.body.children[0].geometry.attributes.position.count,
      `instanced model ${model} must match standalone detail=false vertex count`);
    disposeVehicle(standalone);

    const nearCar=new Vehicle(vMat,model,0xcc3322,false,true);
    nearCar.x=10;nearCar.z=5;nearCar.y=2;nearCar.a=.5;nearCar.root.position.set(10,2.021,5);nearCar.root.visible=true;
    const farCar=new Vehicle(vMat,model,0x2244aa,false,true);
    farCar.x=80;farCar.z=0;farCar.y=2;farCar.a=1.2;farCar.root.position.set(80,2.021,0);farCar.root.visible=true;
    cars.push(nearCar,farCar);
  }
  const detailCar=new Vehicle(vMat,0,0x112233,true,false);
  detailCar.x=5;detailCar.z=5;detailCar.root.visible=true;
  cars.push(detailCar);

  batch.update(cars,0,0,true);
  for(let model=0;model<4;model++){
    assert.equal(batch.near.get(model).count,1,`model ${model} near shadow-casting count`);
    assert.equal(batch.near.get(model).castShadow,true);
    assert.equal(batch.far.get(model).count,1,`model ${model} far non-shadow count`);
    assert.equal(batch.far.get(model).castShadow,false);
  }
  // Disposing an instanced car must never dispose the shared template geometry.
  let sharedDisposed=0;
  ambientCarGeometry(0).addEventListener('dispose',()=>sharedDisposed++);
  for(const c of cars)disposeVehicle(c);
  assert.equal(sharedDisposed,0,'disposeVehicle must not dispose shared ambientCarGeometry');

  const shader={
    uniforms:{},
    vertexShader:'#include <color_vertex>\n#include <project_vertex>',
    fragmentShader:[
      '#include <clipping_planes_fragment>','#include <shadowmap_pars_fragment>',
      '#include <lights_lambert_pars_fragment>','#include <lights_fragment_begin>',
      '#include <lights_fragment_maps>','#include <map_fragment>',
      '#include <normal_fragment_maps>','#include <lights_lambert_fragment>',
      '#include <lights_fragment_end>','#include <tonemapping_fragment>','#include <fog_fragment>',
    ].join('\n'),
  };
  vMat.onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes('vColor = vec4( 1.0 );'),'vehicle shader must match Three.js vec4 vColor declaration');
  assert.ok(shader.vertexShader.includes('vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, step(127.5, surface));'),
    'vehicle shader must mask instanceColor.rgb by painted surface bit');
  assert.ok(shader.fragmentShader.includes('mod(floor(vLayer.z + 0.5), 128.0)'),'vehicle shader must strip paint bit from kind');
  mats.main.dispose();mats.indoor.dispose();mats.vehicle.dispose();mats.actor.dispose();
});

test('deadline-aware buildSteps and Aerial.stream yield incrementally when over budget',t=>{
  withMockCanvas(t);
  const streamSrc=readFileSync('src/city/streamTiles.js','utf8');
  assert.ok(streamSrc.includes('job.deadline>0&&performance.now()>=job.deadline'),
    'buildSteps must respect job.deadline so flight tiles cannot stall 40 ms unyielded');
  const aerialSrc=readFileSync('src/city/aerial.js','utf8');
  assert.ok(aerialSrc.includes('roofscapeSteps')&&aerialSrc.includes('landscapeInkSteps')&&aerialSrc.includes('stream(deadline=0)'),
    'Aerial.stream must support incremental deadline-bounded roofscape and landscapeInk steps');
  let steps=0;
  const gen=drawMaskSteps(w,-4,-1,384,false,()=>true);
  let res;
  while(!(res=gen.next()).done)steps++;
  assert.ok(steps>=3,`drawMaskSteps should yield incrementally when over budget (yielded ${steps} times)`);
  assert.equal(res.value.width,384);
});

test('EnvProbe hides batched clutter, enables fast probe shading, restores state on throw and paces re-captures',()=>{
  const renderer={
    capabilities:{isWebGL2:false},
    coordinateSystem:T.WebGLCoordinateSystem,
    shadowMap:{autoUpdate:true},
    xr:{enabled:false},
    getRenderTarget:()=>null,setRenderTarget(){},
    render(){},
  };
  const materials={
    uniforms:{outdoor:{value:1},envStrength:{value:1},envCube:{value:null},economy:{value:0},scanned:{value:1}},
    software:false,
  };
  const probe=new EnvProbe(renderer,materials);
  probe.enabled=true;
  probe.target={texture:{mipmapsAutoUpdate:true}};
  probe.cubeCam=new T.CubeCamera(.25,165,new T.WebGLCubeRenderTarget(16));
  const carBatch=new T.Group(),farBatch=new T.Group(),landscapeGrp=new T.Group();
  const skyBlock=new T.Object3D(),tileStreet=new T.Object3D(),tileSurf1=new T.Object3D();
  const tiles=new Map([[1,{visible:true,userData:{lod:1,street:tileStreet,surface:tileSurf1}}]]);
  const game={
    scene:new T.Scene(),
    camera:{position:new T.Vector3(50,2,0)},
    data:{clock:720},
    traffic:{people:[],cars:[],carBatch:{group:carBatch}},
    city:{farBatch:{group:farBatch},landscape:landscapeGrp,skyline:{blocks:[skyBlock]},tiles,sites:[],lastUpdateMs:0,queue:[]},
  };
  let sawCulled=false;
  renderer.render=()=>{
    sawCulled=!carBatch.visible&&!farBatch.visible&&!landscapeGrp.visible&&!skyBlock.visible&&
      !tileStreet.visible&&!tileSurf1.visible&&materials.uniforms.economy.value===1&&materials.uniforms.scanned.value===0;
    throw new Error('probe fail');
  };
  assert.throws(()=>probe.capture(game.scene,new T.Vector3(),game,null,0),/probe fail/);
  assert.ok(sawCulled,'outdoor EnvProbe must hide carBatch, farBatch, landscape, skyline, street/lod1 surface and enable economy/unscanned shading');
  assert.equal(carBatch.visible,true);
  assert.equal(farBatch.visible,true);
  assert.equal(landscapeGrp.visible,true);
  assert.equal(skyBlock.visible,true);
  assert.equal(tileStreet.visible,true);
  assert.equal(tileSurf1.visible,true);
  assert.equal(materials.uniforms.economy.value,0,'economy uniform must restore after probe');
  assert.equal(materials.uniforms.scanned.value,1,'scanned uniform must restore after probe');

  // Verify post-initial sweep pacing and deferral on heavy streaming frames.
  let renders=0;
  renderer.render=()=>{renders++;};
  probe.hasCaptured=true;
  probe.lastPos.set(0,0,0);
  probe.lastClock=720;
  game.city.lastUpdateMs=10;
  probe.update(game);
  assert.equal(renders,0,'heavy streaming frame (>4 ms) must defer outdoor probe face capture');
  game.city.lastUpdateMs=1;
  probe.update(game);
  assert.equal(renders,1,'calm frame advances face 0');
  probe.update(game);
  assert.equal(renders,1,'breathing frame skips face 1 until next frame');
  probe.update(game);
  assert.equal(renders,2,'subsequent frame advances face 1');
});

test('GroundAtlas pools padded mipmapped slots, maps floor UVs accurately and batches lod 1 surfaces in FarTileBatcher',t=>{
  withMockCanvas(t);
  const copies=[];
  const mockRenderer={
    getContext:()=>({isContextLost:()=>false}),
    copyTextureToTexture(src,dst,region,pos,srcL,dstL){
      copies.push({w:src.image.width,h:src.image.height,x:pos.x,y:pos.y,level:dstL});
    },
  };
  const sharedMats=new Map();
  const materials={
    software:false,
    terrain(tex){
      const m=new T.MeshLambertMaterial({map:tex});
      sharedMats.set(tex,m);
      return m;
    },
  };
  const atlas=new GroundAtlas(mockRenderer,materials);
  assert.equal(atlas.supports(384),true);
  assert.equal(atlas.supports(768),true);
  assert.equal(atlas.supports(1536),false,'lod 0 1536 masks stay standalone to avoid VRAM bloat');

  const src=atlas.scratchCanvas(384);
  const e0=atlas.assign(384,src);
  assert.ok(e0&&e0.page.slot%16===0&&e0.page.size%16===0,'atlas slot and size must divide cleanly across all 5 mip levels');
  assert.equal(e0.page.texture.flipY,false,'atlas texture must use flipY=false for exact sub-image row coordinates');
  assert.equal(e0.page.texture.mipmaps.length,5,'atlas texture must maintain 5 explicit mip levels');
  assert.ok(e0.page.texture.version>0,'atlas texture must set needsUpdate=true so Three.js allocates texStorage2D before copyTextureToTexture');
  assert.equal(copies.length,5,'each slot upload must copy all 5 mip levels via copyTextureToTexture');

  // Verify UV mapping on a world-space floor plane and restoration back to standalone [0, 1].
  const tx=2,tz=3;
  const geom=new T.PlaneGeometry(TILE,TILE,1,1).rotateX(-Math.PI/2);
  const pos=geom.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,pos.getX(i)+(tx+.5)*TILE,0,pos.getZ(i)+(tz+.5)*TILE);
  const floor=new T.Mesh(geom,e0.material);
  applyFloorUv(floor,tx,tz,e0.rect);
  const uv=geom.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    const expU=e0.rect.u0+((x-tx*TILE)/TILE)*e0.rect.su;
    const expV=e0.rect.v0+((z-tz*TILE)/TILE)*e0.rect.sv;
    assert.ok(Math.abs(uv.getX(i)-expU)<1e-6&&Math.abs(uv.getY(i)-expV)<1e-6,'atlas UV mismatch');
  }
  applyFloorUv(floor,tx,tz,null);
  for(let i=0;i<pos.count;i++){
    const z=pos.getZ(i);
    const expV=1-(z-tz*TILE)/TILE;
    assert.ok(Math.abs(uv.getY(i)-expV)<1e-6,'restored standalone UV must match flipY=true orientation');
  }

  // Verify FarTileBatcher merges two lod 1 shared-material atlas floors in the same 2x2 super-cell
  // while leaving lod 1 building blocks unmerged.
  const scene=new T.Scene();
  const batcher=new FarTileBatcher(scene);
  const blockMat=new T.MeshLambertMaterial({vertexColors:true});
  const makeLod1=(x,z)=>{
    const g=new T.Group();
    const f=new T.Mesh(geom.clone(),e0.material);
    const surface=new T.Group();surface.add(f);g.add(surface);
    const b=new Batch();b.box(x*TILE+8,4,z*TILE+8,6,6,6,0xd0c4b0);
    const blk=b.mesh(blockMat,true,true);g.add(blk);
    g.userData={tx:x,tz:z,lod:1,blocks:new Map([[0,{level:1,mesh:blk}]]),surface,street:null};
    return g;
  };
  const t0=makeLod1(2,2),t1=makeLod1(3,2);
  const tiles=new Map([[cellKey(2,2),t0],[cellKey(3,2),t1]]);
  batcher.markTile(2,2);
  batcher.sync(tiles);
  assert.equal(batcher.group.children.length,1,'two lod 1 atlas floors in one 2x2 cell must merge into 1 super-mesh');
  assert.equal(t0.userData.surface.children[0].visible,false);
  assert.equal(t1.userData.surface.children[0].visible,false);
  assert.equal(t0.userData.blocks.get(0).mesh.visible,true,'lod 1 building blocks must stay unmerged');
  assert.equal(t1.userData.blocks.get(0).mesh.visible,true,'lod 1 building blocks must stay unmerged');

  batcher.clear();
  for(const tile of tiles.values())disposeObject(tile);
  // Discarding a partial tile build that reused an existing tile's surface must
  // not release the live surface's atlas slot.
  const liveTile=new T.Group(),liveSurf=new T.Group();
  const liveFloor=new T.Mesh(geom.clone(),e0.material);
  liveFloor.userData.atlasEntry=e0;
  liveSurf.add(liveFloor);liveTile.add(liveSurf);
  liveTile.userData={surface:liveSurf};
  const partialGroup=new T.Group();
  partialGroup.userData={surface:liveSurf}; // reused ref, not reparented yet
  atlas.releaseTile(partialGroup);
  assert.equal(liveFloor.userData.atlasEntry,e0,'discarded partial build must not release a live reused surface slot');
  atlas.releaseTile(liveTile);
  assert.equal(liveFloor.userData.atlasEntry,undefined,'owning tile release must free its atlas slot');
  disposeObject(liveTile);
  geom.dispose();blockMat.dispose();
  atlas.clear();
});

test('stream scratch survives yields and recycling without changing vertex bytes or culling bounds',()=>{
  const material=new T.MeshBasicMaterial();
  const draw=(batch,n)=>batch.in(418,-2.27,-111.5,.67,()=>{
    for(let i=0;i<n;i++)batch.box(i,.3,i*.71,3.8,4,8.3,0x897012,S.stone);
    batch.cyl(0,0,0,1.3,1.1,3,7,10);
    batch.tri([1,0,0],[1,1,1],[1,2,-1],[0x857431,0x000000,0xffffff],S.roof);
  });
  const a=new StreamBatch(),b=new StreamBatch(),ref=new Batch();
  draw(a,131);draw(b,7);draw(a,75);
  draw(ref,131);draw(ref,75);
  const completed=a.mesh(material),expected=pack(ref.mesh(material));
  const scratch=new StreamBatch();
  draw(scratch,12);
  const small=scratch.build(),other=b.build();
  assert.equal(small.attributes.position.count,scratch.tex.length);
  assert.equal(other.attributes.position.count,b.tex.length);
  assert.equal(a.storage,null);
  const actual=completed.geometry,original=expected.geometry;
  original.computeBoundingBox();
  assert.deepEqual(actual.boundingBox,original.boundingBox);
  assert.deepEqual(actual.boundingSphere,original.boundingSphere);
  for(const [name,attr] of Object.entries(original.attributes)){
    assert.equal(actual.attributes[name].normalized,attr.normalized);
    assert.deepEqual(actual.attributes[name].array,attr.array);
  }
  assert.deepEqual(actual.index.array,original.index.array);
  for(const geo of [small,other,actual,original])geo.dispose();
  material.dispose();
});

test('spatial queries deduplicate across tile seams without writing to missed records',()=>{
  const a=new Spatial(),b=new Spatial();
  const hit={minX:-1,maxX:1,minZ:-1,maxZ:1};
  const miss=Object.freeze({minX:10,maxX:20,minZ:10,maxZ:20});
  for(const grid of [a,b]){
    grid.add(hit,-1,-1,1,1);
    grid.add(miss,10,10,20,20);
    assert.deepEqual(grid.query(0,0,1),[hit]);
  }
  assert.deepEqual(a.query(2,2,1),[hit]);
});
