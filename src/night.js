import * as T from 'three';
import {dist2} from './math.js';
import {lampAngle} from './props.js';
import {inCentre} from './world.js';

const amber=0xffce86;
function glow(){
  let can=document.createElement('canvas');
  can.width=can.height=128;
  const g=can.getContext('2d');
  const grad=g.createRadialGradient(64,64,0,64,64,64);
  for(let [d,c] of [[0,'#ffffffff'],[.06,'#fff5c8d8'],[.16,'#ffca6e66'],[.42,'#ff9b381a'],[1,'#ff882200']])grad.addColorStop(d,c);
  g.fillStyle=grad;g.fillRect(0,0,128,128);
  return new T.CanvasTexture(can);
}
export class NightLights{
  constructor(game){
    this.on=false;this.lightPos=new T.Vector3();
    const texture=glow(),scene=game.scene;
    this.material=new T.SpriteMaterial({map:texture,color:amber,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.6,fog:true});
    this.halos=Array.from({length:12},()=>{
      const s=new T.Sprite(this.material);s.scale.set(4.55,4.55,1);s.visible=false;scene.add(s);return s;
    });
    this.last=null;
    this.lampMat=new T.SpriteMaterial({map:texture,color:0xfff1c1,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.57});
    this.headlamps=[-1,1].map(side=>{
      let lamp=new T.Sprite(this.lampMat);
      lamp.scale.set(1.043,.782,1);
      lamp.userData.side=side;scene.add(lamp);return lamp;
    });
    // The change from red to green is visible even with sound disabled.
    const green=new T.MeshBasicMaterial({color:0x64ff91});
    this.green=new T.Group();
    for(let i=-2;i<=2;i++){
      const light=new T.Mesh(new T.SphereGeometry(.203,10,7),green);
      light.position.set(.593*i,5.353,.301);this.green.add(light);
    }
    const grid=game.jobs.lap.course.at(0);
    this.green.position.set(grid.x,game.w.height(grid.x,grid.z),grid.z);
    this.green.rotation.y=-grid.a;this.green.visible=false;scene.add(this.green);
  }
  update(game){
    const {driver,mat,city,w,atmo,t}=game;
    const p=driver.position,day=atmo.daylight;
    const U=mat.uniforms;
    this.green.visible=game.jobs.racing&&game.jobs.lap.countdown===0;
    this.on=driver.driving&&(game.manualLights??day<.66);
    if(!driver.driving)game.manualLights=undefined;
    this.material.opacity=(1-day)*(!game.software&&!game.data.low?.44:.86);
    if(this.on){
      const car=driver.car,s=Math.sin(car.a),c=Math.cos(car.a),l=car.spec.len*.5+.082;
      let x=car.x+s*l,z=car.z-c*l,y=car.y+car.spec.hood-.178+l*Math.sin(car.root.rotation.x);
      if(car.spec.bike){
        ({x,y,z}=car.cycle.lamp.getWorldPosition(this.lightPos));
        x+=s*.064;z-=c*.064;
      }
      if(car.spec.flight){
        this.lightPos.set(0,.745,-2.576);car.body.localToWorld(this.lightPos);
        ({x,y,z}=this.lightPos);
      }
      const power=.236+.668*(1-day);
      U.headlights.value.set(x,y,z,car.spec.flight?-power:power);
      U.travelDir.value.set(s,Math.tan(car.root.rotation.x),-c);
      for(let lamp of this.headlamps){
        if(car.spec.bike&&lamp.userData.side>0){lamp.visible=false;continue}
        let u=car.spec.bike?0:lamp.userData.side*(car.spec.flight?.245:car.spec.w*.5-.379);
        lamp.position.set(x+u*c,y,z+u*s);lamp.visible=true;
      }
    }else{
      U.headlights.value.w=0;
      for(let lamp of this.headlamps)lamp.visible=false;
    }
    const lamps=U.lamppost.value;
    if(day>.997){
      if(this.last)for(let s of this.halos)s.visible=false;
      this.last=null;return;
    }
    if(this.last&&dist2(this.last.x,this.last.z,p.x,p.z)<3.7**2)return;
    const candidates=[];
    // Match the exact visual placement, orientation and mounting height
    // of both surveyed lampposts and generated avenue fixtures.
    const add=(x,z,classic,a)=>{
      const y=w.floor(x,z,null);
      if(classic)candidates.push([x,y+4.092,z]);
      else candidates.push([x-2.06*Math.sin(a),y+7.536,z+2.06*Math.cos(a)]);
    };
    for(const o of w.points.query(p.x,p.z,51)){
      if(o.kind!==2||o.display===false)continue;
      const {x,z}=o.display||o;
      add(x,z,inCentre(x,z),lampAngle(w,x,z));
    }
    for(const o of w.furniture?.query(p.x,p.z,51)||[]){
      if(o.kind==='classic'||o.kind==='lamp')add(o.x,o.z,o.kind==='classic',o.a);
    }
    for(let o of city.sites)if(o.lights&&o.mesh?.visible)candidates.push(...o.lights);
    const range=a=>dist2(p.x,p.z,a[0],a[2]);
    candidates.sort((a,b)=>range(a)-range(b));
    for(let i=0;i<12;i++){
      const node=this.halos[i],v=candidates[i];
      if(v&&range(v)<48*48){
        lamps[i].set(...v);
        node.position.copy(lamps[i]);node.visible=true;
      }else{
        lamps[i].set(0,-5000,0);node.visible=false;
      }
    }
    this.last={x:p.x,z:p.z,t};
  }
}

