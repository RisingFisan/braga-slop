import * as T from 'three';
import {TILE,cellKey} from '../world/spatial.js';
import {Batch,disposeObject} from '../render/geometry.js';
import {ground,drawMask} from './ground.js';
import {pavingSteps} from '../scenery/streets.js';
import {crossingTile} from '../scenery/crossings.js';
import {aquaticTile} from '../render/water.js';
import {house} from '../scenery/houses.js';
import {storefrontTile,warehouse} from '../scenery/shops.js';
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
  w.infra.clipBases(b.p,tx,tz);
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

export function prepare(city,job){
  const {world:w,low,compact,view,levels}=city,{tx,tz,lod,id}=job;
  const old=city.tiles.get(id)?.userData;
  const air=city.agl>22;
  const pitch=lod>1||air?TILE:compact?16:48;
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
      const floor=ground(w,materials,tx,tz,n.res,level===0?3:6);
      surface.add(floor);
      yield;
      yield* pavingSteps(w,materials,surface,tx,tz,level,floor);
    }
    aquaticTile(w,materials,surface,tx,tz,level);
    crossingTile(w,materials,surface,tx,tz,level);
    surface.traverse(pack);
    yield;
  }
  for(const p of n.blocks.values()){
    if(!p.items)continue;
    const b=new Batch(),level=p.level;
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
      if(b.tex.length>=limit){
        limit=b.tex.length+batchLimit;
        yield;
      }
    }
    const ordinary=p.items.every(h=>!h.exteriorModel&&!h.store);
    const useFar=(city.software||level>=1)&&ordinary||level>=2;
    if(ordinary)closeShell(b);
    const mat=useFar?(ordinary?city.blend.front:city.blend.far):materials.main;
    p.mesh=assemble(b,w,materials,tx,tz,level,mat,ordinary&&!useFar);
    delete p.items;
    if(p.mesh)group.add(p.mesh);
    yield;
  }
  if(n.street===undefined){
    const b=new Batch();
    if(w.stores){
      storefrontTile(b,w,tx,tz,lod,compact||low,n.storeLevels);
      if(b.tex.length>1500)yield;
      wayfindingTile(b,w,tx,tz,lod,compact||low);
      streetParkingTile(b,w,tx,tz,lod,compact||low);
      if(b.tex.length>3000)yield;
      standTile(b,w,tx,tz,lod,compact||low);
    }
    n.street=assemble(b,w,materials,tx,tz,lod,materials.main,false,lod===0);
    if(n.street)group.add(n.street);
  }
}

export function commit(city,job){
  const {group,id,next:n}=job;
  const old=city.tiles.get(id),prev=old?.userData;
  if(prev&&n.surface===prev.surface){
    if(n.res!==prev.res&&n.res){
      const material=n.surface.children[0].material;
      const tex=drawMask(city.world,n.tx,n.tz,n.res,city.materials.software);
      material.map.dispose();material.map=tex;
    }
    group.add(n.surface);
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
}

