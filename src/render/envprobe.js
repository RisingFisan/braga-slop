import * as T from 'three';

// Real-time 360-degree environment cubemap probe for clearcoat vehicles, shop glass, granite, and indoor floors.
// Uses full 6-face capture on initial frame, teleports, and indoor entry, then amortizes outdoor refreshes 1 face/frame.
export class EnvProbe{
  constructor(renderer,materials){
    this.renderer=renderer;
    this.materials=materials;
    this.enabled=false;
    this.target=null;
    this.cubeCam=null;
    this.lastPos=new T.Vector3(1e9,1e9,1e9);
    this.sweepPos=new T.Vector3();
    this.tmpSkyPos=new T.Vector3();
    this.lastRoom=null;
    this.lastClock=-1e9;
    this.sweepFace=-1;
    this.hasCaptured=false;
  }
  ensureResources(){
    if(this.target)return true;
    const r=this.renderer;
    const gl=r.getContext?.();
    const hf=!!(r.capabilities?.isWebGL2&&(gl?.getExtension?.('EXT_color_buffer_float')||gl?.getExtension?.('EXT_color_buffer_half_float')));
    this.target=new T.WebGLCubeRenderTarget(128,{
      type:hf?T.HalfFloatType:T.UnsignedByteType,
      generateMipmaps:true,
      minFilter:T.LinearMipmapLinearFilter,
      magFilter:T.LinearFilter,
    });
    this.target.texture.name='Braga env probe';
    this.cubeCam=new T.CubeCamera(.25,1400,this.target);
    for(const c of this.cubeCam.children)c.layers.enable(2);
    return true;
  }
  setEnabled(on){
    const next=!!on&&!this.materials.software;
    if(next===this.enabled)return;
    this.enabled=next;
    const u=this.materials.uniforms;
    if(!next){
      if(u.envCube&&this.materials.dummyCube)u.envCube.value=this.materials.dummyCube;
      if(u.envStrength)u.envStrength.value=0;
      if(this.lastRoom?.floorMesh?.material&&this.materials.dummyCube){
        this.lastRoom.floorMesh.material.envMap=this.materials.dummyCube;
        this.lastRoom.floorMesh.material.reflectivity=0;
      }
      this.hasCaptured=false;
      this.sweepFace=-1;
      this.lastPos.set(1e9,1e9,1e9);
      this.lastRoom=null;
      this.lastClock=-1e9;
      this.target?.dispose();
      this.target=null;
      this.cubeCam=null;
    }else{
      this.reset();
    }
  }
  reset(){
    this.hasCaptured=false;
    this.sweepFace=-1;
    this.lastPos.set(1e9,1e9,1e9);
    this.lastRoom=null;
    this.lastClock=-1e9;
  }
  capture(scene,pos,game,room,faces){
    if(!this.ensureResources())return;
    const r=this.renderer,u=this.materials.uniforms;
    const prevAuto=r.shadowMap.autoUpdate;
    const sun=game.atmo?.sun?.shadow,sunFar=game.atmo?.sunFar?.shadow;
    const prevSunNeed=sun?.needsUpdate,prevFarNeed=sunFar?.needsUpdate;
    const prevRT=r.getRenderTarget();
    const prevFace=r.getActiveCubeFace?.()??0;
    const prevMip=r.getActiveMipmapLevel?.()??0;
    const prevXr=r.xr.enabled;
    const sky=game.atmo?.sky;
    if(sky)this.tmpSkyPos.copy(sky.position);
    const prevEnv=u.envCube?.value;
    const prevStrength=u.envStrength?.value??0;
    const prevFollowW=u.followTarget?.value?.w??0;
    const prevOutdoor=u.outdoor.value;
    const prevMarked=game.markers?.group?.visible;
    const prevGuide=game.guide?.mesh?.visible;
    const prevRain=game.weather?.rainMesh?.visible;
    const prevPigeonB=game.pigeons?.bodies?.visible;
    const prevPigeonW=game.pigeons?.wings?.visible;
    const hidden=[];
    if(!room){
      const people=game.traffic?.people;
      if(people)for(let i=0;i<people.length;i++){
        const root=people[i]?.root;
        if(root?.visible){root.visible=false;hidden.push(root)}
      }
      const crowd=game.traffic?.crowd?.group;
      if(crowd?.visible){crowd.visible=false;hidden.push(crowd)}
      const types=game.city?.scenery?.types;
      if(types)for(const k in types){
        const dm=types[k]?.detail?.mesh;
        if(dm?.visible){dm.visible=false;hidden.push(dm)}
      }
    }
    const floor=room?.floorMesh?.material;
    const prevFloorEnv=floor?.envMap;
    const prevFloorRefl=floor?.reflectivity;

    r.xr.enabled=false;
    r.shadowMap.autoUpdate=false;
    if(sun)sun.needsUpdate=false;
    if(sunFar)sunFar.needsUpdate=false;
    if(sky)sky.position.copy(pos);
    if(game.markers?.group)game.markers.group.visible=false;
    if(game.guide?.mesh)game.guide.mesh.visible=false;
    if(game.weather?.rainMesh)game.weather.rainMesh.visible=false;
    if(game.pigeons?.bodies)game.pigeons.bodies.visible=false;
    if(game.pigeons?.wings)game.pigeons.wings.visible=false;
    if(u.envCube&&this.materials.dummyCube)u.envCube.value=this.materials.dummyCube;
    if(u.envStrength)u.envStrength.value=0;
    if(u.followTarget?.value)u.followTarget.value.w=0;
    u.outdoor.value=room?0:1;
    if(floor&&this.materials.dummyCube){
      floor.envMap=this.materials.dummyCube;
      floor.reflectivity=0;
    }

    const tex=this.target.texture;
    const prevMipAuto=tex.mipmapsAutoUpdate;
    try{
      this.cubeCam.position.copy(pos);
      if(faces==='all'){
        this.cubeCam.update(r,scene);
        this.hasCaptured=true;
      }else{
        this.cubeCam.updateMatrixWorld();
        if(this.cubeCam.coordinateSystem!==r.coordinateSystem){
          this.cubeCam.coordinateSystem=r.coordinateSystem;
          this.cubeCam.updateCoordinateSystem();
        }
        tex.mipmapsAutoUpdate=(faces===5)&&prevMipAuto;
        r.setRenderTarget(this.target,faces,0);
        r.render(scene,this.cubeCam.children[faces]);
        if(faces===5){
          tex.needsPMREMUpdate=true;
          this.hasCaptured=true;
        }
      }
    }finally{
      tex.mipmapsAutoUpdate=prevMipAuto;
      r.setRenderTarget(prevRT,prevFace,prevMip);
      r.xr.enabled=prevXr;
      r.shadowMap.autoUpdate=prevAuto;
      if(sun)sun.needsUpdate=prevSunNeed;
      if(sunFar)sunFar.needsUpdate=prevFarNeed;
      if(sky)sky.position.copy(this.tmpSkyPos);
      if(game.markers?.group)game.markers.group.visible=prevMarked;
      if(game.guide?.mesh)game.guide.mesh.visible=prevGuide;
      if(game.weather?.rainMesh)game.weather.rainMesh.visible=prevRain;
      if(game.pigeons?.bodies)game.pigeons.bodies.visible=prevPigeonB;
      if(game.pigeons?.wings)game.pigeons.wings.visible=prevPigeonW;
      for(let i=0;i<hidden.length;i++)hidden[i].visible=true;
      u.outdoor.value=prevOutdoor;
      if(floor){
        floor.envMap=prevFloorEnv;
        floor.reflectivity=prevFloorRefl;
      }
      if(u.envCube)u.envCube.value=this.hasCaptured?this.target.texture:(prevEnv||this.materials.dummyCube);
      if(u.envStrength)u.envStrength.value=this.hasCaptured?1:prevStrength;
      if(u.followTarget?.value)u.followTarget.value.w=prevFollowW;
    }
  }
  update(game){
    if(!this.enabled)return;
    const room=game.visits?.active?game.visits.room:null;
    if(room){
      if(this.lastRoom!==room){
        this.lastRoom=room;
        this.sweepFace=-1;
        this.hasCaptured=false;
        const p=game.camera.position;
        this.lastPos.copy(p);
        this.capture(room.scene,p,game,room,'all');
        if(room.floorMesh?.material&&this.target){
          room.floorMesh.material.envMap=this.target.texture;
          room.floorMesh.material.reflectivity=room.floorReflectivity??.14;
        }
      }
      return;
    }
    this.lastRoom=null;
    const pos=game.camera.position;
    const clock=game.data?.clock??720;
    const d2=pos.distanceToSquared(this.lastPos);
    const clockDelta=Math.abs(clock-this.lastClock);
    const queueBusy=(game.city?.queue?.length??0)>0;

    if(!this.hasCaptured||d2>85*85||clockDelta>30){
      this.sweepFace=-1;
      this.lastPos.copy(pos);
      this.lastClock=clock;
      this.capture(game.scene,pos,game,null,'all');
      return;
    }
    if(this.sweepFace<0){
      if(d2>44*44||(!queueBusy&&(d2>28*28||clockDelta>=8))){
        this.sweepFace=0;
        this.sweepPos.copy(pos);
        this.lastPos.copy(pos);
        this.lastClock=clock;
      }
    }
    if(this.sweepFace>=0){
      const f=this.sweepFace;
      this.capture(game.scene,this.sweepPos,game,null,f);
      this.sweepFace=f===5?-1:f+1;
    }
  }
  dispose(){
    this.target?.dispose();
    this.target=null;
    this.cubeCam=null;
    this.enabled=false;
    this.hasCaptured=false;
  }
}
