import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {TecMaia} from '../src/world/tecmaia.js';
import {angle,blocks,campusPlaces,courts,lanes,origin,parking,stride,xy,inbound} from '../src/world/sites/tecmaia.js';
import {criticalFrame,lightwell,receptionLevel,stairCore,stairFoot,treads,yardBridge} from '../src/world/sites/critical.js';
import {nearShuttle,outbound,minhoStop} from '../src/world/sites/shuttle.js';
import {Driver} from '../src/game/drive.js';
import {campusBuilding} from '../src/landmarks/tecmaia.js';
import {Batch} from '../src/render/geometry.js';
import {S} from '../src/render/surfaces.js';
import {grounds,surroundings} from '../src/scenery/tecmaia.js';
import {Router} from '../src/world/navigation.js';
import {distance,dSegment2,frame,heading} from '../src/core/math.js';
import {findParking,fits} from '../src/vehicles/placement.js';
import {MODELS} from '../src/vehicles/models.js';
import {Gazetteer} from '../src/ui/gazetteer.js';
import {Language} from '../src/ui/language.js';

const w=new TecMaia();
function point(u,v){
  const [x,z]=xy(u,v);
  return {x,z};
}
const critical=(x,z)=>point(...criticalFrame(x,z));
test('campus destinations have clear approaches, connected routes and local parking',()=>{
  const router=new Router(w);
  for(const p of campusPlaces){
    assert.ok(!w.blocked(p.x,p.z,.55),p.name);
    for(const spec of MODELS){
      const bay=findParking(w,p,spec,[],false,true);
      assert.ok(w.contains(bay.x,bay.z)&&fits(w,spec,bay.x,bay.z,bay.a),p.name+' / '+spec.name);
    }
    for(const dest of campusPlaces){
      if(p===dest)continue;
      const path=router.route(p,dest,false);
      assert.ok(distance(path.at(-1),dest)<.1);
      for(let i=1;i<path.length;i++){
        assert.ok(router.lineClear(path[i-1],path[i],.31,Infinity),p.name+' → '+dest.name);
      }
    }
  }
});

test('arrival cars leave the steps clear and park on the accessible side of the courtyard',()=>{
  const router=new Router(w),spec=MODELS[0],parks=new Map();
  for(const p of campusPlaces)parks.set(p.id,findParking(w,p,spec,[],false,true));
  for(const id of ['critical','patio','adidas','tecmaia']){
    const bay=parks.get(id);
    assert.ok(w.streetParking.query(bay.x,bay.z,.01).length,id+' should use a marked bay');
    const occupied={...bay,spec,root:{visible:true},y:w.floor(bay.x,bay.z)};
    const alternate=findParking(w,campusPlaces.find(p=>p.id===id),spec,[occupied],false,true);
    assert.ok(distance(bay,alternate)>2.5);
  }
  assert.ok(distance(parks.get('patio'),point(103,20))<10);
  assert.ok(distance(parks.get('critical'),critical(14.4,31))>6);
  for(const [from,a] of parks)for(const [to,b] of parks){
    if(from===to)continue;
    const path=router.route(a,b,true);
    assert.ok(path.length>1&&distance(path.at(-1),b)<.1);
    for(let i=1;i<path.length;i++){
      assert.ok(router.lineClear(path[i-1],path[i],1.03,Infinity),from+' → '+to);
    }
  }
});

test('the fence follows the two cut-ins and constrains ground and aerial movement',()=>{
  for(const [u,v] of [[-60,114],[230,35],[0,-140],[34,170],[291,98],[-185,0]]){
    const [x,z]=xy(u,v);
    assert.ok(w.blocked(x,z,.3));
    for(const pad of [1,2,2.5,4,7]){
      const p=w.keepInBounds({x,z},pad);
      assert.ok(w.contains(p.x,p.z),`${u}, ${v}, clearance ${pad}`);
      assert.ok(distance(p,w.keepInBounds({...p},pad))<.001);
    }
  }
  for(const block of w.allBuildings)assert.ok(w.blocked(block.x,block.z),block.id);
  for(const node of w.nodesList)assert.ok(w.contains(node.x,node.z)&&node.footLink);
});

test('both shuttles board on foot and the map directory only offers campus streets',()=>{
  assert.ok(nearShuttle({p:minhoStop},outbound));
  assert.ok(nearShuttle({p:inbound.door},inbound));
  assert.ok(!nearShuttle({p:inbound.door,driving:true},inbound));
  const lang=new Language({language:'pt'},campusPlaces,[]);
  const directory=new Gazetteer(w,campusPlaces,lang);
  assert.equal(directory.search('critical',w.entry)[0].id,'critical');
  assert.equal(directory.search('mon bistrot',w.entry)[0].id,'patio');
  assert.equal(directory.search('adidas',w.entry)[0].id,'adidas');
  assert.equal(directory.search('shuttle',w.entry)[0].id,'tecmaia');
  assert.equal(directory.streetList.length,4);
  for(const p of [...campusPlaces,...directory.streetList]){
    assert.equal(p.region,'tecmaia');
    assert.ok(w.contains(p.x,p.z));
    assert.notEqual(lang.text(p.info),p.info);
  }
});

test('street grades descend towards Matchpoint and keep the shuttle and pitches level',()=>{
  const y=(u,v)=>w.height(...xy(u,v));
  const drop=y(28,137)-y(-55,-60);
  assert.ok(drop>10&&drop<12);
  assert.ok(y(129,35)-y(11,0)>5);
  for(let z=12;z<132;z+=4)assert.ok(y(11,z)<y(11,z+4));
  for(const [x,z,width,depth] of [...courts,[28,137,8,2.4]]){
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      assert.ok(Math.abs(y(x+i*width/2,z+j*depth/2)-y(x,z))<.001);
    }
  }
  for(const [name,width,path,kind] of lanes){
    if(kind===8)continue;
    for(let i=2;i<path.length;i+=2){
      const x=path[i-2],z=path[i-1],du=path[i]-x,dv=path[i+1]-z;
      const at=frame(x,z,Math.atan2(dv,du));
      for(let j=0;j<Math.hypot(du,dv);j++)for(const offset of [-width/2,0,width/2]){
        assert.ok(Math.abs(y(...at(j+1,offset))-y(...at(j,offset)))<.115,name);
      }
    }
  }
  for(const [x,z,count,a] of parking){
    const at=frame(x,z,a);
    for(let i=0;i<count;i++){
      const u=i*stride;
      assert.ok(!w.blocked(...xy(...at(u,0)),2.4),'occupied bay at '+at(u,0));
      const rise=y(...at(u,2))-y(...at(u,-2)),cross=y(...at(u+2,0))-y(...at(u-2,0));
      assert.ok(Math.hypot(rise,cross)/4<.1,'steep parking at '+at(u,0));
    }
  }
});

test('rendered roads, parking, footpaths and pitches follow the collision terrain',()=>{
  const b=new Batch();
  b.in(origin,0,0,angle,()=>{surroundings(b);grounds(b)});
  const surfaces=new Set([S.asphalt,S.interlock,S.sidewalk,S.calçada,S.slabs,S.grass]),seen=new Set();
  for(let i=0;i<b.index.length;i+=3){
    const kind=b.tex[b.index[i]];
    if(!surfaces.has(kind))continue;
    seen.add(kind);
    let x=0,y=0,z=0;
    for(let j=i;j<i+3;j++){
      const v=b.index[j]*3;
      x+=b.p[v]/3;y+=b.p[v+1]/3;z+=b.p[v+2]/3;
    }
    // Test the middle too. Corners alone miss a quad on the wrong diagonal.
    const offset=y-w.height(x,z);
    assert.ok(offset>.009&&offset<.09,'buried or floating surface at '+[x,z]);
  }
  assert.deepEqual(seen,surfaces);
});

function walk(path,fps){
  const p=path[0];
  const d=Object.assign(Object.create(Driver.prototype),{
    w,car:{root:{visible:false}},walker:{place(){},pose(){}},external:[],events:{},
    p:{...p,a:0,y:w.floor(p.x,p.z),level:null},vx:0,vz:0,jump:0,vy:0,step:0,walked:0
  });
  for(const q of path.slice(1)){
    const limit=Math.ceil((distance(d.p,q)/2.73+1.4)*fps);
    for(let i=0;i<limit&&distance(d.p,q)>.125;i++){
      const prev=d.p.y;
      d.foot(1/fps,{forward:1},heading(q.x-d.p.x,q.z-d.p.z));
      assert.ok(Math.abs(d.p.y-prev)<.19,'abrupt change of floor height');
    }
    assert.ok(distance(d.p,q)<.125,'blocked at '+[d.p.x,d.p.z]+' at '+fps+' fps');
  }
  return d.p;
}

test('Critical reception has a continuous turning stair and a closed office threshold',()=>{
  const path=[[14.4,27],[14.4,21.5],[10.64,21.5],[10.64,20.72]].map(p=>critical(...p));
  for(const fps of [15,30,60,144]){
    const top=walk(path,fps);
    const base=walk([...path].reverse(),fps);
    assert.ok(Math.abs(top.y-base.y-receptionLevel)<.03);
  }
  const door=critical(10.64,20);
  assert.ok(w.blocked(door.x,door.z));
  assert.equal(w.byId.get('reception').place.id,'critical');
  for(const area of [stairCore,lightwell]){
    const p=critical(area.x,area.z);
    assert.ok(w.blocked(p.x,p.z,.39),'flight must not land in an enclosed space');
    const pin=w.openAt(p.x,p.z,.5);
    assert.ok(!w.blocked(pin.x,pin.z,.5)&&distance(pin,p)>area.width/2);
  }
});

test('the walking route runs beneath the actual upper wing to the Mon Bistrot yard',()=>{
  const start=campusPlaces.find(p=>p.id==='critical'),end=campusPlaces.find(p=>p.id==='patio');
  const router=new Router(w),path=router.route(start,end,false);
  const {x,z}=critical(32.23,yardBridge.z);
  const pavement=critical(29,26.8);
  for(const trip of [path,router.route(end,start,false)]){
    assert.ok(trip.some((p,i)=>i&&dSegment2(pavement.x,pavement.z,p.x,p.z,trip[i-1].x,trip[i-1].z)<.1),
      'use the pavement along Rua do Saber');
  }
  for(const source of campusPlaces){
    if(source===end)continue;
    const route=router.route(source,end,false);
    assert.ok(route.some((p,i)=>i&&dSegment2(x,z,p.x,p.z,route[i-1].x,route[i-1].z)<.1),source.name);
  }
  for(const fps of [15,30,60,144]){
    walk(path,fps);
    walk([...path].reverse(),fps);
  }
  const b=new Batch();
  b.in(origin,0,0,angle,()=>campusBuilding(b,blocks.find(b=>b.id==='critical')));
  const mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}));
  const floor=w.floor(x,z),cameraLimit=w.infra.ceiling(x,z,null,floor);
  const underside=new Raycaster(new Vector3(x,floor,z),new Vector3(0,1,0)).intersectObject(mesh)[0];
  assert.ok(underside.distance>2.65&&underside.distance<4.2);
  assert.ok(cameraLimit>floor+2.4&&cameraLimit<underside.point.y);
  const base=w.height(...xy(...stairFoot))+.055;
  for(const [l,r,back,front,y] of treads){
    const p=critical((l+r)/2,(back+front)/2);
    const tread=new Raycaster(new Vector3(p.x,base+y+.17,p.z),new Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert.ok(Math.abs(tread.point.y-w.floor(p.x,p.z))<.015);
  }
  mesh.geometry.dispose();mesh.material.dispose();
});
