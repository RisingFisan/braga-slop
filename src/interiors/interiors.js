import * as T from 'three';
import {Walker} from '../game/actors.js';
import {Batch,disposeObject} from '../render/geometry.js';
import {angDif,choose,damp,hash,heading,rng,smoothstep} from '../core/math.js';
import {InteriorSpace} from './interiorLayout.js';
import {Fittings,potPlant,ivory} from './interiorObjects.js';
import {diningFixtures} from './interiorCafe.js';
import {marketFixtures} from './interiorShop.js';
import {architecture,floorSurface} from './interiorRoom.js';
import {romanHouse} from './interiorHeritage.js';

function uniform(actor,material,q){
  const b=new Batch();
  b.poly([[-.162,-.123],[.162,-.123],[.132,.324],[-.132,.324]],-.137,.014,q.base);
  for(const s of [-1,1])b.beam([s*.105,.301,-.14],[s*.078,.458,-.101],.032,.012,q.base);
  b.box(0,.122,-.153,.304,.024,.009,q.accent);
  b.box(.061,.244,-.155,.109,.043,.012,ivory);
  b.box(.056,.245,-.163,.074,.008,.005,q.base);
  b.box(-.032,.014,-.148,.174,.102,.018,q.base);
  b.box(-.032,.065,-.157,.177,.011,.007,q.accent);
  actor.chest.add(b.mesh(material,false,false));
}

function employee(room,person,index,material){
  const q=room.style,r=rng(hash(q.seed,index+41)),guest=person.type==='guest';
  const cap=person.type==='cook'||q.fast&&person.type==='staff';
  const actor=new Walker(material,!guest,hash(index+4,q.seed),{
    frame:choose(r,[0,1,2]),skin:choose(r,[0,1,2,2,3,4,5]),hair:choose(r,[0,1,2,3,4,6]),
    cut:cap?3:choose(r,[0,1,2,4,5]),beard:cap&&r()<.21?1:0,eyes:r()<.127?2:1,bag:1,
    jacket:3,shirt:q.white||person.type==='cook'?5:q.fast?6:q.market?4:5,pants:6,shoe:1
  });
  if(!guest)uniform(actor,material,q);
  actor.place(person.x,0,person.z,person.a);
  room.root.add(actor.root);
  person.actor=actor;
  person.attention=0;
}

function animate(person,dt,player){
  const {actor,type}=person;
  actor.pose(dt,0);
  const t=actor.time,slow=Math.sin(t*1.654);
  if(type==='guest'){
    // Rest the pelvis on the seat, both feet on the floor and the hands
    // above the tabletop. Vary the gestures so diners do not move in sync.
    const scale=actor.root.scale.x;
    actor.pelvis.position.y=.442/scale+.098;
    for(const {thigh,shin,foot} of actor.legs){
      thigh.rotation.x=1.51;
      shin.rotation.x=-1.52;
      foot.rotation.x=0;
    }
    actor.chest.rotation.x=-.113;
    actor.head.rotation.x=-.053-.148*Math.cos(t*1.29);
    for(const {arm,elbow,s} of actor.arms){
      const blend=s<0?smoothstep(.71,.985,Math.sin(t*1.45)):0;
      arm.rotation.x=.446+blend*.174;
      arm.rotation.z=-s*.108;
      elbow.rotation.x=1.259+blend*.825;
    }
    return;
  }
  const dx=player.x-person.x,dz=player.z-person.z;
  const facing=angDif(person.a,heading(dx,dz));
  const near=type==='staff'&&Math.abs(facing)<1.36?1-smoothstep(1.98,5.63,Math.hypot(dx,dz)):0;
  person.attention=damp(person.attention,near,5.11,dt);
  const look=person.attention;
  actor.chest.rotation.y-=facing*.25*look;
  actor.head.rotation.y=actor.head.rotation.y*(1-look)-.574*facing*look;
  actor.head.rotation.x=.04*slow-.178*(1-look);
  actor.chest.rotation.x=-.106*(1-look);
  for(const {arm,elbow,s} of actor.arms){
    const gesture=s===-1?look*smoothstep(.18,.95,Math.cos(t*1.671)):0;
    arm.rotation.x=.481+.164*s*slow*(1-look)+.221*gesture;
    arm.rotation.z=s*(.129+.345*gesture);
    elbow.rotation.x=.961+.258*s*Math.sin(t*2.345)+1.061*gesture;
    elbow.rotation.z=s*gesture*.191*Math.sin(6.7*t);
  }
}

export class Interior extends InteriorSpace {
  constructor(materials,s){
    super(s);
    this.daylight=materials.uniforms?.daylight?.value??1;
    this.scene=new T.Scene();
    this.scene.background=new T.Color(0x9ec8dc).multiplyScalar(.12+this.daylight*.94);
    this.scene.fog=new T.FogExp2(0xffe6ce,.0081);
    // Keep ownership separate from the player's reparented avatar.
    this.root=new T.Group();
    this.scene.add(this.root);
    const q=this.style,b=new Fittings();
    this.root.add(floorSurface(this,materials));
    architecture(b,this);
    if(this.dig)romanHouse(b,this,materials.main);
    for(const p of this.parts)b.in(p.x,0,p.z,p.a,()=>{
      if(p.kind==='plant')potPlant(b,0,0,0,p.h/1.49,q.white?ivory:q.base);
      else if(q.market)marketFixtures(b,p,q,this.height);
      else diningFixtures(b,p,q,this.height);
    });
    b.finish(this.root,materials.main);
    this.people.forEach((p,i)=>employee(this,p,i,materials.main));
    this.update(0,this.spawn);

    const ambient=new T.HemisphereLight(q.market?0xfcfaff:0xfff1de,0x9c928c,1.05);
    const window=new T.DirectionalLight(0xfff4e0,.55+this.daylight*1.35);
    window.position.set(-2.083,4.497,4.833);
    const fill=new T.DirectionalLight(0xe0f3ff,.58);
    fill.position.set(3.21,4.604,-3.22);
    this.root.add(ambient,window,fill);
    const service=this.parts.find(p=>p.kind==='service');
    const light=new T.PointLight(q.market?0xfff9dd:0xffdfa0,4.2,7.5,1.65);
    light.position.set(this.counter.x,.712*this.height,this.counter.z);
    const opposite=new T.PointLight(0xffe6c3,q.market?8.5:3.8,q.big?11.5:8.0,1.85);
    opposite.position.set(-service.x*.496,this.height*.729,this.sizeZ*.553);
    const center=new T.PointLight(0xffdfb0,q.market?4.5:2.2,8.5,1.8);
    center.position.set(0,this.height*.74,0);
    this.root.add(light,opposite,center);
  }
  update(dt,player=this.spawn){
    for(const p of this.people)animate(p,dt,player);
  }
  dispose(){
    for(const p of this.people)p.actor.shadow.material.dispose();
    disposeObject(this.root);
    this.people.length=0;
  }
}
