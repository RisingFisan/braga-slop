import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,router} from './world.mjs';
import {Batch} from '../src/render/geometry.js';
import {frame,mix} from '../src/core/math.js';
import {trace} from '../src/scenery/roadpaint.js';
import {house} from '../src/scenery/houses.js';
import {setupImaculada} from '../src/streets/imaculada/imaculada.js';
import {avenueProfile} from '../src/streets/imaculada/imaculadaRoad.js';
import {reservation} from '../src/streets/imaculada/imaculadaMedian.js';
import {HALL,AIROSA_WALL} from '../src/world/sites/imaculadaBounds.js';
import {storefronts} from '../src/scenery/retail.js';
import {streetParking} from '../src/scenery/streetparking.js';

const sites=[],name='Avenida Imaculada Conceição';
const existing=new Map(w.allBuildings.map(h=>[h,h.exteriorModel]));
setupImaculada(w,sites);
storefronts(w);
streetParking(w);
const buildings=w.allBuildings.filter(h=>h.exteriorModel&&existing.get(h)!==h.exteriorModel);
const avenue=w.roads.filter(r=>r.name===name&&r.p[1]>300).sort((a,b)=>a.p[0]-b.p[0]);

function valid(b,key){
  assert.ok(b.p.every(Number.isFinite)&&b.n.every(Number.isFinite)&&b.uv.every(Number.isFinite),key);
  assert.equal(b.tex.length*3,b.p.length,key);
  assert.ok(b.index.every(i=>i>=0&&i*3<b.p.length),key);
}

test('Avenida Imaculada has distinct west, central and east buildings at every detail level',()=>{
  assert.equal(buildings.length,112);
  for(const [id,floors] of [
    [473739984,2],[591849737,14],[326984060,3],[383799312,3],[383799212,2],
    [383799214,2],[927603888,1],[5441752,2],[817663691,2],[162945721,2],
    [162945717,7],[149903994,4],
  ]){
    const h=w.byId.get(id);
    assert.ok(buildings.includes(h)&&!h.special,String(id));
    assert.equal(h.floors,floors,String(id));
  }
  assert.equal(w.byId.get(5441752).rings.length,3,'Two cloisters');
  const limits=[250000,200000,86000,32000];
  for(let level=0;level<4;level++){
    let count=0;
    for(const h of buildings){
      assert.ok(h.height>0&&Number.isFinite(h.ground));
      const b=new Batch();
      h.exteriorModel(b,w,h,level,false,false,house);
      assert.ok(b.index.length>0);
      valid(b,h.id+' at level '+level);
      count+=b.index.length/3;
      if(level===1){
        const compact=new Batch();
        h.exteriorModel(compact,w,h,level,true,true,house);
        valid(compact,'compact '+h.id);
        assert.ok(compact.index.length>0);
      }
    }
    assert.ok(count<limits[level],level+' has '+count+' triangles');
  }
  const out=[],registered=sites.length;
  setupImaculada(w,sites);setupImaculada(w,out);
  assert.equal(sites.length,registered);
  assert.deepEqual(out,sites);
});

test('Existing storefronts, gym threshold, open court and 25 on-street parking bays remain usable',()=>{
  const frontages=w.stores.query(-18,597,515).filter(e=>buildings.includes(e.h));
  for(const name of ['General Autocenter','Alojamento Local','Clínica Santa Barbara','Pastelaria São João','Lidl']){
    const p=frontages.find(v=>v.s.name===name);
    assert.ok(p&&p.h.fronts.has(p.s.edge),name);
    if(p.s.id){
      assert.ok(!w.blocked(p.s.x,p.s.z,.59),name);
      assert.ok(router.nearestLinks(p.s,false,true)[0]?.length<55,name);
    }
  }
  const gym=w.services.find(s=>s.id==='w383799312');
  assert.equal(gym.name,'Sports Place');
  assert.ok(Math.hypot(gym.tx+304.55,gym.tz-748.769)<.07);
  assert.ok(!w.blocked(gym.x,gym.z,.59));
  assert.ok(router.nearestLinks(gym,false,true)[0]?.length<15);
  const local=frame(HALL.x,HALL.z,HALL.a);
  for(let v=-21.5;v<=21.5;v++)assert.ok(!w.blocked(...local(0,v),.43),'Court at '+v);
  // The neighbouring building wraps the southeast end. Enter beside it.
  for(let v=20;v<=26;v++)assert.ok(!w.blocked(...local(-11,v),.43));
  for(const side of [-1,1])assert.ok(w.blocked(...local(side*(HALL.width*.5-.164),0),.09));
  for(let i=1;i<AIROSA_WALL.length;i++){
    const [x,z]=AIROSA_WALL[i-1],[X,Z]=AIROSA_WALL[i];
    assert.ok(w.blocked((x+X)*.5,(z+Z)*.5,.1));
  }
  const parking=w.streetParking.query(80,580,105).filter(p=>p.row.street===name);
  assert.equal(parking.length,25);
  for(const p of parking){
    assert.ok(!w.blocked(p.x,p.z,.78));
    assert.ok(Math.hypot(p.x-63.13,p.z-581.76)>1.3,'Gantry upright');
  }
});

test('Raised planting, the court roof, gantry and Santos da Cunha statue stream as complete meshes',()=>{
  assert.equal(sites.length,15);
  for(const site of sites){
    const b=new Batch();site.fn(b,w);
    valid(b,site.fn.name);
    assert.ok(b.index.length>90&&b.index.length<100000);
    if(site.x===-553.1){
      let top=-Infinity;
      for(let i=1;i<b.p.length;i+=3)top=Math.max(top,b.p[i]);
      const h=top-w.height(site.x,site.z);
      assert.ok(h>10&&h<13);
      assert.ok(w.blocked(site.x,site.z,.25));
    }
  }
  const island=w.allAreas.filter(a=>a.minX>=-574&&a.maxX<=-532&&a.minZ>=832&&a.maxZ<=868);
  assert.equal(island.filter(a=>a.kind===8).length,6);
  assert.equal(island.filter(a=>a.kind===4).length,2);
});

test('Nearest driving lanes remain clear of both stretches of the tapered central hedge',()=>{
  let min=Infinity,checked=0;
  for(const index of [15,16,17,20,21,22]){
    const r=avenue[index];
    for(let d=0;d<trace(r).length;d+=.47){
      const f=avenueProfile(r,d),u=mix(f.inner,f.outer,.5/r.lanes);
      const x=f.x+u*f.rx,z=f.z+u*f.rz;
      for(const row of reservation)for(let k=1;k<row.length;k++){
        const [a,b,c]=row[k-1],[A,B,C]=row[k];
        const tx=A-a,tz=B-b,t=Math.max(0,Math.min(1,((x-a)*tx+(z-b)*tz)/(tx*tx+tz*tz)));
        min=Math.min(min,Math.hypot(x-a-tx*t,z-b-tz*t)-mix(c,C,t)*.5);
      }
      checked++;
    }
  }
  assert.ok(checked>2700&&min>1.38,'Minimum lane-to-kerb distance '+min);
});

function mesh(r,lod=0){
  const b=new Batch(),{pts}=trace(r),xs=pts.map(p=>p.x),zs=pts.map(p=>p.z);
  for(let i=Math.floor((Math.min(...xs)-16)/96);i<=Math.floor((Math.max(...xs)+16)/96);i++)for(let j=Math.floor((Math.min(...zs)-16)/96);j<=Math.floor((Math.max(...zs)+16)/96);j++){
    const tile={x:i*96,z:j*96,lod,w,paving:w.paving,cell:w.paving.cell(i,j),main:b,top:(x,z)=>w.height(x,z)+.049};
    r.laneMarkings(tile,r);
  }
  return b;
}

test('Surface paint stays off the tunnel ramps, and intersecting roads leave the box junction open',()=>{
  assert.equal(avenue.length,28);
  assert.ok(avenue.every(r=>typeof r.laneMarkings==='function'));
  assert.ok(!w.roads.some(r=>r.name===name&&r.p[1]<300&&r.laneMarkings));
  for(let lod=0;lod<3;lod++){
    let count=0;
    for(const r of avenue){
      const b=mesh(r,lod);
      valid(b,r.p[0]+' at level '+lod);
      for(let i=0;i<b.p.length;i+=3)assert.ok(!w.infra.openCut(b.p[i],b.p[i+2]),'Open cut near '+r.p[0]);
      count+=b.index.length/3;
      if(r.flags&4)assert.equal(b.index.length,0);
    }
    assert.ok(count>4500&&count<14500);
    assert.ok(mesh(avenue[26],lod).index.length>1100,'Yellow hatch');
  }
  const crossing=w.roads.find(r=>r.name==='Avenida da Liberdade'&&r.p[0]===428.3&&r.p[2]===434.4);
  assert.equal(mesh(crossing).index.length,0);
  const a=2.713,cs=Math.cos(a),sn=Math.sin(a);
  for(const r of w.roads){
    if(!r.laneMarkings||avenue.includes(r))continue;
    const b=mesh(r);
    for(let i=0;i<b.p.length;i+=3){
      const dx=b.p[i]-431.35,dz=b.p[i+2]-454.7;
      assert.ok(Math.abs(dx*cs+dz*sn)>5.39||Math.abs(dx*sn-dz*cs)>14.272,r.name);
    }
  }
});

