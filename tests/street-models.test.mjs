import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Batch} from '../src/render/geometry.js';
import {loadStreetModels,readStreetModels,stamp} from '../src/render/models.js';
import {scanLevels,unpackScan,StreetScans} from '../src/render/scans.js';
import {broadleaf,conifer,boughs} from '../src/scenery/foliage.js';
import {S} from '../src/render/surfaces.js';
import {Walker,gait} from '../src/game/actors.js';
import {Traffic,distantWalker,setCastShadow,effectiveProxyAt} from '../src/vehicles/traffic.js';
import {Aerial,coverageTexture} from '../src/city/aerial.js';
import {EnvProbe} from '../src/render/envprobe.js';
import {CARS} from '../src/vehicles/models.js';
import {bench,bin,Scenery} from '../src/scenery/props.js';

const raw=readFileSync('assets/street.glb');
await loadStreetModels(raw);

test('Blender exports match the vehicle envelopes and retain distinct, cheaper silhouettes',()=>{
  const models=readStreetModels(raw);
  assert.throws(()=>readStreetModels(raw.subarray(0,-1)),/Invalid/);
  for(const name of ['portrait','hand',...CARS.map((_,i)=>'shell'+i)]){
    const original=models.get(name),small=models.get(name+'_small');
    assert.ok(original.index.length>small.index.length*2);
    for(const mesh of [original,small]){
      const box=new T.Box3().setFromArray(mesh.pos);
      if(name.startsWith('shell')){
        const spec=CARS[Number(name.at(-1))];
        assert.ok(Math.abs(box.max.x*2-spec.w)<.042);
        assert.ok(Math.abs(box.max.z-box.min.z-spec.len)<.046);
        assert.ok(box.min.y>.13&&box.max.y<spec.roof);
      }else if(name==='portrait')assert.ok(box.max.y<.32&&box.min.y>-.073);
      else assert.ok(box.min.y>-.44&&box.max.y<-.21);
    }
  }
});

test('mirrored hands reverse winding and preserve normal length through anisotropic scales',()=>{
  const b=new Batch(),d=new Batch();
  stamp(b,'hand',0xffffff);
  stamp(d,'hand',0xffffff,0,-1,.89,1.08);
  for(let i=0;i<b.index.length;i+=3)assert.equal(d.index[i+1],b.index[i+2]);
  for(let i=0;i<d.n.length;i+=3){
    assert.ok(Math.abs(Math.hypot(d.n[i],d.n[i+1],d.n[i+2])-127)<.01);
    assert.equal(d.p[i],-b.p[i]);
  }
});

test('arch crowd preserves the usual pair but never puts them inside a fast-travel arrival',()=>{
  const people=Array.from({length:2},()=>({body:{place(){}},root:{visible:false}}));
  const crowd={people,w:{nearestRoad:()=>({}),floor:()=>-3.75},driver:{position:{x:-376,z:-27}}};
  Traffic.prototype.archCrowd.call(crowd);
  assert.ok(people.every(p=>!p.root.visible));
  crowd.driver.position={x:-383,z:-23.5};
  Traffic.prototype.archCrowd.call(crowd);
  assert.ok(people.every(p=>p.root.visible&&Math.abs(p.proxyY+3.731)<1e-5&&p.fade===1));
});

test('pedestrian detail is stable on both sides of the distance transition',()=>{
  for(const d of [17,22,52]){
    for(const far of [false,true]){
      const walker={far};
      for(const delta of [-2,1,-1,3,0]){
        walker.far=distantWalker(walker,(d+delta)**2,d);
        assert.equal(walker.far,far);
      }
    }
    assert.equal(distantWalker({far:true},(d-4)**2,d),false);
    assert.equal(distantWalker({far:false},(d+5)**2,d),true);
    assert.equal(distantWalker({dining:true},(d+9)**2,d),false);
  }
  // Returning from proxy to articulated must force an immediate pose with finite dt on Low.
  const posed=[];
  const v={
    x:0,z:18,a:0,speed:1,cruise:1,stationary:true,dining:false,far:true,poseTime:0,spawnFade:1,fade:1,
    root:{visible:true},
    body:{
      pivot:{visible:false},shadow:{visible:false},time:0,
      arms:[{arm:{rotation:{z:0}},elbow:{rotation:{x:0}}},{arm:{rotation:{z:0}},elbow:{rotation:{x:0}}}],
      head:{rotation:{x:0}},place(){},pose(dt){posed.push(dt)},
    },
  };
  Traffic.prototype.setFar.call({},v,false);
  assert.equal(v.far,false);
  assert.equal(v.needPose,true);
  assert.equal(v.body.pivot.visible,true);
  assert.equal(v.body.shadow.visible,true);
  Traffic.prototype.walk.call({w:{floor:()=>0},walkFar:96,walkHide:112,game:{data:{low:true}}},v,{x:0,z:0},.016,0);
  assert.equal(posed.length,1,'must pose immediately on far->near transition even when throttled on Low');
  assert.ok(Number.isFinite(posed[0])&&Math.abs(posed[0]-.016)<1e-6,'pose dt must remain finite');
  assert.equal(v.needPose,false);

  // Far walkers advance their stride phase continuously and fade smoothly toward walkHide.
  const farWalker={
    x:0,z:120,a:0,speed:1.2,cruise:1.2,stationary:true,dining:false,far:true,spawnFade:1,fade:1,
    root:{visible:true},body:{phase:.1,blend:.5,root:{scale:{y:1}}},
  };
  const traffic={w:{floor:()=>2},walkFar:125,walkHide:150,people:[farWalker],cars:[],driver:{car:{x:999,z:999}}};
  // Walking (non-stationary) far walker advances phase without invoking full skeleton IK.
  farWalker.stationary=false;
  farWalker.target={x:0,z:110};farWalker.idle=0;farWalker.stuck=0;farWalker.seen=0;
  farWalker.segment={a:{x:0,z:130,edges:[]},b:{x:0,z:100,edges:[]},road:{kind:6,width:4}};
  farWalker.to=farWalker.segment.b;farWalker.r=()=>.5;
  traffic.w.infra={move:(_,x,z)=>({x,z,delta:0,level:null})};
  traffic.w.pushOut=()=>{};traffic.w.water=()=>false;
  traffic.driver.intersectsCar=()=>false;
  Traffic.prototype.walk.call(traffic,farWalker,{x:0,z:0},.1,0);
  assert.ok(farWalker.body.phase>.1,'far walker must keep advancing stride phase');
  assert.ok(farWalker.fade<1&&farWalker.fade>0,'far walker inside horizon band must smoothly fade');
  assert.equal(farWalker.proxyY,2.025);
});

test('non-initial pedestrian spawns prefer off-screen over close in-front placement',()=>{
  const aFront={x:0,z:-45,edges:[]},bFront={x:0,z:-55,edges:[]};
  const aBack={x:0,z:45,edges:[]},bBack={x:0,z:55,edges:[]};
  const road={kind:6,width:3};
  const frontEdge={a:aFront,b:bFront,road,dir:0};
  const backEdge={a:aBack,b:bBack,road,dir:Math.PI};
  let call=0;
  const v={
    r:()=>call++===0?0:.9, // first picks frontEdge, second picks backEdge
    root:{visible:false},
    body:{pivot:{visible:true},shadow:{visible:true},place(){},pose(){}},
  };
  const traffic={
    w:{
      blocked:()=>false,water:()=>false,floor:()=>0,
      infra:{openCut:()=>false,spawn:()=>null},
    },
    people:[],cars:[],driver:{car:{x:999,z:999}},
    walkFar:125,proxyAt:52,
    game:{camera:{position:{x:0,y:2,z:0}}},
    inFront:Traffic.prototype.inFront,
    setFar:Traffic.prototype.setFar,
  };
  const view={x:0,z:0,fx:0,fz:-1}; // looking toward -Z
  Traffic.prototype.spawnPerson.call(traffic,v,[frontEdge,backEdge],{x:0,z:0},false,view);
  assert.equal(v.root.visible,true);
  assert.ok(v.z>0,'should prefer behind-camera edge over close in-front edge');
  assert.equal(v.spawnFade,0,'non-initial spawn should fade in');
});

test('far furniture reduces geometry while preserving instances and shadow flags across presets',()=>{
  const scenery=new Scenery(new T.Scene(),{}, {main:new T.MeshLambertMaterial()});
  scenery.last={x:0,z:0};
  for(const name of ['bench','bin','lamp','classic']){
    const t=scenery.types[name];
    assert.ok(t.farGeo.index.count*2<t.geo.index.count,name);
    t.instances=[2,39,90].map(x=>new T.Matrix4().makeTranslation(x,0,0));
    for(const low of [false,true,false]){
      scenery.low=low;
      scenery.uploadType(name,t);
      assert.equal(t.mesh.count,low?1:2);
      assert.equal(t.mesh.count+t.farMesh.count,3);
      assert.equal(t.mesh.castShadow,name!=='bin');
      assert.equal(t.farMesh.castShadow,false);
      assert.equal(t.farMesh.geometry,t.farGeo);
      assert.equal(t.mesh.geometry,t.geo);
      assert.equal(t.farMesh.instanceMatrix.array[12],low?39:90);
    }
    scenery.low=false;scenery.flying=true;
    scenery.uploadType(name,t);
    assert.equal(t.mesh.castShadow,false,'flight should disable shadow casting on small street furniture');
    scenery.flying=false;
  }
});

test('the furniture silhouettes keep their contact height, physical identity and seats',()=>{
  const b=new Batch();
  bench(b,7,1,-2,.29);bin(b);
  assert.equal(b.benches.length,1);
  assert.deepEqual(b.props.map(p=>p.kind),['bench','bin']);
  assert.ok(b.tex.includes(S.woodDeck));
  const seat=new T.Box3().setFromArray(readStreetModels(raw).get('seat').pos);
  assert.ok(seat.max.y>.52&&seat.max.y<.55);
  assert.ok(b.p.every(Number.isFinite));
});

test('foliage uses open leaf cards and attached negative-UV branches, with no sealed leaf envelope',()=>{
  for(const draw of [b=>broadleaf(b,75,true),b=>conifer(b)]){
    const b=new Batch();draw(b);
    assert.ok(b.tex.filter(t=>t===S.sprig).length>=256);
    b.tex.forEach((tex,i)=>{if(tex===S.leaves)assert.ok(b.uv[2*i+1]<-1)});
  }
  const b=new Batch();
  boughs(b,0,2,0,1.2,1.4,1.1,0x446633,274,19);
  assert.equal(b.index.length,19*6);
  for(let i=0;i<b.p.length;i+=3)assert.ok(Math.abs(Math.hypot(b.n[i],b.n[i+1],b.n[i+2])-127)<.01);
});

test('mocap loops continuously and foot pitch follows the walking surface only on the ground',t=>{
  for(const run of [0,.5,1])for(let ch=0;ch<14;ch++){
    assert.ok(Math.abs(gait(ch,.999999,run,0,1)-gait(ch,0,run,0,1))<.001);
  }
  const old=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document});
  const actorMaterial=new T.MeshLambertMaterial();
  const street=Object.assign(new T.MeshLambertMaterial(),{_actor:actorMaterial});
  const walker=new Walker(street,true);
  for(const [part] of walker.bodyParts)assert.equal(part.material,actorMaterial);
  const {uv:tags,position:points,normal}=walker.head.children[0].geometry.attributes;
  for(let i=0;i<tags.count;i++){
    if(tags.getX(i)===-3)assert.ok(points.getY(i)<.35,'strand detached above crown');
    if(tags.getX(i)===-4)assert.ok(normal.getZ(i)<-.84,'sunglass normals must face forward');
  }
  for(const finish of [-2,-3,-4])assert.ok(tags.array.some((v,i)=>!(i%2)&&v===finish));
  assert.ok(walker.torso.geometry.attributes.uv.array.every(v=>v>-1.5));
  const ground={p:{x:0,z:0,y:0,a:0,level:2},w:{floor:(x,z,level)=>{assert.equal(level,2);return -.17*z}}};
  walker.pose(.02,0,false,0,ground);
  for(const {foot} of walker.legs)assert.ok(foot.rotation.x>.11);
  walker.pose(.02,3,true,.5,ground);
  for(const {foot} of walker.legs)assert.equal(foot.rotation.x,-.25);
  walker.root.traverse(m=>{if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))});
});

test('street materials include every mip, use independent normal axes and release GPU memory on Low',()=>{
  const levels=scanLevels(readFileSync('hd/streets-512.bc3'),512);
  assert.deepEqual(levels.map(v=>v.width),[512,256,128,64,32,16,8,4,2,1]);
  assert.throws(()=>scanLevels(levels[0].data,512),/Incomplete/);
  for(const size of [1024,2048]){
    const script=readFileSync('hd/streets-'+size+'.js','utf8');
    assert.ok(script.startsWith('globalThis.bragaLevel="')&&script.endsWith('";'));
    const bytes=Buffer.from(script.split('"')[1],'base64');
    assert.equal(scanLevels(bytes,size,false).length,1);
  }
  const pixels=unpackScan(levels[5]);
  assert.equal(pixels.length,16*16*16*4);
  const normal=pixels.subarray(1024,2048);
  assert.ok(normal.some((v,i)=>i%4===3&&v>128)&&normal.some((v,i)=>i%4===1&&v<128));
  const uniform={value:null};
  const kit=new StreetScans({extensions:{has:()=>true},capabilities:{getMaxAnisotropy:()=>16,maxTextureSize:2048}},uniform);
  kit.chunks.set(512,levels);kit.install();
  assert.ok(uniform.value.isCompressedArrayTexture);
  let disposed=0;
  uniform.value.addEventListener('dispose',()=>disposed++);
  kit.quality({textures:0});
  assert.equal(disposed,1);assert.equal(kit.chunks.size,0);assert.equal(uniform.value,null);
  kit.chunks.set(512,levels);kit.supported=false;kit.install();
  assert.ok(uniform.value.isDataArrayTexture);
  uniform.value.dispose();
});

test('street light bake has finite coverage, an open boundary and dense street canyons',()=>{
  const a=gunzipSync(readFileSync('assets/street-light.bin.gz'));
  assert.equal(a.length,2048*2048*2);
  assert.equal(a[0],0);
  assert.ok(a.some((v,i)=>i%2===0&&v>190));
});

test('traffic shadow culling, driving proxy scaling, aerial warmup and envprobe exclusions behave deterministically',()=>{
  const root=new T.Group();
  const body=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial());
  body.castShadow=true;
  const blob=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial());
  blob.castShadow=false;
  root.add(body,blob);
  const entry={};
  setCastShadow(entry,root,false);
  assert.equal(body.castShadow,false);
  assert.equal(blob.castShadow,false);
  setCastShadow(entry,root,true);
  assert.equal(body.castShadow,true);
  assert.equal(blob.castShadow,false,'contact shadow blob must never gain castShadow');

  assert.equal(effectiveProxyAt(52,0,0),52);
  assert.equal(effectiveProxyAt(52,0,9),52);
  assert.ok(effectiveProxyAt(52,0,26)<36,'fast driving should hand distant pedestrians to Crowd proxies');
  assert.equal(effectiveProxyAt(52,36,0),8,'high flight should use Crowd proxies down to 8 m');

  const dummy=new T.BufferGeometry();
  dummy.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
  dummy.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
  dummy.setAttribute('color',new T.Uint8BufferAttribute([255,255,255,255,255,255,255,255,255],3,true));
  dummy.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1],2));
  dummy.setAttribute('surface',new T.Uint8BufferAttribute([0,0,0],1));
  dummy.setIndex([0,1,2]);
  const air=new Aerial(new T.Scene(),{flightSites:[],flightScenery:{mat:{main:new T.MeshLambertMaterial(),water:null}}},coverageTexture(),new T.DataTexture(new Uint8Array(4),1,1));
  const warm=air.warmupMeshes(dummy);
  assert.equal(warm.meshes.length,4,'aerial warmup should cover ground, facade, tree and water shaders');
  assert.ok(warm.meshes.some(m=>m.material===air.facadeMaterial));
  assert.ok(warm.meshes.some(m=>m.material===air.treeMaterial&&m.isInstancedMesh));
  warm.dispose();
  dummy.dispose();

  // Outdoor EnvProbe capture must hide grass and traffic cars during render, then restore them.
  const grassMesh={visible:true},carRoot={visible:true};
  let seenGrass=true,seenCar=true;
  const fakeRenderer={
    capabilities:{isWebGL2:false},
    coordinateSystem:T.WebGLCoordinateSystem,
    getContext:()=>({}),
    shadowMap:{autoUpdate:true},
    xr:{enabled:false},
    getRenderTarget:()=>null,
    setRenderTarget(){},
    render(){seenGrass=grassMesh.visible;seenCar=carRoot.visible;},
  };
  const probe=new EnvProbe(fakeRenderer,{uniforms:{outdoor:{value:1},envStrength:{value:1}},software:false});
  probe.enabled=true;
  probe.capture(new T.Scene(),new T.Vector3(),{
    city:{scenery:{grass:{mesh:grassMesh}},sites:[],tiles:new Map()},
    traffic:{people:[],cars:[{root:carRoot}]},
  },null,0);
  assert.equal(seenGrass,false,'EnvProbe capture should hide grass');
  assert.equal(seenCar,false,'EnvProbe capture should hide traffic cars');
  assert.equal(grassMesh.visible,true,'EnvProbe capture must restore grass visibility');
  assert.equal(carRoot.visible,true,'EnvProbe capture must restore car visibility');
  probe.dispose();
});
