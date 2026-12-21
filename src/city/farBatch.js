import * as T from 'three';
import {cellKey} from '../world/spatial.js';
import {staticBounds} from './streamBatch.js';

const SUPER_SIZE=2;
const superCoord=c=>Math.floor(c/SUPER_SIZE);
export const superCellKey=(tx,tz)=>cellKey(superCoord(tx),superCoord(tz));

function copyColor(srcAttr,dst,vOff,vc){
  const src=srcAttr.array;
  if(srcAttr.normalized&&src instanceof Uint8Array){
    dst.set(src,vOff*3);
  }else{
    for(let i=0;i<vc*3;i++)dst[vOff*3+i]=Math.min(255,Math.max(0,(src[i]*255+.5)|0));
  }
}

function copyNormal(srcAttr,dst,vOff,vc){
  const src=srcAttr.array;
  if(srcAttr.normalized&&src instanceof Int8Array){
    dst.set(src,vOff*3);
  }else{
    for(let i=0;i<vc*3;i++)dst[vOff*3+i]=Math.max(-127,Math.min(127,Math.round(src[i]*127)));
  }
}

function copySurface(srcAttr,dst,vOff,vc){
  const src=srcAttr.array;
  if(src instanceof Uint8Array)dst.set(src,vOff);
  else for(let i=0;i<vc;i++)dst[vOff+i]=src[i]&255;
}

// Merge an array of static world-space Batch meshes sharing one material and
// shadow flags into a single indexed BufferGeometry, preserving packed Int8
// normals, Uint8 colours, UVs and surface IDs.
export function mergeBatchMeshes(meshes,material,castShadow,receiveShadow){
  let totalVerts=0,totalIndices=0,hasColor=true,hasSurface=true;
  for(const m of meshes){
    const g=m.geometry,p=g?.attributes.position;
    if(!p||!g.index)return null;
    totalVerts+=p.count;
    totalIndices+=g.index.count;
    if(!g.attributes.color)hasColor=false;
    if(!g.attributes.surface)hasSurface=false;
  }
  const pos=new Float32Array(totalVerts*3);
  const norm=new Int8Array(totalVerts*3);
  const uv=new Float32Array(totalVerts*2);
  const col=hasColor?new Uint8Array(totalVerts*3):null;
  const surf=hasSurface?new Uint8Array(totalVerts):null;
  const idx=totalVerts>65535?new Uint32Array(totalIndices):new Uint16Array(totalIndices);
  let vOff=0,iOff=0;
  for(const m of meshes){
    const g=m.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,ind=g.index;
    const vc=p.count;
    pos.set(p.array,vOff*3);
    if(n)copyNormal(n,norm,vOff,vc);
    else for(let i=0;i<vc;i++)norm[(vOff+i)*3+1]=127;
    if(u)uv.set(u.array,vOff*2);
    if(col)copyColor(g.attributes.color,col,vOff,vc);
    if(surf)copySurface(g.attributes.surface,surf,vOff,vc);
    const iArr=ind.array;
    for(let i=0;i<ind.count;i++)idx[iOff+i]=iArr[i]+vOff;
    vOff+=vc;
    iOff+=ind.count;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.BufferAttribute(norm,3,true));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  if(col)geo.setAttribute('color',new T.BufferAttribute(col,3,true));
  if(surf)geo.setAttribute('surface',new T.BufferAttribute(surf,1));
  geo.setIndex(new T.BufferAttribute(idx,1));
  staticBounds(geo);
  const mesh=new T.Mesh(geo,material);
  mesh.castShadow=castShadow;
  mesh.receiveShadow=receiveShadow;
  mesh.matrixAutoUpdate=false;
  mesh.matrixWorldAutoUpdate=false;
  return mesh;
}

// Coalesce static lod >= 2 shared-material tile meshes (distant building blocks,
// roads, street props) into 2x2 (192 m) super-tiles. Individual tiles remain
// intact in city.tiles for streaming, skyline coverage and handover fades.
export class FarTileBatcher{
  constructor(scene){
    this.group=new T.Group();
    this.group.name='far-tile-batches';
    this.group.matrixAutoUpdate=false;
    this.group.matrixWorldAutoUpdate=false;
    scene.add(this.group);
    this.cells=new Map();
    this.dirty=new Map();
  }
  markTile(tx,tz){
    const sx=superCoord(tx),sz=superCoord(tz);
    const key=cellKey(sx,sz);
    this.dirty.set(key,[sx,sz]);
  }
  restoreTile(tile){
    const u=tile?.userData;
    if(!u)return;
    const restore=m=>{
      if(m?.userData?._farBatched){
        m.visible=true;
        delete m.userData._farBatched;
      }
    };
    if(u.blocks)for(const p of u.blocks.values())restore(p.mesh);
    restore(u.street);
    if(u.surface)for(const m of u.surface.children)restore(m);
    if(u.tx!==undefined&&u.tz!==undefined)this.markTile(u.tx,u.tz);
  }
  clearCell(key){
    const prev=this.cells.get(key);
    if(!prev)return;
    for(const m of prev.hidden){
      if(m.userData?._farBatched){
        m.visible=true;
        delete m.userData._farBatched;
      }
    }
    for(const m of prev.meshes){
      this.group.remove(m);
      m.geometry.dispose();
    }
    this.cells.delete(key);
  }
  rebuildCell(key,sx,sz,tiles){
    this.clearCell(key);
    const buckets=new Map();
    let matIds=this._matIds;
    if(!matIds)matIds=this._matIds=new WeakMap(),this._nextMatId=1;
    const matKey=(mat,cast,recv)=>{
      let id=matIds.get(mat);
      if(!id){id=this._nextMatId++;matIds.set(mat,id);}
      return id*4+(cast?2:0)+(recv?1:0);
    };
    const consider=m=>{
      if(!m||!m.isMesh||!m.geometry?.index||m.userData.ownMat||m.userData.changing)return;
      if(Array.isArray(m.material)||m.layers.mask!==1)return;
      if(!m.visible&&!m.userData._farBatched)return;
      const bk=matKey(m.material,!!m.castShadow,!!m.receiveShadow);
      let list=buckets.get(bk);
      if(!list){list=[];buckets.set(bk,list);}
      list.push(m);
    };
    for(let dx=0;dx<SUPER_SIZE;dx++)for(let dz=0;dz<SUPER_SIZE;dz++){
      const tile=tiles.get(cellKey(sx*SUPER_SIZE+dx,sz*SUPER_SIZE+dz));
      const u=tile?.userData;
      if(!u||u.lod<1)continue;
      if(u.lod>=2){
        if(u.blocks)for(const p of u.blocks.values())consider(p.mesh);
        consider(u.street);
      }
      if(u.surface)for(const m of u.surface.children)consider(m);
    }
    const meshes=[],hidden=[];
    for(const list of buckets.values()){
      if(list.length<2)continue;
      const first=list[0];
      const merged=mergeBatchMeshes(list,first.material,first.castShadow,first.receiveShadow);
      if(!merged)continue;
      merged.name='FarBatch '+sx+' '+sz;
      this.group.add(merged);
      meshes.push(merged);
      for(const m of list){
        m.visible=false;
        m.userData._farBatched=true;
        hidden.push(m);
      }
    }
    if(meshes.length)this.cells.set(key,{meshes,hidden});
  }
  sync(tiles,deadline=0){
    if(!this.dirty.size)return;
    for(const [key,[sx,sz]] of this.dirty){
      this.dirty.delete(key);
      this.rebuildCell(key,sx,sz,tiles);
      if(deadline&&performance.now()>=deadline)break;
    }
  }
  clear(){
    for(const key of [...this.cells.keys()])this.clearCell(key);
    this.dirty.clear();
  }
}
