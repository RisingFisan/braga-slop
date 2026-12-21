import {meetingLevel,meetingStair,meetingDeck} from '../src/world/sites/criticalMeetings.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {Driver} from '../src/game/drive.js';
import {heading,distance} from '../src/core/math.js';
import {TecMaia} from '../src/world/tecmaia.js';
import {Router} from '../src/world/navigation.js';
import {angle,blocks,campusPlaces,origin,xy} from '../src/world/sites/tecmaia.js';
import {criticalFrame,trainingOffsets,trainingZ,bridgeLevel,lowerOffice,lowerDrop,lightwell,picnic,stairCore,kitchenLevel,kitchenTreads,
  vestibule,entranceDoors,longRooms,flights,criticalAngle,receptionLevel,
  officeWindows,kitchenWindows,shopBays,officeRoof,gardenRoof,trainingRoom} from '../src/world/sites/critical.js';
import {officeParts,officeWalls,officeX,officeZ,officeDoor} from '../src/world/sites/criticalOffice.js';
import {sheltered} from '../src/world/sites/minhocenter.js';
import {criticalHall} from '../src/landmarks/critical.js';
import {officeFittings} from '../src/interiors/criticalOffice.js';
import {campusBuilding} from '../src/landmarks/tecmaia.js';
import {suiteFittings} from '../src/interiors/genesisOffice.js';
import {wing,facades,suiteParts,suiteSeats,tiers} from '../src/world/sites/genesisOffice.js';
import {Batch} from '../src/render/geometry.js';
import {CRITICAL_VIEWS} from '../tools/profile.mjs';

const w=new TecMaia();
function hall(u,v){
  const [x,z]=xy(...criticalFrame(u,v));
  return {x,z,y:w.floor(x,z),level:null};
}
const at=(x,z)=>hall(x+officeX,z+officeZ);
test('office performance cameras arrive on the intended floor and only the control is outdoors',()=>{
  const base=w.floor(CRITICAL_VIEWS.reception.x,CRITICAL_VIEWS.reception.z);
  for(const [name,{x,z,level=null}] of Object.entries(CRITICAL_VIEWS)){
    assert.equal(w.infra.spawn(x,z,level),level,name);
    if(level===null)assert.deepEqual(w.openAt(x,z,.5),{x,z},name);
    const y=w.floor(x,z,level);
    assert.equal(sheltered(w,{x,y,z,level}),name!=='exterior',name);
    if(name!=='exterior'){
      const offset=name==='kitchen'?kitchenLevel:name==='downstairs'?-lowerDrop:0;
      assert.ok(Math.abs(y-base-offset)<.001,name);
    }
  }
});

const entry=at(-5,17.1);
const route=[
  [10.62,21.1],[10.62,15.65],[4.4,15.65],[1.68,15.65],[1.68,14.74],[-2.8,14.74],
  [-2.8,18.15],[-26.93,18.15],[-2.8,18.15],[-2.8,14.74],[1.68,14.74],[1.68,15.65],
  [4.4,15.65],[10.62,15.65],[17.1,15.65],[17.1,11],[21.85,11],[21.85,6.1],
  [23.5,6.1],[23.5,2.4],[23.25,-1.45],[21.52,-1.45],[21.52,-3.22],[17.53,-3.22],[17.53,-1.08],[15.25,-1.08],[15.25,2.4],
  [15.25,6],[17.57,6],[17.57,-11.18],[5.8,-11.18],[-5.92,-11.18],[-5.92,6.93],
  [-7.24,6.93],[-7.24,11.06],[-12.6,11.06],[-7.24,11.06],[-7.24,6.93],
  [-5.92,6.93],[-5.92,-11.18],[17.57,-11.18],[17.57,6],[21.85,6],[21.85,11],[17.1,11],
  [17.1,15.65],[10.62,15.65],[10.62,13.43],[5.99,13.43],[5.99,9],[5.99,13.43],[10.62,13.43],[10.62,21.1]
].map(q=>hall(...q));

function walk(start,points){
  for(const fps of [15,60,144]){
    const d=Object.assign(Object.create(Driver.prototype),{
      w,car:{root:{visible:false}},walker:{place(){},pose(){}},external:[],events:{},
      p:{...start,a:0},vx:0,vz:0,jump:0,vy:0,step:0,walked:0
    });
    for(const [i,q] of points.entries()){
      const limit=Math.ceil((distance(d.p,q)/2+1.5)*fps);
      for(let j=0;j<limit&&distance(d.p,q)>.13;j++){
        const prev=d.p.y;
        d.foot(1/fps,{forward:1},heading(q.x-d.p.x,q.z-d.p.z));
        assert.ok(Math.abs(d.p.y-prev)<.19,'floor mismatch at '+i);
      }
      assert.ok(distance(d.p,q)<.13,'blocked leg '+i+' at '+fps+' fps');
      assert.equal(d.p.level,q.level,'wrong floor at '+i);
      assert.equal(w.infra.spawn(q.x,q.z,q.level),q.level,'resume at '+i);
      const restored=q.level===null?w.openAt(q.x,q.z,.307):q;
      assert.ok(distance(restored,q)<.001,'save would move the player at '+i);
    }
  }
}

test('one continuous walk links the entrance, lightwell, lounge, booths, training platform, meeting room, kitchen and desks',()=>{
  walk(entry,route);
});

test('the recessed washroom opens off a clear route between reception and the rear office',()=>{
  const path=[[4.5,12.55],[1.24,12.55],[-.65,12.47],[1.24,12.55],[1.24,8],[1.24,5]].map(p=>hall(...p));
  walk(path[0],path);
  walk(path.at(-1),path.toReversed());
  const b=new Batch();
  b.in(origin,0,0,angle,()=>{
    for(const block of blocks)if(block.hall)criticalHall(b,block);
  });
  const material=new MeshBasicMaterial({side:DoubleSide});
  const outside=b.mesh(material),inside=officeFittings().mesh(material);
  const o=at(0,0);
  inside.position.set(o.x,entry.y,o.z);
  inside.rotation.y=-angle-criticalAngle;
  inside.updateMatrixWorld();
  for(const z of [12.26,12.68])for(const h of [.3,1.6,1.97]){
    const a=hall(4.5,z),c=hall(-.69,z);
    const ray=new Raycaster(new Vector3(a.x,entry.y+h,a.z),new Vector3(c.x-a.x,0,c.z-a.z).normalize(),0,5.19);
    assert.equal(ray.intersectObjects([outside,inside]).length,0);
  }
  inside.geometry.dispose();outside.geometry.dispose();material.dispose();
});

test('the garden paving stays below the desks beside the white stair',()=>{
  for(let x=11;x<=16;x+=.5)for(let z=-5;z<=-2;z+=.5){
    const p=hall(x,z);
    assert.ok(w.height(p.x,p.z)+.06<entry.y);
  }
});

function campus(u,v,level=null){
  const [x,z]=xy(u,v);
  return {x,z,level,y:w.floor(x,z,level)};
}
test('walk both ways across the level bridge, down to Génesis and into both floors of the courtyard wing',()=>{
  const upper=(u,v)=>campus(u,v,bridgeLevel);
  const mid={...hall(32,-10.771),level:bridgeLevel,y:entry.y};
  const route=[hall(28,-10.771),mid,upper(92,60.74),upper(89,60.74),
    upper(89,76.7),upper(95,76.7),upper(89,76.7),upper(89,87.6),upper(96.4,87.6),
    upper(96.4,99.5),upper(110,99.5),upper(96.4,99.5),upper(96.4,87.6),upper(89,87.6),
    upper(89,53.5),upper(82.55,53.5),upper(82.55,57),upper(82.55,60.18),campus(84.65,60.18),
    campus(84.65,57),campus(84.61,53.42),
    campus(84.61,49),campus(84.61,53.42),campus(89,53.42),campus(89,76.7),campus(89,87.6)];
  for(const p of route){
    assert.ok(sheltered(w,p));
    if(p.level===bridgeLevel&&p!==route[16]&&p!==route[17])assert.ok(Math.abs(w.floor(p.x,p.z,p.level)-entry.y)<.001);
  }
  assert.ok(w.floor(mid.x,mid.z)<entry.y-2.85);
  assert.ok(!sheltered(w,hall(32,-10.771)));
  walk(route[0],route);
  walk(route.at(-1),route.toReversed());
  walk(route[10],w.interiorExit(route[10]));
  walk(route[17],w.interiorExit(route[17]));
  walk(route[18],w.interiorExit(route[18]));
  assert.ok(Math.abs(route[17].y-route[18].y)<.001);
  assert.ok(Math.abs(route[17].y-(entry.y+w.linkBase)/2)<.001);
  for(const z of [76.7,87.6])assert.ok(w.blocked(...xy(92,z),.31),'only the upper corridor has a side door');
  const foot=campus(84.65,53.35),behind=campus(84.65,58);
  assert.ok(w.infra.camera(foot,behind.x,behind.z,1.15)<.3);
  assert.ok(!officeParts.some(p=>p.kind==='spiral'));
});

test('the open white stair serves both upper meeting rooms above the walk-through landing',()=>{
  const deck=(u,v)=>{
    const p=hall(u,v);
    return {...p,y:w.floor(p.x,p.z,meetingLevel),level:meetingLevel};
  };
  const {x,start,end,count}=meetingStair;
  const treads=Array.from({length:count},(_,i)=>deck(x,start+(i+.5)*(end-start)/count));
  const points=[hall(x,start-1.1),...treads,deck(x,3.8),deck(15.6,3.8),deck(15.6,2.4),
    deck(15.6,3.8),deck(23.37,3.8),deck(23.37,2.4)];
  walk(points[0],points);
  walk(points.at(-1),points.toReversed());
  for(const p of [points.at(-1),points.at(-4)])walk(p,w.interiorExit(p));
  walk(hall(17.6,3.8),[hall(19.5,3.8),hall(21.57,3.8)]);
  const mesh=officeFittings().mesh(new MeshBasicMaterial({side:DoubleSide}));
  for(let i=0;i<count;i++){
    const z=start+(i+.5)*(end-start)/count;
    const y=meetingDeck*(i+1)/count;
    const ray=new Raycaster(new Vector3(x-officeX,y+.1,z-officeZ),new Vector3(0,-1,0));
    assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y-y)<.001);
    assert.ok(Math.abs(treads[i].y-entry.y-y)<.001);
  }
  mesh.geometry.dispose();mesh.material.dispose();
});

function suitePoint(u,v){
  const [x,z]=xy(wing.x+u,wing.z+v);
  return {x,z,y:w.floor(x,z),level:null};
}

test('the Génesis ground floor connects the parking office to the conference room and every tier',()=>{
  const start=suitePoint(0,-12.6);
  const path=[[0,-9],[13.2,-9],[13.2,0],[20.97,0],[13.2,0],[13.2,2.72],
    [7.89,2.72],[7.89,3.69],[8.99,3.69]];
  assert.equal(wing.id,'genesis');
  const ground=w.byId.get('genesis').ground+.055;
  for(const [x,z] of path){
    const p=suitePoint(x,z);
    assert.ok(sheltered(w,p)&&Math.abs(p.y-ground)<.001,'ground floor at '+[x,z]);
  }
  const b=suiteFittings(),mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}));
  for(let i=0;i<4;i++){
    const z=tiers.front+tiers.run*(i+.64);
    path.push([8.99,z],[3.14,z],[8.99,z]);
    const p=suitePoint(3.14,z);
    const ray=new Raycaster(new Vector3(3.14,2,z),new Vector3(0,-1,0));
    const top=ray.intersectObject(mesh)[0].point.y;
    assert.ok(Math.abs(top-(i+1)*.36)<.001);
    assert.ok(Math.abs(p.y-start.y-top)<.001);
    assert.ok(sheltered(w,p)&&w.infra.ceiling(p.x,p.z,null,p.y)>p.y+2);
  }
  mesh.geometry.dispose();mesh.material.dispose();
  walk(start,[...path,...path.slice().reverse(),[0,12.6],[0,-12.6]].map(p=>suitePoint(...p)));
  assert.equal(suiteSeats.length,78);
  for(const p of suiteParts){
    const q=suitePoint(p.x,p.z);
    assert.ok(w.blocked(q.x,q.z,.12),p.kind);
  }
  assert.ok(w.blocked(...xy(wing.x-16,wing.z),.33),'western core');
  assert.equal(sheltered(w,start),false);
});

test('Génesis ground windows have transparent sightlines, solid sills and clear doors on both fronts',()=>{
  const exterior=new Batch(),b=suiteFittings();
  campusBuilding(exterior,wing);
  const material=new MeshBasicMaterial({side:DoubleSide});
  const shell=exterior.mesh(material),inside=b.mesh(material),glass=b.glass.mesh(material);
  const base=w.byId.get(wing.id).ground+.055;
  for(const mesh of [inside,glass]){
    mesh.position.set(wing.x,base,wing.z);
    mesh.updateMatrixWorld(true);
  }
  assert.equal(facades.find(f=>f.north).openings.filter(o=>!o.door).length,6);
  for(const {x,z,a,openings,north} of facades)for(const {u,w:span,door} of openings){
    const s=Math.sin(a),c=Math.cos(a),normal=new Vector3(-s,0,c);
    const offset=u+(door?0:span*.21),px=x+offset*c,pz=z+offset*s;
    const p=suitePoint(px,pz);
    assert.equal(w.blocked(p.x,p.z,.27),!door);
    const eye=new Vector3(wing.x+px,base+1.57,wing.z+pz);
    const ray=new Raycaster(eye.addScaledVector(normal,-.7),normal,0,1.4);
    assert.equal(ray.intersectObjects([shell,inside]).length,0,'opaque obstruction at '+u);
    assert.equal(ray.intersectObject(glass).length>0,!door);
    if(north)assert.ok(normal.z<-.99&&wing.z+pz>13.7,'faces the CM parking row');
  }
  for(const m of [shell,inside,glass])m.geometry.dispose();
  material.dispose();
});

test('directions from each conference row in Génesis follow the steps and door to the parking side',()=>{
  const router=new Router(w),destination=campusPlaces.find(p=>p.id==='critical');
  for(const z of [4.87,5.97,7.07,8.17])for(const x of [3.14,6,9]){
    const path=router.route(suitePoint(x,z),destination);
    assert.ok(path.some(p=>distance(p,suitePoint(8.99,3.69))<.1));
    for(let i=1;i<path.length;i++){
      assert.ok(router.lineClear(path[i-1],path[i],.31,Infinity),'blocked leg '+i+' from '+[x,z]);
    }
  }
});

test('walls, furniture and the stair core remain solid while the doorway stays clear in both mesh and physics',()=>{
  for(const {kind,x,z} of officeParts){
    const p=at(x,z);
    assert.ok(w.blocked(p.x,p.z,.12),kind);
  }
  for(const [x,z] of officeWalls)assert.ok(w.blocked(...xy(...criticalFrame(x,z)),.12));
  for(const {x,z} of [stairCore]){
    const p=hall(x,z);
    assert.ok(w.blocked(p.x,p.z,.35));
    const q=w.openAt(p.x,p.z,.5);
    assert.ok(!w.blocked(q.x,q.z,.5));
  }
  const b=new Batch();
  b.in(origin,0,0,angle,()=>criticalHall(b,blocks.find(q=>q.id==='critical')));
  const mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}));
  for(const x of [-5.47,-5,-4.53])for(const y of [.3,1.3,1.85]){
    const a=at(x,16.9),c=at(x,14.4);
    const ray=new Raycaster(new Vector3(a.x,a.y+y,a.z),new Vector3(c.x-a.x,0,c.z-a.z).normalize(),0,2.5);
    assert.equal(ray.intersectObject(mesh).length,0);
    assert.equal(w.clearance(a.x,a.z,c.x,c.z,y),1);
  }
  mesh.geometry.dispose();mesh.material.dispose();
});

test('office ceilings shelter the walker and the route back to the street uses the door',()=>{
  assert.equal(sheltered(w,hall(14.4,21.5)),false);
  assert.ok(sheltered(w,entry));
  const router=new Router(w),street=campusPlaces.find(p=>p.id==='critical');
  for(const p of [at(-5,14),hall(4.4,14),at(6,7),at(3,-10),hall(19,-9),at(-1,7)]){
    assert.ok(sheltered(w,p));
    const ceiling=w.infra.ceiling(p.x,p.z,null,p.y);
    assert.ok(ceiling>p.y+2.35&&ceiling<p.y+5);
    assert.equal(sheltered(w,{...p,y:ceiling+2}),false);
    const path=router.route(p,street,false);
    for(let i=1;i<path.length;i++)assert.ok(router.lineClear(path[i-1],path[i],.31,Infinity));
  }
});

test('the dark landing opens onto the reception and the side stair',()=>{
  const {x,z,side,ceiling}=vestibule;
  const [outside,inside]=entranceDoors;
  assert.equal(outside.a-inside.a,-Math.PI/2);
  assert.deepEqual([outside.x-x,z-inside.z],[side/2,side/2]);
  const b=new Batch();
  b.in(origin,0,0,angle,()=>criticalHall(b,blocks.find(q=>q.id==='critical')));
  const mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}));
  const center=hall(x,z);
  for(const [dx,dz,open] of [[1,0,true],[0,-1,true],[-1,0,true],[0,1,false]]){
    const edge=hall(x+dx*side/2,z+dz*side/2);
    assert.equal(w.blocked(edge.x,edge.z,.04),!open);
    for(const eye of [.3,1.3,1.85]){
      const ray=new Raycaster(new Vector3(center.x,center.y+eye,center.z),
        new Vector3(edge.x-center.x,0,edge.z-center.z).normalize(),0,side/2+.24);
      assert.equal(ray.intersectObject(mesh).length===0,open,'threshold '+[dx,dz,eye]);
    }
    const p=hall(x+dx*(side/2-.2),z+dz*(side/2-.2));
    const floor=new Raycaster(new Vector3(p.x,p.y+.5,p.z),new Vector3(0,-1,0)).intersectObject(mesh)[0];
    assert.ok(Math.abs(floor.point.y-p.y-.012)<.001);
    const roof=new Raycaster(new Vector3(p.x,p.y+.5,p.z),new Vector3(0,1,0)).intersectObject(mesh)[0];
    assert.ok(Math.abs(roof.point.y-p.y-ceiling)<.002);
  }
  mesh.geometry.dispose();mesh.material.dispose();
});

test('chase camera cannot cross glazing, drywall or the outer shell between samples',()=>{
  for(const [x,z,dx,dz] of [[-3.5,-4.45,0,1],[1.13,-1.8,1,0],[-.47,13.43,1,0],[13.98,2,1,0],[-11.82,7.4,0,1]]){
    for(let i=0;i<22;i++){
      const d=.6+i*.01,a=at(x-dx*d,z-dz*d),b=at(x+dx*(2-d),z+dz*(2-d));
      assert.ok(w.infra.camera(a,b.x,b.z,1.15)<d/2,'missed wall at '+[x,z,d]);
    }
  }
});

test('both garden doors are open at walking and eye height and lead to outdoor floor',()=>{
  const b=new Batch();
  b.in(origin,0,0,angle,()=>{
    for(const block of blocks)if(['critical','reception'].includes(block.id))criticalHall(b,block);
  });
  const mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}));
  for(const [x,z,end] of [[6,13,lightwell.z],[17.415,-10,-15.42]]){
    const from=hall(x,z),to=hall(x,end);
    assert.ok(sheltered(w,from));
    assert.equal(sheltered(w,to),false);
    for(const y of [.29,1.31,1.85]){
      const ray=new Raycaster(new Vector3(from.x,from.y+y,from.z),new Vector3(to.x-from.x,0,to.z-from.z).normalize(),0,distance(from,to));
      assert.equal(ray.intersectObject(mesh).length,0,'visible obstruction at '+[x,y]);
    }
    const driver=Object.assign(Object.create(Driver.prototype),{
      w,car:{root:{visible:false}},walker:{place(){},pose(){}},external:[],events:{},
      p:{...from,a:0},vx:0,vz:0,jump:0,vy:0,step:0,walked:0
    });
    for(const p of [to,from]){
      for(let j=0;j<320&&distance(driver.p,p)>.1;j++){
        const prev=driver.p.y;
        driver.foot(1/30,{forward:1},heading(p.x-driver.p.x,p.z-driver.p.z));
        assert.ok(Math.abs(driver.p.y-prev)<.1);
      }
      assert.ok(distance(driver.p,p)<.1,'blocked at '+[x,z]);
    }
  }
  mesh.geometry.dispose();mesh.material.dispose();
});

test('the lightwell table and both benches share the raised deck beside the folded panels',()=>{
  const b=new Batch();
  b.in(origin,0,0,angle,()=>criticalHall(b,blocks.find(q=>q.id==='reception')));
  const mesh=b.mesh(new MeshBasicMaterial({side:DoubleSide}));
  const x=lightwell.x+picnic.x,z=lightwell.z+picnic.z;
  assert.ok(x>lightwell.x);
  for(const s of [-1,0,1]){
    const p=hall(x+s*picnic.seatOffset,z);
    assert.ok(w.blocked(p.x,p.z,.12));
    const ray=new Raycaster(new Vector3(p.x,p.y+3,p.z),new Vector3(0,-1,0));
    const h=ray.intersectObject(mesh)[0].point.y;
    assert.ok(Math.abs(h-entry.y-(s?.506:.877))<.002);
    assert.ok(Math.abs(p.y-entry.y-.081)<.001);
  }
  const opposite=hall(lightwell.x-picnic.x,z);
  assert.ok(!w.blocked(opposite.x,opposite.z,.31));
  assert.ok(Math.abs(opposite.y-entry.y)<.001);
  mesh.geometry.dispose();mesh.material.dispose();
});

test('each chair and bench position can be selected from free floor and returns the player there',()=>{
  const driver=Object.assign(Object.create(Driver.prototype),{w,walker:{place(){},sit(){},pose(){}}});
  assert.equal(w.fixedSeats.length,299+suiteSeats.length);
  for(const [index,b] of w.fixedSeats.entries()){
    const target={x:b.x-b.s*.055,z:b.z+b.c*.055};
    assert.ok(w.blocked(b.x,b.z,.12,0,true,b.level),'unmodelled seat '+index);
    let approach;
    for(let i=0;i<32&&!approach;i++)for(const r of [.69,.82,1,1.23,1.4]){
      const a=i*Math.PI/16,x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r;
      if(w.blocked(x,z,.318,0,true,b.level))continue;
      driver.p={x,z,y:w.floor(x,z,b.level),a,level:b.level};
      const near=driver.nearbyBench;
      if(near&&distance(near,target)<.001){approach={...driver.p};break}
    }
    assert.ok(approach,'no free approach to chair '+index);
    assert.ok(driver.sit());
    assert.ok(distance(driver.p,target)<.001);
    driver.stand();
    assert.ok(distance(driver.p,approach)<.001);
    assert.ok(!w.blocked(driver.p.x,driver.p.z,.307,0,true,b.level));
  }
});

test('desk stays on the right, with a clear entrance axis and a short stair up to the kitchen on the left',()=>{
  const desk=officeParts.find(p=>p.kind==='desk'),sink=officeParts.find(p=>p.kind==='kitchen');
  assert.ok(desk.x> -5&&sink.x< -5);
  for(let z=9;z<17;z+=.1){
    const p=at(-5,z);
    assert.ok(!w.blocked(p.x,p.z,.5));
  }
  let previous=entry.y;
  for(const {x,h} of kitchenTreads){
    const floor=hall(x,15.65).y;
    assert.ok(floor>previous&&floor-previous<.19,'each step must rise toward the kitchen');
    assert.ok(Math.abs(floor-entry.y-h)<.001);
    previous=floor;
  }
  assert.ok(Math.abs(at(-15.27,12.76).y-entry.y-kitchenLevel)<.001);
  const couch=officeParts.find(p=>p.kind==='settee'),screen=officeParts.find(p=>p.kind==='kiosk');
  assert.ok(Math.abs(couch.z+officeZ+couch.d/2-(flights.divider-.12))<.025);
  assert.ok(couch.x< -5&&couch.z>screen.z);
  for(const t of kitchenTreads)assert.ok(t.x<screen.x+officeX);
  for(let x=10.62;x>flights.upStart;x-=.1){
    const p=hall(x,15.65);
    assert.ok(!w.blocked(p.x,p.z,.35));
    assert.ok(Math.abs(p.y-entry.y)<.001,'no steps before the waiting area');
  }
});

test('the open double doors beside the desk lead into the workstation aisle',()=>{
  const {left,right,x}=officeDoor,desk=officeParts.find(p=>p.kind==='desk');
  assert.ok(Math.abs(right-(desk.z-desk.w/2))<.25,'gap between the desk and the right leaf');
  const details=officeFittings(),mesh=details.mesh(new MeshBasicMaterial({side:DoubleSide}));
  for(const z of [left+.45,(left+right)/2,right-.45]){
    for(let u=-4.5;u<.6;u+=.05){
      const p=at(u,z);
      assert.ok(!w.blocked(p.x,p.z,.31),'blocked at '+[u,z]);
    }
    for(const y of [.23,1.3,1.88]){
      const ray=new Raycaster(new Vector3(-4.5,y,z),new Vector3(1,0,0),0,5.1);
      assert.equal(ray.intersectObject(mesh).length,0,'opaque doorway at '+[y,z]);
    }
  }
  for(const z of [left-.41,right+.41]){
    const ray=new Raycaster(new Vector3(x-.36,1,z),new Vector3(1,0,0),0,.72);
    assert.ok(ray.intersectObject(mesh).length,'missing return beside office door');
  }
  const bank=officeParts.find(p=>p.kind==='work'&&p.x>0&&p.x<6&&Math.abs(p.z-3.94)<1);
  assert.ok(bank,'missing office desks beyond the doors');
  mesh.geometry.dispose();mesh.material.dispose();
});

test('the corner sofa follows both walls and the two armchairs fit inside the garden glazing',()=>{
  const item=k=>officeParts.find(p=>p.kind===k);
  const base=item('settee'),end=item('setteeReturn'),wall=item('return'),table=item('glassTable');
  assert.ok(Math.abs(end.z+end.w/2-(base.z-base.d/2))<.01);
  assert.ok(Math.abs(end.x-end.d/2-wall.x)<.16);
  assert.ok(end.z-end.w/2>wall.z-wall.d/2);
  assert.ok(table.x>end.x&&table.z+table.w/2<base.z-base.d/2-.1);
  for(const p of officeParts.filter(q=>q.kind==='chair')){
    assert.ok(p.x-p.w/2> -8.82&&p.x+p.w/2< -6.42);
    assert.ok(p.z-p.d/2>7.44&&p.z<8.5);
  }
});

test('each training room opens onto the main hall with a walkable stage and clear circular windows',()=>{
  const {left,right,front,back,door,platform,rise,tread,windows}=trainingRoom;
  assert.ok(right<lightwell.x-lightwell.width/2-1.6);
  assert.ok(front>gardenRoof.lights.at(-1)[1]&&back<lightwell.z+lightwell.depth/2);
  assert.equal(officeParts.filter(p=>p.kind==='trainingChair').length,36);
  const details=officeFittings(),material=new MeshBasicMaterial({side:DoubleSide});
  const room=details.mesh(material),glass=details.glass.mesh(material);
  for(const offset of trainingOffsets){
    const u=right-.78;
    for(const [z,h] of [[platform+.5,0],[platform+tread/2,rise],[platform-.4,2*rise]]){
      const x=offset+z,v=trainingZ-u;
      const p=hall(x,v);
      assert.ok(Math.abs(p.y-entry.y-h)<.001);
      const ray=new Raycaster(new Vector3(x-officeX,1,v-officeZ),new Vector3(0,-1,0));
      assert.ok(Math.abs(ray.intersectObject(room)[0].point.y-h)<.025,'rendered platform matches walking height');
      assert.ok(!w.blocked(p.x,p.z,.31));
    }
    assert.equal(windows.length,2);
    for(const z of windows){
      const p=hall(offset+z,trainingZ-right);
      assert.ok(w.blocked(p.x,p.z,.31));
      for(const [dz,h,clear] of [[0,1.49,true],[.45,1.77,true],[.54,1.97,false],[0,.63,false]]){
        const ray=new Raycaster(new Vector3(offset+z+dz-officeX,h,trainingZ-right-officeZ+.61),new Vector3(0,0,-1),0,1.23);
        assert.equal(ray.intersectObject(room).length===0,clear);
        assert.equal(ray.intersectObject(glass).length>0,clear);
      }
    }
    const v=(door[0]+door[1])/2;
    for(const y of [.22,1.64,2.1]){
      const ray=new Raycaster(new Vector3(offset+v-officeX,y,trainingZ-left-officeZ-1),new Vector3(0,0,-1),0,right-left);
      assert.equal(ray.intersectObjects([room,glass]).length,0);
    }
  }
  room.geometry.dispose();glass.geometry.dispose();material.dispose();
});

test('every office window has transparent glass, a clear view through the shell and a solid boundary',()=>{
  const b=new Batch();
  b.in(origin,0,0,angle,()=>{
    for(const block of blocks)if(block.hall)criticalHall(b,block);
  });
  const material=new MeshBasicMaterial({side:DoubleSide}),shell=b.mesh(material);
  const details=officeFittings(),inside=details.mesh(material),glass=details.glass.mesh(material);
  const o=at(0,0);
  for(const mesh of [inside,glass]){
    mesh.position.set(o.x,entry.y,o.z);
    mesh.rotation.y=-angle-criticalAngle;
    mesh.updateMatrixWorld();
  }
  // Sample off-centre to avoid mullions. A wall behind the pane fails
  // even when a transparent layer and a convincing frame are present.
  function check(x,z,y,width,alongX=false,level=null){
    const p=hall(x,z),dx=alongX?1:0,dz=1-dx;
    assert.ok(w.blocked(p.x,p.z,.18,0,true,level),'missing collision '+[x,z]);
    for(const offset of [.16,-.16,.31,-.31]){
      const a=hall(x+dz*width*offset-dx*.81,z+dx*width*offset-dz*.81);
      const c=hall(x+dz*width*offset+dx*.81,z+dx*width*offset+dz*.81);
      const ray=new Raycaster(new Vector3(a.x,entry.y+y,a.z),new Vector3(c.x-a.x,0,c.z-a.z).normalize(),0,1.62);
      if(ray.intersectObject(glass).length&&!ray.intersectObjects([shell,inside]).length)return;
    }
    assert.fail('opaque or missing glass at '+[x,z,y]);
  }
  assert.equal(officeWindows.length,7);
  for(const {x,z,y,w} of officeWindows)check(x,z,y-receptionLevel+.17,w);
  for(let i=-1;i<=2;i++)check(29.6,3.8+i*6.07,1.07,5.32,true);
  for(const x of kitchenWindows){
    check(x,20.2,kitchenLevel+2,1.046);
    // CM_ARQ_033 shows punched windows above the counter. Each inner
    // opening has to line up with the outer pane all the way through.
    for(const [y,clear] of [[1.18,false],[1.49,true],[2.22,true],[2.55,false]]){
      const a=hall(x,19.1),c=hall(x,21.5);
      const ray=new Raycaster(new Vector3(a.x,entry.y+kitchenLevel+y,a.z),
        new Vector3(c.x-a.x,0,c.z-a.z).normalize(),0,2.4);
      assert.equal(ray.intersectObjects([shell,inside]).length===0,clear,'kitchen reveal '+[x,y]);
      if(clear)assert.ok(ray.intersectObject(glass).length,'missing pane at '+x);
    }
  }
  for(const x of shopBays)check(x,20,1.16-lowerDrop,3.97,false,lowerOffice);
  for(const z of [14.8,18.14])check(longRooms.left,z,kitchenLevel+1.57,1.22,true);
  for(const x of [2.4,9.2])for(const z of [-1.82,8.157])check(x,z,1.67,4.04,true);
  for(const x of [3.8,8])check(x,11.6,1.67,2.4);
  check(5.8,-4.1,1.67,6.8);
  for(const roof of [officeRoof,gardenRoof])for(const [start,end] of roof.lights){
    for(const s of [-1,1]){
      const p=hall(roof.x+s*.767,start+(end-start)*.28);
      const ray=new Raycaster(new Vector3(p.x,entry.y+7,p.z),new Vector3(0,-1,0),0,roof===officeRoof?2.36:4.15);
      assert.ok(ray.intersectObject(glass).length,'missing glazed roof strip');
      assert.ok(!ray.intersectObjects([shell,inside]).length,'opaque roof or ceiling at '+[roof.x,s,start]);
    }
  }
  for(const mesh of [inside,glass,shell])mesh.geometry.dispose();
  material.dispose();
});

test('the kitchen cabinet faces away from the steps and leaves the corridor clear to the outside wall',()=>{
  const cabinet=officeParts.find(p=>p.kind==='cabinet');
  assert.equal(cabinet.a,Math.PI/2);
  assert.ok(cabinet.z+cabinet.w/2<flights.divider-officeZ);
  assert.ok(!officeParts.some(p=>p.kind==='island'||p.kind==='microwave'));
  const aisle=[];
  for(let x=1.6;x>=-2.81;x-=.1)aisle.push(hall(x,14.74));
  for(let x=-18.43;x>=-42.55;x-=.1)aisle.push(at(x,13.95));
  for(const p of aisle){
    assert.ok(!w.blocked(p.x,p.z,.35));
    assert.ok(Math.abs(p.y-entry.y-kitchenLevel)<.001);
    assert.ok(w.infra.ceiling(p.x,p.z,null,p.y)>p.y+2.35);
  }
});

test('resuming a walk beside the kitchen cabinet keeps the saved position and floor',()=>{
  const d=Object.assign(Object.create(Driver.prototype),{
    w,walker:{shadow:{},place(){}},updateCamera(){}
  });
  const p=hall(-2.31,16.8);
  assert.ok(w.blocked(p.x,p.z,.5)&&!w.blocked(p.x,p.z,.307));
  d.travel(p.x,p.z,0,false,null);
  assert.ok(distance(d.p,p)<.001&&Math.abs(d.p.y-p.y)<.001);
  const cabinet=hall(-1.43,16.8);
  d.travel(cabinet.x,cabinet.z,0,false,null);
  assert.ok(!w.blocked(d.p.x,d.p.z,.307));
});

test('the entrance stair serves an independent lower office beneath the kitchen and returns to reception',()=>{
  const start=hall(10.62,20.84),desk=hall(-1.28,16.96),landing=hall(.65,19.27);
  const d=Object.assign(Object.create(Driver.prototype),{
    w,car:{root:{visible:false}},walker:{place(){},pose(){}},external:[],events:{},
    p:{...start,a:0},vx:0,vz:0,jump:0,vy:0,step:0,walked:0
  });
  const walk=q=>{
    for(let i=0;i<600&&distance(d.p,q)>.08;i++){
      const prev=d.p.y;
      d.foot(1/30,{forward:1},heading(q.x-d.p.x,q.z-d.p.z));
      assert.ok(Math.abs(d.p.y-prev)<.19,'skipped a tread');
    }
    assert.ok(distance(d.p,q)<.08,'blocked at '+JSON.stringify(d.p));
  };
  walk(hall(3.77,20.65));walk(hall(3.77,19.4));walk(landing);walk(hall(.65,17.26));walk(desk);
  assert.equal(d.p.level,lowerOffice);
  assert.ok(Math.abs(d.p.y-entry.y+lowerDrop)<.001);
  assert.equal(w.infra.spawn(d.p.x,d.p.z,d.p.level),lowerOffice);
  assert.equal(w.infra.spawn(d.p.x,d.p.z,null),null);
  assert.ok(w.infra.ceiling(d.p.x,d.p.z,d.p.level,d.p.y)>d.p.y+1.98);
  assert.ok(w.floor(d.p.x,d.p.z,null)>d.p.y+2);
  // The upstairs appliance bank is directly over the lower landing.
  assert.ok(w.blocked(landing.x,landing.z,.31));
  assert.ok(!w.blocked(landing.x,landing.z,.31,0,true,lowerOffice));
  assert.ok(!w.blocked(d.p.x,d.p.z,.31,0,true,lowerOffice));
  walk(hall(.65,17.26));walk(landing);
  for(let u=-2;u>=longRooms.left+.9;u-=1){
    const p=hall(u,18.97);
    walk(p);
    assert.equal(d.p.level,lowerOffice);
    assert.equal(w.infra.spawn(p.x,p.z,d.p.level),lowerOffice);
    assert.ok(Math.abs(d.p.y-entry.y+lowerDrop)<.001);
    assert.ok(w.height(p.x,p.z)<d.p.y-.05);
    assert.ok(w.infra.ceiling(p.x,p.z,d.p.level,d.p.y)>d.p.y+1.98);
  }
  for(const q of w.lowerRoute(d.p))walk(q);
  assert.equal(d.p.level,null);
  assert.ok(Math.abs(d.p.y-entry.y)<.001);
  // The head of the lower room wraps behind the side of the stair.
  // Approach the stair around its foot, without crossing the divider.
  const corner=hall(.16,14.23);
  Object.assign(d.p,corner,{level:lowerOffice,y:w.floor(corner.x,corner.z,lowerOffice)});
  for(const q of w.lowerRoute(d.p))walk(q);
  assert.equal(d.p.level,null);
});
