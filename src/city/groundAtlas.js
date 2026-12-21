import * as T from 'three';
import {TILE} from '../world/spatial.js';
import {clamp} from '../core/math.js';

const PAD=16;
const LEVELS=5;

// Tier configs: slot = inner + 2*PAD must be divisible by 2^(LEVELS-1) = 16
// so every mip level 0..4 lands on exact integer texel boundaries.
const TIERS={
  192:{grid:8}, // 224*8 = 1792 (low lod2)
  320:{grid:8}, // 352*8 = 2816 (low lod1)
  384:{grid:8}, // 416*8 = 3328 (high/ultra lod2 & air lod1)
  640:{grid:4}, // 672*4 = 2688 (low lod0)
  768:{grid:5}, // 800*5 = 4000 (high/ultra lod1 & air lod0)
};

function makeCanvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c;
}

// Recompute canonical [0, 1] tile UVs from world-space XZ positions (matching
// both ground() PlaneGeometry and streets.js decor overlays) and map either
// into an atlas slot rect (flipY = false) or back to standalone [0, 1] UVs.
export function applyFloorUv(mesh,tx,tz,rect=null){
  const g=mesh?.geometry;
  const pos=g?.attributes.position,uv=g?.attributes.uv;
  if(!pos||!uv)return;
  const baseX=tx*TILE,baseZ=tz*TILE,inv=1/TILE;
  if(rect){
    const {u0,v0,su,sv}=rect;
    for(let i=0;i<pos.count;i++){
      const u=clamp((pos.getX(i)-baseX)*inv,0,1);
      const v=clamp((pos.getZ(i)-baseZ)*inv,0,1);
      uv.setXY(i,u0+u*su,v0+v*sv);
    }
  }else{
    for(let i=0;i<pos.count;i++){
      const u=clamp((pos.getX(i)-baseX)*inv,0,1);
      const v=clamp(1-(pos.getZ(i)-baseZ)*inv,0,1);
      uv.setXY(i,u,v);
    }
  }
  uv.needsUpdate=true;
}

export class AtlasPage{
  constructor(renderer,materials,inner,grid){
    this.renderer=renderer;
    this.inner=inner;
    this.grid=grid;
    this.pad=PAD;
    this.slot=inner+PAD*2;
    this.size=this.slot*grid;
    this.capacity=grid*grid;
    this.free=[];
    for(let i=this.capacity-1;i>=0;i--)this.free.push(i);
    this.mipCanvases=[];
    this.mipCtx=[];
    this.slotCanvases=[];
    this.slotCtx=[];
    this.slotTextures=[];
    for(let l=0;l<LEVELS;l++){
      const s=this.size>>l,sl=this.slot>>l;
      const mc=makeCanvas(s,s);
      this.mipCanvases.push(mc);
      this.mipCtx.push(mc.getContext('2d',{alpha:true}));
      const sc=makeCanvas(sl,sl);
      this.slotCanvases.push(sc);
      this.slotCtx.push(sc.getContext('2d',{alpha:true}));
      const st=new T.Texture(sc);
      st.flipY=false;
      st.generateMipmaps=false;
      this.slotTextures.push(st);
    }
    const tex=this.texture=new T.Texture(this.mipCanvases[0]);
    tex.mipmaps=this.mipCanvases;
    tex.generateMipmaps=false;
    tex.flipY=false;
    tex.minFilter=T.LinearMipmapLinearFilter;
    tex.magFilter=T.LinearFilter;
    tex.wrapS=T.ClampToEdgeWrapping;
    tex.wrapT=T.ClampToEdgeWrapping;
    tex.anisotropy=materials.software?1:16;
    // Trigger initial texStorage2D allocation for all 5 mip levels before the
    // first partial copyTextureToTexture upload.
    tex.needsUpdate=true;
    this.material=materials.terrain(tex);
    this._dst=new T.Vector2();
  }
  rectOf(index){
    const col=index%this.grid,row=(index/this.grid)|0;
    const inv=1/this.size;
    return {
      u0:(col*this.slot+this.pad)*inv,
      v0:(row*this.slot+this.pad)*inv,
      su:this.inner*inv,
      sv:this.inner*inv,
    };
  }
  allocate(){
    if(!this.free.length)return -1;
    return this.free.pop();
  }
  release(index){
    if(index<0||index>=this.capacity)return;
    this.free.push(index);
  }
  upload(index,srcCanvas){
    const {inner,pad,slot,grid}=this;
    const col=index%grid,row=(index/grid)|0;
    const g0=this.slotCtx[0];
    g0.globalCompositeOperation='copy';
    g0.clearRect(0,0,slot,slot);
    g0.globalCompositeOperation='source-over';
    // Blit tile interior plus 16 px clamped edge gutters (exact CLAMP_TO_EDGE
    // down to mip level 4 where 16 px -> 1 full texel).
    g0.drawImage(srcCanvas,0,0,inner,inner,pad,pad,inner,inner);
    g0.drawImage(srcCanvas,0,0,1,inner,0,pad,pad,inner);
    g0.drawImage(srcCanvas,inner-1,0,1,inner,pad+inner,pad,pad,inner);
    g0.drawImage(this.slotCanvases[0],0,pad,slot,1,0,0,slot,pad);
    g0.drawImage(this.slotCanvases[0],0,pad+inner-1,slot,1,0,pad+inner,slot,pad);
    for(let l=1;l<LEVELS;l++){
      const w=slot>>l;
      const gl=this.slotCtx[l];
      gl.clearRect(0,0,w,w);
      gl.drawImage(this.slotCanvases[l-1],0,0,w<<1,w<<1,0,0,w,w);
    }
    const r=this.renderer;
    const canCopy=!!(r?.copyTextureToTexture&&!r.getContext?.()?.isContextLost?.());
    for(let l=0;l<LEVELS;l++){
      const sl=slot>>l,dx=col*sl,dy=row*sl;
      const dstCtx=this.mipCtx[l];
      dstCtx.clearRect(dx,dy,sl,sl);
      dstCtx.drawImage(this.slotCanvases[l],dx,dy);
      if(canCopy){
        this._dst.set(dx,dy);
        r.copyTextureToTexture(this.slotTextures[l],this.texture,null,this._dst,0,l);
      }
    }
  }
  dispose(){
    for(const st of this.slotTextures)st.dispose();
    this.texture.dispose();
    this.material.dispose();
  }
}

// Pool per-resolution 2D ground mask atlases so lod 1/2 terrain meshes share
// one material and batch into 2x2 super-tiles instead of burning dozens of
// individual ownMat draws and CanvasTexture binds.
export class GroundAtlas{
  constructor(renderer,materials){
    this.renderer=renderer;
    this.materials=materials;
    this.pages=new Map();
    this.scratch=new Map();
  }
  supports(res){
    if(this.materials?.software||typeof document==='undefined'||!this.renderer?.copyTextureToTexture||!Object.hasOwn(TIERS,res))return false;
    const maxTex=this.renderer.capabilities?.maxTextureSize||4096;
    return (res+PAD*2)*TIERS[res].grid<=maxTex;
  }
  scratchCanvas(res){
    let c=this.scratch.get(res);
    if(!c){c=makeCanvas(res,res);this.scratch.set(res,c);}
    return c;
  }
  pageFor(res){
    if(!this.supports(res))return null;
    let page=this.pages.get(res);
    if(!page){
      const cfg=TIERS[res];
      page=new AtlasPage(this.renderer,this.materials,res,cfg.grid);
      this.pages.set(res,page);
    }
    return page;
  }
  // Allocate a slot (or reuse existing slot if same resolution), upload canvas,
  // and return {page, index, rect, material} or null when falling back to ownMat.
  assign(res,srcCanvas,prevEntry=null){
    if(prevEntry&&prevEntry.page.inner===res){
      prevEntry.page.upload(prevEntry.index,srcCanvas);
      return prevEntry;
    }
    const page=this.pageFor(res);
    if(!page){
      if(prevEntry)prevEntry.page.release(prevEntry.index);
      return null;
    }
    const index=page.allocate();
    if(index<0){
      if(prevEntry)prevEntry.page.release(prevEntry.index);
      return null;
    }
    if(prevEntry)prevEntry.page.release(prevEntry.index);
    page.upload(index,srcCanvas);
    return {page,index,rect:page.rectOf(index),material:page.material};
  }
  releaseMesh(mesh){
    const entry=mesh?.userData?.atlasEntry;
    if(!entry)return;
    entry.page.release(entry.index);
    delete mesh.userData.atlasEntry;
  }
  releaseTile(tile){
    const surface=tile?.userData?.surface;
    if(!surface||surface.parent!==tile)return;
    for(const m of surface.children)this.releaseMesh(m);
  }
  clear(){
    for(const p of this.pages.values())p.dispose();
    this.pages.clear();
    this.scratch.clear();
  }
}
