import {AirGates} from './airgates.js';
import * as T from 'three';
import {Walker,shadowBlob} from '../game/actors.js';
import {Batch} from '../render/geometry.js';
import {S} from '../render/surfaces.js';
import {distance,heading,TAU,mix,clamp,smoothstep} from '../core/math.js';

export class Markers{
  constructor(scene,world,mat,walker){
    this.scene=scene;this.w=world;
    this.air=new AirGates(scene);
    this.group=new T.Group();scene.add(this.group);
    const geo=new T.RingGeometry(.94,1,80);
    geo.rotateX(-Math.PI/2);
    this.ring=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffc635,transparent:true,opacity:.94,depthWrite:false,side:T.DoubleSide}));
    this.group.add(this.ring);
    let b=new Batch();
    b.box(0,.222,0,.622,.416,.477,0xd39851,S.stucco);
    b.box(0,.224,0,.098,.43,.485,0xe9c690);
    b.box(0,.224,0,.633,.43,.081,0xe9c690);
    b.box(.16,.44,.11,.14,.012,.066,0xf5ebd6);
    this.package=b.mesh(mat.main);
    const bouquet=new Batch();
    bouquet.cyl(0,.17,0,.179,.104,.342,0xd18c52,9);
    for(let i=0;i<14;i++){
      const a=i/14*TAU,h=.57+.108*Math.sin(a*4);
      const x=Math.cos(a)*(.157+i%2*.084),z=Math.sin(a)*(.157+i%2*.084);
      bouquet.beam([0,.12,0],[x,h,z],.024,.018,0x356632);
      bouquet.ell(x*.78,h-.106,z*.78,.072,.118,.074,i%2?0x51772c:0x5f9144,6,4);
      for(let j=0;j<5;j++){
        bouquet.ell(x+Math.sin(j*TAU/5)*.043,h,z+Math.cos(j*TAU/5)*.043,.054,.047,.048,[0xffd64b,0xe43759,0xff92ac,0xe9e0cd][i%4],5,3);
      }
      bouquet.ell(x,h+.027,z,.039,.037,.039,0xf1ba4a,6,3);
    }
    this.bouquet=bouquet.mesh(mat.main);
    this.dropShadow=shadowBlob(1.043,.85,.67);
    this.group.add(this.package,this.bouquet,this.dropShadow);
    this.cargo=this.package.clone();
    this.cargo.scale.set(.598,.524,.436);
    this.cargo.position.set(0,.058,.352);
    this.flowers=this.bouquet.clone();
    this.flowers.scale.setScalar(.599);this.flowers.position.set(-.1,.091,.314);
    walker.chest.add(this.cargo,this.flowers);
    this.cargo.visible=this.flowers.visible=false;
    this.passenger=new Walker(mat.main,false,456);
    this.passenger.root.visible=false;scene.add(this.passenger.root);
    const geom=new T.CylinderGeometry(1,1,.47,64,1,true);
    this.light=new T.Mesh(geom,new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:'varying float vH;void main(){vH=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying float vH;void main(){gl_FragColor=vec4(1.,.72,.13,.25*pow(1.-vH,2.));}'
    }));
    this.group.add(this.light);
  }
  board(site){this.boarding=site}
  update(jobs,pos,t,dt,guide=true){
    this.air.update(!jobs.pin&&jobs.step,pos,t,guide);
    const target=jobs.target;
    const delivery=jobs.step?.kind==='deliver',garden=jobs.active?.id==='gardener';
    this.cargo.visible=delivery&&!garden;
    this.flowers.visible=delivery&&garden;
    if(!(pos.boardTime>0))this.boarding=null;
    const platform=this.boarding||(!jobs.pin&&target?.platform&&target);
    const pickup=!jobs.pin&&jobs.step&&jobs.active?.type==='Taxi'&&jobs.data.stage===0;
    const guestPoint=platform||target;
    this.passenger.root.visible=!!((platform||pickup)&&distance(pos,guestPoint)<84);
    if(this.passenger.root.visible){
      const guest=this.passenger;
      if(this.lastPickup!==guestPoint){
        this.lastPickup=guestPoint;
        const {x,z,a}=guestPoint;
        const side=platform?clamp(distance(guestPoint,guestPoint.platform)-.96,2.1,3.98):3.42;
        this.wait=this.w.openAt(x+Math.cos(a)*side+Math.sin(a)*1.59,z+Math.sin(a)*side-Math.cos(a)*1.59,.48);
        if(this.w.water(this.wait.x,this.wait.z))this.wait=guestPoint;
      }
      let {x,z}=this.wait,h=this.w.floor(x,z)+.023,a=heading(pos.x-x,pos.z-z),speed=0;
      if(this.boarding){
        const {a:dir}=pos,co=Math.cos(dir),si=Math.sin(dir);
        const door={x:pos.x+co*.71+si*1.02,z:pos.z+si*.71-co*1.02};
        const arriving=pos.busLoad===0;
        const progress=clamp((2.03-pos.boardTime)/1.821,0,1);
        const t=arriving?1-progress:progress;
        speed=t>0?Math.min(3.78,distance(this.wait,door)/1.82):0;
        a=heading(door.x-x,door.z-z)+(arriving?Math.PI:0);
        x=mix(x,door.x,t);z=mix(z,door.z,t);h=mix(h,pos.y+.361,smoothstep(.72,1,t));
        guest.root.visible=t<.99;
      }
      guest.place(x,h,z,a);
      guest.pose(dt,speed);
      if(!this.boarding&&distance(pos,guestPoint)<32){
        const {arm,elbow}=guest.arms[1];
        arm.rotation.z=2.215+.24*Math.sin(t*5.78);
        elbow.rotation.x=.635;
      }
    }
    this.group.visible=!!target&&!target.flight&&distance(pos,target)<135;
    if(!this.group.visible)return;
    const {x,z}=target;
    const kind=jobs.pin?'pin':jobs.step?.kind;
    const y=this.w.floor(x,z,target.level);
    this.group.position.set(x,y+.051,z);
    const scale=kind==='bus'||kind==='depot'?3.69:kind==='cycleGate'?1.31:kind==='gate'||kind==='drive'?3.76:1.04+.045*Math.sin(t*3);
    this.ring.scale.set(scale,1,scale);
    this.light.scale.set(scale,kind==='gate'?4:1,scale);
    this.light.position.y=kind==='gate'?.88:.227;
    this.package.visible=kind==='parcel'&&!garden;
    this.bouquet.visible=kind==='parcel'&&garden;
    this.dropShadow.visible=kind==='parcel';
    const item=garden?this.bouquet:this.package;
    item.position.y=.274+.057*Math.sin(t*2.6);
    item.rotation.y=t*.422;
  }
}

