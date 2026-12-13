import * as T from 'three';
import {lampHalos,updateLampGrid} from './lampGrid.js';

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
    this.halos=lampHalos(game.mat.uniforms.lampGrid,texture);
    scene.add(this.halos);
    this.siteLights=[];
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
    const {driver,mat,city,atmo}=game;
    const day=atmo.daylight;
    const U=mat.uniforms;
    this.green.visible=game.jobs.racing&&game.jobs.lap.countdown===0;
    this.on=driver.driving&&(game.manualLights??day<.66);
    if(!driver.driving)game.manualLights=undefined;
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
    this.halos.visible=day<.998;
    if(!this.halos.visible)return;
    this.halos.material.opacity=(1-day)*(!game.software&&!game.data.low?.44:.86);

    // Scenery refreshes its instance matrices together. Landmarks can
    // finish streaming independently, even while the player stands still.
    const sites=[];
    for(const site of city.sites)if(site.lights&&site.mesh?.visible)sites.push(site.lights);
    if(this.snapshot===city.scenery.last&&sites.length===this.siteLights.length&&
       sites.every((lights,i)=>lights===this.siteLights[i]))return;
    this.snapshot=city.scenery.last;
    this.siteLights=sites;
    const lights=sites.flat();
    for(const type of Object.values(city.scenery.types)){
      if(!type.lights)continue;
      for(const matrix of type.instances)for(const bulb of type.lights){
        lights.push(this.lightPos.fromArray(bulb).applyMatrix4(matrix).toArray());
      }
    }
    updateLampGrid(U.lampGrid,lights);
    this.halos.geometry.instanceCount=lights.length;
  }
}

