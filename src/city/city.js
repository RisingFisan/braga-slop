import {glazingMaterial} from '../render/surfaces.js';
import * as T from 'three';
import {cycleStands} from '../scenery/stands.js';
import {streetParking} from '../scenery/streetparking.js';
import {addresses} from '../scenery/addresses.js';
import {storefronts} from '../scenery/retail.js';
import {spray} from '../game/motion.js';
import {Skyline} from './skyline.js';
import {Batch,disposeObject} from '../render/geometry.js';
import {Scenery} from '../scenery/props.js';
import {landscape} from './ground.js';
import {dist2,clamp} from '../core/math.js';
import {setupLandmarks} from '../landmarks/landmarks.js';
import {StreamView,detail,ranges,cells,streamBudget} from './streaming.js';
import {prepare,buildSteps,commit,pack} from './streamTiles.js';
import {FarTileBatcher} from './farBatch.js';
import {GroundAtlas} from './groundAtlas.js';
import {Handover} from './streamBlend.js';
import {StreetVisibility} from './streamVisibility.js';
import {Debris} from './debris.js';

export class City {
  constructor(scene,world,materials,low,software=false,outlines=null,renderer=null) {
    this.software=software;
    this.scene=scene;this.world=world;this.materials=materials;this.low=low;
    this.compact=low&&software;
    this.levels=ranges(low,this.compact);
    this.view=new StreamView();
    this.blend=new Handover(scene,materials.main);
    this.farBatch=new FarTileBatcher(scene);
    this.groundAtlas=new GroundAtlas(renderer,materials);
    this.lastUpdateMs=0;
    this.blend.onFinish=m=>{
      const u=m?.parent?.userData;
      if(u&&u.lod>=2&&u.tx!==undefined)this.farBatch.markTile(u.tx,u.tz);
    };
    this.visibility=new StreetVisibility();
    this.landscape=landscape(world,software,materials);
    this.scenery=new Scenery(scene,world,materials);
    this.world.flightScenery=this.scenery;
    this.queue=[];this.tiles=new Map();
    this.sites=setupLandmarks(world);
    this.world.flightSites=this.sites;
    storefronts(world);
    streetParking(world);
    cycleStands(world);
    addresses(world);
    world.buildObjects?.();
    this.cycle=0;this.bytes=0;
    this.debris=new Debris(scene);
    this.bakedSites=new Map();
    this.dirtySites=new Set();
    this.skyline=new Skyline(scene,world,low,this.landscape.children[0].material.map,outlines);
    scene.add(this.landscape);
    this.last=null;
  }
  detailLevel(d,last=-1){return detail(d,last,this.levels)}
  registerProps(root,baked=true){
    root?.traverse?.(m=>{
      const list=m.userData?.props;
      if(!list)return;
      for(const p of list)this.world.addPropObject?.(p.kind,p.x,p.y,p.z,{a:p.a,scale:p.scale,baked});
    });
  }
  breakProp(obj,context){
    if(!obj)return;
    this.debris.spawn(obj,context?.impact||0);
    this.scenery.destroy(obj.key);
    const site=this.bakedSites.get(obj.key);
    if(site)this.dirtySites.add(site);
  }
  rebuildSite(site){
    const old=site.mesh;
    if(!old)return;
    this.blend.finish(old);
    this.scene.remove(old);
    disposeObject(old);
    this.bytes-=site.bytes;
    if(site.spray){
      site.spray.removeFromParent();site.spray.geometry.dispose();site.spray.material.dispose();site.spray=null;
    }
    site.mesh=null;site.showing=undefined;site.empty=false;
    this.install(site);
  }
  install(site){
    const b=new Batch();
    b.blockedProps=this.world.destroyedProps;
    site.fn(b,this.world);
    if(!b.tex.length){site.empty=true;return}
    this.world.infra.clipBases(b.p);
    if(b.props){
      site.propKeys??=new Set();
      for(const p of b.props){
        if(!p.key)continue;
        site.propKeys.add(p.key);
        this.bakedSites.set(p.key,site);
      }
    }
    site.used=this.cycle;
    site.lights=b.lights;
    if(b.indoorLights){
      site.indoorLights=b.indoorLights;
      this.materials.indoor.setFixtures(this.sites.flatMap(s=>s.indoorLights||[]));
    }
    if(b.jets?.length){
      site.spray=spray(b.jets,this.materials);
      this.scene.add(site.spray);
    }
    site.mesh=pack(b.mesh(site.indoor?this.materials.indoor:this.materials.main));
    site.mesh.matrixAutoUpdate=false;site.mesh.matrixWorldAutoUpdate=false;
    if(b.benches)site.mesh.userData.benches=b.benches;
    if(b.props)this.registerProps(site.mesh,false);
    const g=site.mesh.geometry;
    site.bytes=g.index.array.byteLength+Object.values(g.attributes).reduce((sum,attr)=>sum+attr.array.byteLength,0);
    if(b.panes){
      const glass=this.siteGlass??=glazingMaterial(this.materials.main,{color:0x82a8b7,opacity:.18,shininess:85});
      const panes=b.panes.mesh(glass,false,false);
      site.mesh.add(panes);
      const geom=panes.geometry;
      site.bytes+=geom.index.array.byteLength+Object.values(geom.attributes).reduce((s,a)=>s+a.array.byteLength,0);
    }
    if(b.installEquipment){
      const equipment=b.installEquipment(site.mesh,this.world,this.materials);
      equipment.traverse(({geometry})=>{
        if(geometry)site.bytes+=(geometry.index?.array.byteLength||0)+
          Object.values(geometry.attributes).reduce((sum,attr)=>sum+attr.array.byteLength,0);
      });
    }
    this.bytes+=site.bytes;
    this.scene.add(site.mesh);
    this.showSite(site);
    this.skyline.air.changed=true;
  }
  showSite(site){
    const {mesh,d,active}=site;
    if(site.showing!==active){
      const proxy=this.skyline.air.features.get(site);
      this.blend.finish(mesh);
      if(proxy)this.blend.finish(proxy);
      const old=active?(proxy?.visible?[proxy]:[]):site.showing?[mesh]:[];
      const next=active?[mesh]:proxy?[proxy]:[];
      if(site.showing===undefined&&!active||d<38||!this.blend.change(old,next,false)){
        mesh.visible=active;
        if(proxy)proxy.visible=!active;
      }
      site.showing=active;
      this.skyline.air.changed=true;
    }
    if(active)site.used=this.cycle;
    if(site.spray)site.spray.visible=active&&!this.low&&d<130;
    mesh.castShadow=!site.indoor&&active&&d<(this.low||this.software?140:this.agl>24?165:195);
  }
  landmarks(pending,elevation){
    const {view,compact}=this;
    for(const site of this.sites){
      if(site.empty)continue;
      let radius=site.r;
      if(compact&&!site.indoor&&site.r<500)radius=Math.min(radius,elevation>58?410:site.r>=480?229:127);
      // Above the roofs use the site's own aerial silhouette for distant
      // façades. Never hide an exterior before its replacement exists.
      if(this.agl>20&&site.r<500){
        if(site.indoor)radius=0;
        else if(this.agl>24&&this.skyline.air.features.get(site)){
          const cruise=this.agl>38||this.low&&this.agl>30||this.agl>26&&view.speed>18;
          radius=cruise?0:Math.min(radius,this.low?75:Math.max(70,150-(this.agl-24)*3.5));
        }
      }
      const d=site.d=view.distance(site.x,site.z);
      const reach=view.reach(site.x,site.z,0,0,d);
      const active=site.active=radius>0&&d<radius+(site.active?18:0);
      const wanted=active||radius>0&&this.agl<=24&&reach<radius+19;
      if(site.mesh){
        this.showSite(site);
        // Keep prefetches in the working set until the route moves away.
        if(wanted)site.used=this.cycle;
      }else if(wanted){
        const visible=view.sees(site.x,this.world.height(site.x,site.z)+10,site.z,Math.min(126,radius*.251));
        const score=active?view.priority(d,reach,visible)-58:574+reach;
        pending.push({site,d,score});
      }
    }
    const limit=(this.low?32:160)*1048576;
    if(this.bytes<=limit)return;
    const inactive=this.sites.filter(v=>v.mesh&&!v.mesh.visible&&v.used<this.cycle-1).sort((a,b)=>a.used-b.used);
    for(const site of inactive){
      this.blend.finish(site.mesh);
      disposeObject(site.mesh);site.mesh=null;site.showing=undefined;
      if(site.spray){
        site.spray.removeFromParent();site.spray.geometry.dispose();site.spray.material.dispose();site.spray=null;
      }
      this.bytes-=site.bytes;
      if(this.bytes<=limit)break;
    }
  }
  request(x,z){
    const {compact,view}=this,keep=new Set(),pending=[];
    const partial=this.queue[0]?.steps?this.queue[0]:null;
    let retained=false;
    for(const job of cells(view,this.levels,this.tiles,this.world,this.low)){
      keep.add(job.id);job.distance=this.distance;
      if(partial?.id===job.id&&partial.next.low===this.low&&partial.lod===job.lod&&partial.distance===this.distance){
        pending.push(partial);retained=true;
      }else if(prepare(this,job))pending.push(job);
    }
    if(partial&&!retained){this.groundAtlas?.releaseTile(partial.group);disposeObject(partial.group);}
    for(const [id,t] of this.tiles)if(!keep.has(id)){
      this.farBatch.restoreTile(t);
      this.groundAtlas?.releaseTile(t);
      this.tiles.delete(id);disposeObject(t);
    }
    this.last={x,z,agl:this.agl,dx:view.dir.x,dz:view.dir.z};
    this.scenery.update(x,z,this.low,false,compact,this.agl);
    this.cycle++;
    const elevation=this.world.height(x,z);
    this.landmarks(pending,elevation);
    this.queue=pending.sort((a,b)=>a.steps?-1:b.steps?1:a.score-b.score);
    this.skyline.update(x,z,this.low,compact,this.agl,view);
    const altitude=Math.max(elevation+this.agl,this.agl*.89);
    const range=compact?clamp(1130+altitude*21,1130,4350):clamp(2900+altitude*36,2900,8000);
    for(const m of this.landscape.children){
      const reach=range+(m.userData.margin||0);
      m.visible=dist2(x,z,m.userData.x,m.userData.z)<reach*reach;
    }
  }
  collectBenches(){
    // Keep a margin beyond the 9 m streaming step. Only committed meshes
    // contribute, so discarded tile builds never leave invisible obstacles.
    const {x,z}=this.last,near=[];
    const add=list=>{
      if(list)for(const b of list){
        if(b.key&&this.world.destroyedProps?.has(b.key))continue;
        if(dist2(x,z,b.x,b.z)<16*16)near.push(b);
      }
    };
    add(this.scenery.benches);
    for(const site of this.sites)if(site.active)add(site.mesh?.userData.benches);
    for(const tile of this.tiles.values()){
      const {street,blocks,lod}=tile.userData;
      if(lod>1)continue;
      add(street?.userData.benches);
      for(const block of blocks.values())add(block.mesh?.userData.benches);
    }
    this.world.benches=near;
  }
  update(x,z,force=false,agl=0,camera,dt=.016){
    const start=performance.now();
    this.debris.update(dt);
    if(this.dirtySites.size){
      for(const site of this.dirtySites)this.rebuildSite(site);
      this.dirtySites.clear();
    }
    this.visibility.clear();
    this.agl=agl||0;
    const v=this.view;
    v.sample(x,z,this.agl,camera,dt,force);
    if(this.blend.tick(v,dt,force,this.low||this.compact))this.skyline.air.changed=true;
    // A partially built tile from the previous view must not delay a teleport.
    if(force&&this.queue[0]?.steps){
      const stale=this.queue.shift().group;
      this.groundAtlas?.releaseTile(stale);
      disposeObject(stale);
    }
    let changed=false;
    const step=this.agl>22?18:9;
    if(!this.last||dist2(x,z,this.last.x,this.last.z)>step*step||Math.abs(this.agl-this.last.agl)>9||
       (this.agl>7)!==(this.last.agl>7)||(this.agl>22)!==(this.last.agl>22)||force||
       this.queue.length&&dist2(v.dir.x,v.dir.z,this.last.dx,this.last.dz)>.728){
      this.request(x,z);
      changed=true;
    }
    const urgent=force||this.queue.length>32||this.queue[0]?.score<125;
    const end=start+streamBudget(this.low,this.compact,this.agl,dt,urgent);
    // Finish the area immediately around a teleport before presenting it.
    // Once moving, an unfinished batch can yield without leaving a hole.
    if(force||!changed||performance.now()<end)do{
      const job=this.queue[0];
      if(!job)break;
      if(job.site){
        if(!force&&changed&&performance.now()-start>1)break;
        this.install(job.site);
      }else{
        job.deadline=force?0:end;
        job.steps??=buildSteps(this,job);
        if(!job.steps.next().done)continue;
        commit(this,job);
      }
      this.queue.shift();
      changed=true;
    }while(performance.now()<end||force&&this.queue.length&&this.queue[0].score<125);
    this.farBatch.sync(this.tiles,force?0:end);
    if(changed)this.collectBenches();
    this.skyline.sync(this.tiles,end,force);
    this.visibility.apply(this,camera);
    this.lastUpdateMs=performance.now()-start;
  }
  quality(low,distance=low?1:3,vegetation=low?1:2){
    if(low===this.low&&distance===this.distance&&vegetation===this.scenery.density)return;
    this.distance=distance;
    this.scenery.density=vegetation;
    this.low=low;this.compact=this.software&&low||distance===0;
    this.levels=this.compact?ranges(true,true):[
      null,[40,87,156,259],[70,153,263,395],ranges(false,false),[124,245,404,565]
    ][distance];
    this.last=null;this.scenery.last=null;
  }
}

