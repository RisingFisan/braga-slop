import {RenderContext,uploadSceneTextures} from './render/context.js';
import {buildingRoof} from './vehicles/flight.js';
import {setBusRoute} from './vehicles/bus.js';
import {restartPoint} from './jobs/tours.js';
import {toggleFlight} from './ui/cheats.js';
import {setFlying} from './game/freeflight.js';
import {Visits} from './game/visits.js';
import {WaterView} from './render/water.js';
import {carryRider,vehicleTop,stepOnVehicle} from './vehicles/platforms.js';
import {Pigeons} from './game/motion.js';
import {Album} from './progress/album.js';
import {Football} from './game/football.js';
import {NightLights} from './render/night.js';
import {Guide} from './ui/guide.js';
import {raceway} from './jobs/circuit.js';
import {Refuelling,positionCar} from './game/refuel.js';
import {UrbanTrain} from './vehicles/train.js';
import {Elevador} from './landmarks/funicular.js';
import {inclineStart,inclineEnd} from './world/sites/incline.js';
import * as T from 'three';
import {unpack} from './game/unpack.js';
import {makeMaterials,bakedSky} from './render/surfaces.js';
import {PostFX} from './render/post.js';
import {RoomShadows} from './render/roomShadows.js';
import {IndoorView} from './render/indoorView.js';
import {EnvProbe} from './render/envprobe.js';
import {Weather} from './render/weather.js';
import {WEATHER_ORDER} from './settings/weather.js';
import {Atmosphere} from './render/sky.js';
import {prepareFootprints} from './city/footprints.js';
import {City} from './city/city.js';
import {Campus} from './city/campus.js';
import {TecMaia} from './world/tecmaia.js';
import {campusPlaces,inbound} from './world/sites/tecmaia.js';
import {minhoStop,nearShuttle,outbound} from './world/sites/shuttle.js';
import {sheltered} from './world/sites/minhocenter.js';
import {parkShuttle} from './vehicles/shuttle.js';
import {appearance,startingLook} from './game/looks.js';
import {Driver,HOME,HOME_CAR,disposeVehicle} from './game/drive.js';
import {findParking,fits} from './vehicles/placement.js';
import {Vehicle} from './vehicles/vehicles.js';
import {MODELS,PAINTS,gentleRide} from './vehicles/models.js';
import {HUD} from './ui/hud.js';
import {Input} from './input/input.js';
import {nextStation} from './settings/radio.js';
import {Sound} from './game/audio.js';
import {Traffic} from './vehicles/traffic.js';
import {Navigator} from './world/navigation.js';
import {placesFor,district} from './world/places.js';
import {Jobs} from './jobs/jobs.js';
import {StreetScans} from './render/scans.js';
import {bindPeopleLights,loadPeople,peopleQuality,peopleWarmup} from './render/people.js';
import {loadStreetModels} from './render/models.js';
import {terrainDetail} from './render/hd.js';
import {profile,save} from './progress/profile.js';
import {spend} from './progress/balance.js';
import {applyGraphicsPreset,graphicsDevice,adaptScale,pixelCap,recommendation,TARGETS} from './settings/graphics.js';
import {normaliseTime,timePresetById} from './core/daytime.js';
import {Markers} from './ui/markers.js';
import {distance,clamp} from './core/math.js';

const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function detectGraphics(){
  const coarse=matchMedia('(pointer:coarse)').matches;
  const query=new URL(location.href).searchParams;
  if(query.has('lite'))return {software:true,compact:true};
  if(query.has('full'))return {software:false,compact:coarse};
  const gl=document.createElement('canvas').getContext('webgl2',{powerPreference:'high-performance'});
  if(!gl)return graphicsDevice('',coarse);
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const label=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return graphicsDevice(label,coarse);
}
class Game{
  constructor(){
    this.canvas=document.querySelector('#view');
    const query=new URL(location.href).searchParams;
    this.test=query.has('test');
    this.store=null;
    try{this.store=localStorage}catch{}
    this.album=new Album(this.store);
    const {software,compact}=detectGraphics();
    this.software=software;
    this.data=profile(this.store,compact);
    this.data.appearance=appearance(this.data.appearance??startingLook);
    if(this.test&&!query.has('welcome'))this.data.started=true;
    this.inMainMenu=!this.data.started;
    this.compactDevice=compact;
    if(query.has('low'))applyGraphicsPreset(this.data,'low');
    const wp=query.get('weather');
    if(wp&&WEATHER_ORDER.includes(wp))this.data.weather=wp;
    this.audio=new Sound(this.data);
    this.renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:!this.software,powerPreference:'high-performance'});
    // Skip synchronous gl.getProgramInfoLog / getShaderInfoLog IPC stalls on
    // every program's first use in normal play; graphics/browser checks opt in
    // via ?shaderCheck.
    this.renderer.debug.checkShaderErrors=query.has('shaderCheck');
    this.context=new RenderContext(this.canvas,this.renderer.getContext(),started=>{
      this.last=0;
      this.post?.reset();
      this.roomShadows?.reset();
      this.envProbe?.reset();
      if(started&&!this.hud.screen){this.save();this.open('pause')}
    },()=>{
      this.renderer.resetState();
      this.mat?.restoreSurfaces();
      if(this.atmo)this.atmo.setShadows(!this.software&&this.data.shadows);
      if(this.hud?.screen==='welcome')this.renderWelcome();
    });
    this.renderer.toneMapping=T.NeutralToneMapping;
    this.renderer.toneMappingExposure=1.02;
    this.scene=new T.Scene();
    this.camera=new T.PerspectiveCamera(60,innerWidth/innerHeight,.065,8200);
    this.pixelScale=this.data.renderScale;
    this._lightDir=new T.Vector3();
    this.resize();
    this.frames=0;this.last=0;this.t=0;this.nextSave=8;
  }
  async load(){
    const status=document.getElementById('status');
    const models=Promise.all([loadStreetModels(),loadPeople(this.finePeople())]);
    this.w=unpack();
    this.world=this.w;
    this.places=placesFor(this.w);this.byId=Object.fromEntries(this.places.map(p=>[p.id,p]));
    status.textContent=this.data.language==='pt'?'A preparar as ruas…':'Building the streets…';await nextFrame();
    const outlines=prepareFootprints(this.w.allBuildings);
    await this.context.available();
    const anisotropy=this.renderer.capabilities.getMaxAnisotropy();
    this.mat=makeMaterials(this.software,anisotropy);
    if(!this.software)this.scans=new StreetScans(this.renderer,this.mat.uniforms.streetScan);
    await models;
    bindPeopleLights(this.mat.uniforms);
    await this.context.available();
    this.post=new PostFX(this.renderer,this.mat);
    this.roomShadows=new RoomShadows(this.mat.uniforms);
    this.indoorView=new IndoorView();
    this.atmo=new Atmosphere(this.scene,this.renderer,this.mat,this.data.low);
    this.weather=new Weather(this.scene,this.mat,this.software,this.data.low);
    this.weather.setMode(this.data.weather,true,this.t);
    this.envProbe=new EnvProbe(this.renderer,this.mat);
    this.waterView=new WaterView(this);
    const streets=new T.Group();
    this.scene.add(streets);
    const prepared=await outlines;
    await this.context.available();
    this.preparedFootprints=!!prepared;
    this.city=new City(streets,this.w,this.mat,this.data.low,this.software,prepared,this.renderer);
    this.applyGraphics();
    this.regions={
      braga:{w:this.w,places:this.places,stops:[...this.places,minhoStop],scene:streets,city:this.city,stop:outbound},
      tecmaia:{w:new TecMaia(),places:campusPlaces,stops:campusPlaces,scene:new T.Group(),stop:inbound}
    };
    parkShuttle(streets,this.w,this.mat,outbound);
    const events={
      save:()=>this.save(),
      jump:()=>this.input.rumble(55,.08,.28),step:v=>this.audio.cue('foot',v),
      land:()=>{this.audio.cue('land');this.input.rumble(80,.28,.13)},
      bump:v=>{
        this.audio.cue(v>14?'crash':'bump',v);
        if(this.t<(this.nextImpact??0))return;
        this.nextImpact=this.t+.28;
        const strength=clamp(v/18,.18,1);
        this.input.rumble(65+155*strength,strength,.65*strength);
      },
      car:(entered,c)=>{
        const kind=c.spec.kind;
        const cue=c.spec.bus?'doors':c.spec.flight?'door':kind==='motorcycle'&&entered?'ignition':
          kind==='scooter'&&entered?'power':c.spec.bike?'click':entered?'engine':'door';
        this.audio.cue(cue);
        if(entered)this.input.rumble(95,.32,.16);
        if(entered&&c.spec.flight)this.say('helicopter',c.spec.name,this.input.usingController?'Hold RT to take off':this.input.touch?'Hold Up to take off':'Hold Shift to take off');
        this.hud.refresh();this.follow(true);
      },
      toast:(...args)=>this.hud.toast(...args),discover:(...args)=>this.hud.discover(...args),
      finish:(...args)=>{this.hud.finish(...args);this.audio.cue('finish');this.input.rumble(180,.2,.55)},
      cue:id=>this.audio.cue(id),
      ride:()=>this.funicular(true),
      photo:p=>this.takePhoto(false,p),changed:()=>{this.hud.refresh();this.follow(true);this.save()},
      exchangeCar:(v,old)=>this.traffic?.exchange(v,old),
      board:()=>this.audio.cue('door'),
      dispatch:launch=>this.dispatch(launch),
      doors:site=>{this.markers.board(site);this.audio.cue('doors')},
      visit:p=>this.visits.enter(p),
      penalty:()=>this.football.setup(),
    };
    this.train=new UrbanTrain(streets,this.mat,this.w);
    this.lift=new Elevador(streets,this.mat,this.w);
    this.driver=new Driver(this.scene,this.w,this.mat,this.camera,events,this.data.appearance);
    const model=this.data.model;
    if(model!==0||this.data.paint!==0)this.driver.spawn(model,PAINTS[this.data.paint].color,HOME_CAR);
    this.traffic=new Traffic(this);
    this.pigeons=new Pigeons(streets,this.w,this.mat);
    this.jobs=new Jobs(this.w,this.places,this.data,events);
    this.nav=new Navigator(this.w);
    this.lamps=new NightLights(this);
    this.guide=new Guide(this.scene,this.w);
    this.markers=new Markers(this.scene,this.w,this.mat,this.driver.walker);
    this.football=new Football(this);
    this.visits=new Visits(this);
    this.fuel=new Refuelling(this);
    this.input=new Input(this);
    this.hud=new HUD(this);
    for(const region of Object.values(this.regions))region.w.onDestroy=(obj,context)=>{
      region.city?.breakProp(obj,context);
      const p=this.driver?.position;
      if(p&&Math.hypot(obj.x-p.x,obj.z-p.z)>90)return;
      this.audio.cue('smash',obj.material);
      if(this.t<(this.nextSmash??0))return;
      this.nextSmash=this.t+.16;
      const strength=clamp((context?.impact||0)/18,.2,1);
      this.input.rumble(45+95*strength,strength*.75,.55*strength);
    };
    this.restore();
    this.follow(true);
    this.atmo.update(this.camera,this.driver.position,this.data.clock,0);
    const area=this.w.region==='tecmaia'?'TecMaia':'Braga';
    status.textContent=this.data.language==='pt'?(this.data.location?`A regressar a ${area}…`:'A chegar à Porta Nova…'):(this.data.location?`Returning to ${area}…`:'Arriving at Porta Nova…');await nextFrame();
    const here=this.driver.position;
    await this.context.available();
    this.city.update(here.x,here.z,true,here.agl||0);
    const u=this.mat.uniforms;
    const uploads=uploadSceneTextures(this.renderer,this.context,[
      ()=>[this.driver.walker.torso.material.map],
      ()=>[this.city.landscape?.children[0].material.map],
      ()=>[u.tiles.value],
      ()=>[u.tilesHigh.value],
      ()=>[u.normals.value,u.skyOcclusion.value,u.streetScan.value,u.hdTerrain.value]
    ],nextFrame);
    await this.warmupShaders(false,uploads);
    await this.context.available();
    addEventListener('resize',()=>this.resize());
    addEventListener('pagehide',()=>{this.input.controller.stopRumble();this.save()});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){this.save();this.input.clear()}
      this.last=0;
      this.audio.paused=document.hidden||!!this.hud.screen;this.audio.volume();
    });
    if(this.inMainMenu){
      this.open('welcome');
      document.getElementById('loading').hidden=true;
    }
    this.start=performance.now();
    this.loop=this.loop.bind(this);
    this.loop(this.start);
    if(this.test)window.debugGame=this;
  }
  async warmupShaders(phaseOnly=false,uploads=null){
    const r=this.renderer,blend=this.city?.blend;
    if(!r.compileAsync||this.context.lost)return uploads;
    const generation=this.context.generation;
    const dummy=new T.BufferGeometry();
    dummy.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,0,.5,0],3));
    dummy.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));
    dummy.setAttribute('color',new T.Uint8BufferAttribute([255,255,255,255,255,255,255,255,255],3,true));
    dummy.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1],2));
    dummy.setAttribute('surface',new T.Uint8BufferAttribute([0,0,0],1));
    dummy.setIndex([0,1,2]);
    const extra=new T.Group();
    const add=(mat,recv=true)=>{const m=new T.Mesh(dummy,mat);m.receiveShadow=recv;m.frustumCulled=false;extra.add(m);};
    if(blend?.allowed){
      for(const base of blend.allowed){
        const isFar=base===blend.far||base===blend.front;
        if(!phaseOnly){
          if(!isFar||base===blend.front)add(base,true);
          if(isFar)add(base,false);
        }
        if(!base._hasPhase){
          const phaseMat=blend.stepMaterial(base,1);
          if(!isFar||base===blend.front)add(phaseMat,true);
          if(isFar)add(phaseMat,false);
        }
      }
    }
    const peopleWarm=[];
    const instWarm=[];
    let airWarm=null,terrainMat=null,terrainTex=null;
    if(!phaseOnly&&this.mat.vehicle){
      add(this.mat.vehicle,true);
      const vc=new T.InstancedMesh(dummy,this.mat.vehicle,1);
      vc.setMatrixAt(0,new T.Matrix4());
      vc.setColorAt(0,new T.Color(1,1,1));
      vc.receiveShadow=true;vc.frustumCulled=false;
      instWarm.push(vc);extra.add(vc);
    }
    if(!phaseOnly){
      for(const [morphs,hair] of [[5,false],[3,false],[0,false],[1,true],[0,true]]){
        const m=peopleWarmup(morphs,hair);
        if(m){peopleWarm.push(m);extra.add(m);}
      }
      const cm=this.traffic?.crowd?.meshes?.[0];
      if(cm){
        const cw=new T.InstancedMesh(cm.geometry,cm.material,1);
        cw.setMatrixAt(0,new T.Matrix4());
        instWarm.push(cw);extra.add(cw);
      }
      const fol=this.city?.scenery?.foliage;
      if(fol){
        for(const mat of [fol.core,fol.grass]){
          if(!mat)continue;
          const im=new T.InstancedMesh(dummy,mat,1);
          im.setMatrixAt(0,new T.Matrix4());
          im.receiveShadow=true;
          instWarm.push(im);extra.add(im);
        }
      }
      if(this.mat.terrain){
        terrainTex=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1,T.RGBAFormat);
        terrainTex.needsUpdate=true;
        terrainMat=this.mat.terrain(terrainTex);
        add(terrainMat,true);
      }
      airWarm=this.city?.skyline?.air?.warmupMeshes?.(dummy)||null;
      if(airWarm)for(const m of airWarm.meshes)extra.add(m);
    }
    const prevRT=r.getRenderTarget();
    // Link while the immutable textures upload, but never draw with them
    // before the fences complete or prime a different WebGL generation.
    const waits=[uploads];
    const sz=new T.Vector2();
    try{
      this.camera.updateMatrixWorld(true);
      if(!phaseOnly)this.lamps?.update(this);
      // Issue every compile() synchronously before awaiting so ANGLE compiles
      // all shader programs concurrently instead of stalling serially on first use.
      const usePost=!!(this.post?.enabled&&this.post.supported);
      if(usePost){
        r.getDrawingBufferSize(sz);
        if(sz.x>0&&sz.y>0){
          this.post.ensureOutput(sz.x|0,sz.y|0);
          r.setRenderTarget(this.post.sceneTarget);
        }
        if(!phaseOnly)waits.push(r.compileAsync(this.scene,this.camera,this.scene));
        if(extra.children.length)waits.push(r.compileAsync(extra,this.camera,this.scene));
        if(!phaseOnly&&this.post._mats?.length&&this.post.ldrTarget){
          const postGrp=new T.Group();
          for(const m of this.post._mats)if(m!==this.post.fxaaMat)postGrp.add(new T.Mesh(this.post._geo,m));
          r.setRenderTarget(this.post.ldrTarget);
          waits.push(r.compileAsync(postGrp,this.post._cam,postGrp));
          if(this.post.fxaaMat){
            const fxaa=new T.Mesh(this.post._geo,this.post.fxaaMat);
            r.setRenderTarget(null);
            waits.push(r.compileAsync(fxaa,this.post._cam,fxaa));
          }
        }
      }else{
        r.setRenderTarget(null);
        if(!phaseOnly)waits.push(r.compileAsync(this.scene,this.camera,this.scene));
        if(extra.children.length)waits.push(r.compileAsync(extra,this.camera,this.scene));
        if(this.envProbe?.enabled&&this.envProbe.ensureResources()){
          r.setRenderTarget(this.envProbe.target,0,0);
          if(!phaseOnly)waits.push(r.compileAsync(this.scene,this.camera,this.scene));
          if(extra.children.length)waits.push(r.compileAsync(extra,this.camera,this.scene));
        }
      }
    }finally{
      r.setRenderTarget(prevRT);
    }
    try{
      await Promise.all(waits);
      if(this.context.lost||generation!==this.context.generation)return;
      // compileAsync only links programs; ANGLE D3D11 + GPU drivers defer
      // HLSL->ISA shader/PSO creation until the first draw call. Issue a tiny
      // 4x4 scissored render of the extra warmup variants against this.scene's
      // live lights/shadow defines so handover -phase materials never stall mid-walk.
      if(extra.children.length)this.primeWarmupGroup(extra,!!(this.post?.enabled&&this.post.supported));
      if(!phaseOnly)this.warmupShadowShaders(dummy,peopleWarm);
    }finally{
      dummy.dispose();
      for(const m of peopleWarm){m.skeleton?.dispose();m.geometry.dispose();}
      for(const m of instWarm)m.dispose();
      terrainMat?.dispose();
      terrainTex?.dispose();
      airWarm?.dispose();
    }
  }
  primeWarmupGroup(extra,usePost){
    const r=this.renderer;
    if(!r||this.context?.lost)return;
    const prevRT=r.getRenderTarget();
    const prevAutoClear=r.autoClear;
    const prevShadowAuto=r.shadowMap.autoUpdate;
    const prevShadowNeed=r.shadowMap.needsUpdate;
    const prevViewport=new T.Vector4(),prevScissor=new T.Vector4();
    r.getViewport(prevViewport);
    r.getScissor(prevScissor);
    const prevScissorTest=r.getScissorTest();
    const hidden=[];
    for(const child of this.scene.children){
      if(!child.isLight&&child.visible){child.visible=false;hidden.push(child);}
    }
    const fwd=new T.Vector3(0,0,-1).applyQuaternion(this.camera.quaternion);
    extra.position.copy(this.camera.position).addScaledVector(fwd,2);
    extra.lookAt(this.camera.position);
    extra.traverse(o=>{o.frustumCulled=false;});
    this.scene.add(extra);
    try{
      const target=usePost&&this.post?.sceneTarget?this.post.sceneTarget:null;
      r.shadowMap.autoUpdate=false;
      r.shadowMap.needsUpdate=false;
      r.autoClear=false;
      r.setRenderTarget(target);
      r.setViewport(0,0,4,4);
      r.setScissor(0,0,4,4);
      r.setScissorTest(true);
      r.render(this.scene,this.camera);
    }finally{
      this.scene.remove(extra);
      for(const child of hidden)child.visible=true;
      r.setScissorTest(prevScissorTest);
      r.setScissor(prevScissor);
      r.setViewport(prevViewport);
      r.setRenderTarget(prevRT);
      r.autoClear=prevAutoClear;
      r.shadowMap.autoUpdate=prevShadowAuto;
      r.shadowMap.needsUpdate=prevShadowNeed;
    }
  }
  // compileAsync only warms the main pass. Render a 16x16 depth pass using a
  // light-count-matched shadow scene so Three.js compiles every MeshDepthMaterial
  // variant (skinned morphs, alphaTest cloth, instanced foliage, FrontSide/DoubleSide)
  // at boot or after a shadow-cascade quality change instead of stalling mid-game.
  warmupShadowShaders(dummy=null,peopleWarm=null){
    const r=this.renderer,blend=this.city?.blend;
    if(!r?.shadowMap?.enabled||this.context?.lost)return;
    const ownDummy=!dummy;
    if(ownDummy){
      dummy=new T.BufferGeometry();
      dummy.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
      dummy.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
      dummy.setAttribute('color',new T.Uint8BufferAttribute([255,255,255,255,255,255,255,255,255],3,true));
      dummy.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1],2));
      dummy.setAttribute('surface',new T.Uint8BufferAttribute([0,0,0],1));
      dummy.setIndex([0,1,2]);
    }
    const ownPeople=!peopleWarm;
    if(ownPeople){
      peopleWarm=[];
      for(const [morphs,hair] of [[5,false],[3,false],[0,false],[1,true],[0,true]]){
        const m=peopleWarmup(morphs,hair);
        if(m)peopleWarm.push(m);
      }
    }
    const shadowScene=new T.Scene();
    shadowScene.fog=this.scene.fog;
    const warmLights=[];
    this.scene.traverseVisible(o=>{
      if(!o.isLight||!o.layers.test(this.camera.layers))return;
      const clone=o.clone(false);
      if(clone.target)shadowScene.add(clone.target);
      if(clone.castShadow&&clone.shadow){
        clone.shadow.mapSize.set(16,16);
        clone.shadow.autoUpdate=true;
        clone.shadow.needsUpdate=true;
      }
      shadowScene.add(clone);
      warmLights.push(clone);
    });
    if(!warmLights.some(l=>l.castShadow)){
      if(ownDummy)dummy.dispose();
      if(ownPeople)for(const m of peopleWarm){m.skeleton?.dispose();m.geometry.dispose();}
      return;
    }
    const addShadow=m=>{m.castShadow=true;m.frustumCulled=false;shadowScene.add(m);};
    for(const m of peopleWarm)addShadow(m);
    if(this.mat.main)addShadow(new T.Mesh(dummy,this.mat.main));
    if(blend?.front)addShadow(new T.Mesh(dummy,blend.front));
    if(this.mat.vehicle)addShadow(new T.Mesh(dummy,this.mat.vehicle));
    const frontMat=new T.MeshLambertMaterial({side:T.FrontSide});
    const doubleMat=new T.MeshLambertMaterial({side:T.DoubleSide});
    const alphaMat=new T.MeshLambertMaterial({side:T.DoubleSide,alphaTest:.32});
    const plainGeo=new T.BufferGeometry();
    plainGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
    plainGeo.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3));
    plainGeo.setIndex([0,1,2]);
    addShadow(new T.Mesh(dummy,frontMat));
    let shadowInst=null,vehicleInst=null;
    if(this.mat.main){
      shadowInst=new T.InstancedMesh(dummy,this.mat.main,1);
      shadowInst.setMatrixAt(0,new T.Matrix4());
      addShadow(shadowInst);
    }
    if(this.mat.vehicle){
      vehicleInst=new T.InstancedMesh(dummy,this.mat.vehicle,1);
      vehicleInst.setMatrixAt(0,new T.Matrix4());
      vehicleInst.setColorAt(0,new T.Color(1,1,1));
      addShadow(vehicleInst);
    }
    // Render doubleMat after shadowInst so flipping instancing forces Three.js's
    // shared _depthMaterial to re-evaluate needsProgramChange for DoubleSide.
    addShadow(new T.Mesh(dummy,doubleMat));
    addShadow(new T.Mesh(plainGeo,doubleMat));
    addShadow(new T.Mesh(dummy,alphaMat));
    const rt=new T.WebGLRenderTarget(1,1);
    const prevRT=r.getRenderTarget();
    const prevAuto=r.shadowMap.autoUpdate,prevNeed=r.shadowMap.needsUpdate;
    const prevAutoReset=r.info.autoReset;
    try{
      r.info.autoReset=false;
      r.shadowMap.autoUpdate=true;
      r.shadowMap.needsUpdate=true;
      r.setRenderTarget(rt);
      // Populate shadowScene's light state first so shadowMap.render() inside
      // render() uses the exact same numDirLights/numDirLightShadows cache keys
      // as real gameplay frames instead of 0-light keys.
      r.compile(shadowScene,this.camera);
      r.render(shadowScene,this.camera);
    }finally{
      r.setRenderTarget(prevRT);
      r.shadowMap.autoUpdate=prevAuto;
      r.shadowMap.needsUpdate=prevNeed;
      r.info.autoReset=prevAutoReset;
      for(const l of warmLights)l.shadow?.map?.dispose();
      frontMat.dispose();
      doubleMat.dispose();
      alphaMat.dispose();
      plainGeo.dispose();
      shadowInst?.dispose();
      vehicleInst?.dispose();
      rt.dispose();
      if(ownDummy)dummy.dispose();
      if(ownPeople)for(const m of peopleWarm){m.skeleton?.dispose();m.geometry.dispose();}
    }
  }
  switchRegion(id){
    if(id===this.w.region)return;
    const next=this.regions[id],d=this.driver;
    if(d.driving)d.exit(true);
    if(!next.city){
      next.city=new Campus(next.scene,next.w,this.mat,this.data.low,this.software);
      parkShuttle(next.scene,next.w,this.mat,next.stop);
    }
    this.scene.remove(this.regions[this.w.region].scene);
    this.scene.add(next.scene);
    this.city=next.city;
    this.mat.indoor.setFixtures(this.city.sites.flatMap(site=>site.indoorLights||[]));
    this.city.cullWalls=!this.data.shadows&&!this.data.reflections;
    this.city.quality(this.data.low,this.data.distance,this.data.vegetation);
    this.w=this.world=d.w=this.traffic.w=this.guide.w=this.markers.w=this.jobs.world=next.w;
    d.home=next.w.entry||HOME;
    d.external=[];
    this.places=this.jobs.places=next.places;
    this.byId=Object.fromEntries(this.places.map(p=>[p.id,p]));
    this.jobs.pin=null;
    this.nav=new Navigator(this.w);
    this.visits.near=this.fuel.near=null;
    this.hud.regionChanged(next);
  }
  get shuttle(){
    const stop=this.regions[this.w.region].stop;
    return !this.jobs.locked&&!this.visits.active&&nearShuttle(this.driver,stop)?stop:null;
  }
  restore(){
    const d=this.driver,l=this.data.location;
    if(l?.region==='tecmaia'&&!this.jobs.locked)this.switchRegion('tecmaia');
    const w=this.w;
    const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.a)
      &&p.x>w.bounds[0]&&p.z>w.bounds[1]&&p.x<w.bounds[2]&&p.z<w.bounds[3]&&(!w.boundary||w.contains(p.x,p.z));
    d.runSpeed=this.data.runSpeed;
    if(l&&valid(l.foot)&&valid(l.car)){
      const f=l.foot,c=l.car;
      const model=Number.isInteger(c.model)&&MODELS[c.model]?c.model:this.data.model;
      const paint=Number.isInteger(c.color)?c.color:PAINTS[this.data.paint].color;
      const wet=l.wet&&w.hydro.swimmable(f.x,f.z);
      const point=w.water(f.x,f.z)&&!wet&&!Number.isInteger(f.level)?HOME:f;
      d.travel(point.x,point.z,point.a,false,point.level);
      const road=Number.isInteger(c.level)&&w.infra.pick(c.x,c.z,c.level,.15);
      const slot=road||MODELS[model].flight||fits(w,MODELS[model],c.x,c.z,c.a,[],c.level)?c:findParking(w,c,MODELS[model],[],true);
      d.spawn(model,paint,slot,!!l.driving);
      if(d.car.spec.bus&&this.jobs.active?.route){
        const {line,destination}=this.jobs.active.route;
        setBusRoute(d.car,line,destination);d.car.busLoad=this.data.stage;
      }
      if(!l.driving&&wet){d.swimming=true;d.foot(0,{},point.a)}
      if(!l.driving&&l.roof){
        const y=vehicleTop(d.car,d.p.x,d.p.z);
        if(y!==null)stepOnVehicle(d,w.floor(d.p.x,d.p.z,d.p.level),y,y,true);
      }
      if(!l.driving&&l.top){
        const t=l.buildingRoof?buildingRoof(w,f.x,f.z):w.walkTop(d.p.x,d.p.z,d.p.level);
        if(t){
          if(l.buildingRoof)Object.assign(d.p,{x:f.x,z:f.z,level:null});
          d.p.y=t.y;d.top=t.c;d.jump=0;d.vy=0;
          d.walker.place(d.p.x,d.p.y+.024,d.p.z,d.p.a);
        }
      }
      if(!l.driving&&Number.isFinite(l.altitude)&&!l.inside&&!this.jobs.racing){
        d.p.a=f.a;setFlying(d,true,{...f,y:l.altitude});
      }
      if(Number.isFinite(l.yaw))d.yaw=l.yaw;
      if(Number.isFinite(l.pitch))d.pitch=clamp(l.pitch,-.8,.85);
      d.updateCamera(0,{},true);
    }else if(w.entry)d.travel(w.entry.x,w.entry.z,w.entry.a);
    if(this.jobs.racing){
      const lap=this.jobs.lap;
      lap.begin(d,clamp(this.data.lapDistance||0,0,lap.course.length-1.6));
    }
    this.traffic.reset();this.hud.refresh();
    const indoors=l?.inside;
    if(indoors&&!d.driving&&!this.jobs.locked){
      const p=this.visits.food.byId.get(indoors.id);
      if(p&&distance(p,d.p)<6)this.visits.enter(p,indoors);
    }
  }
  save(){
    const d=this.driver,c=d.car;
    const at=p=>({x:p.x,z:p.z,a:p.a,level:p.level??null});
    const p=d.ride?.dest??(d.ride?(d.ride.up?inclineEnd:inclineStart):d.p);
    const indoor=this.visits?.active?this.visits:null;
    const inside=indoor?.activities.work?.m||indoor?.player;
    this.data.location={
      region:this.w.region,
      inside:indoor?{id:indoor.stop.id,x:inside.x,z:inside.z,a:inside.a}:null,
      altitude:d.flying?d.p.y:undefined,
      foot:at(d.seated||p),car:{...at(c),model:c.model,color:c.color,altitude:c.spec.flight&&c.airborne?c.y:undefined},driving:d.driving,wet:d.swimming||d.wading,roof:!d.driving&&d.support===c,top:!d.driving&&!!d.top,buildingRoof:!d.driving&&!!d.top?.floors,
      yaw:indoor?indoor.outside.yaw:d.ride?p.a:d.yaw,pitch:indoor?indoor.outside.pitch:d.ride ? .058 : d.pitch
    };
    this.saved=save(this.data,this.store);
  }
  finePeople(){
    return !this.software&&this.data.textures>=2&&this.renderer.capabilities.maxTextureSize>=4096;
  }
  textureQuality(){
    const atlas=peopleQuality(this.finePeople());
    if(!this.scans)return atlas;
    const u=this.mat.uniforms;
    this.scans.quality(this.data);
    if(!this.data.textures){
      u.hdTerrain.value?.dispose();
      u.hdTerrain.value=null;
      u.scanned.value=0;
    }else if(!u.hdTerrain.value&&!this.terrainPending){
      this.terrainPending=terrainDetail(this.renderer.capabilities.getMaxAnisotropy()).then(map=>{
        if(!this.data.textures)return map.dispose();
        u.hdTerrain.value=map;
        u.scanned.value=1;
      }).finally(()=>{this.terrainPending=null});
    }
    return Promise.all([atlas,this.terrainPending,this.scans.pending]);
  }
  applyGraphics(){
    const s=this.data,detail=this.city.low!==s.low||this.city.compact!==(this.software&&s.low||s.distance===0);
    const prevSh=!!this.renderer?.shadowMap?.enabled,prevCsm=!!this.atmo?.sunFar?.castShadow,prevPost=!!this.post?.enabled;
    this.pixelScale=s.renderScale;
    this.sampleMs=this.sampleCount=this.deadline=0;
    this.post.configure(s);
    this.post.setEnabled(!this.software&&s.effects);
    this.mat.coverage(this.post.enabled?this.post.maxSamples>0:!!this.renderer.getContext().getContextAttributes()?.antialias);
    this.atmo.quality(s.shadowTier===0,s.shadowTier===2);
    this.mat.uniforms.economy.value=s.low?1:0;
    this.texturesReady=this.textureQuality().catch(e=>console.warn(e));
    const sky=this.mat.uniforms.skyOcclusion;
    if(s.low||this.software){
      sky.value?.dispose();
      sky.value=null;
    }else if(!sky.value)sky.value=bakedSky();
    this.atmo.uniforms.cloudDetail.value=s.effects&&!this.software?1:0;
    this.city.cullWalls=!s.shadows&&!s.reflections;
    this.atmo.setShadows(!this.software&&s.shadows);
    this.weather.quality(!s.rainDetail);
    this.envProbe.setEnabled(!this.software&&!!s.reflections,s.distance===4);
    this.city.quality(s.low,s.distance,s.vegetation);
    if(detail)this.traffic?.reset();
    if(this.start&&(prevSh!==!!this.renderer?.shadowMap?.enabled||prevCsm!==!!this.atmo?.sunFar?.castShadow||prevPost!==!!this.post?.enabled)){
      this.warmupShaders().catch(()=>{});
    }
    this.resize();
  }
  measureFrame(ms){
    const s=this.data;
    if((!s.adaptive&&(this.suggested||s.limiter))||this.frames<40||ms>150||this.city.queue.length>10)return;
    this.sampleMs+=ms;
    this.sampleCount++;
    if(this.sampleMs<1800)return;
    const mean=this.sampleMs/this.sampleCount;
    this.sampleMs=this.sampleCount=0;
    if(!this.suggested&&!s.limiter)this.suggested=recommendation(mean,this.software,this.compactDevice);
    if(!s.adaptive)return;
    const fps=Math.min(TARGETS[s.target],TARGETS[s.limiter-1]||Infinity);
    const scale=adaptScale(this.pixelScale,s.renderScale,mean,fps);
    if(scale!==this.pixelScale){this.pixelScale=scale;this.resize()}
  }
  setWeather(mode,instant=true){
    const valid=WEATHER_ORDER.includes(mode)?mode:'clear';
    this.data.weather=valid;
    this.weather?.setMode(valid,instant,this.t);
    this.weather?.sync(!!this.visits?.active||sheltered(this.w,this.driver?.position));
    if(instant&&this.atmo&&!this.visits?.active){
      this.atmo.update(this.camera,this.driver.position,this.data.clock,this.t,this.weather);
      this.lamps?.update(this);
      this.waterView?.update();
    }
    this.save();
  }
  setTimeOfDay(time){
    this.data.clock=normaliseTime(time);
    this.data.cycle=false;
    this.save();
  }
  resize(){
    this.camera.aspect=innerWidth/innerHeight;
    this.camera.updateProjectionMatrix();
    const cap=pixelCap(this.data,this.software,this.motionResolution);
    // Temporal reconstruction resolves to display resolution from a smaller HDR pass.
    const temporal=this.post?.enabled&&this.data.smoothing===2;
    if(this.post)this.post.inputScale=temporal?this.pixelScale:1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2.0,cap/Math.max(innerWidth,innerHeight))*(temporal?1:this.pixelScale));
    this.renderer.setSize(innerWidth,innerHeight,false);
    if(this.hud?.screen==='welcome')this.renderWelcome();
    if(this.hud?.screen==='map')this.hud.map.draw();
    if(this.hud?.screen==='garage')this.hud.showGarage();
    if(this.hud?.screen==='character')this.hud.wardrobe.render();
  }
  info(){
    return {...this.renderer.info.render,...this.renderer.info.memory,frames:this.frames,ms:performance.now()-this.start,queue:this.city.queue.length};
  }
  follow(force=false,dt=0){
    if(this.jobs.racing){
      this.jobs.lap.guide(this.driver.position,this.nav,this.jobs.target);
      return;
    }
    const d=this.driver,p=d.position;
    if(d.driving&&p.spec.bus&&this.jobs.step?.kind==='bus'&&
      this.jobs.active.route.guide(p,this.nav,this.jobs.target,this.data.stage))return;
    if(d.flying||d.driving&&p.spec.flight){
      const target=this.jobs.target;
      this.nav.route=target?[{x:p.x,z:p.z},target]:[];
      this.nav.left=target?distance(p,target):0;
      this.nav.target=target;this.nav.driving='air';
      return;
    }
    this.nav.update(p,this.jobs.target,d.driving&&!gentleRide(p.spec),dt,force);
  }
  renderWelcome(){
    this.camera.updateMatrixWorld(true);
    if(!this.visits.active)this.atmo.update(this.camera,this.driver.position,this.data.clock,this.t,this.weather);
    this.renderView(this.visits.room?.scene||this.scene,this.camera);
  }
  open(screen){
    this.input.unlock(true);this.hud.open(screen);this.input.clear();this.audio.paused=true;this.audio.volume();
    if(screen==='welcome')this.renderWelcome();
  }
  resume(){
    if(this.inMainMenu){this.open('welcome');return}
    this.last=0;this.hud.close();this.input.clear();this.input.restoreCursor();this.audio.paused=false;this.audio.volume();this.save();
  }
  say(ic,title,text){this.hud.toast(ic,title,text)}
  nearStation=()=>{
    if(!this.byId.funicular)return false;
    const p=this.driver.p;
    return distance(p,this.byId.funicular)<7.5||distance(p,inclineEnd)<10.3;
  };
  funicular(up) {
    if(this.driver.ride||this.driver.driving)return;
    this.lift.ride(this,up);
    this.audio.cue('bell');this.input.clear();
    this.say('mountain','Elevador do Bom Jesus',up?'Riding up to the sanctuary':'Returning to the lower station');
  }
  dispatch(launch){
    const d=this.driver;
    this.input.clear();
    d.mode=0;d.zoom=1;
    const paint=launch.model===d.car.model?d.car.color:PAINTS[this.data.paint].color;
    d.spawn(launch.model,paint,launch,true);
    if(d.car.spec.bus&&this.jobs.active?.route){
      const {line,destination}=this.jobs.active.route;
      setBusRoute(d.car,line,destination);d.car.busLoad=this.data.stage;
    }
    const p=d.car;
    this.traffic.reset();
    this.city.update(p.x,p.z,true,p.spec.flight?p.agl:0);
    this.follow(true);
  }
  jumpTo(p){
    if(!p||this.jobs.locked||this.driver.ride)return false;
    this.football.leave();
    this.visits.leave(true);this.visits.preferred=p.business?p.id:null;
    const d=this.driver,returning=d.driving;
    this.switchRegion(p.region||'braga');
    const driveJob=p.grid||p.id==='circuit';
    if(driveJob&&(d.car.spec.flight||d.car.spec.bus||d.car.spec.bike&&
      (p.id==='circuit'||gentleRide(d.car.spec)||this.jobs.active?.type==='Taxi'))){
      // A regular car is available at the start of car-only jobs, even
      // when the last free-roam vehicle was too large or could fly.
      d.spawn(0,PAINTS[this.data.paint].color,p,false);
      d.walker.root.visible=true;
    }
    this.driver.travel(p.x,p.z,p.a??HOME.a,true,p.level);
    if(p.pitch){this.driver.pitch=p.pitch;this.driver.updateCamera(0,{},true)}
    if(p.grid&&p.id!=='circuit'&&fits(this.w,this.driver.car.spec,p.x,p.z,p.a)){
      // For a mission start put the selected vehicle on the marked stretch of road.
      const car=this.driver.car;
      const side=car.spec.w*.5+1.12;
      for(const sign of [-1,1]){
        const x=p.x+sign*side*Math.cos(p.a),z=p.z+sign*side*Math.sin(p.a);
        if(this.w.water(x,z)||this.w.blocked(x,z,.46))continue;
        car.set(p.x,p.z,p.a,this.w);
        this.driver.travel(x,z,p.a-sign*1.14,false);
        break;
      }
    }
    if(p.kind==='fuel'){
      positionCar(this.w,d,p,returning);this.fuel.next=0;
    }
    if(p.id==='via'&&!this.driver.car.spec.flight){
      const d=this.driver,angle=2.717,offset=1.997;
      d.car.set(p.x,p.z,angle,this.w,0);
      d.travel(p.x+offset*Math.cos(angle)+Math.sin(angle)*1.458,p.z+offset*Math.sin(angle)-Math.cos(angle)*1.458,angle+.064,false,0);
      d.pitch=-.143;d.updateCamera(0,{},true);
    }
    if(p.id==='circuit'){
      const point=this.byId.circuit;
      this.driver.travel(point.x,point.z,point.a,false);
      const grid=raceway(this.w).at(-23);
      this.driver.car.set(grid.x,grid.z,grid.a,this.w);
    }
    if(this.jobs.step?.kind==='kick'&&this.jobs.step.point.id===p.id&&distance(this.jobs.step.point,p)<1){
      this.driver.travel(p.x-1.6*Math.sin(p.a),p.z+1.6*Math.cos(p.a),p.a,false);
      this.driver.pitch=-.11;this.driver.updateCamera(0,{},true);
    }
    if(!this.driver.car.spec.flight&&(p.id==='arco'||p===HOME))this.driver.car.set(HOME_CAR.x,HOME_CAR.z,HOME_CAR.a,this.w);
    if(this.jobs.pin&&this.jobs.step?.point&&distance(this.jobs.step.point,p)<1)this.jobs.route(null);
    this.jobs.elapsedDiff=0;this.hud.lastRoad=0;this.hud.el.discovery.hidden=true;
    this.city.update(p.x,p.z,true);this.traffic?.reset();
    this.hud.refresh();
    this.follow(true);
    this.resume();
    this.say('pin',p.name||'Arco da Porta Nova',district(p.x,p.z,this.w));
    this.audio.cue('marker');
    return true;
  }
  command(cmd){
    const {driver:d,hud:h,input:i,jobs:j,data:s}=this;
    const screen=h.screen;
    if(cmd==='welcome'&&screen==='pause'&&!this.inMainMenu){
      this.save();
      this.inMainMenu=true;
      this.open('welcome');return;
    }
    if(this.inMainMenu){
      if(cmd==='startGame'&&screen==='welcome'){
        this.inMainMenu=false;s.started=true;this.audio.unlock();this.resume();return;
      }
      if(cmd==='welcome'||cmd==='resume'||cmd==='pause'){
        if(screen!=='welcome')this.open('welcome');
        return;
      }
      if(['map','jobs','garage','help','recover','postcard','seeAlbum','home','cheats','album'].includes(cmd))return;
    }
    if(cmd==='sound'){
      s.muted=!s.muted;this.audio.unlock();this.audio.volume();h.sound();
      if(screen==='pause')h.options();this.save();return;
    }
    if(cmd==='connectUSB'&&s.vibration){
      const status=h.el.subPane.querySelector('#rumbleStatus');
      if(!status)return;
      status.hidden=false;
      status.textContent=h.lang.text('Select your DualSense in the browser.');
      i.controller.connectUSB().then(result=>{
        status.textContent=h.lang.text(result);
        status.scrollIntoView({block:'nearest'});
      });
      return;
    }
    if(cmd==='vibration'){
      s.vibration=!s.vibration;
      if(!s.vibration)i.controller.stopRumble();
      h.options('vibration');this.save();return;
    }
    if(cmd==='mouseLook'){
      s.mouseLook=!s.mouseLook;i.cursor();
      if(!s.mouseLook)i.unlock();
      if(screen==='pause')h.options();
      else if(!screen)this.say('camera','Mouse look',s.mouseLook?'Move the mouse to look around':'Drag to look around');
      this.save();return;
    }
    if(cmd==='hud'){
      if(screen==='pause'&&h.el.subPane.querySelector('.hudSettings'))this.resume();
      else{if(screen!=='pause')this.open('pause');h.display.settings()}
      return;
    }
    if(cmd==='seeAlbum'){this.open('pause');h.album();return}
    if(cmd==='options'){if(screen!=='pause')this.open('pause');else h.options();return}
    if(!screen&&cmd==='toggleFlight'){toggleFlight(this);return}
    if(!screen&&d.flying&&['context','use','vehicle'].includes(cmd)){
      this.say('cheats','Flying mode',i.usingController?'Press ↑ to land before interacting.':i.touch?'Tap Land to interact.':'Press Y to land before interacting.');
      return;
    }
    if(cmd==='pause'&&screen==='map'&&h.el.mapLegend.open){h.el.mapLegend.open=false;return}
    if(cmd==='resume'||cmd==='pause'&&screen||screen&&cmd===screen&&['jobs','map','help','garage','character'].includes(cmd)){
      this.resume();return;
    }
    if(['map','jobs','garage','pause','help','character'].includes(cmd)){
      this.audio.cue('click');this.open(cmd);return;
    }
    if(screen){
      if(this.visits.choose(cmd)||this.fuel.choose(cmd))return;
      switch(cmd){
        case 'cheats':h.cheats();break;
        case 'pins':s.pins=!s.pins;h.options('pins');break;
        case 'database':case 'licenses':{
          const map=cmd==='database';
          const payload=map?Uint8Array.from(atob(document.getElementById('city').textContent.trim()),c=>c.charCodeAt(0)):document.getElementById('notices').textContent;
          const link=document.createElement('a');
          link.href=URL.createObjectURL(new Blob([payload],{type:map?'application/gzip':'text/plain;charset=utf-8'}));
          link.download=map?'city.json.gz':'Braga-credits-and-licenses.txt';link.click();
          setTimeout(()=>URL.revokeObjectURL(link.href),30000);break;
        }
        case 'album':h.album();break;
        case 'backOptions':h.options();break;
        case 'language':h.language();this.save();break;
        case 'presetPotato':case 'presetUltra':case 'presetLow':case 'presetBalanced':case 'presetHigh':
          applyGraphicsPreset(s,cmd.slice(6).toLowerCase());
          this.applyGraphics();this.save();h.options(cmd);break;
        case 'weatherClear':case 'weatherOvercast':case 'weatherWet':case 'weatherRain':case 'weatherStorm':case 'weatherAuto':{
          const mode=cmd.slice(7).toLowerCase();
          this.setWeather(mode,!!this.hud?.screen);
          h.options(cmd);break;
        }
        case 'shadows':s.shadows=!s.shadows;this.applyGraphics();this.save();h.options('shadows');break;
        case 'effects':s.effects=!s.effects;this.applyGraphics();this.save();h.options('effects');break;
        case 'cycle':s.cycle=!s.cycle;h.options('cycle');break;
        case 'timeMorning':case 'timeNoon':case 'timeGolden':case 'timeNight':{
          const preset=timePresetById(cmd.slice(4).toLowerCase());
          if(!preset)break;
          this.setTimeOfDay(preset.time);this.audio.cue('click');
          if(h.el.subPane.querySelector('.timeSettings'))h.timeSettings(cmd);else h.options(cmd);
          break;
        }
        case 'clock':h.timeSettings();break;
        case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())?.catch(()=>{});break;
        case 'in':h.map.scale(1.46);break;
        case 'out':h.map.scale(1/1.46);break;
        case 'fit':h.map.fit();break;
        case 'locate':h.showRegion(this.w.region);h.map.center(d.position);break;
        case 'unselect':h.unselect();break;
        case 'missionMap':if(j.step)h.select({...j.step.place,...j.step.point,name:j.step.name});break;
        case 'route':
          if(!h.map.local)return;
          this.visits.preferred=h.selection?.business?h.selection.id:null;this.visits.leave(true);j.route(h.selection);this.resume();break;
        case 'unpin':j.route(null);this.resume();break;
        case 'travel':this.jumpTo(h.selection);break;
        case 'takeJob':
          this.visits.leave(true);j.start(h.focusJob);
          if(this.w.region==='tecmaia')this.jumpTo(minhoStop);
          else this.resume();
          break;
        case 'roam':j.start(null);this.resume();break;
        case 'jobMap':{
          const job=j.list.find(v=>v.id===h.focusJob);
          const step=job.steps[job===j.active?s.stage:0];
          this.open('map');h.showRegion('braga');h.select({...step.point,name:step.name});break;
        }
        case 'takeCar':{
          if(j.locked||d.ride)return;
          this.football.leave();
          const model=h.model,price=s.cars.includes(model)?0:MODELS[model].price;
          if(!spend(s,price))return;
          if(!s.cars.includes(model))s.cars.push(model);
          this.visits.leave(true);
          s.model=model;s.paint=h.paint;
          const point={x:d.position.x,z:d.position.z,a:d.position.a,level:d.position.level};
          const local=Number.isInteger(d.position.level)&&!MODELS[model].flight&&
            this.w.infra.pick(point.x,point.z,d.position.level,.83);
          const spot=local&&!local.route.walk&&local.width>MODELS[model].w*.6?
            {x:local.x,z:local.z,a:local.dir,level:local.route.id}:findParking(this.w,point,MODELS[model],d.external,true);
          d.spawn(model,PAINTS[s.paint].color,spot,true);
          this.city.update(spot.x,spot.z,true);
          this.traffic.reset();this.resume();
          const spec=d.car.spec;
          if(!spec.flight)this.say(spec.kind||'car',spec.name,spec.bike?'Ready to ride':'Ready to drive');
          break;
        }
        case 'recover':case 'home':case 'postcard':this.resume();this.command(cmd);break;
      }
      return;
    }
    if(cmd==='radio'){
      const station=nextStation(s.radio);
      s.radio=station.id;
      this.audio.unlock();this.audio.volume();this.save();
      const detail=s.muted?'Sound muted (B)':!s.radioVolume?'Radio volume 0%':this.audio.radio?.title;
      this.say('sound',s.radio==='off'?'Radio off':station.name,s.radio==='off'?'Cycle radio stations (T)':detail||'Radio');
      return;
    }
    if(this.visits.room&&this.visits.command(cmd))return;
    if(this.football.active&&cmd!=='postcard'){
      this.football.command(cmd);return;
    }
    if(d.ride&&cmd!=='postcard'){
      if(cmd==='camera'&&d.ride.rail)d.ride.cab=!d.ride.cab;
      if((cmd==='context'||cmd==='use')&&d.ride.elapsed>.54)(d.ride.rail?this.train:this.lift).step(this,d.ride.duration);
      return;
    }
    if((cmd==='context'||cmd==='use'||cmd==='vehicle')&&this.shuttle){
      this.audio.cue('doors');
      this.jumpTo(this.w.region==='braga'?campusPlaces[0]:minhoStop);
      return;
    }
    switch(cmd){
      case 'vehicle':
        if(d.driving&&d.car.boardTime>0)break;
        if(j.racing&&d.driving){this.say('timer','Lap in progress','Finish the lap or choose Free roam in Jobs.');break}
        if(d.driving)d.exit();
        else if(!d.enter())this.say('car','No vehicle nearby','Get closer to a stopped vehicle or open the garage with G.');
        break;
      case 'context':case 'use':
        if(d.seated){d.stand();break}
        if(j.interact(d))break;
        if(!d.driving&&this.nearStation()){this.funicular(d.p.x<3800);break}
        if(this.train.nearby(this)){this.train.board(this,this.train.nearby(this));break}
        if(this.fuel.use())break;
        if(this.visits.tryDoor())break;
        if(d.useLift()){this.audio.cue('doors');break}
        if(d.sit())break;
        if(d.driving&&d.car.spec.bus&&!j.canAct(d)){this.command('doors');break}
        if(d.nearby)this.command('vehicle');
        else if(cmd==='context'&&d.driving&&j.canAct(d)?.key==='F')d.exit();
        else if(j.canAct(d)?.message)this.say('pin',j.canAct(d).message,j.step.name);
        else if(j.target)this.say('pin',j.target.name,'Follow the gold marker to your destination.');
        else this.open('jobs');
        break;
      case 'doors':
        if(d.driving&&d.car.spec.bus&&!d.car.boardTime){
          if(j.step?.kind==='bus'&&j.interact(d))break;
          if(Math.abs(d.car.speed)>.5){this.say('bus','Stop at the kerb','Open doors');break}
          d.car.speed=0;d.car.doorsOpen=!d.car.doorsOpen;
          this.audio.cue('doors');h.display.change();
        }
        break;
      case 'camera':d.cycleCamera();break;
      case 'jump':i.bufferJump=true;break;
      case 'horn':if(d.driving)this.audio.cue('horn',d.car.spec.kind);break;
      case 'recover':
        if(j.racing){j.lap.recover(d,s);this.follow(true);break}
        if(j.active?.par&&j.locked)s.elapsed+=5;
        if(j.locked&&j.active.route){
          this.dispatch(j.active.route.recover(d.position,s.stage));this.save();break;
        }
        if(j.locked&&(j.active.id==='sky'||j.active.id==='este')){
          this.dispatch(restartPoint(j.active,s.stage,d.car.model));this.save();break;
        }
        d.recover();this.city.update(d.position.x,d.position.z,true);
        this.follow(true);this.say('car','Back on the road',d.car.spec.name);break;
      case 'home':
        if(j.locked){this.say('pin','Finish or leave your current job','Fast travel is unavailable on this drive.');break}
        this.jumpTo(HOME);break;
      case 'postcard':this.takePhoto(true);break;
      case 'lookback':d.yaw+=Math.PI;d.moveDelay=1.6;break;
      case 'lights':
        if(d.driving){
          this.manualLights=!this.lamps.on;
          this.say('car','Headlights',this.manualLights?'On':'Off');
        }
        break;
    }
  }
  renderView(scene,camera){
    const outdoor=!this.visits?.active;
    const inside=!outdoor||sheltered(this.w,this.driver.position);
    const lightWalker=body=>body.roomLighting(this.mat.indoor,!outdoor||sheltered(this.w,body.root.position));
    lightWalker(this.driver.walker);
    if(outdoor)for(const {body,root,far} of this.traffic.people)if(root.visible&&!far)lightWalker(body);
    this.mat.uniforms.outdoor.value=outdoor?1:0;
    this.roomShadows.update(this,scene,inside);
    const view=inside&&camera.isPerspectiveCamera?this.indoorView:null;
    const cars=outdoor&&(view||this.w.region==='tecmaia')?this.traffic.carBatch:null;
    try{
      view?.apply(this,camera);
      cars?.selectView(camera,view);
      this.drawView(scene,camera,inside);
    }finally{
      cars?.restoreView();
      view?.restore();
    }
  }
  drawView(scene,camera,inside){
    if(this.post?.enabled){
      const sun=this.atmo.sun;
      this._lightDir.copy(sun.position).sub(sun.target.position).normalize();
      this.post.render(scene,camera,{
        outdoor:!inside,
        daylight:this.mat.uniforms.daylight.value,
        amber:this.mat.uniforms.amber.value,
        sunDirection:this.mat.uniforms.sunDirection.value,
        lightDirection:this._lightDir,
        sunIntensity:sun.intensity,
        weather:this.weather,
        gameTime:this.t,
      });
    }else{
      this.renderer.setRenderTarget(null);
      this.renderer.render(scene,camera);
    }
  }
  takePhoto(download,place=null){
    const {scene,camera,driver}=this;
    const visible=driver.walker.root.visible,marked=this.markers.group.visible;
    driver.walker.root.visible=false;this.markers.group.visible=false;
    const guide=this.guide.mesh.visible;this.guide.mesh.visible=false;
    const rot=camera.rotation.clone();
    const reticle=this.football.reticle.visible;
    this.football.reticle.visible=false;
    if(place){
      const desired=Math.atan2(place.tx-camera.position.x,camera.position.z-place.tz);
      camera.rotation.set(place.pitch??.086,-desired,0);
    }
    this.renderView(this.visits.room?.scene||scene,camera);
    let source=this.renderer.domElement,can=document.createElement('canvas'),g=can.getContext('2d');
    can.width=source.width;can.height=source.height;
    g.drawImage(source,0,0);
    const x=can.width*.037,h=can.height;
    let grad=g.createLinearGradient(0,.68*h,0,h);grad.addColorStop(0,'#11212c00');grad.addColorStop(1,'#0e1e29bb');
    g.fillStyle=grad;g.fillRect(0,0,can.width,h);
    g.font='italic 900 '+Math.round(h*.077)+'px "Barlow Condensed"';g.fillStyle='white';g.fillText(this.w.region==='tecmaia'?'TECMAIA':'BRAGA',x,.908*h);
    g.font='800 '+Math.round(h*.022)+'px Manrope';g.fillStyle='#ffce55';
    const title=place?.name||this.visits.stop?.name||this.hud.el.roadName.textContent||'Braga';
    g.fillText(title+'  ·  PORTUGAL',x,.952*h,can.width*.594);
    g.font='600 '+Math.max(9,Math.round(h*.012))+'px Manrope';g.textAlign='right';g.fillStyle='#d5dad7';
    g.fillText('Map data © OpenStreetMap contributors',can.width-x,.951*h,can.width*.315);
    driver.walker.root.visible=visible;this.markers.group.visible=marked;camera.rotation.copy(rot);
    this.guide.mesh.visible=guide;this.football.reticle.visible=reticle;
    const card=this.album.add(title,can);
    if(!download)this.hud.peek(card);
    this.hud.flash();this.audio.cue('camera');
    this.lastShot=can;
    if(download){
      const link=document.createElement('a');link.download='Braga-'+Date.now()+'.png';link.href=can.toDataURL();link.click();
    }
  }
  previewCar(canvas,model,paint){
    const renderer=this.renderer,u=this.mat.uniforms;
    const v=new Vehicle(this.mat.vehicle||this.mat.main,model,PAINTS[paint].color);
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(25,2.52,.1,80);
    scene.fog=new T.FogExp2(0x233d47,.001);
    scene.background=new T.Color(0x14232a);
    const sun=new T.DirectionalLight(0xffeed9,2.8);
    sun.position.set(1.2,2.1,-1.1);
    const rim=new T.DirectionalLight(0xc8e4ff,1.15);
    rim.position.set(-2,1.8,2.5);
    const rad=Math.max(v.spec.len,v.spec.w)*.64;
    const fCan=document.createElement('canvas');fCan.width=fCan.height=128;
    const fg=fCan.getContext('2d');
    const fGrad=fg.createRadialGradient(64,64,6,64,64,62);
    fGrad.addColorStop(0,'rgba(44,74,90,0.68)');fGrad.addColorStop(.52,'rgba(28,50,62,0.34)');fGrad.addColorStop(1,'rgba(20,35,42,0)');
    fg.fillStyle=fGrad;fg.fillRect(0,0,128,128);
    const floorTex=new T.CanvasTexture(fCan);floorTex.colorSpace=T.SRGBColorSpace;
    const plinthGeo=new T.CircleGeometry(rad*1.12,40);plinthGeo.rotateX(-Math.PI*.5);
    const plinthMat=new T.MeshBasicMaterial({map:floorTex,transparent:true,depthWrite:false});
    const plinth=new T.Mesh(plinthGeo,plinthMat);plinth.position.y=-.002;
    const sCan=document.createElement('canvas');sCan.width=sCan.height=64;
    const sg=sCan.getContext('2d');
    const sGrad=sg.createRadialGradient(32,32,4,32,32,31);
    sGrad.addColorStop(0,'rgba(4,8,12,0.86)');sGrad.addColorStop(.58,'rgba(4,8,12,0.42)');sGrad.addColorStop(1,'rgba(4,8,12,0)');
    sg.fillStyle=sGrad;sg.fillRect(0,0,64,64);
    const shTex=new T.CanvasTexture(sCan);
    const shGeo=new T.PlaneGeometry(v.spec.w*1.12,v.spec.len*1.08);shGeo.rotateX(-Math.PI*.5);
    const shMat=new T.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false});
    const contact=new T.Mesh(shGeo,shMat);contact.position.y=.003;
    scene.add(v.root,plinth,contact,sun,rim,new T.HemisphereLight(0xfffcf8,0x766e64,1.65));
    if(v.spec.bike){
      const pos={motorcycle:[3.03,1.64,-1.69],bicycle:[2.67,1.49,-1.42],scooter:[3.12,1.31,-1.22]};
      camera.position.fromArray(pos[v.spec.kind]);camera.lookAt(0,v.spec.roof*.5,0);
    }else if(v.spec.bus){
      camera.position.set(8.81,4.35,-7.16);camera.lookAt(0,1.47,0);
    }else if(v.spec.flight){
      camera.position.set(10,4.35,-6.7);camera.lookAt(0,1.58,.65);
    }else{
      camera.position.set(4.643,2.52,-4.531);if(model===3)camera.position.multiplyScalar(1.184);camera.lookAt(0,v.spec.roof*.45,0);
    }
    const prevOut=u.outdoor.value,prevDay=u.daylight.value,prevAmb=u.amber.value,prevSun=u.sunDirection.value.clone();
    const prevEnv=u.envCube?.value,prevEnvStr=u.envStrength?.value??0;
    const prevW=u.weather?.value.clone();
    u.outdoor.value=0;u.daylight.value=1;u.amber.value=0;u.sunDirection.value.set(.45,.78,-.42).normalize();
    if(u.envCube&&this.mat.dummyCube)u.envCube.value=this.mat.dummyCube;
    if(u.envStrength)u.envStrength.value=0;
    if(u.weather)u.weather.value.set(0,0,0,0);
    const size=new T.Vector2();renderer.getSize(size);
    const ratio=renderer.getPixelRatio();renderer.setPixelRatio(1);
    renderer.setRenderTarget(null);
    renderer.setSize(1008,400,false);renderer.render(scene,camera);
    canvas.width=1008;canvas.height=400;
    canvas.getContext('2d').drawImage(renderer.domElement,0,0);
    u.outdoor.value=prevOut;u.daylight.value=prevDay;u.amber.value=prevAmb;u.sunDirection.value.copy(prevSun);
    if(u.envCube)u.envCube.value=prevEnv;
    if(u.envStrength)u.envStrength.value=prevEnvStr;
    if(u.weather&&prevW)u.weather.value.copy(prevW);
    renderer.setPixelRatio(ratio);renderer.setSize(size.x,size.y,false);
    floorTex.dispose();plinthGeo.dispose();plinthMat.dispose();
    shTex.dispose();shGeo.dispose();shMat.dispose();
    disposeVehicle(v);
    this.renderView(this.visits.room?.scene||this.scene,this.camera);
  }
  tick(dt,input,present=true){
    this.t+=dt;
    if(this.data.cycle)this.data.clock=(this.data.clock+dt*.615)%1440;
    if(this.visits.room){
      this.visits.update(dt,input);
      if(present){
        this.audio.update(this,dt,input);
        if(this.t>this.nextSave){this.save();this.nextSave=this.t+10}
      }
      return;
    }
    this.driver.car.pilotLook=this.data.appearance;
    this.driver.energy=this.data.energy>0;
    if(this.driver.energy)this.data.energy=Math.max(0,this.data.energy-dt);
    const setPiece=this.football.active;
    let steppedVehicles=false;
    if(setPiece)this.football.update(dt,input);
    else if(this.driver.ride)(this.driver.ride.rail?this.train:this.lift).step(this,dt);
    else if(this.jobs.racing&&this.jobs.lap.countdown>0)this.driver.updateCamera(dt,{},true);
    else{
      const car=this.driver.car;
      const braking=this.driver.driving&&!car.spec.flight&&car.speed>6&&(input.brake||input.back>.65);
      if(braking&&!this.hardBraking)this.input.rumble(90,.2,.3);
      this.hardBraking=braking;
      steppedVehicles=this.driver.driving&&!car.spec.flight&&!!this.traffic?.activity;
      this.driver.update(dt,input,steppedVehicles?this.traffic:null);
    }
    const p=this.driver.position;
    this.fuel.tick();
    if(present){
      this.city.update(p.x,p.z,false,p.agl||0,this.camera,
        this.cityTime==null?dt:Math.min(.25,this.t-this.cityTime));
      this.cityTime=this.t;
    }
    this.traffic?.update(p,dt,this.t,steppedVehicles);
    if(this.driver.support)carryRider(this.driver);
    this.pigeons.update(this,dt);
    this.jobs.update(dt,this.driver);
    if(!setPiece&&!this.driver.flying)this.football.preview();
    this.follow(false,dt);
    if(!present)return;
    this.visits.updateDoor();
    this.guide.update(this);
    this.markers.update(this.jobs,p,this.t,dt,this.hud.display.worldGuide!==false);
    if(this.jobs.racing||setPiece)this.markers.group.visible=false;
    if(setPiece||this.driver.ride||this.driver.flying||p.spec?.flight||this.hud.display.worldGuide===false)this.guide.mesh.visible=false;
    this.markers.ring.visible=this.markers.light.visible=this.hud.display.worldGuide!==false;
    this.audio.update(this,dt,input);
    if(this.t>this.nextSave){this.save();this.nextSave=this.t+10}
  }
  loop(now){
    if(this.context.lost){requestAnimationFrame(this.loop);return}
    this.input.controller.poll(this.input,now);
    const limit=TARGETS[this.data.limiter-1];
    if(limit&&!this.hud.screen&&!document.hidden){
      if(now+.5<this.deadline){requestAnimationFrame(this.loop);return}
      const step=1000/limit;
      this.deadline=Math.max(this.deadline||now,now-step*.5)+step;
    }else this.deadline=0;
    const dt=this.last?clamp((now-this.last)*.001,.0001,.2):.016;
    this.last=now;
    if(this.hud.screen==='character')this.hud.wardrobe.tick(dt);
    if(!this.hud.screen&&!document.hidden){
      this.measureFrame(dt*1000);
      const input=this.input.state();
      // Keep short collisions, character motion and checkpoints consistent even
      // when a slow renderer presents several physics steps in a single frame.
      const n=Math.max(1,Math.ceil(dt/.05));
      for(let i=0;i<n;i++){
        this.tick(dt/n,input,i===n-1);
        input.jump=false;
      }
      if(this.software&&this.data.low){
        const d=this.driver;
        if(input.forward||input.back||input.turn||input.pan||input.tilt||this.input.drag||performance.now()<this.input.lookUntil||d.ride||
           d.driving&&Math.abs(d.car.speed)>1||this.football.active)this.lastMotion=this.t;
        const moving=this.t-(this.lastMotion??-5)<.59;
        if(moving!==!!this.motionResolution){this.motionResolution=moving;this.resize()}
      }
      this.camera.updateMatrixWorld(true);
      this.weather?.update(this,dt);
      const indoors=this.visits.active||sheltered(this.w,this.driver.position);
      const exposure=indoors?1.18:1.02;
      this.renderer.toneMappingExposure+=(exposure-this.renderer.toneMappingExposure)*(1-Math.exp(-dt*2.7));
      if(!this.visits.active){
        this.atmo.update(this.camera,this.driver.position,this.data.clock,this.t,this.weather);
        this.lamps.update(this);
        this.mat.uniforms.followTarget.value.w=0;
        this.waterView.update();
        const d=this.driver,p=d.position;
        const radius=d.mode===1?0:p.spec?.bus?2.16:p.spec&&!p.spec.bike?1.435:1.074;
        this.mat.uniforms.followTarget.value.set(p.x,p.y+(p.spec?.bus?1.63:d.driving?1.09:1.02+d.jump),p.z,radius);
      }
      this.envProbe?.update(this);
      this.renderView(this.visits.room?.scene||this.scene,this.camera);
      this.hud.draw(this.t,dt);
      this.context.presented(this.city.queue.length);
      this.frames++;
      if(this.frames===1){
        document.getElementById('loading').hidden=true;
      }
    }
    requestAnimationFrame(this.loop);
  }
}
async function start(){
  await document.fonts.ready;
  await nextFrame();
  const game=new Game();await game.load();
}
start().catch(e=>{
  document.getElementById('status').textContent=/webgl/i.test(e.message)?'WebGL 2 is unavailable. Try enabling hardware acceleration in your browser.':e.message;
  console.error(e);
});

