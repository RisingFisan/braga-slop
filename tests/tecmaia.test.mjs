import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {TecMaia} from '../src/world/tecmaia.js';
import {angle,blocks,campusPlaces,courts,lanes,origin,parking,stride,xy,inbound} from '../src/world/sites/tecmaia.js';
import {sportsFences,floodlights,ringSigns,streetSigns,pathLights,courtBeds,bust,zebras,shuttleBay,
  noEntry,northShelter,perimeter,furniture,parkingSigns,infineonFrame,evolutisCrossing,
  pergolaPosts,recyclingBank,conferenceDoor,conferenceCrossing,hydrants,infineonArrow} from '../src/world/sites/tecmaia.js';
import {conferenceSteps,stepTop} from '../src/world/sites/tecmaiaTerrain.js';
import {criticalFrame,receptionLevel,stairCore,stairFoot,treads,yardBridge} from '../src/world/sites/critical.js';
import {nearShuttle,outbound,minhoStop} from '../src/world/sites/shuttle.js';
import {Driver,moveCar} from '../src/game/drive.js';
import {campusBuilding} from '../src/landmarks/tecmaia.js';
import {Batch} from '../src/render/geometry.js';
import {S} from '../src/render/surfaces.js';
import {grounds,surroundings} from '../src/scenery/tecmaia.js';
import {Router} from '../src/world/navigation.js';
import {distance,dSegment2,frame,heading,rng} from '../src/core/math.js';
import {findParking,fits} from '../src/vehicles/placement.js';
import {Traffic} from '../src/vehicles/traffic.js';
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
    for(const bay of w.campusBays)assert.ok(distance(bay,p)>3,p.name+' lands in a parked car');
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
  for(let i=0;i<perimeter.length;i+=2){
    const [x,z]=perimeter.slice(i,i+2),j=(i+2)%perimeter.length;
    const dx=perimeter[j]-x,dz=perimeter[j+1]-z;
    const at=frame(x+dx/2,z+dz/2,Math.atan2(dz,dx));
    assert.ok(w.contains(...xy(...at(0,.5))));
    assert.ok(!w.contains(...xy(...at(0,-.5))));
    assert.ok(w.blocked(...xy(...at(0,.12)),.18),'missing fence on edge '+i/2);
  }
  for(const [u,v] of [[-60,114],[230,35],[0,-140],[34,170],[291,98],[-185,0]]){
    const [x,z]=xy(u,v);
    assert.ok(w.blocked(x,z,.3));
    for(const pad of [1,2,2.5,4,7]){
      const p=w.keepInBounds({x,z},pad);
      assert.ok(w.contains(p.x,p.z),`${u}, ${v}, clearance ${pad}`);
      assert.ok(distance(p,w.keepInBounds({...p},pad))<.001);
    }
  }
  for(const block of w.allBuildings){
    if(['critical','reception','genesis','link','labReturn','expeditors','patioLink'].includes(block.id))continue; // detailed office collision tests
    assert.ok(w.blocked(block.x,block.z),block.id);
  }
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
  for(const [x,z,width,depth] of [...courts,[...shuttleBay,8,2.4]]){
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

test('all TecMaia walks, both kerbs and every painted crossing are traversable in both directions',()=>{
  const bothWays=path=>{
    walk(path,30);
    walk(path.reverse(),30);
  };
  for(const [id,[,width,path,kind]] of lanes.entries()){
    const points=[];
    for(let i=0;i<path.length;i+=2)points.push(point(path[i],path[i+1]));
    try{
      bothWays(points);
      if(kind===8)continue;
      for(let i=2;i<path.length;i+=2){
        const x=path[i-2],z=path[i-1],dx=path[i]-x,dz=path[i+1]-z;
        const at=frame(x,z,Math.atan2(dz,dx));
        for(const s of [-1,1]){
          const offset=(width/2+.617)*s;
          bothWays([0,Math.hypot(dx,dz)].map(u=>point(...at(u,offset))));
        }
      }
    }catch(error){throw new Error('lane '+id+': '+error.message,{cause:error})}
  }
  for(const [x,z,a] of zebras){
    const at=frame(x,z,a);
    bothWays([-4,4].map(u=>point(...at(u,0))));
  }
  bothWays([point(22,132),point(22,140.5),point(29,140.5)]);
});

test('cars and vans can drive every allowed TecMaia lane with all bays occupied',()=>{
  const spec=MODELS[3],parked=[];
  assert.equal(w.campusBays.length,parking.reduce((n,row)=>n+row[2],0));
  for(const p of w.campusBays){
    assert.ok(fits(w,spec,p.x,p.z,p.a,parked),'overlapping parking at '+[p.x,p.z]);
    parked.push({...p,spec,root:{visible:true},y:w.floor(p.x,p.z)});
  }
  for(const road of w.roads){
    if(road.kind===8)continue;
    const {p,width}=road;
    for(let i=2;i<p.length;i+=2){
      const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],len=Math.hypot(dx,dz);
      for(const sign of [-1,1]){
        const reverse=sign<0&&!(road.flags&1),offset=sign*width/4;
        const at=frame(p[i-2],p[i-1],Math.atan2(dz,dx));
        const [x,z]=at(reverse?len:0,offset),[u,v]=at(reverse?0:len,offset);
        const a=heading(u-x,v-z),label='road '+road.index+' edge '+i/2+' side '+sign;
        for(const model of [MODELS[0],spec]){
          const car={x,z,a,spec:model,y:w.floor(x,z),level:null,speed:3,slide:0,steer:0,mileage:0};
          const nearby=parked.filter(q=>dSegment2(q.x,q.z,x,z,u,v)<36);
          for(let j=0;j<len*21&&distance(car,{x:u,z:v})>.16;j++){
            const prev=car.y;
            assert.ok(fits(w,model,car.x,car.z,a,nearby),label);
            moveCar(w,car,{forward:car.speed<5?1:0,back:0,turn:0,brake:0},[],1/30);
            assert.ok(Math.abs(car.y-prev)<.1,label);
          }
          assert.ok(distance(car,{x:u,z:v})<=.16,label);
        }
      }
    }
  }
});

test('the roundabout and both divided approaches route in the signed direction even on short trips',()=>{
  const router=new Router(w),ring=w.roads[2];
  assert.ok(ring.roundabout&&ring.flags&1);
  for(let i=2;i<ring.p.length;i+=2){
    const p=ring.p;
    assert.ok((p[i-2]-origin)*p[i+1]-(p[i]-origin)*p[i-1]<0);
  }
  const check=()=>{
    for(const [start,end,via] of [
      [[11,36],[-11,30],[[11,0],[0,-11],[-11,0]]],
      [[11,36],[11,55],[[11,0],[-11,55],[11,94]]],
      [[32,0],[-11,19],[[0,-11],[-11,0]]],
      [[-9.5,-32],[32,0],[[-11,0],[0,11],[11,0]]],
      [[-.5,-75],[-9.5,-75],[[-5,-106]]],
      [[7,-60],[42,-60],[[-.5,-60],[61,-38],[160,-44],[61,-60]]]
    ]){
      const path=router.route(point(...start),point(...end),true);
      let next=0;
      for(const p of path)if(next<via.length&&distance(p,point(...via[next]))<.01)next++;
      assert.equal(next,via.length,'wrong way from '+start+' to '+end);
      for(let i=1;i<path.length;i++)assert.ok(dSegment2(origin,0,path[i-1].x,path[i-1].z,path[i].x,path[i].z)>9**2);
    }
  };
  check();router.withBatch(check);
});

test('both parking courts route through their single street entrance in either direction',()=>{
  const router=new Router(w);
  for(const i of [8,9,10])assert.equal(w.roads[i].limit,30);
  const check=()=>{
    for(const [a,b,via] of [
      [[16,-19],[42,-38],[[52,-19],[52,.75]]],
      [[126,-19],[42,-38],[[52,-19],[52,.75]]],
      [infineonFrame(36,-13),[175,52.5],[[156,108]]]
    ])for(const reverse of [false,true]){
      const path=router.route(point(...(reverse?b:a)),point(...(reverse?a:b)),true);
      let next=0;
      const junctions=reverse?[...via].reverse():via;
      for(const p of path)if(next<junctions.length&&distance(p,point(...junctions[next]))<.01)next++;
      assert.equal(next,junctions.length,'parking shortcut from '+a+' to '+b);
    }
  };
  check();router.withBatch(check);
  for(const [id,u,v] of [[26,-37,22.4],[32,8,18.9]]){
    assert.deepEqual(lanes[id][2].slice(-2),infineonFrame(u,v));
    assert.ok(!w.blocked(...xy(...infineonFrame(u,v)),.42));
    assert.ok(w.blocked(...xy(...infineonFrame(u,v-.96)),.3));
  }
});

test('moving traffic yields to the ring, circulates anticlockwise and can take every exit',()=>{
  const exits=new Set(),p=point(0,0),spec=MODELS[0];
  const t={w,driver:{driving:true,car:{y:-100}},cars:[],people:[]};
  for(const id of [0,6,27]){
    const node=w.nodesList.find(n=>n.giveWay&&n.edges.some(e=>e.road.index===id));
    const segment=node.edges.find(e=>e.road.index===id);
    const a=segment.dir+(id===6?Math.PI:0);
    for(let i=1;i<=12;i++){
      const v={x:node.x-8*Math.sin(a),z:node.z+8*Math.cos(a),a,speed:3,spec,root:{visible:true},
        cruise:1,stuck:0,level:null,y:w.floor(node.x,node.z),segment,to:node,target:node,r:rng(i*7267)};
      const ring=node.edges.find(e=>e.road.roundabout&&e.b===node);
      t.cars=[v,{...ring.a,a:ring.dir,segment:ring,spec,root:{visible:true},y:v.y}];
      const step=()=>Traffic.prototype.drive.call(t,v,p,1/60,false);
      for(let j=0;j<180;j++)step();
      assert.ok(v.speed<.1&&distance(v,node)>5,'yield at '+id);
      t.cars=[v];
      let entered=false;
      for(let j=0;j<60*48;j++){
        step();
        if(v.segment.road.roundabout){
          entered=true;
          assert.equal(v.to,v.segment.b);
          assert.ok(distance(v,p)>8);
        }else if(entered){exits.add(v.segment.road.index);break}
      }
      assert.ok(entered,'failed entry from '+id);
    }
  }
  assert.deepEqual(exits,new Set([1,4,6]));
});

test('all three roofs south of Conhecimento have solid footprints and clear the parking and bend',()=>{
  const b=new Batch();
  for(const id of ['plantShed','redShed','yardShed']){
    const block=blocks.find(b=>b.id===id);
    b.in(origin,0,0,angle,()=>campusBuilding(b,block));
  }
  const mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}));
  for(const [u,v] of [[124,131],[155,141],[180,128],[197,136]]){
    const [x,z]=xy(u,v),floor=w.floor(x,z);
    assert.ok(w.blocked(x,z,.1));
    const hit=new Raycaster(new Vector3(x,floor+12,z),new Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert.ok(hit&&hit.point.y>floor+2&&hit.point.y<floor+5);
  }
  for(const [u,v] of [[112,115],[126,115],[149,115],[156,108],infineonFrame(-28,44)])
    assert.ok(!w.blocked(...xy(u,v),1.2));
  mesh.geometry.dispose();mesh.material.dispose();
});

test('planting stays outside every wing and leaves the office and laboratory doors clear',()=>{
  for(const block of blocks){
    const {x,z,a,width,depth,id}=block;
    const local=frame(0,0,-a);
    for(const [kind,u,v] of furniture){
      if(kind!=='tree'&&kind!=='pine')continue;
      const [dx,dz]=local(u-x,v-z);
      assert.ok(Math.abs(dx)>width/2+.4||Math.abs(dz)>depth/2+.4,'trunk inside '+id);
    }
    if(block.hall||id.endsWith('Shed')||['link','labReturn','rearWing','porter','infineonEast','infineonWest'].includes(id))continue;
    const at=frame(x,z,a);
    for(const side of ['genesis','labs'].includes(id)?[-1,1]:[1]){
      for(let d=.65;d<4.5;d+=.25){
        assert.ok(!w.blocked(...xy(...at(id==='infineon'?8:0,side*(depth/2+d))),.42),'blocked entrance at '+id);
      }
    }
  }
});

test('sports gates, courtyard details and Business Center treads match their physical footprints',()=>{
  for(const [x,z,u,v] of sportsFences)assert.ok(w.blocked(...xy((x+u)/2,(z+v)/2),.12));
  for(const [x,z] of [...floodlights,...ringSigns,...streetSigns,...parkingSigns,...pathLights,...courtBeds,bust,noEntry])
    assert.ok(w.blocked(...xy(x,z),.12));
  for(const [x,z] of [evolutisCrossing,conferenceCrossing,infineonArrow,...hydrants,...pergolaPosts,...recyclingBank])
    assert.ok(w.blocked(...xy(x,z),.12));
  walk([point(-136,-64),point(-136,-68.5)],30);
  assert.ok(w.blocked(...xy(northShelter.x-.39,northShelter.z),.12));
  walk([point(-13,-22),point(northShelter.x+.53,northShelter.z)],30);
  for(const [x,z,width] of courts.slice(1)){
    for(const side of [-1,1])for(const d of [-5,5]){
      walk([point(x+side*(width/2+1),z+d),point(x,z+d)],30);
    }
    assert.ok(w.blocked(...xy(x,z),.2));
  }
  walk([point(-127,-12),point(-127,-25)],30);
  walk([point(-32,39),point(-32,35.8),point(-64,35.8)],30);
  assert.ok(w.blocked(...xy(-48,34.6),.25));
  const route=[point(-22,29),point(-26.52,29),point(-28.13,29)];
  walk(route,30);walk(route.reverse(),30);
  const b=new Batch();
  b.in(origin,0,0,angle,()=>campusBuilding(b,blocks.find(b=>b.id==='conference')));
  const mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}));
  const gallery=point(-48,35.8),floor=w.floor(gallery.x,gallery.z);
  const ceiling=w.infra.ceiling(gallery.x,gallery.z,null,floor);
  const soffit=new Raycaster(new Vector3(gallery.x,floor,gallery.z),new Vector3(0,1,0)).intersectObject(mesh)[0];
  assert.ok(ceiling>floor+2.55&&ceiling<soffit.point.y,'keep the camera below the overhang');
  for(const t of conferenceSteps){
    const {x,z}=point(t.x,t.z);
    const hit=new Raycaster(new Vector3(x,stepTop(t)+.1,z),new Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert.ok(Math.abs(hit.point.y-w.floor(x,z))<.001);
  }
  const {x,z,depth,soffit:head}=conferenceDoor;
  const ground=w.byId.get('conference').ground;
  const here=point(x-depth/2,z+.54),y=w.floor(here.x,here.z);
  assert.ok(Math.abs(y-stepTop(conferenceSteps.at(-1)))<.001);
  const ray=new Raycaster(new Vector3(here.x,y+.1,here.z),new Vector3(0,-1,0));
  assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y-y)<.001);
  ray.ray.direction.set(0,1,0);
  assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y-ground-head)<.001);
  assert.ok(w.infra.ceiling(here.x,here.z,null,y)<ground+head);
  assert.ok(w.blocked(...xy(x-depth-.05,z),.31));
  // Both the upper opening and landing recede into the same end wall.
  const start=point(x+1,z),end=point(x-depth,z);
  ray.ray.direction.set(end.x-start.x,0,end.z-start.z).normalize();
  for(const h of [2.4,7.8,5.8]){
    ray.ray.origin.set(start.x,ground+h,start.z);
    const gap=ray.intersectObject(mesh)[0].distance;
    assert.ok(h===5.8?Math.abs(gap-1)<.01:gap>depth+.5&&gap<depth+1.1);
  }
  mesh.geometry.dispose();mesh.material.dispose();
});

test('Critical reception has a continuous turning stair through the office threshold',()=>{
  const path=[[14.4,27],[14.4,21.5],[10.64,21.5],[10.64,18.2]].map(p=>critical(...p));
  for(const fps of [15,30,60,144]){
    const top=walk(path,fps);
    const base=walk([...path].reverse(),fps);
    assert.ok(Math.abs(top.y-base.y-receptionLevel)<.03);
  }
  const door=critical(10.64,20);
  assert.ok(!w.blocked(door.x,door.z,.4));
  for(const x of [9.56,11.86])assert.ok(w.blocked(...xy(...criticalFrame(x,20.2)),.3));
  assert.equal(w.byId.get('reception').place.id,'critical');
  const p=critical(stairCore.x,stairCore.z);
  assert.ok(w.blocked(p.x,p.z,.39),'flight must not land inside the stair core');
  const pin=w.openAt(p.x,p.z,.5);
  assert.ok(!w.blocked(pin.x,pin.z,.5)&&distance(pin,p)>stairCore.width/2);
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

test('Critical has outward-facing gables and roof lights above the standing seams',()=>{
  const b=new Batch(),base=w.height(...xy(...stairFoot))+.055;
  b.in(origin,0,0,angle,()=>campusBuilding(b,blocks.find(b=>b.id==='critical')));
  const mesh=b.mesh(new MeshBasicMaterial());
  for(const z of [-12.88,20.59]){
    const p=critical(19.4,z),q=critical(19.4,z+Math.sign(z)*2);
    const hit=new Raycaster(new Vector3(q.x,base+7.82,q.z),new Vector3(p.x-q.x,0,p.z-q.z).normalize()).intersectObject(mesh)[0];
    assert.ok(hit&&Math.abs(hit.distance-2)<.01,'missing gable at '+z);
  }
  const roof=z=>{
    const p=critical(21,z);
    return new Raycaster(new Vector3(p.x,base+10,p.z),new Vector3(0,-1,0)).intersectObject(mesh)[0].point.y;
  };
  // The frame is proud of the metal sheet. Between frames the opaque
  // envelope must leave a hole right through to the open office.
  assert.ok(roof(-1.87)>roof(16)+.04);
  assert.ok(roof(2)<base+receptionLevel+.1);
  mesh.geometry.dispose();mesh.material.dispose();
});

test('the entrance fence stops at the wall and leaves both control lanes visible',()=>{
  const b=new Batch();
  b.in(origin,0,0,angle,()=>{grounds(b);campusBuilding(b,blocks.find(b=>b.id==='porter'))});
  const mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}));
  for(const u of [7.28,16.12,20.9]){
    const p=point(u,157),q=point(u,147);
    const eye=w.byId.get('porter').ground+(u<18?1.04:1.55);
    const hit=new Raycaster(new Vector3(p.x,eye,p.z),new Vector3(q.x-p.x,0,q.z-p.z).normalize()).intersectObject(mesh)[0];
    assert.ok(hit&&Math.abs(hit.distance-(u<18?10:5.41))<.2,'fence obscures the entrance at '+u);
    assert.ok(w.blocked(...xy(u,u<18?147:151.3),.12));
  }
  mesh.geometry.dispose();mesh.material.dispose();
});

test('campus crossings, approach arrows and give-way bars align with the driving lanes',()=>{
  const path=[-16,0,20].map(x=>point(x,55));
  walk(path,60);
  walk([...path].reverse(),60);
  const b=new Batch();
  b.in(origin,0,0,angle,()=>grounds(b));
  const mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}));
  mesh.updateMatrixWorld();
  for(const u of [-11-3.17,11+3.47]){
    const {x,z}=point(u,44);
    const hit=new Raycaster(new Vector3(x,30,z),new Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert.ok(Math.abs(hit.point.y-w.height(x,z)-.051)<.001,'unexpected solid edge stripe');
  }
  for(const u of [-12.51,-9.49]){
    const {x,z}=point(u,39);
    const hit=new Raycaster(new Vector3(x,30,z),new Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert.ok(Math.abs(hit.point.y-w.height(x,z)-.064)<.001,'missing approach arrow at '+u);
  }
  // Sample the bar in each incoming lane, including the angled north entry.
  for(const [u,v] of [[9.19,10.38],[12.18,10.12],[-6.94,-12.19],[-9.91,-11.74],[15.54,-1.62]]){
    const {x,z}=point(u,v);
    const hit=new Raycaster(new Vector3(x,30,z),new Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert.ok(Math.abs(hit.point.y-w.height(x,z)-.065)<.001,'misplaced give-way bar at '+[u,v]);
  }
  for(const [u,v,a] of zebras){
    const at=frame(u,v,a);
    for(let j=-3;j<=3;j++){
      const {x,z}=point(...at(j*.914,0));
      const hit=new Raycaster(new Vector3(x,30,z),new Vector3(0,-1,0)).intersectObject(mesh)[0];
      assert.ok(Math.abs(hit.point.y-w.height(x,z)-.066)<.001,'missing stripe '+[u,v,j]);
    }
  }
  mesh.geometry.dispose();mesh.material.dispose();
});

test('both lanes on each side of the divided avenue drive with the arrows',()=>{
  for(const [road,u,start,end] of [[w.roads[0],11,73,36],[w.roads[1],-11,32,68]]){
    assert.equal(road.flags&1,1);
    assert.equal(road.forward,2);
    const [x,z]=xy(u,start),[tx,tz]=xy(u,end);
    assert.ok((road.p.at(-2)-road.p[0])*(tx-x)+(road.p.at(-1)-road.p[1])*(tz-z)>0);
    for(const offset of [-1.6,1.6])for(const spec of [MODELS[0],MODELS[3]]){
      const p=point(u+offset,start),dest=point(u+offset,end);
      const car={...p,spec,y:w.floor(p.x,p.z),level:null,a:heading(tx-x,tz-z),speed:0,slide:0,steer:0,mileage:0};
      for(let i=0;i<600&&distance(car,dest)>.4;i++){
        const y=car.y;
        moveCar(w,car,{forward:1,back:0,turn:0,brake:0},[],1/60);
        assert.ok(Math.abs(car.y-y)<.1);
      }
      assert.ok(distance(car,dest)<=.4,'blocked approach '+[u,offset]);
    }
  }
  const gate=w.roads.find(r=>r.p[0]===xy(11,140)[0]&&r.p[1]===xy(11,140)[1]);
  assert.equal(gate.flags&1,0,'entrance remains two-way');
});

test('grass patches clear campus paving even when their centres are on lawn',()=>{
  const b=new Batch();
  let allowed;
  b.in(origin,0,0,angle,()=>{allowed=grounds(b)});
  for(const p of [[-16,38],[16,70],[0,55],[54,79],[-44,46]]){
    assert.equal(allowed(...xy(...p),0),false,'paving at '+p);
  }
  for(let z=-12.6;z>=-15.42;z-=.12){
    for(const x of [16.84,17.415,17.99])assert.equal(allowed(...xy(...criticalFrame(x,z)),0),false,'rear door paving');
  }
  assert.ok(allowed(...xy(0,52.8),0));
  assert.equal(allowed(...xy(0,52.8),1),false);
  assert.ok(allowed(...xy(0,30),1),'open median lawn');
});

test('both driving routes through the gate merge stay clear and use the correct carriageway',()=>{
  const router=new Router(w);
  for(const [from,to,approach] of [[[11,120],[11,60],[11,80]],[[-11,60],[11,120],[-7,77]]]){
    const path=router.route(point(...from),point(...to),true);
    for(const p of [point(11,94),point(...approach),point(...to)])
      assert.ok(path.some(q=>distance(p,q)<.1),'missing waypoint '+[p.x,p.z]);
    for(let i=1;i<path.length;i++)assert.ok(router.lineClear(path[i-1],path[i],1.03,Infinity));
  }
});

test('TecMaia uses a separate 96 parked / 4 moving fleet and restores Braga on return',ctx=>{
  globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
  ctx.after(()=>{delete globalThis.document});
  const cars=Array.from({length:40},(_,i)=>({root:{},parked:i%2===0||i>=32}));
  const people=Array.from({length:48},()=>({root:{},body:{pivot:{},shadow:{}}}));
  const t={cars,cityCars:cars,avenueCars:[],campusCars:[],scene:{add(){}},people,game:{mat:{},data:{activity:'standard'}},driver:{position:point(0,38)},
    crowd:{clear(){}},carBatch:{clear(){},update(){}},fill(){}};
  for(const [region,moving] of [['braga',28],['tecmaia',4],['tecmaia',4],['braga',28]]){
    t.w={region};
    Traffic.prototype.reset.call(t);
    assert.equal(t.driver.external.filter(v=>!v.parked).length,moving);
    assert.equal(t.countPeople,48);
    if(region==='tecmaia'){
      assert.equal(t.driver.external.filter(v=>v.parked).length,96);
      assert.ok(t.cars.every(v=>v.instancedCar));
        }else{
      assert.equal(t.extraCount,20);
      assert.deepEqual(t.cars.slice(0,40),cars);
      assert.equal(t.cars.slice(40).filter(v=>v.parked).length,8);
    }
  }
  for(const [activity,total,moving] of [['quiet',40,2],['busy',150,6]]){
    t.game.data.activity=activity;
    t.game.data.low=true;
    t.w=w;
    Traffic.prototype.reset.call(t);
    assert.equal(t.driver.external.length,total);
    assert.equal(t.driver.external.filter(v=>!v.parked).length,moving);
    for(let model=0;model<4;model++)assert.ok(t.cars.filter(v=>v.model===model).length<=48);
  }
  t.game.data.activity='off';
  t.w=w;
  Traffic.prototype.reset.call(t);
  assert.equal(t.driver.external.length,0);
});

test('campus parking fills adjacent marked bays without overlap or roadside spillover',()=>{
  const p=point(0,38),cars=[],t={w,cars,driver:{car:{root:{visible:false}}},game:{}};
  for(let i=0;i<96;i++){
    const v={parked:true,root:{visible:false},spec:MODELS[i%4],r:()=>.5,
      set(x,z,a){Object.assign(this,{x,z,a,y:w.floor(x,z)})}};
    Traffic.prototype.spawnCar.call(t,v,[],p,true);
    assert.ok(v.root.visible);
    assert.equal(w.streetParking.query(v.x,v.z,.01).length,1);
    assert.ok(fits(w,v.spec,v.x,v.z,v.a,cars));
    cars.push(v);
  }
  assert.ok(cars.some((v,i)=>cars.slice(0,i).some(q=>distance(v,q)<stride+.01)));
  const v={parked:true,root:{visible:false},spec:MODELS[0],r:()=>.5};
  Traffic.prototype.spawnCar.call({...t,w:{region:'tecmaia',campusBays:[]}},v,[{}],p,true);
  assert.equal(v.root.visible,false);
});
