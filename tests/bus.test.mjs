import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import * as T from 'three';
import {BUS} from '../src/vehicles/models.js';
import {busTop,setBusRoute} from '../src/vehicles/bus.js';
import {MODELS} from '../src/vehicles/models.js';
import {Vehicle} from '../src/vehicles/vehicles.js';
import {Driver,disposeVehicle,moveCar} from '../src/game/drive.js';

const flat={
  floor:()=>0,pushOut:()=>false,water:()=>false,keepInBounds(){},
  nearestRoad:()=>({dist:0,road:{width:8}}),
  hydro:{swimmable:()=>false},
  infra:{spawn:()=>null,move:(_,x,z)=>({x,z,level:null}),camera:()=>1,ceiling:()=>Infinity}
};
const near=(a,b,tolerance=.00001)=>assert.ok(Math.abs(a-b)<=tolerance,a+' ≠ '+b);
function bus(t,detail=true){
  // The blob shadow alone needs a canvas. All assertions use actual game
  // meshes, transforms and collision logic without a renderer or a GPU.
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
  })})};
  try{
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    const v=new Vehicle(mat,9,0x3377cc,detail);
    t.after(()=>{disposeVehicle(v);mat.dispose()});
    return v;
  }finally{
    if(previous===undefined)delete globalThis.document;
    else globalThis.document=previous;
  }
}
function ray(v,xyz,direction,dist=2){
  v.root.updateMatrixWorld(true);
  const hits=new T.Raycaster(new T.Vector3(...xyz),new T.Vector3(...direction).normalize(),.002,dist)
    .intersectObject(v.root,true);
  return hits.filter(hit=>{
    for(let o=hit.object;o;o=o.parent)if(!o.visible)return false;
    return true;
  });
}
function triangles(v){
  let count=0;
  v.root.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry;
    assert.ok(g.attributes.position.count);
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    count+=g.index.count/3;
  });
  return count;
}
test('7.49 m bus has four usable wheel wells, a walkable roof envelope and bounded detail',t=>{
  assert.equal(MODELS[9],BUS);
  assert.equal(BUS.price,0);
  assert.ok(BUS.bus);
  near(BUS.len,7.49);near(BUS.w,2.095);near(BUS.roof,3.025);
  near(BUS.front+BUS.rear,4.1);
  const full=bus(t),simple=bus(t,false);
  for(const v of [full,simple]){
    near(new T.Box3().setFromObject(v.body).max.y,BUS.roof);
    assert.equal(v.wheels.length,4);
    for(const {front,m} of v.wheels){
      near(m.position.z,front?-BUS.front:BUS.rear);
      const side=Math.sign(m.position.x);
      near(new T.Box3().setFromObject(m).min.y,0);
      // A solid floor reaching through the arch would hide part of the hub.
      for(const y of [.293,.409,.554]){
        const hit=ray(v,[side*1.6,y,m.position.z+.028],[-side,0,0],.85)[0];
        assert.ok(hit&&hit.object===m,'wheel hub was buried in the sidewall');
      }
    }
  }
  // Check the walkable surface against the actual roof, hatch and battery pod.
  for(const [x,z] of [[.08,-3.1],[.051,-1.98],[-.358,-.224],[0,.58],[.28,1.35],[.944,3.3]]){
    const deck=ray(full,[x,4,z],[0,-1,0])[0];
    near(busTop(x,z),deck.point.y,.021);
  }
  const compact=triangles(simple),detailed=triangles(full);
  assert.ok(detailed<42000&&compact<10000&&detailed>compact*2);
});

test('the three LED boards change together and dispose of old geometry only on a change',t=>{
  const v=bus(t),mesh=v.busDisplay,initial=mesh.geometry;
  assert.equal(v.busLine,'43');
  assert.equal(v.busDestination,'Universidade');
  let disposed=0;
  initial.addEventListener('dispose',()=>disposed++);
  setBusRoute(v,43,' Universidade ');
  assert.equal(mesh.geometry,initial);
  setBusRoute(v,'12','São João');
  assert.equal(disposed,1);
  assert.equal(v.busDisplay,mesh);
  assert.notEqual(mesh.geometry,initial);
  assert.equal(v.busDestination,'São João');
  const positions=mesh.geometry.attributes.position,boards=[0,0,0];
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i);
    if(z<-3.4)boards[0]++;
    else if(z>3.7)boards[1]++;
    else if(x>BUS.w*.5)boards[2]++;
  }
  assert.ok(boards.every(n=>n>40));
  setBusRoute(v,12,'SAO JOAO');
  assert.deepEqual(mesh.geometry.attributes.position.array,positions.array);
});

test('boarding opens a full doorway and keeps the bus stationary until both leaves are clear',t=>{
  const v=bus(t);
  const drive=(seconds,turn=0,brake=0)=>{
    for(let i=0;i<Math.round(seconds*60);i++){
      moveCar(flat,v,{forward:1,back:0,turn,brake},[],1/60);
      v.pose(flat,1/60,v.braking);
    }
  };
  const entry=()=>ray(v,[1.44,.453,-.84],[-1,0,0],.68);
  assert.ok(entry().length);
  v.doorsOpen=true;
  v.pose(flat,.1);
  assert.ok(v.doorProgress>0&&v.doorProgress<1);
  for(const {leaf} of v.busDoors)assert.ok(leaf.position.x>0);
  v.pose(flat,1);
  assert.equal(v.doorProgress,1);
  assert.ok(v.brakes.visible&&v.stepLights.visible);
  for(const {sign,leaf} of v.busDoors)assert.ok(sign*leaf.position.z>.68);
  assert.equal(entry().length,0);
  v.boardTime=1;
  drive(.5);
  assert.equal(v.speed,0);assert.equal(v.doorProgress,1);
  v.boardTime=0;
  drive(.2);
  assert.equal(v.speed,0);
  assert.ok(v.doorProgress<1&&v.doorProgress>.1);
  drive(1.5,.4);
  assert.equal(v.doorProgress,0);
  assert.ok(v.speed>3&&v.mileage>1&&v.a>0);
  assert.ok(!v.brakes.visible&&!v.stepLights.visible);
  assert.ok(v.column.rotation.z<0&&v.speedNeedle.rotation.z<2);
  for(const {front,m} of v.wheels){
    assert.ok(m.rotation.x<0);
    if(front)assert.ok(m.rotation.y<0);
    else near(m.rotation.y,0);
  }
  drive(.1,0,1);
  assert.ok(v.brakes.visible);
});

test('the cab preserves the forward sightline and renders the selected character in third person',t=>{
  const v=bus(t);
  assert.equal(v.driver.visible,false);
  for(const dx of [-.25,0,.38])for(const dy of [-.14,0,.17]){
    const hits=ray(v,BUS.eye,[dx,dy,-1]);
    assert.ok(hits.length&&hits.every(hit=>hit.object.material.transparent),'opaque trim in driving view');
  }
  v.occupied=true;
  const camera=new T.PerspectiveCamera(60,1.682,.065,1000);
  const d=Object.assign(Object.create(Driver.prototype),{
    camera,car:v,w:flat,walker:{root:new T.Group()},driving:true,mode:0,zoom:1,pitch:-.185,yaw:0
  });
  d.updateCamera(0,{},true);
  assert.ok(v.driver.visible&&camera.position.z>BUS.len);
  d.cycleCamera();
  assert.equal(v.driver.visible,false);
  assert.ok(camera.position.distanceTo(new T.Vector3(...BUS.eye))<.001);
  d.cycleCamera();
  assert.ok(v.driver.visible);
  const before=v.driver.geometry;
  let disposed=false;before.addEventListener('dispose',()=>{disposed=true});
  v.pilotLook={shirt:8,frame:2,cut:5,eyes:2,hair:5};
  v.pose(flat,.016);
  assert.ok(disposed&&v.driver.geometry!==before);
  const after=v.driver.geometry;
  assert.ok(after.attributes.position.array.every(Number.isFinite));
  v.pose(flat,.016);
  assert.equal(v.driver.geometry,after);
  v.occupied=false;v.pose(flat,.016);
  assert.equal(v.driver.visible,false);
});


test('a player can vault over the sill from either side, land on the battery roof and walk off',t=>{
  const v=bus(t).set(0,0,0,flat);
  for(const side of [-1,1]){
    const d=Object.assign(Object.create(Driver.prototype),{
      w:flat,car:v,walker:{place(){},pose(){}},external:[],events:{},support:null,contact:null,
      p:{x:side*(BUS.w*.5+.71),y:0,z:1.75,a:0},vx:0,vz:0,jump:0,vy:0,step:0,walked:0
    });
    const steps=(n,turn=0,jump=false)=>{
      for(let i=0;i<n;i++)d.foot(1/60,{turn,jump:jump&&i===0},0);
    };
    steps(15,-side);steps(44,-side,true);steps(55);
    assert.ok(d.support===v);
    near(d.p.y,busTop(d.p.x,d.p.z)+.021,.04);
    assert.equal(d.jump,0);
    steps(88,-side);steps(42);
    assert.equal(d.support,null);
    near(d.p.y,0);
    assert.ok(side*d.p.x< -BUS.w*.5);
  }
});

test('Line 43 seats its guests after boarding and empties at the terminal without rebuilding the cabin',t=>{
  const v=bus(t),geo=v.passengers.geometry;
  assert.equal(v.busSeated,7);
  for(let n=1;n<=7;n++){
    v.busLoad=n;
    v.boardTime=2.18;
    v.pose(flat,.016);
    assert.equal(v.busSeated,n-1);
    const prev=geo.drawRange.count;
    v.boardTime=.2;v.pose(flat,.016);
    assert.equal(v.busSeated,n);
    assert.ok(geo.drawRange.count>prev);
  }
  assert.equal(geo.drawRange.count,geo.index.count);
  v.busLoad=0;
  let previous=7;
  for(let i=0;i<=22;i++){
    v.boardTime=Math.max(0,2.18-.1*i);
    v.pose(flat,.1);
    assert.ok(v.busSeated<=previous);
    previous=v.busSeated;
    assert.equal(v.passengers.geometry,geo);
  }
  assert.equal(v.busSeated,0);
  assert.equal(v.passengers.visible,false);
  const a=bus(t,false);
  a.ridden=a.occupied=true;
  a.busLoad=4;
  a.pose(flat,.1);
  assert.ok(a.driver.visible&&a.passengers.visible);
  assert.equal(a.busSeated,4);
  a.busLoad=0;
  a.pose(flat,.1);
  assert.ok(a.driver.visible&&!a.passengers.visible);
});
