import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {PavedTile} from '../src/scenery/streets.js';
import {markStreets,streetSignals,signalState,parallelLines} from '../src/scenery/roadpaint.js';
import {ASPHALT,SETTS,GRAVEL,PAVEMENT,PATH,BIKE,PRECINCT,STEPS,CARPARK,SQUARE,CHANNEL,KERB,CONCRETE,crossingProfiles} from '../src/world/paving.js';
import {S} from '../src/render/surfaces.js';
import {Batch} from '../src/render/geometry.js';
import {wayfindingTile} from '../src/scenery/wayfinding.js';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {storefronts} from '../src/scenery/retail.js';
import {streetParking} from '../src/scenery/streetparking.js';
import {cycleStands} from '../src/scenery/stands.js';
import {addresses} from '../src/scenery/addresses.js';

const clear=(x,z)=>w.floor(x,z,null)-w.height(x,z);
const close=(v,k,epsilon=1e-5)=>assert.ok(Math.abs(v-k)<epsilon,v+' ≈ '+k);
function paving(tx,tz,step=3){
  const n=1+96/step,array=new Float32Array(3*n*n);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)
    array[(j*n+i)*3+1]=w.height(tx*96+i*step,tz*96+j*step);
  return new PavedTile(w,tx,tz,{geometry:{attributes:{position:{count:n*n,array}}}},0);
}

test('bricks, asphalt, paths, kerbs, cycleways and parking use separate mapped polygons',()=>{
  const locations=[
    [332.1,80.2,ASPHALT],[380.1,40.2,SETTS],[404.1,540.2,GRAVEL],
    [340.1,80.2,PAVEMENT],[400.1,80.2,PATH],[296.1,128.2,BIKE],
    [332.1,72.2,PRECINCT],[240.1,288.2,STEPS],[248.1,148.2,CARPARK],
    [160.1,92.2,SQUARE],[376.1,44.2,CHANNEL],[348.1,64.2,KERB],[368.1,-23.8,CONCRETE]
  ];
  for(const [x,z,id] of locations)assert.equal(w.paving.typeAt(x,z),id);
  assert.ok(w.paving.packed.size>12000);
  close(clear(332.1,80.2),.049);close(clear(296.1,128.2),.081);
});

test('31 de Janeiro has three lanes, turn arrows, west-side bays and two lowered crossing kerbs',()=>{
  const road=w.nearestRoad(756.73,30.78,{maxKind:3,limit:8});
  assert.equal(road.road.name,'Avenida 31 de Janeiro');
  assert.equal(road.road.lanes,3);
  assert.equal(road.road.turns,'through|through|through;right');
  let q=w.paving.cell(7,0).ramps.find(q=>q.road.name===road.road.name);
  assert.ok(q&&!q.bike);
  close(clear(q.x,q.z),.049);
  for(let s of [-1,1]){
    let x=q.x+q.rx*5.1*s,z=q.z+q.rz*5.1*s;
    assert.equal(w.paving.typeAt(x,z),KERB);
    close(clear(x,z),.055);
    close(clear(q.x+q.rx*7*s,q.z+q.rz*7*s),.193);
    // At the northern approach the left kerb sits beyond the parallel
    // parking strip. The opposite kerb still meets the carriageway.
    const {dir}=road.segment;
    const at=d=>[road.x+Math.cos(dir)*d*s,road.z+Math.sin(dir)*d*s];
    if(s<0){
      assert.equal(w.paving.typeAt(...at(5.075)),ASPHALT);
      close(clear(...at(5.075)),.049);
    }
    const kerb=at(s<0?7.395:5.075);
    assert.equal(w.paving.typeAt(...kerb),KERB);
    close(clear(...kerb),.197);
  }
  const crossings=w.paving.cell(22,9).ramps.filter(p=>p.road.name==='Avenida Robert Smith');
  assert.equal(crossings.filter(q=>q.bike).length,2);
  assert.equal(crossings.filter(q=>!q.bike).length,2);
});

test('surveyed zebra spans reach two dropped kerbs without crossing a wall, verge or bike lane',()=>{
  assert.equal(crossingProfiles.length,22);
  for(const [x,z,X,Z,dir,half,kind=ASPHALT,length=3.016] of crossingProfiles){
    const where=x+', '+z;
    const points=w.points.query(x,z,.12).filter(p=>p.kind===3&&Math.hypot(p.x-x,p.z-z)<.03);
    assert.equal(points.length,1,where);
    const cell=w.paving.cell(Math.floor(X/96),Math.floor(Z/96));
    const matches=cell.ramps.filter(q=>Math.hypot(q.x-X,q.z-Z)<.01);
    assert.equal(matches.length,1,where);
    const q=matches[0];
    assert.ok(cell.surveyed.includes(q)&&!q.bike,where);
    assert.equal(q.half,half);assert.equal(q.dir,dir);assert.equal(q.length??3.016,length);
    assert.equal(w.paving.typeAt(X,Z),kind,where);
    const at=(u,v)=>[X+q.rx*u-q.rz*v,Z+q.rz*u+q.rx*v];
    for(const side of [-1,1]){
      for(const v of [-1,0,1].map(f=>f*(length*.5-.057))){
        for(let u=0;u<half-.023;u+=.153){
          const p=at(side*u,v);
          assert.ok([ASPHALT,SETTS,CHANNEL].includes(w.paving.typeAt(...p)),where);
          assert.ok(!w.blocked(...p,.308)&&!w.infra.openCut(...p),where);
        }
        const kerb=at(side*(half+.098),v);
        assert.equal(w.paving.typeAt(...kerb),KERB,where);
        close(clear(...kerb),.055);
        const pad=at(side*(half+.726),v);
        const surface=w.paving.typeAt(...pad);
        assert.ok(surface===PAVEMENT||v!==0&&surface===KERB,where);
        assert.ok(!w.blocked(...pad,.308),where);
        assert.ok(clear(...pad)<.086,where);
      }
    }
  }
});

test('the approach stripes stop on both sides of each measured zebra',()=>{
  for(const [,,X,Z,dir,,,length=3.016] of crossingProfiles){
    const c=Math.cos(dir),s=Math.sin(dir);
    const at=(u,v)=>[X+c*u-s*v,Z+s*u+c*v];
    const along=p=>c*(p[2]-Z)-s*(p[0]-X);
    const r={p:[...at(0,-6),...at(0,6)]};
    const ends=[];
    for(const [x,z] of [at(0,-6),at(0,6)]){
      const tile=paving(Math.floor(x/96),Math.floor(z/96));
      tile.main.face=(a,b,c,d)=>{
        const positions=[a,b,c,d].map(along);
        const start=Math.min(...positions),end=Math.max(...positions);
        assert.ok(end<-length*.5||start>length*.5,'lane paint over zebra near '+X+', '+Z);
        ends.push(start,end);
      };
      parallelLines(tile,r,[[0,.121]]);
    }
    for(const side of [-1,1]){
      const nearest=Math.min(...ends.map(d=>side*d).filter(d=>d>0));
      close(nearest,length*.5+.152+.121*.5,.014);
    }
  }
});

test('the Santos da Cunha island is clear of the former phantom road above the underpass',()=>{
  for(const p of [[-575.5,867.6],[-577.4,873.64],[-571.7,886.2],[-581.5,891.8],[-551,886]]){
    assert.ok(![ASPHALT,CHANNEL].includes(w.paving.typeAt(...p)),p.join(', '));
  }
  assert.ok(w.infra.openCut(-559,883));
  assert.equal(w.paving.typeAt(-584,890),ASPHALT);
  assert.equal(w.paving.typeAt(-560.6,901),ASPHALT);
});

test('a hillside street mesh has a top deck and vertical edges, with no gaps under dropped crossing ramps',()=>{
  const tile=paving(7,-1);
  for(const p of tile.cell.parts)tile.surface(p);
  const b=tile.main;
  assert.ok(b.p.length>2000);assert.ok(b.index.length>2000);
  assert.ok(b.p.every(Number.isFinite));
  assert.ok(b.index.every(i=>i>=0&&i<b.p.length/3));
  let kerbs=0,slabs=0,lowered=0,road=0;
  for(let i=0;i<b.tex.length;i++){
    const [x,y,z]=b.p.slice(i*3,i*3+3),dy=y-tile.y(x,z);
    if(b.tex[i]===S.granite&&Math.abs(b.n[3*i+1])<.001&&dy<0)kerbs++;
    if((b.tex[i]===S.sidewalk||b.tex[i]===S.calçada)&&Math.abs(dy-.193)<.00001)slabs++;
    if((b.tex[i]===S.sidewalk||b.tex[i]===S.calçada)&&dy<.071&&dy>.054)lowered++;
    if(b.tex[i]===S.asphalt&&Math.abs(dy-.049)<.00001)road++;
  }
  for(const n of [kerbs,slabs,lowered,road])assert.ok(n>6,'deck vertex count '+n);
  let base=b.index.length;
  markStreets(tile);
  assert.ok(b.index.length>base+100&&b.p.every(Number.isFinite));
});

test('opposing traffic signal phases share a protected all-red interval',()=>{
  const lights=streetSignals(w);
  assert.ok(lights.length>40);
  for(let t=0;t<40;t+=.01){
    const a=signalState({phase:0},t),b=signalState({phase:1},t);
    assert.ok(!a||!b);
  }
  for(let p of lights){
    assert.equal(signalState(p,p.phase*10+2),2);
    assert.equal(signalState(p,p.phase*10+8),1);
    assert.equal(signalState(p,p.phase*10+9.8),0);
  }
});

test('surfaces include dedicated kerb and woodDeck atlas slots',()=>{
  assert.ok(S.kerb<100&&S.woodDeck<100&&S.kerb!==S.woodDeck);
});

test('hillside roadside kerbs include beveled S.kerb noses with upward normals',()=>{
  const tile=paving(7,-1);
  for(const p of tile.cell.parts)tile.surface(p);
  const b=tile.main;
  assert.ok(b.p.every(Number.isFinite));
  let bevels=0;
  for(let i=0;i<b.tex.length;i++){
    if(b.tex[i]===S.kerb&&b.n[3*i+1]>0)bevels++;
  }
  assert.ok(bevels>6,'expected beveled kerb vertices, got '+bevels);
});

test('markStreets emits finite stop/give_way markings and sidewalk inspection covers',()=>{
  const tile=paving(-5,-3);
  for(const p of tile.cell.parts)tile.surface(p);
  const b=tile.main,base=b.index.length;
  markStreets(tile);
  assert.ok(b.index.length>base+30,'expected road markings added');
  assert.ok(b.p.every(Number.isFinite));
  assert.ok(b.n.every(Number.isFinite));
  assert.ok(b.uv.every(Number.isFinite));
  let upAdded=0;
  for(let k=base;k<b.index.length;k++){
    const vi=b.index[k];
    if(b.n[3*vi+1]>100)upAdded++;
  }
  assert.ok(upAdded>30,'expected upward-facing marking vertices, got '+upAdded);
});

test('wayfindingTile emits tree-pit kerbs and keeps H7 crossing sign posts off carriageways',()=>{
  setupLandmarks(w);
  storefronts(w);
  streetParking(w);
  cycleStands(w);
  addresses(w);
  const b=new Batch();
  wayfindingTile(b,w,-4,0,0,false);
  assert.ok(b.p.every(Number.isFinite));
  assert.ok(b.index.every(i=>i>=0&&i<b.p.length/3));
  let kerbVerts=0,earthVerts=0,h7Blue=0;
  for(let i=0;i<b.tex.length;i++){
    const t=b.tex[i]&127;
    if(t===S.kerb)kerbVerts++;
    if(t===S.earth)earthVerts++;
    const ci=3*i;
    if(Math.abs(b.c[ci]-.009)<.002&&Math.abs(b.c[ci+1]-.091)<.003&&Math.abs(b.c[ci+2]-.287)<.003)h7Blue++;
    if(Math.abs(b.c[ci]-.070)<.004&&Math.abs(b.c[ci+1]-.086)<.004&&Math.abs(b.c[ci+2]-.089)<.004){
      const x=b.p[ci],y=b.p[ci+1],z=b.p[ci+2];
      if(y-w.floor(x,z,null)<.25){
        const surf=w.paving.typeAt(x,z);
        assert.ok(surf!==ASPHALT&&surf!==SETTS,'post base placed on carriageway surf='+surf);
      }
    }
  }
  assert.ok(kerbVerts>0,'expected tree-pit S.kerb vertices');
  assert.ok(earthVerts>0,'expected tree-pit S.earth vertices');
  assert.ok(h7Blue>0,'expected H7 blue crossing sign vertices');
});

test('major road tunnel portals have no protruding asphalt or gutter end-cap blobs',()=>{
  for(const osm of [132951672,220804197,132953488,220804784,468966948,468966946,8387467,8387472,95453435]){
    const r=w.infra.byOsm.get(osm);
    assert.ok(r,'missing tunnel '+osm);
    for(const s of r.segments){
      if(!s.entry&&!s.exit)continue;
      const px=s.entry?s.a.x+s.dx*.8:s.b.x-s.dx*.8;
      const pz=s.entry?s.a.z+s.dz*.8:s.b.z-s.dz*.8;
      const k=w.paving.typeAt(px,pz);
      assert.ok(k!==ASPHALT&&k!==CHANNEL,'portal blob surf='+k+' on OSM '+osm+' at '+px.toFixed(1)+','+pz.toFixed(1));
    }
  }
});

test('Mercure crossing tactile pads stay on pavement/kerb and off cycleways or grass',()=>{
  const tile=paving(4,4);
  for(const p of tile.cell.parts)tile.surface(p);
  const b=tile.main,v0=b.tex.length;
  markStreets(tile);
  let pads=0;
  for(let i=v0;i<b.tex.length;i++){
    const ci=3*i;
    if(Math.abs(b.c[ci]-.6867)<.01&&Math.abs(b.c[ci+1]-.5395)<.01&&Math.abs(b.c[ci+2]-.2542)<.01){
      pads++;
      const x=b.p[ci],z=b.p[ci+2];
      const surf=tile.typeNear(x,z);
      assert.ok(surf===PAVEMENT||surf===KERB,'tactile vertex off pavement surf='+surf+' at '+x.toFixed(2)+','+z.toFixed(2));
      assert.ok(!w.infra.openCut(x,z),'tactile vertex inside openCut at '+x.toFixed(2)+','+z.toFixed(2));
    }
  }
  assert.ok(pads>0,'expected clipped tactile pad vertices on Mercure tile');
});

