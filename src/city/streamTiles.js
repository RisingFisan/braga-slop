import * as T from 'three';
import {TILE,cellKey} from '../world/spatial.js';
import {Batch,disposeObject} from '../render/geometry.js';
import {StreamBatch,staticBounds} from './streamBatch.js';
import {groundSteps,drawMask,drawMaskSteps} from './ground.js';
import {applyFloorUv} from './groundAtlas.js';
import {pavingSteps} from '../scenery/streets.js';
import {crossingTile} from '../scenery/crossings.js';
import {aquaticTile} from '../render/water.js';
import {house} from '../scenery/houses.js';
import {storefrontTileSteps,warehouse} from '../scenery/shops.js';
import {wayfindingTile} from '../scenery/wayfinding.js';
import {streetParkingTile} from '../scenery/streetparking.js';
import {standTile} from '../scenery/stands.js';
import {detail} from './streaming.js';
import {distantWalls,closeShell} from './streamBlend.js';

// Pack the batch colours once, before the first upload. The geometry is
// immutable, and colour has less precision than a position or a road UV.
export function pack(mesh){
  const g=mesh.geometry,c=g?.attributes.color;
  if(c?.itemSize===3&&c.array instanceof Float32Array){
    const src=c.array,out=new Uint8Array(src.length);
    for(let i=0;i<out.length;i++)out[i]=Math.min(255,src[i]*255+.5);
    g.setAttribute('color',new T.BufferAttribute(out,3,true));
  }
  return mesh;
}

function assemble(b,w,materials,tx,tz,level,mat=materials.main,front=false,castShadow=level<2){
  if(!b.tex.length)return null;
  w.infra.clipBases(b instanceof StreamBatch?b.p.subarray(0,b.tex.length*3):b.p,tx,tz);
  const mesh=pack(b.mesh(mat,castShadow,level<2,front));
  mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;
  if(b.benches)mesh.userData.benches=b.benches;
  return mesh;
}

// Group street fronts more finely than the road underneath. A house at
// the far corner of a 96 m cell should not lose its balcony just because
// a neighbouring shop is leaving the radius.
function partition(w,tx,tz,pitch){
  const groups=new Map();
  for(const h of w.buildings.at(tx,tz)){
    if(h.special||Math.floor(h.x/TILE)!==tx||Math.floor(h.z/TILE)!==tz)continue;
    const id=cellKey(Math.floor(h.x/pitch),Math.floor(h.z/pitch));
    let g=groups.get(id);
    if(!g){
      g={id,minX:h.minX,maxX:h.maxX,minZ:h.minZ,maxZ:h.maxZ,items:[]};
      groups.set(id,g);
    }else{
      g.minX=Math.min(g.minX,h.minX);g.maxX=Math.max(g.maxX,h.maxX);
      g.minZ=Math.min(g.minZ,h.minZ);g.maxZ=Math.max(g.maxZ,h.maxZ);
    }
    g.items.push(h);
  }
  return groups;
}

// Merge static terrain overlays (such as "Squares and mosaics") that share
// floor.material into floor's single indexed geometry. The land shader only
// reads position, normal and uv (no vertex colours or surface attribute), so
// combining them preserves rendering and commit() map swaps while cutting ~45
// terrain draw calls per frame.
export function mergeTileFloor(surface,floor){
  const extras=[];
  for(const c of surface.children){
    if(c!==floor&&c.isMesh&&c.material===floor.material&&c.castShadow===floor.castShadow&&c.receiveShadow===floor.receiveShadow){
      extras.push(c);
    }
  }
  if(!extras.length)return floor;
  const sources=[floor,...extras];
  let totalVerts=0,totalIndices=0;
  for(const m of sources){
    const g=m.geometry,p=g?.attributes.position;
    if(!p||!g.index)return floor;
    totalVerts+=p.count;
    totalIndices+=g.index.count;
  }
  const pos=new Float32Array(totalVerts*3);
  const norm=new Float32Array(totalVerts*3);
  const uv=new Float32Array(totalVerts*2);
  const idx=totalVerts>65535?new Uint32Array(totalIndices):new Uint16Array(totalIndices);
  let vOff=0,iOff=0;
  for(const m of sources){
    const g=m.geometry;
    const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,ind=g.index;
    const vc=p.count;
    pos.set(p.array,vOff*3);
    if(n){
      if(n.normalized&&n.array instanceof Int8Array){
        const src=n.array;
        for(let i=0;i<vc*3;i++)norm[vOff*3+i]=Math.max(-1,src[i]/127);
      }else{
        norm.set(n.array,vOff*3);
      }
    }else{
      for(let i=0;i<vc;i++)norm[(vOff+i)*3+1]=1;
    }
    if(u)uv.set(u.array,vOff*2);
    const iArr=ind.array;
    for(let i=0;i<ind.count;i++)idx[iOff+i]=iArr[i]+vOff;
    vOff+=vc;
    iOff+=ind.count;
  }
  const merged=new T.BufferGeometry();
  merged.setAttribute('position',new T.BufferAttribute(pos,3));
  merged.setAttribute('normal',new T.BufferAttribute(norm,3));
  merged.setAttribute('uv',new T.BufferAttribute(uv,2));
  merged.setIndex(new T.BufferAttribute(idx,1));
  staticBounds(merged);
  floor.geometry.dispose();
  floor.geometry=merged;
  for(const m of extras){
    surface.remove(m);
    m.geometry.dispose();
  }
  return floor;
}

export function prepare(city,job){
  const {world:w,low,compact,view,levels}=city,{tx,tz,lod,id}=job;
  const old=city.tiles.get(id)?.userData;
  const air=city.agl>22;
  const pitch=lod>=1||air?TILE:compact?16:48;
  const packs=old?.pitch===pitch?old.packs:partition(w,tx,tz,pitch);
  const same=old?.low===low&&old.pitch===pitch;
  const fine=lod<2&&city.agl<(low?26:34);
  const surfaceLevel=fine?(compact&&lod===1&&old?.surfaceLevel!==0?1:0):lod<3?2:3;
  const skipStreet=air&&lod>=1;
  let changed=!same||old.lod!==lod||old.surfaceLevel!==surfaceLevel||!!old.skipStreet!==skipStreet;
  const blocks=new Map();
  for(const [key,p] of packs){
    const previous=same&&old.blocks.get(key);
    let level=lod;
    if(lod<2){
      const x=(p.minX+p.maxX)*.5,z=(p.minZ+p.maxZ)*.5;
      const d=view.reach(x,z,(p.maxX-p.minX)*.5,(p.maxZ-p.minZ)*.5);
      level=Math.max(lod,Math.min(2,detail(d,previous?.level,levels)));
    }
    if(previous&&previous.level===level)blocks.set(key,previous);
    else{blocks.set(key,{level,items:p.items});changed=true}
  }
  if(!changed)return false;
  const res=lod===0?(low?640:air?768:1536):lod===1?(low?320:air?384:768):lod===2?(low?192:384):0;
  // Keep the finest intersections across both walkable bands, swapping
  // only the map at the inner edge. The compact profile starts with a
  // lighter intermediate surface on the way in, retaining kerbs and paint.
  const surface=old?.surfaceLevel===surfaceLevel&&old.low===low?old.surface:null;
  // Storefronts follow their owning building pack's detail level rather than
  // the tile's outer LOD so signs and doors fade with the building itself.
  const storeLevels=new Map();
  let storeSig='';
  for(const [key,p] of blocks){
    if(!p.items)continue;
    for(const h of p.items)storeLevels.set(h,p.level);
    storeSig+=key+':'+p.level+';';
  }
  const street=skipStreet?null:(old?.lod===lod&&old.low===low&&!old.skipStreet&&old.storeSig===storeSig?old.street:undefined);
  job.next={tx,tz,low,lod,blocks,packs,pitch,surfaceLevel,surface,res,street,skipStreet,storeLevels,storeSig,cx:view.x,cz:view.z};
  return true;
}

export function* buildSteps(city,job){
  const {world:w,materials,low,compact}=city;
  const {tx,tz,lod,next:n}=job;
  const over=()=>job.deadline>0&&performance.now()>=job.deadline;
  const group=job.group=new T.Group();
  group.name='Braga '+tx+' '+tz+' · '+lod;
  group.matrixAutoUpdate=false;group.matrixWorldAutoUpdate=false;
  group.userData=n;
  if(!n.surface){
    const surface=n.surface=new T.Group();
    surface.matrixAutoUpdate=false;surface.matrixWorldAutoUpdate=false;
    group.add(surface);
    const level=n.surfaceLevel;
    if(level<3){
      const floor=yield* groundSteps(w,materials,tx,tz,n.res,level===0?3:6,over,city.groundAtlas);
      surface.add(floor);
      yield;
      yield* pavingSteps(w,materials,surface,tx,tz,level,floor,over);
      mergeTileFloor(surface,floor);
      if(floor.userData.atlasEntry){
        const rect=floor.userData.atlasEntry.rect;
        for(const m of surface.children)if(m.material===floor.material)applyFloorUv(m,tx,tz,rect);
      }
      if(over())yield;
    }
    aquaticTile(w,materials,surface,tx,tz,level);
    if(over())yield;
    crossingTile(w,materials,surface,tx,tz,level);
    surface.traverse(pack);
    yield;
  }
  for(const p of n.blocks.values()){
    if(!p.items)continue;
    const ordinary=p.items.every(h=>!h.exteriorModel&&!h.store);
    // Authored exterior callbacks can inspect or append raw Batch arrays.
    const b=p.items.some(h=>h.exteriorModel)?new Batch():new StreamBatch(),level=p.level;
    const batchLimit=low?3000:5512;
    let limit=batchLimit;
    for(const h of p.items){
      if(h.exteriorModel)h.exteriorModel(b,w,h,level,low,compact,house);
      else if(h.store)warehouse(b,w,h,level,low);
      else{
        const start=b.tex.length;
        house(b,w,h,level,low,compact&&level<2);
        if(level===3)distantWalls(b,start,h);
      }
      if(b.tex.length>=limit||over()){
        limit=b.tex.length+batchLimit;
        yield;
      }
    }
    if(over())yield;
    const useFar=(city.software||level>=1)&&ordinary||level>=2;
    if(ordinary)closeShell(b);
    const mat=useFar?(ordinary?city.blend.front:city.blend.far):materials.main;
    p.mesh=assemble(b,w,materials,tx,tz,level,mat,ordinary&&!useFar);
    delete p.items;
    if(p.mesh)group.add(p.mesh);
    yield;
  }
  if(n.street===undefined){
    const b=new StreamBatch();
    if(w.stores){
      yield* storefrontTileSteps(b,w,tx,tz,lod,compact||low,n.storeLevels,over);
      if(b.tex.length>1500||over())yield;
      wayfindingTile(b,w,tx,tz,lod,compact||low);
      if(over())yield;
      streetParkingTile(b,w,tx,tz,lod,compact||low);
      if(b.tex.length>3000||over())yield;
      standTile(b,w,tx,tz,lod,compact||low);
      if(over())yield;
    }
    n.street=assemble(b,w,materials,tx,tz,lod,materials.main,false,lod===0);
    if(n.street)group.add(n.street);
  }
}

function updateFloorMask(city,surface,tx,tz,res){
  const floor=surface.children[0];
  if(!floor)return;
  const prevMat=floor.material;
  const siblings=surface.children.filter(m=>m!==floor&&m.isMesh&&m.material===prevMat);
  const atlas=city.groundAtlas;
  if(atlas?.supports(res)){
    const scratch=atlas.scratchCanvas(res);
    const gen=drawMaskSteps(city.world,tx,tz,res,city.materials.software,null,scratch);
    let r;while(!(r=gen.next()).done){}
    const entry=atlas.assign(res,r.value,floor.userData.atlasEntry||null);
    if(entry){
      if(floor.userData.ownMat){
        floor.material.map?.dispose();
        floor.material.dispose();
        delete floor.userData.ownMat;
      }
      floor.material=entry.material;
      floor.userData.atlasEntry=entry;
      applyFloorUv(floor,tx,tz,entry.rect);
      for(const m of siblings){m.material=entry.material;applyFloorUv(m,tx,tz,entry.rect);}
      return;
    }
  }
  if(floor.userData.atlasEntry)atlas?.releaseMesh(floor);
  const tex=drawMask(city.world,tx,tz,res,city.materials.software);
  if(floor.userData.ownMat){
    floor.material.map?.dispose();
    floor.material.map=tex;
  }else{
    floor.material=city.materials.terrain(tex);
    floor.userData.ownMat=true;
  }
  applyFloorUv(floor,tx,tz,null);
  for(const m of siblings){m.material=floor.material;applyFloorUv(m,tx,tz,null);}
}

export function commit(city,job){
  const {group,id,next:n}=job;
  const old=city.tiles.get(id),prev=old?.userData;
  if(old)city.farBatch?.restoreTile(old);
  if(prev&&n.surface===prev.surface){
    if(n.surface.children[0]&&n.res!==prev.res&&n.res){
      updateFloorMask(city,n.surface,n.tx,n.tz,n.res);
    }
    group.add(n.surface);
  }else if(old){
    city.groundAtlas?.releaseTile(old);
  }
  if(n.street&&n.street===prev?.street)group.add(n.street);
  for(const p of n.blocks.values())if(p.mesh&&p.mesh.parent!==group)group.add(p.mesh);
  city.tiles.set(id,group);
  city.scene.add(group);
  city.registerProps?.(group);
  if(old){
    if(city.blend.enabled){
      const changing=(data,other)=>[...data.blocks.entries()].filter(([id,p])=>p.mesh&&p!==other.blocks.get(id)).map(([,p])=>p.mesh);
      city.blend.change(changing(prev,n),changing(n,prev));
      if(prev.street!==n.street)city.blend.change(prev.street?[prev.street]:[],n.street?[n.street]:[]);
    }
    disposeObject(old);
  }
  if(n.lod>=1||prev?.lod>=1)city.farBatch?.markTile(n.tx,n.tz);
}

