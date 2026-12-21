import * as T from 'three';
import {TILE,cellKey} from '../world/spatial.js';

// At low detail, a narrow lane can cost as much as an open
// plaza. Reject a batch only when its *entire* box projects into a single
// solid wall. No depth readback or camera-ray sampling is required.
export function wallScreen(o,ax,az,bx,bz,bottom,top){
  const u=bx-ax,v=bz-az,len=Math.hypot(u,v);
  if(len<2.1)return;
  const c=u/len,s=v/len;
  const x=ax-o.x,z=az-o.z,d=x*s-z*c;
  if(d<.46||d>54)return;
  const col=x*c+z*s;
  const left=(col+.046)/d,right=(col+len-.046)/d;
  const span=Math.atan(right)-Math.atan(left);
  if(span<.083)return;
  return {c,s,d,left,right,base:(bottom-o.y+.096)/d,top:(top-o.y-.163)/d,span};
}

export function behind(walls,o,box){
  const {min,max}=box;
  const x=(min.x+max.x)*.5-o.x,z=(min.z+max.z)*.5-o.z;
  const hw=(max.x-min.x)*.5,hd=(max.z-min.z)*.5;
  for(const w of walls){
    const {c,s}=w;
    const d=x*s-z*c,rd=Math.abs(s)*hw+Math.abs(c)*hd;
    if(d-rd<=w.d+.23)continue;
    const col=x*c+z*s,r=Math.abs(c)*hw+Math.abs(s)*hd;
    if(col-r<w.left*d+Math.abs(w.left)*rd||col+r>w.right*d-Math.abs(w.right)*rd)continue;
    if(min.y-o.y<w.base*d+Math.abs(w.base)*rd||max.y-o.y>w.top*d-Math.abs(w.top)*rd)continue;
    return true;
  }
  return false;
}

export class StreetVisibility{
  constructor(){
    this.hidden=[];this.culled=[];
    this.eye=new T.Vector3();
  }
  clear(){
    for(const mesh of this.hidden)mesh.visible=true;
    this.hidden.length=0;
    for(const mesh of this.culled)mesh.layers.enable(0);
    this.culled.length=0;
  }
  apply(city,camera){
    if(!camera||(!city.software&&!(city.low&&city.cullWalls))||city.agl>6)return;
    const scene=city.world,o=camera.getWorldPosition(this.eye);
    // A stationary eye can rotate without changing the wall projections.
    const reuse=this.origin?.equals(o)&&this.tiles===city.tiles.size&&this.cycle===city.cycle&&this.world===scene;
    const walls=reuse?this.walls:[];
    if(!reuse){
      this.origin??=new T.Vector3();
      this.origin.copy(o);this.tiles=city.tiles.size;this.cycle=city.cycle;this.world=scene;this.walls=walls;
      for(const h of scene.buildings.query(o.x,o.z,46)){
        if(h.store||h.special||h.exteriorModel||h.parts||h.type===7||h.height<3.51)continue;
        if(!city.tiles.has(cellKey(Math.floor(h.x/TILE),Math.floor(h.z/TILE))))continue;
        const p=h.rings[0];
        for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
          const wall=wallScreen(o,p[i],p[i+1],p[j],p[j+1],h.ground-.816,h.ground+h.height);
          if(wall)walls.push(wall);
        }
      }
      walls.sort((a,b)=>b.span-a.span);
      if(walls.length>12)walls.length=12;
    }
    const frustum=city.view.frustum;
    const check=(m,keep=false)=>{
      if(!m?.visible||!m.geometry||m.userData.changing)return;
      const g=m.geometry;
      if(!g.boundingSphere)g.computeBoundingSphere();
      if(!frustum.intersectsSphere(g.boundingSphere))return;
      if(!g.boundingBox)g.computeBoundingBox();
      if(frustum.intersectsBox(g.boundingBox)&&!behind(walls,o,g.boundingBox))return;
      if(keep){m.layers.disable(0);this.culled.push(m)}
      else{m.visible=false;this.hidden.push(m)}
    };
    for(const s of city.sites)if(s.mesh?.layers.mask===1)check(s.mesh,true);
    for(const m of city.skyline.air.features.values())if(m)check(m,true);
    for(const t of city.tiles.values()){
      for(const p of t.userData.blocks.values())check(p.mesh);
      check(t.userData.street);
      for(const m of t.userData.surface.children)if(m.layers.mask===1)check(m);
    }
    if(city.farBatch)for(const m of city.farBatch.group.children)check(m);
  }
}

