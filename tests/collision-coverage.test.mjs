import test from 'node:test';
import assert from 'node:assert/strict';
import {world as w} from './world.mjs';
import {setupLandmarks} from '../src/landmarks/landmarks.js';
import {addresses} from '../src/scenery/addresses.js';
import {cycleStands} from '../src/scenery/stands.js';
import {streetParking} from '../src/scenery/streetparking.js';
import {storefronts} from '../src/scenery/retail.js';
import {PavedTile} from '../src/scenery/streets.js';
import {markStreets,streetSignals} from '../src/scenery/roadpaint.js';
import {City} from '../src/city/city.js';
import {Batch} from '../src/render/geometry.js';
import {TecMaia} from '../src/world/tecmaia.js';
import {grounds,surroundings} from '../src/scenery/tecmaia.js';
import {campusBuilding} from '../src/landmarks/tecmaia.js';
import {angle,blocks,origin} from '../src/world/sites/tecmaia.js';
import {frame} from '../src/core/math.js';
import {Driver} from '../src/game/drive.js';
import {Spatial} from '../src/world/spatial.js';
import {UPPER} from '../src/world/sites/bragaParque.js';
import {GARAGE} from '../src/world/sites/minhocenter.js';
import {PROP_KINDS,pointTree,treeAllowed,hasPropGround} from '../src/world/objects.js';
import {climbPlan,CLIMB_MAX_CM} from '../src/game/parkour.js';
import {fixtures,point,levels} from '../src/world/sites/nova.js';

test('a shared body cannot disappear on matching queries in different indexes',()=>{
  const a=new Spatial(),b=new Spatial(),c={minX:-1,maxX:1,minZ:-1,maxZ:1};
  for(const index of [a,b])index.add(c,-1,-1,1,1);
  for(const index of [a,b,a,b])assert.deepEqual(index.query(0,0,1),[c]);
});

test('a shelf can be climbed against a wall only if the landing fits',()=>{
  const world=Object.assign(Object.create(w),{colliders:new Spatial(),tops:new Spatial(),objects:new Spatial()});
  for(const [x,depth] of [[2065,.75],[2069,.36],[2073,1.2]]){
    const shelf=world.solid(x,300,3,depth,0,1.5);
    world.solid(x,300+depth/2+.1,3,.2,0,6);
    const plan=climbPlan(world,x,300-depth/2-.55,Math.PI);
    if(depth<.62)assert.equal(plan,null);
    else{
      assert.equal(plan?.kind,'mantle');
      assert.equal(plan.end.c,shelf);
    }
  }
});

test('each street prop blocks walking and only reachable heights permit a jump, vault or mantle',()=>{
  for(const kind of Object.keys(PROP_KINDS)){
    const world=Object.assign(Object.create(w),{colliders:new Spatial(),tops:new Spatial(),objects:new Spatial(),propsByKey:new Map()});
    const x=2065,z=300,y=world.floor(x,z);
    const c=world.addPropObject(kind,x,y,z);
    for(const fps of [15,30,60,144])for(const jump of [false,true]){
      const a=Math.PI,start=c.minZ-.55;
      const d=Object.assign(Object.create(Driver.prototype),{
        w:world,car:{root:{visible:false}},walker:{place(){},pose(){},vault(){},mantle(){}},external:[],events:{},
        p:{x,z:start,y:world.floor(x,start),a,level:null},vx:0,vz:0,jump:0,vy:0,step:0,walked:0,pitch:.1,yaw:a,
      });
      let crossed=false;
      for(let i=0;i<fps*2;i++){
        d.foot(1/fps,{forward:1,jump:jump&&i===0},a);
        if(d.top===c||d.p.z>c.maxZ+.31&&!d.jump&&!d.climb){crossed=true;break}
      }
      const label=kind+' at '+fps+' fps, jump='+jump;
      assert.equal(crossed,jump&&Math.round(c.height*100)<=CLIMB_MAX_CM,label);
      if(!crossed)assert.ok(d.p.z<c.minZ,label);
    }
  }
});

const unique=index=>new Set([...index.cells.values()].flat());
function audit(world,t){
  const tops=unique(world.tops);
  let count=0,low=0;
  for(const [index,level] of [[world.colliders,null],[world.objects,null],[world.parque,UPPER],
    [world.parque?.parking,GARAGE],[world.minho,GARAGE],[world.nova?.[-3],-3],[world.nova?.[-4],-4]]){
    if(!index)continue;
    for(const c of unique(index)){
      if(c.active===false)continue;
      count++;
      const [x,z]=c.rings[0],label=(c.kind||'solid')+' at '+x+','+z;
      assert.ok(Number.isFinite(c.height)&&c.height>0,label);
      assert.ok(c.rings.every(r=>r.length>=6&&r.length%2===0&&r.every(Number.isFinite)),label);
      assert.ok(index.query(x,z,.01).includes(c),label);
      assert.ok(world.blocked(x,z,.31,0,true,level),label);
      const short=Math.round(c.height*100)<=CLIMB_MAX_CM;
      if(short)low++;
      if(index===world.colliders||index===world.objects)assert.equal(tops.has(c),short,label);
    }
  }
  t.diagnostic(count+' active collision bodies, '+low+' at or below the climb limit');
}

test('map and landmark bodies are indexed at their final heights',t=>{
  const sites=setupLandmarks(w);
  storefronts(w);streetParking(w);cycleStands(w);addresses(w);
  // Build every signal tile through the actual road painter and mesh path.
  const signals=streetSignals(w),tiles=new Map();
  for(const {x,z} of signals){
    const tx=Math.floor(x/96),tz=Math.floor(z/96);
    tiles.set(tx+','+tz,[tx,tz]);
  }
  let poles=0;
  for(const [tx,tz] of tiles.values()){
    const position={count:4,array:new Float32Array(12)};
    const tile=new PavedTile(w,tx,tz,{geometry:{attributes:{position}}},0);
    markStreets(tile);
    const mesh=tile.main.mesh();
    for(let i=0;i<2;i++)City.prototype.registerProps.call({world:w},mesh);
    for(const p of mesh.userData.props||[])if(p.kind==='trafficSignal'){
      poles++;
      const matches=w.objects.query(p.x,p.z,.01).filter(c=>c.key===p.key);
      assert.equal(matches.length,1);
      assert.equal(matches[0].height,6.5);
    }
    mesh.geometry.dispose();mesh.material.dispose();
  }
  assert.equal(poles,signals.length);
  t.diagnostic(poles+' traffic signal poles');
  const campus=new TecMaia();
  let props=0;
  function collect(world,draw){
    const b=new Batch();
    draw(b);
    for(const p of b.props||[]){
      const c=world.addPropObject(p.kind,p.x,p.y,p.z,{a:p.a,scale:p.scale});
      assert.ok(c&&c.key===p.key,p.kind);
      props++;
    }
  }
  for(const site of sites)collect(w,b=>site.fn(b,w));
  const posts=new Set();
  for(const c of unique(w.objects)){
    if(!['avenueLamp','lanternPost','streetLight'].includes(c.kind))continue;
    posts.add(c.kind);
    const walker={x:c.x,z:c.z,level:null};
    assert.ok(w.pushOut(walker,.307));
    assert.ok(Math.hypot(walker.x-c.x,walker.z-c.z)>.307,c.key);
  }
  assert.equal(posts.size,3);
  assert.ok(w.objects.query(466.2,552.9,.1).some(c=>c.kind==='avenueLamp'));
  for(const draw of [surroundings,grounds,...blocks.map(block=>b=>campusBuilding(b,block))]){
    collect(campus,b=>b.in(origin,0,0,angle,()=>draw(b)));
  }
  t.diagnostic(sites.length+' Braga sites and '+blocks.length+' campus blocks, '+props+' batch prop records');
  audit(w,t);audit(campus,t);
  checkRaisedGarden();
  checkFixtures();
  assert.equal(treeAllowed(w,360,1060,1),false);
  let checked=0;
  for(const p of unique(w.points)){
    if(p.display===false||p.kind>1)continue;
    const {x,z}=p.display||p,tree=pointTree(p);
    if(!tree||!treeAllowed(w,x,z,tree.scale)||!hasPropGround(w,x,z))continue;
    const c=w.objects.query(x,z,.01).find(o=>o.kind==='tree'&&o.x===x&&o.z===z);
    assert.ok(c,'missing tree at '+x+','+z);
    assert.ok(c.height>2.5);
    assert.equal(c.scale,tree.scale);
    checked++;
  }
  assert.ok(checked>10000);
});

test('Nova tables and cinema seating provide support on their own floor',()=>{
  for(const l of [1,2])for(const f of fixtures[l]){
    if(!['table','seats'].includes(f.kind))continue;
    const {x,z}=point(f.u,f.v,l);
    const top=w.walkTop(x,z,levels[l]);
    assert.ok(top);
    assert.equal(top.c.height,f.kind==='table'?.86:1.3);
  }
});

function walkerAt(x,z,a){
  return Object.assign(Object.create(Driver.prototype),{
    w,car:{root:{visible:false}},walker:{place(){},pose(){},vault(){},mantle(){}},external:[],events:{},
    p:{x,z,y:w.floor(x,z,null),a,level:null},vx:0,vz:0,jump:0,vy:0,step:0,walked:0,pitch:.1,yaw:a
  });
}

function checkRaisedGarden(){
  const a=Math.atan2(-2,17.2),at=frame(1950.8,825.9,a);
  for(let k=0;k<5;k++)for(const fps of [15,60,144]){
    const d=walkerAt(...at(1.4+(k+.5)*1.66,3.8),a);
    // From pavement to the strip between rails, into the garden, and back.
    for(const [i,dir] of [a,a,a+Math.PI,a+Math.PI].entries()){
      const start=d.p.y;
      d.foot(1/fps,{jump:true},dir);
      assert.equal(d.climb?.kind,'vault');
      assert.equal(d.climb.start,start);
      assert.ok(d.climb.height<=2.5);
      for(let j=0;j<fps*2;j++)d.foot(1/fps,{},dir);
      assert.equal(d.climb,null);
      assert.equal(d.jump,0);
      if(i<3){
        assert.ok(d.top?.raisedDeck);
        assert.equal(d.p.y,8.67);
      }else assert.equal(d.p.y,w.floor(d.p.x,d.p.z,null));
    }
  }
}

function checkFixtures(){
  for(const [x,z] of [[2020.878,940.903],[2021.17,942.882],[2021.461,944.86]]){
    const a=1.4246,d=walkerAt(x-Math.sin(a),z+Math.cos(a),a);
    d.foot(1/60,{jump:true},a);
    assert.equal(d.climb?.kind,'mantle');
    for(let i=0;i<90;i++)d.foot(1/60,{},a);
    assert.equal(d.top?.height,2.25);
    assert.ok(d.p.y+1.8<=w.infra.ceiling(x,z,null,w.floor(x,z,null)));
  }
  const a=-Math.PI*5/8,d=walkerAt(2112.76,-1948.742,a);
  for(let i=0;i<90&&!d.top;i++)d.foot(1/60,{forward:1,jump:i===0},a);
  assert.equal(d.top?.kind,'planter');
  assert.equal(d.p.y,d.top.standY);
}
