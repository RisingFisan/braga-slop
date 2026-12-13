import * as T from 'three';
import {PROFILES} from '../vehicles.js';
import {Batch} from '../../render/geometry.js';
import {angDif,clamp,damp} from '../../core/math.js';
import {cabin} from './cockpitCabin.js';
import {instruments,updateInstruments} from './cockpitDials.js';
import {mirrors,updateMirrors} from './cockpitMirror.js';
import {steering,steer} from './cockpitWheel.js';

function layout(car,shell){
  const {model,spec,color}=car;
  const gt=model===0,city=model===1,lx=model===2,van=model===3,rs=model===4;
  const profile=PROFILES[model],W=spec.w*.5,side=W-.059,top=side-(van?.05:.133);
  const seatX=-spec.w*.204,eyeX=seatX+.034;
  const eyeY=spec.roof-(van?.354:.247),eyeZ=profile.roofFront+(van?.614:.375);
  const distance=[.585,.575,.605,.68,.578][model];
  const wheelY=eyeY-distance*.602,wheelZ=eyeZ-distance,span=distance+.197;
  const gaugeY=eyeY-span*.394,gaugeZ=eyeZ-span;
  return {...profile,model,spec,color,mat:shell.material,gt,city,lx,van,rs,sports:gt||rs,
    W,side,top,seatX,eyeX,eyeY,eyeZ,wheelY,wheelZ,gaugeY,gaugeZ,
    floorY:van?.695:rs?.201:.277,
    radius:[.179,.171,.183,.199,.17][model],tilt:van?.537:rs?.309:.394,
    divider:gt?.429:rs?.535:van?-.275:.125,
    gaugeWidth:[.391,.369,.403,.421,.389][model],
    infoW:van?.219:rs?.205:.207,infoX:.024,infoY:gaugeY-.063,infoZ:gaugeZ+.039,
    infoAngle:rs?.241:van?.103:.166,
    accent:[0xef4935,0x55dbcd,0xe3bc7d,0xf5a534,0xd3f13c][model]};
}

function build(car){
  const shell=car.body.children[0],root=new T.Group(),k=layout(car,shell);
  root.name=car.spec.name+' · cockpit';
  const b=new Batch();cabin(b,k);
  const glass=mirrors(b,k),dials=instruments(k);
  root.add(b.mesh(k.mat,false,false),dials.root,dials.info,glass.mesh);
  const wheel=steering(root,k);
  car.body.add(root);
  return {root,k,dials,glass,wheel,shell,lean:0,brake:0,inside:false,
    turn:new T.Euler(0,0,0,'YXZ'),direction:new T.Quaternion()};
}

function leave(car,c){
  if(c.inside){
    c.root.visible=false;c.inside=false;
    c.shell.visible=true;
    for(const {m} of car.wheels)m.visible=true;
    if(car.brakes)car.brakes.visible=!!(car.occupied&&car.braking);
  }
  if(car.occupied)return;
  // A parked player vehicle may be handed to the traffic system. Only
  // retain the cockpit while cycling cameras from the driver's seat.
  const materials=new Set();
  c.root.removeFromParent();
  c.root.traverse(m=>{
    if(!m.isMesh)return;
    m.geometry.dispose();
    if(m.material!==c.k.mat)materials.add(m.material);
  });
  for(const mat of materials)mat.dispose();
  car.cockpit=null;
}

// Returns true only when this routine has taken care of the camera. The
// exterior, bonnet, motorcycle, aircraft and bus cameras remain independent.
export function carCockpit(car,active,camera,yaw,pitch,dt=0,snap=false,w,nearby){
  if(!car||car.spec.kind||car.model<0||car.model>4)return false;
  if(!active){
    if(car.cockpit)leave(car,car.cockpit);
    return false;
  }
  const c=car.cockpit??=build(car),k=c.k;
  const cut=snap||!c.inside;
  if(!c.inside){
    c.shell.visible=false;c.root.visible=true;c.inside=true;
    for(const {m} of car.wheels)m.visible=false;
  }
  if(car.brakes)car.brakes.visible=false;
  steer(c.wheel,car);
  updateInstruments(c.dials,car,dt,cut);
  updateMirrors(c.glass,w,car,k,nearby,dt,cut);

  const speed=clamp(Math.abs(car.speed)/car.spec.top,0,1);
  const fov=64.25+speed*3.1+clamp(1.37-camera.aspect,0,.92)*15.9;
  if(Math.abs(camera.fov-fov)>.025){camera.fov=fov;camera.updateProjectionMatrix()}
  const lean=car.steer*speed*.021,brake=car.braking&&speed>.01?1:0;
  c.lean=cut?lean:damp(c.lean,lean,7,dt);
  c.brake=cut?brake:damp(c.brake,brake,9,dt);
  camera.position.set(k.eyeX-c.lean,k.eyeY-.005*c.brake,k.eyeZ-.012*c.brake);
  car.body.localToWorld(camera.position);
  // Mouse yaw and pitch are relative to the moving cabin. This keeps the
  // controls level on grades and still allows a full shoulder check.
  camera.rotation.order='YXZ';
  car.body.getWorldQuaternion(camera.quaternion);
  c.turn.set(pitch-.108,-angDif(car.a,yaw),-c.lean*.585);
  camera.quaternion.multiply(c.direction.setFromEuler(c.turn));
  return true;
}

