import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {appearance,choices,outfit,randomAppearance} from '../src/game/looks.js';
import {bindPeopleLights,peopleQuality,peopleWarmup,readPeople,sew} from '../src/render/people.js';
import {disposeObject} from '../src/render/geometry.js';
import {outdoorLights} from '../src/render/lampGrid.js';
import {Vehicle} from '../src/vehicles/vehicles.js';
import {MODELS,BUS,HELICOPTER,CYCLES} from '../src/vehicles/models.js';
import {poseCycle} from '../src/vehicles/cycles.js';
import {rideCycle,dismountCycle} from '../src/vehicles/cycleposes.js';
import {disposeVehicle} from '../src/game/drive.js';
import {Walker} from '../src/game/actors.js';
import {profile,save} from '../src/progress/profile.js';
import {rng} from '../src/core/math.js';
import {translations} from '../src/ui/portuguese.js';
import {layerCheck,setupPeople} from './layer-check.mjs';
import {sequences} from './people-poses.mjs';

const raw=readFileSync('assets/people.bin.gz');
const data=readPeople(gunzipSync(raw));
test('software startup can await the already loaded character atlas without street scans',async t=>{
  await setupPeople(t);
  const ready=peopleQuality(false);
  assert.ok(ready instanceof Promise);
  await ready;
});
test('both character detail levels use valid, fitted, offline atlas meshes',()=>{
  const keys=Object.keys(data.meshes);
  assert.deepEqual(Object.keys(data.compact),keys);
  assert.ok(data.compact.body.F<data.meshes.body.F*.25);
  for(const meshes of [data.meshes,data.compact]){
    for(const [name,p] of Object.entries(meshes)){
      assert.ok(p.F>0&&p.T.every(v=>v<p.U)&&p.I.every(v=>v<p.N),name);
      assert.ok(p.B.every(v=>v<13)&&Object.values(data.tiles).includes(p.slot),name);
      assert.ok(p.M.length===0||p.M.length===10,name);
      if(p.H)assert.equal(p.H.length,Math.ceil(meshes.body.F/8));
    }
  }
  for(const [key,[label,items]] of Object.entries(choices)){
    assert.ok(translations[label],key+' / '+label);
    for(const item of items)if(typeof item==='string')assert.ok(translations[item],key+' / '+item);
  }
});

test('garment fitting keeps each shoulder width in proportion at both detail levels',()=>{
  for(const full of [true,false]){
    for(const style of [{dress:1},{jacket:3},{jacket:8},{jacket:7},{jacket:0}]){
      const widths=[0,2,1].map(shape=>{
        const geo=sew(data,outfit({...style,shape}),false,full);
        const p=geo.attributes.position;
        let left=0,right=0;
        for(let i=0;i<p.count;i++){
          if(p.getY(i)<1.33||p.getY(i)>1.43)continue;
          left=Math.min(left,p.getX(i));right=Math.max(right,p.getX(i));
        }
        return right-left;
      });
      assert.ok(widths[0]<.495&&widths[2]<.436&&widths[2]>.37,widths.join(','));
      assert.ok(widths[0]-widths[1]>.014&&widths[1]-widths[2]>.014);
    }
  }
});

test('each hairstyle, garment and shoe can be fitted without invalid weights or atlas coordinates',()=>{
  const heads=new Set(),tops=new Set(),bottoms=new Set(),shoes=new Set();
  for(let i=0;i<choices.jacket[1].length;i++){
    const look=outfit({cut:i%14,jacket:i,shape:i%3,legwear:i%9,footwear:i%7,socks:i%choices.socks[1].length,age:i%3,face:i%5,beard:i%6});
    const hair=sew(data,look,true);
    heads.add(hair.userData.styles.join('/'));
    const geo=sew(data,look);
    const {position,uv,skinWeight,finish}=geo.attributes;
    assert.ok(position.array.every(Number.isFinite)&&hair.attributes.position.array.every(Number.isFinite));
    assert.ok(uv.array.every(v=>v>=0&&v<=1)&&finish.array.every(Number.isFinite));
    const weights=skinWeight.array;
    for(let k=0;k<weights.length;k+=4)assert.equal(weights[k]+weights[k+1]+weights[k+2]+weights[k+3],255);
    const items=geo.userData.styles;
    tops.add(items.find(n=>data.meshes[n].kind==='top')+'/'+Math.max(...new Set(finish.array)));
    bottoms.add(items.find(n=>['bottom','skirt'].includes(data.meshes[n].kind)));
    shoes.add(items.filter(n=>['shoe','strap'].includes(data.meshes[n].kind)).join('/'));
  }
  assert.equal(heads.size,14);
  assert.equal(tops.size,choices.jacket[1].length);
  assert.equal(bottoms.size,choices.legwear[1].length);
  assert.equal(shoes.size,choices.footwear[1].length);
});

test('skirts, dresses and trousers cannot remove forearms, and sleeve masks stop before the wrist',()=>{
  for(const meshes of [data.meshes,data.compact]){
    const b=meshes.body;
    let tested=0;
    for(let f=0;f<b.F;f++){
      const v=[0,1,2].map(j=>b.I[b.T[f*3+j]]);
      if(!v.every(i=>[7,12].includes(b.B[i*4])&&b.W[i*4]>200))continue;
      tested++;
      for(const [name,g] of Object.entries(meshes)){
        if(!g.H)continue;
        if(g.kind==='top'&&v.some(i=>b.P[3*i+1]>.866*16000))continue;
        assert.equal(g.H[f>>3]&(1<<(f&7)),0,name+' face '+f);
      }
    }
    assert.ok(tested>10);
  }
});

test('dress and skirt masks preserve the legs when the hem swings forward',()=>{
  for(const meshes of [data.meshes,data.compact]){
    const b=meshes.body;
    const skirts=Object.values(meshes).filter(p=>['dress','skirt'].includes(p.kind));
    for(let i=0;i<b.F;i++){
      const v=[0,1,2].map(j=>b.I[b.T[i*3+j]]);
      if(v.some(j=>b.P[j*3+1]>.765*16000))continue;
      for(const p of skirts)assert.equal(p.H[i>>3]&(1<<(i&7)),0);
    }
  }
});

test('one-piece outfits replace both separates, retain selected dyes and animate the hem',()=>{
  const styles=new Set();
  for(let dress=1;dress<choices.dress[1].length;dress++){
    const look=outfit({dress,dressColour:4,jacket:0,legwear:5,footwear:6,shape:1});
    const full=sew(data,look),low=sew(data,look,false,false);
    assert.deepEqual(full.userData.styles,low.userData.styles);
    const kinds=full.userData.styles.map(n=>data.meshes[n].kind);
    assert.ok(kinds.includes('dress')&&!kinds.some(k=>['top','trim','bottom','skirt'].includes(k)));
    assert.ok(full.morphAttributes.position.every(m=>m.array.some(v=>Math.abs(v)>.0005)));
    assert.ok(low.index.count<full.index.count*.65);
    assert.equal(look.sleeve,'none');
    assert.equal(look.shirt,choices.dressColour[1][4]);
    styles.add(full.userData.styles.join('/'));
  }
  assert.equal(styles.size,5);
});

test('cuffs, tights and fishnets have independent dyes on continuous legs at both detail levels',()=>{
  for(const full of [true,false]){
    const bare=sew(data,outfit({legwear:2,socks:0}),false,full);
    const cuts=new Set();
    for(let socks=1;socks<choices.socks[1].length;socks++){
      const dressed=sew(data,outfit({legwear:2,socks,sockColour:'#072f41'}),false,full);
      assert.deepEqual(dressed.attributes.uv.array,bare.attributes.uv.array);
      assert.deepEqual(dressed.attributes.color.array,bare.attributes.color.array);
      const {position,skinIndex,hosiery}=dressed.attributes;
      const cut=hosiery.array.find((v,i)=>i%4===3&&v);
      assert.ok(cut);cuts.add(cut);
      for(let j=0;j<position.count;j++){
        const arm=[6,7,11,12].includes(skinIndex.getX(j));
        if(arm)assert.equal(hosiery.getW(j),0);
        if(j>=(full?data.meshes:data.compact).body.U||arm||position.getY(j)>1.04)continue;
        // Every vertex above and below the cuff carries the same dye
        // and cut. A hard vertex-colour transition gives jagged edges.
        assert.deepEqual(Array.from(hosiery.array.subarray(j*4,j*4+4)),[7,47,65,cut]);
      }
    }
    assert.equal(cuts.size,choices.socks[1].length-1);
  }
});

test('old and invalid outfit fields are isolated from progress, and dress choices survive reload',()=>{
  let cache;
  const store={getItem:()=>cache,setItem:(_,s)=>cache=s};
  const p=profile(store);
  Object.assign(p,{cash:928,stage:3,visits:[12],appearance:{cut:12,jacket:81,shoe:-1,legwear:2}});
  save(p,store);
  const old=profile(store),look=appearance(old.appearance);
  assert.equal(look.cut,12);assert.equal(look.dress,0);
  assert.equal(look.jacket,0);assert.equal(look.shoe,0);
  old.appearance={...look,dress:3,fabric:4,dressColour:7};save(old,store);
  const after=profile(store);
  assert.deepEqual(appearance(after.appearance),old.appearance);
  for(const field of ['cash','stage','visits','cars'])assert.deepEqual(after[field],p[field]);
  const r=rng(14);
  for(let i=0;i<80;i++)assert.equal(randomAppearance(r,{jacket:3,legwear:2}).dress,0);
});

function checkLayers(actor,meshes,inner,outer){
  const check=layerCheck(actor,meshes,[[inner,outer]]);
  assert.equal(check(),null);
}

test('raised knees and bent calves stay inside hems, and skirts stay inside coats',async t=>{
  await setupPeople(t);
  const mat=new T.MeshLambertMaterial();
  for(const [dress,legwear,outer] of [[1,0,'shift'],[2,0,'sun'],[3,0,'knee'],[4,0,'midi'],[5,0,'garden'],
    [0,5,'pencil'],[0,7,'maxi'],[0,8,'tier'],[0,2,'shorts']]){
    const actor=new Walker(mat,true,8,{dress,legwear,jacket:3,socks:5,shape:1});
    for(const phase of [.19,.28,.83]){
      actor.phase=phase;actor.blend=1;actor.pose(0,5.4);
      checkLayers(actor,data.meshes,'body',outer);
    }
    if(dress||legwear===2)continue;
    const coat=new Walker(mat,true,8,{legwear,jacket:11,shape:0});
    coat.phase=.28;coat.blend=1;coat.pose(0,5.4);
    checkLayers(coat,data.meshes,outer,'coat');
    coat.sit(0);
    checkLayers(coat,data.meshes,outer,'coat');
    const npc=new Walker(mat,false,8,{legwear,jacket:11,dress:0,shape:1});
    npc.phase=.28;npc.blend=1;npc.pose(0,5.4);
    checkLayers(npc,data.compact,outer,'coat');
    assert.ok(npc.torso.geometry.attributes.skinIndex.array.every(j=>j<npc.torso.skeleton.bones.length));
  }
  for(const full of [true,false]){
    const meshes=full?data.meshes:data.compact;
    const actor=new Walker(mat,full,8,{jacket:11,legwear:1,dress:0,shape:1,footwear:6});
    actor.phase=.02;actor.blend=1;actor.pose(0,5.4);
    checkLayers(actor,meshes,'body','jeans');
    actor.sit(0);
    checkLayers(actor,meshes,'jeans','coat');
    const hoodie=new Walker(mat,full,8,{jacket:0,legwear:8,dress:0,shape:0});
    hoodie.vault(.016,.5);
    checkLayers(hoodie,meshes,'tier','pullover');
  }
});

test('walk and run plant the actual sole and heel while the root moves',async t=>{
  await setupPeople(t);
  const mat=new T.MeshLambertMaterial(),w={floor:()=>0};
  for(const full of [true,false])for(let footwear=0;footwear<choices.footwear[1].length;footwear++){
    const actor=new Walker(mat,full,8,{shape:1,dress:0,legwear:2,jacket:3,footwear});
    const mesh=actor.torso,g=mesh.geometry,{position,skinIndex}=g.attributes;
    // Pick points under the heel and forefoot on the stitched shoe.
    // The ankle alone can appear planted even when the sole bends.
    const probes=[undefined,undefined],meshes=full?data.meshes:data.compact;
    let start=0;
    for(const name of g.userData.styles){
      const part=meshes[name];
      if(part.kind==='shoe'||part.kind==='strap')for(let j=start;j<start+part.U;j++){
        if(position.getX(j)>0)continue;
        const k=position.getZ(j)<-.08?0:1;
        if(probes[k]===undefined||position.getY(j)<position.getY(probes[k]))probes[k]=j;
      }
      start+=part.U;
    }
    for(const j of probes){
      assert.ok(j!==undefined);
      assert.equal(skinIndex.getX(j),5);
    }
    for(const [speed,from,to] of [[1.5,.12,.33],[2.73,.11,.29],[4.7,.06,.12],[6.98,.045,.095]]){
      const ground={w,p:{x:0,y:0,z:0,a:.72}};
      actor.phase=0;actor.blend=1;actor.pose(0,speed,false,0,ground);
      const {p}=ground,dt=1/240,points=[];
      for(let i=0;i<120&&actor.phase<to;i++){
        p.x+=speed*dt*Math.sin(p.a);p.z-=speed*dt*Math.cos(p.a);
        actor.place(p.x,.024,p.z,p.a);
        actor.pose(dt,speed,false,0,ground);
        if(actor.phase<from||actor.phase>to)continue;
        actor.root.updateMatrixWorld(true);
        const pt=probes.map(j=>mesh.localToWorld(mesh.getVertexPosition(j,new T.Vector3())));
        const bottom=Math.min(pt[0].y,pt[1].y);
        assert.ok(bottom>-.002&&bottom<.011,`sole height ${bottom} at ${speed} m/s`);
        if(points.length)for(const k of [0,1]){
          assert.ok(points[0][k].distanceTo(pt[k])<.002,`shoe ${footwear} slid at ${speed} m/s`);
        }
        points.push(pt);
      }
      assert.ok(points.length>=4);
    }
  }
});

test('each stride alternates footfalls, drives the opposite arm and recovers the heel without a knee snap',async t=>{
  await setupPeople(t);
  const actor=new Walker(new T.MeshLambertMaterial(),true,8,{shape:1,legwear:2,jacket:3,footwear:0});
  for(const speed of [1.5,2.73,3.4,4.7,6.98,7.5]){
    const running=speed>=3.4,dt=1/120;
    actor.phase=0;actor.blend=1;actor.pose(0,speed);
    let lift=0,flex=0,prev=actor.pelvis.position.y;
    const steps=[];
    for(let i=0;i<160;i++){
      const leg=actor.legs[0],knee=leg.shin.rotation.x;
      actor.pose(dt,speed);
      assert.ok(Math.abs(actor.pelvis.position.y-prev)<.016,'hip height changed abruptly');
      prev=actor.pelvis.position.y;
      assert.ok(Math.abs(leg.shin.rotation.x-knee)<.26,'knee snapped at '+speed);
      assert.ok(leg.shin.rotation.x<-.09,'locked knee');
      assert.equal(leg.shin.rotation.y,0,'twisted knee');
      assert.equal(leg.shin.rotation.z,0,'sideways knee bend');
      lift=Math.max(lift,leg.foot.getWorldPosition(new T.Vector3()).y);
      flex=Math.max(flex,-leg.shin.rotation.x);
      if(!actor.footfall)continue;
      const side=actor.phase<.5?0:1;
      steps.push(side);
      assert.ok(actor.phase%0.5<.02);
      assert.ok(actor.arms[side].arm.rotation.x<actor.arms[1-side].arm.rotation.x);
      assert.ok(actor.legs[side].pitch>0);
      if(steps.length===2)break;
    }
    assert.deepEqual(steps,[1,0]);
    assert.ok(running?lift>.32&&flex>1.8:lift<.29&&flex<1.4);
    for(let i=0;i<120;i++){
      actor.pose(dt,speed,true,.5);
      assert.equal(actor.footfall,false);
    }
  }
});

test('accelerating from rest and braking blend the arms and release the running grip',async t=>{
  await setupPeople(t);
  const actor=new Walker(new T.MeshLambertMaterial(),true,8,{shape:1,jacket:3,legwear:2});
  const grip=()=>actor.torso.morphTargetInfluences.at(-1);
  assert.equal(grip(),0);
  for(const speed of [6.98,2.73,0]){
    for(let i=0;i<60;i++){
      const {elbow}=actor.arms[0],before=elbow.rotation.x;
      actor.pose(1/60,speed);
      assert.ok(Math.abs(before-elbow.rotation.x)<.38,'elbow snapped');
    }
    if(speed>6)assert.ok(grip()>.95);
    else assert.ok(grip()<.4);
  }
  assert.ok(grip()<.001);
  actor.blend=1;actor.pose(0,6.98);actor.swim(.016,2,2);
  assert.equal(grip(),0);
  actor.pose(1/60,0);
  assert.ok(actor.arms[0].elbow.rotation.x<.4);
});

test('swim tilts the waistband with the torso and clears walking motion on entry and exit',async t=>{
  await setupPeople(t);
  const actor=new Walker(new T.MeshLambertMaterial(),true,8,{jacket:11,legwear:7,shape:1});
  const check=layerCheck(actor,data.meshes,[['maxi','coat'],['body','maxi']]);
  actor.blend=1;actor.phase=.25;actor.pose(0,5);
  for(let i=0;i<12;i++){
    actor.swim(2*Math.PI/(12*4.52),2.95,2);
    assert.ok(Math.abs(actor.pelvis.rotation.x+1.095)<1e-6);
    assert.equal(actor.chest.rotation.x,0);
    assert.ok(Math.abs(actor.torso.morphTargetInfluences[2])<1e-6);
    assert.equal(check(),null);
  }
  actor.pose(1/60,2);
  assert.equal(actor.pelvis.rotation.x,0);
  assert.equal(check(),null);
});

test('garments follow the final joint pose on a detail change and through external animations',async t=>{
  await setupPeople(t);
  const mat=new T.MeshLambertMaterial(),frames=sequences();
  const npc=new Walker(mat,false,8,{dress:4,shape:1});
  npc.detail(1,false);
  npc.legs[0].thigh.rotation.x=-.5;
  npc.legs[1].thigh.rotation.x=1.1;
  npc.root.updateMatrixWorld(true);
  assert.equal(npc.torso.morphTargetInfluences[3],1);
  npc.sit(0);npc.root.updateMatrixWorld(true);
  assert.ok(npc.torso.morphTargetInfluences[3]<.1);
  for(const full of [true,false]){
    const meshes=full?data.meshes:data.compact;
    for(const [style,pairs,actions] of [
      [{dress:1,shape:0},[['body','shift']],['gym-rower','gym-press','gym-treadmill']],
      [{dress:2,shape:1},[['hands','sun']],['sit','vault','kick','gym-treadmill','pedal','gym-rower']],
      [{dress:5,shape:0},[['body','garden'],['hands','garden']],['motorcycle','gym-treadmill']],
      [{dress:4,shape:1},[['body','midi']],['motorcycle','kick']],
      [{dress:0,jacket:11,legwear:5,shape:0},[['pencil','coat'],['hands','coat']],['slope','kick','mantle','bicycle']],
      [{dress:0,jacket:0,legwear:8,shape:1},[['tier','pullover']],['gym-rower','gym-press','kick']],
      [{dress:0,jacket:3,legwear:2,shape:1},[['body','shorts']],['scooter','gym-treadmill']],
      [{dress:0,jacket:11,legwear:1,shape:0},[['body','jeans'],['jeans','coat']],['slope','motorcycle','gym-rower']]
    ]){
      const actor=new Walker(mat,full,8,{...style,footwear:6,socks:5});
      const check=layerCheck(actor,meshes,pairs);
      const checked=new Set();
      for(const action of frames(actor,12))if(actions.includes(action)){
        const collision=check();
        assert.equal(collision,null,action+' / '+collision);
        checked.add(action);
      }
      assert.deepEqual(checked,new Set(actions));
    }
  }
});

test('a stopped rider can turn the bars without losing either grip or the pedal',async t=>{
  await setupPeople(t);
  const mat=new T.MeshLambertMaterial(),world={floor:()=>0};
  const spec=CYCLES.find(c=>c.kind==='bicycle');
  const bike=new Vehicle(mat,MODELS.indexOf(spec),0x226666,true);
  bike.ridden=true;
  for(const frame of [0,1,2]){
    const actor=new Walker(mat,true,8,{jacket:11,legwear:7,frame,shape:1});
    const check=layerCheck(actor,data.meshes,[['hands','coat'],['hands','maxi']]);
    for(const steer of [-1,0,1]){
      bike.steer=steer;
      poseCycle(bike,world,1);rideCycle(bike,actor,1/60);
      assert.equal(check(),null);
      for(const [i,{elbow}] of actor.arms.entries()){
        const palm=elbow.localToWorld(new T.Vector3(0,-.333,-.014));
        const grip=bike.body.localToWorld(bike.cycle.hands[i].clone());
        assert.ok(palm.distanceTo(grip)<.001);
      }
      const sole=actor.legs[1].foot.localToWorld(new T.Vector3(0,-.104,-.097));
      const pedal=bike.cycle.pedals[1].localToWorld(new T.Vector3(0,.015,0));
      assert.ok(sole.distanceTo(pedal)<.001);
    }
    dismountCycle(actor);
  }
  disposeVehicle(bike);
});

test('player and citizen switch between ceiling bounce and street lamps and headlights, including hair',async t=>{
  await setupPeople(t);
  const lampGrid={value:null},headlights={value:new T.Vector4()};
  bindPeopleLights({lampGrid,headlights});
  const mat=new T.MeshLambertMaterial();
  for(const hero of [true,false]){
    const actor=new Walker(mat,hero,13,{cut:11});
    for(const inside of [true,false]){
      actor.roomLighting(mat,inside);
      for(const mesh of [actor.torso,actor.hair]){
        const shader={...T.ShaderLib.standard,uniforms:{}};
        mesh.material.onBeforeCompile(shader);
        assert.equal(shader.fragmentShader.includes(outdoorLights(true)),!inside);
        if(!inside){
          assert.equal(shader.uniforms.lampGrid,lampGrid);
          assert.equal(shader.uniforms.headlights,headlights);
          assert.match(shader.fragmentShader,/lampAt\(j\)/);
          assert.match(shader.fragmentShader,/headlights.w > 0.0/);
        }
        assert.equal(shader.fragmentShader.includes('max(bounce-totalDiffuse,vec3(0.))'),inside);
      }
    }
  }
});

test('live player and citizen keep their skeleton, expressions and atlas when lighting or distance changes',async t=>{
  await setupPeople(t);
  const mat=new T.MeshLambertMaterial();
  const player=new Walker(mat,true,4,{dress:4,cut:8,expression:1});
  assert.equal(player.torso.skeleton.bones.length,18);
  const original=player.torso.material;
  player.roomLighting(mat,true);
  assert.equal(player.torso.material.map,original.map);
  assert.equal(player.hair.material,player.torso.material);
  player.roomLighting(mat,false);
  assert.equal(player.torso.material,original);
  player.time=.1;player.pose(.004,3);
  assert.ok(player.torso.morphTargetInfluences[0]>.8);
  assert.ok(player.torso.morphTargetInfluences[1]>.3);
  const npc=new Walker(mat,false,13,{dress:3,cut:11});
  const compact=npc.torso.geometry,bones=npc.torso.skeleton;
  npc.detail(6**2,true);assert.equal(npc.torso.geometry,compact);
  npc.detail(6**2,false);npc.pose(.016,2);
  assert.ok(npc.torso.geometry.index.count>compact.index.count);
  npc.detail(9**2,false);
  assert.deepEqual(npc.torso.geometry.userData.styles,compact.userData.styles);
  npc.detail(11**2,false);npc.pose(.016,2);
  assert.equal(npc.torso.geometry,compact);
  assert.equal(npc.torso.skeleton,bones);

  const world={floor:()=>0};
  for(const [spec,key] of [[BUS,'driver'],[HELICOPTER,'pilot']]){
    const vehicle=new Vehicle(mat,MODELS.indexOf(spec),0x226666,true);
    const previous=vehicle[key];
    vehicle.pilotLook={dress:2,shape:1,cut:4};vehicle.occupied=true;
    vehicle.pose(world,.016);
    assert.ok(!previous.parent);
    let dressed;
    vehicle[key].traverse(m=>{if(m.isSkinnedMesh)dressed=m});
    assert.ok(dressed.geometry.userData.styles.includes('sun'));
    assert.equal(dressed.material,original);
    disposeVehicle(vehicle);
  }
  for(const spec of CYCLES){
    const cycle=new Vehicle(mat,MODELS.indexOf(spec),0x226666,true);
    cycle.ridden=true;
    for(const shape of [0,1,2])for(const frame of [0,1,2]){
      const rider=new Walker(mat,true,8,{shape,frame,cut:2,jacket:3,bag:1});
      const {arm}=rider.arms[1];
      const width=arm.position.x*rider.chest.scale.x*rider.pelvis.scale.x;
      assert.ok(width>.13&&width<.19);
      const anchor=shape===2?(data.shoulders[0][0]+data.shoulders[1][0])/2:data.shoulders[shape][0];
      assert.ok(Math.abs(arm.position.x-anchor)<1e-6);
      for(const steer of [-1,0,1]){
        cycle.speed=spec.top*.5;cycle.steer=steer;
        poseCycle(cycle,world,.5);rideCycle(cycle,rider,1/60);
        for(const [i,{elbow}] of rider.arms.entries()){
          const palm=elbow.localToWorld(new T.Vector3(0,-.333,-.014));
          const grip=cycle.body.localToWorld(cycle.cycle.hands[i].clone());
          assert.ok(palm.distanceTo(grip)<.001,spec.kind+' lost the grip');
        }
      }
      dismountCycle(rider);
    }
    disposeVehicle(cycle);
  }
  const bike=new Vehicle(mat,MODELS.indexOf(CYCLES[0]),0x156688,true);
  rideCycle(bike,player,.016);
  assert.ok(!player.hair.visible&&!player.headgear.visible);
  assert.equal(player.cycleHelmet.mesh.material,mat);
  dismountCycle(player);
  assert.ok(player.hair.visible&&player.headgear.visible);
  disposeVehicle(bike);
});

test('actor.detail retains compact geometry across LOD cycles, populates morphs immediately and disposes cleanly',async t=>{
  await setupPeople(t);
  const mat=new T.MeshLambertMaterial();
  const npc=new Walker(mat,false,19,{dress:2,cut:4,expression:1});
  const smallBody=npc.torso.geometry,smallHair=npc.hair.geometry;
  let smallBodyDisposed=0,smallHairDisposed=0,detailedBodyDisposed=0,detailedHairDisposed=0;
  smallBody.addEventListener('dispose',()=>smallBodyDisposed++);
  smallHair.addEventListener('dispose',()=>smallHairDisposed++);

  // Cycle near -> far -> near -> far twice.
  for(let cycle=0;cycle<2;cycle++){
    npc.time=.1;npc.blend=1;
    npc.detail(4**2,false);
    assert.equal(smallBodyDisposed,0,'upgrading to detailed must never dispose cached compact body');
    assert.equal(smallHairDisposed,0,'upgrading to detailed must never dispose cached compact hair');
    assert.notEqual(npc.torso.geometry,smallBody);
    assert.notEqual(npc.hair.geometry,smallHair);
    assert.ok(npc.torso.morphTargetInfluences[0]>.8,'morph targets should populate immediately on upgrade');
    assert.ok(npc.hair.geometry.boundingSphere,'animated hair must compute a padded boundingSphere');
    const detBody=npc.torso.geometry,detHair=npc.hair.geometry;
    detBody.addEventListener('dispose',()=>detailedBodyDisposed++);
    detHair.addEventListener('dispose',()=>detailedHairDisposed++);
    npc.detail(12**2,false);
    assert.equal(npc.torso.geometry,smallBody);
    assert.equal(npc.hair.geometry,smallHair);
    assert.equal(detailedBodyDisposed,cycle+1);
    assert.equal(detailedHairDisposed,cycle+1);
  }

  // Disposing while detailed must free both active detailed and cached compact geometries.
  npc.detail(3**2,false);
  let activeDisposed=0;
  npc.torso.geometry.addEventListener('dispose',()=>activeDisposed++);
  npc.shadow.material.dispose();
  disposeObject(npc.root);
  assert.equal(activeDisposed,1);
  assert.equal(smallBodyDisposed,1);
  assert.equal(smallHairDisposed,1);

  // Dressed SkinnedMesh bounding sphere must enclose every vertex across all poses.
  const hero=new Walker(mat,true,8,{dress:4,cut:4,shape:1});
  const poses=[
    ()=>hero.pose(.016,0,false,0),
    ()=>hero.pose(.18,1.5,false,0),
    ()=>hero.pose(.25,6.5,false,0),
    ()=>hero.pose(.05,3,true,.62),
    ()=>hero.vault(.05,.48,.75),
    ()=>hero.sit(.1),
    ()=>hero.hover(.1,12),
    ()=>hero.swim(.2,2.4,.5),
  ];
  const v=new T.Vector3(),inv=new T.Matrix4(),bs=hero.torso.boundingSphere,pos=hero.torso.geometry.attributes.position;
  for(const apply of poses){
    hero.place(12,3,-18,.7);
    apply();
    hero.root.updateMatrixWorld(true);
    hero.torso.skeleton.update();
    inv.copy(hero.torso.matrixWorld).invert();
    for(let i=0;i<pos.count;i+=19){
      hero.torso.getVertexPosition(i,v).applyMatrix4(hero.torso.matrixWorld).applyMatrix4(inv);
      assert.ok(bs.center.distanceTo(v)<=bs.radius+1e-3,`vertex escaped dressed boundingSphere (${bs.center.distanceTo(v).toFixed(3)} > ${bs.radius})`);
    }
  }
  // Non-hero NPCs skip redundant hair shadow casting while heroes keep it.
  const ambient=new Walker(mat,false,17,{dress:2,cut:4,shape:0});
  assert.equal(ambient.hair.castShadow,false,'ambient NPC hair should not cast a separate shadow mesh');
  assert.equal(ambient.torso.castShadow,true);
  assert.equal(hero.hair.castShadow,true,'hero hair should continue casting shadows');

  // Every skinned/hair morph variant used by main and shadow passes must warm up cleanly.
  for(const [morphs,hair] of [[5,false],[3,false],[0,false],[1,true],[0,true]]){
    const warm=peopleWarmup(morphs,hair);
    assert.ok(warm,`peopleWarmup(${morphs}, ${hair}) should return a warmup mesh`);
    assert.equal(!!warm.isSkinnedMesh,!hair);
    assert.equal(warm.castShadow,true);
    assert.equal(warm.frustumCulled,false);
    assert.equal(warm.geometry.morphAttributes.position?.length||0,morphs);
    warm.skeleton?.dispose();
    warm.geometry.dispose();
  }
});
