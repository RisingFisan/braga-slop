import * as T from 'three';

// Real-time 360-degree environment cubemap probe for clearcoat vehicles, shop glass, granite, and indoor floors.
// Indoor entry uses a full capture. All outdoor updates draw at most one face per frame.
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
    this.faceDelay=0;
    this.hasCaptured=false;
  }
  ensureResources(){
    if(this.target)return true;
    const r=this.renderer;
    const gl=r.getContext?.();
    const hf=!!(r.capabilities?.isWebGL2&&(gl?.getExtension?.('EXT_color_buffer_float')||gl?.getExtension?.('EXT_color_buffer_half_float')));
    this.target=new T.WebGLCubeRenderTarget(this.size||128,{
      type:hf?T.HalfFloatType:T.UnsignedByteType,
      generateMipmaps:true,
      minFilter:T.LinearMipmapLinearFilter,
      magFilter:T.LinearFilter,
    });
    this.target.texture.name='Braga env probe';
    this.cubeCam=new T.CubeCamera(.25,this.size===256?240:165,this.target);
    for(const c of this.cubeCam.children)c.layers.enable(2);
    return true;
  }
  setEnabled(on,fine=false){
    const size=fine?256:128;
    const next=!!on&&!this.materials.software;
    if(next===this.enabled&&this.size===size)return;
    const u=this.materials.uniforms;
    if(this.enabled){
      if(u.envCube&&this.materials.dummyCube)u.envCube.value=this.materials.dummyCube;
      if(u.envStrength)u.envStrength.value=0;
      if(this.lastRoom?.floorMesh?.material&&this.materials.dummyCube){
        this.lastRoom.floorMesh.material.envMap=this.materials.dummyCube;
        this.lastRoom.floorMesh.material.reflectivity=0;
      }
      this.target?.dispose();
      this.target=null;
      this.cubeCam=null;
    }
    this.size=size;
    this.enabled=next;
    this.reset();
  }
  reset(){
    this.hasCaptured=false;
    this.sweepFace=-1;
    this.faceDelay=0;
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
    const prevEconomy=u.economy?.value;
    const prevScanned=u.scanned?.value;
    const hidden=[];
    const hide=o=>{if(o?.visible){o.visible=false;hidden.push(o)}};
    for(const o of [game.markers?.group,game.guide?.mesh,game.weather?.rainMesh,game.pigeons?.bodies,game.pigeons?.wings])hide(o);
    if(!room){
      for(const p of game.traffic?.people||[])hide(p?.root);
      for(const c of game.traffic?.cars||[])hide(c?.root);
      hide(game.traffic?.carBatch?.group);
      hide(game.traffic?.crowd?.group);
      hide(game.city?.scenery?.grass?.mesh);
      hide(game.city?.farBatch?.group);
      hide(game.city?.landscape);
      for(const m of game.city?.skyline?.blocks||[])hide(m);
      const air=game.city?.skyline?.air;
      if(air){
        for(const t of air.tiles?.values()||[]){hide(t.ground);hide(t.roofs);hide(t.forest);hide(t.water);}
        for(const m of air.features?.values()||[])hide(m);
      }
      // The cubemap is sampled through rough reflections. Keep the sky,
      // nearby buildings and ground, skipping distant detail, micro street
      // clutter and shop interiors.
      for(const site of game.city?.sites||[])if(site.indoor||site.d>Math.max(125,site.r*.45))hide(site.mesh);
      for(const tile of game.city?.tiles?.values()||[]){
        if(tile.userData.lod>=2)hide(tile);
        else{
          hide(tile.userData.street);
          if(tile.userData.lod>=1)hide(tile.userData.surface);
        }
      }
      const types=game.city?.scenery?.types;
      if(types)for(const k in types)hide(types[k]?.detail?.mesh);
    }
    const floor=room?.floorMesh?.material;
    const prevFloorEnv=floor?.envMap,prevFloorRefl=floor?.reflectivity;

    r.xr.enabled=false;
    r.shadowMap.autoUpdate=false;
    if(sun)sun.needsUpdate=false;
    if(sunFar)sunFar.needsUpdate=false;
    if(sky)sky.position.copy(pos);
    if(u.envCube&&this.materials.dummyCube)u.envCube.value=this.materials.dummyCube;
    if(u.envStrength)u.envStrength.value=0;
    if(u.followTarget?.value)u.followTarget.value.w=0;
    u.outdoor.value=room?0:1;
    if(!room){
      if(u.economy)u.economy.value=1;
      if(u.scanned)u.scanned.value=0;
    }
    if(floor&&this.materials.dummyCube){floor.envMap=this.materials.dummyCube;floor.reflectivity=0;}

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
        if(faces===5)this.hasCaptured=true;
      }
    }finally{
      tex.mipmapsAutoUpdate=prevMipAuto;
      r.setRenderTarget(prevRT,prevFace,prevMip);
      r.xr.enabled=prevXr;
      r.shadowMap.autoUpdate=prevAuto;
      if(sun)sun.needsUpdate=prevSunNeed;
      if(sunFar)sunFar.needsUpdate=prevFarNeed;
      if(sky)sky.position.copy(this.tmpSkyPos);
      for(let i=0;i<hidden.length;i++)hidden[i].visible=true;
      u.outdoor.value=prevOutdoor;
      if(u.economy&&prevEconomy!==undefined)u.economy.value=prevEconomy;
      if(u.scanned&&prevScanned!==undefined)u.scanned.value=prevScanned;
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
    if(this.lastRoom)this.reset();
    // Above the roofs the surrounding sky supplies the reflection. The street
    // cube becomes obsolete faster than a sweep can complete in fast flight.
    if(game.city?.agl>25){
      if(this.hasCaptured||this.sweepFace>=0)this.reset();
      if(this.materials.uniforms.envStrength)this.materials.uniforms.envStrength.value=0;
      return;
    }
    const pos=game.camera.position;
    const clock=game.data?.clock??720;
    const d2=pos.distanceToSquared(this.lastPos);
    const clockDelta=Math.abs(clock-this.lastClock);
    const queueBusy=(game.city?.queue?.length??0)>0;

    if(d2>85*85||clockDelta>30){
      this.sweepFace=-1;
      this.hasCaptured=false;
      if(this.materials.uniforms.envStrength)this.materials.uniforms.envStrength.value=0;
    }
    if(this.sweepFace<0&&(!this.hasCaptured||d2>44*44||(!queueBusy&&(d2>28*28||clockDelta>=8)))){
      this.sweepFace=0;
      this.faceDelay=0;
      this.sweepPos.copy(pos);
      this.lastPos.copy(pos);
      this.lastClock=clock;
    }
    if(this.sweepFace>=0){
      // After the initial cubemap exists, pace subsequent outdoor sweeps by
      // one breathing frame and avoid stacking on a heavy streaming frame.
      if(this.hasCaptured){
        if(game.city?.lastUpdateMs>4)return;
        if(this.faceDelay>0){this.faceDelay--;return;}
      }
      const f=this.sweepFace;
      this.capture(game.scene,this.sweepPos,game,null,f);
      this.sweepFace=f===5?-1:f+1;
      if(this.hasCaptured)this.faceDelay=1;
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
