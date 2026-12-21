import * as T from 'three';
import {clamp} from '../core/math.js';
import {TILE,cellKey} from '../world/spatial.js';

// Hold the installed version on the return trip across a threshold. Steer
// and camera turns change job order, never the geometry at a given range.
export const ranges=(low,compact)=>compact?[33,68,139,220]:low?[45,106,191,305]:[100,205,345,500];
export const LEAD_SECONDS=.91,LEAD_METRES=54;

export function detail(d,last=-1,levels){
  for(let i=0;i<levels.length;i++){
    const hold=i===last?(i<2?(levels[0]<38?9:14):22):0;
    if(d<levels[i]+hold)return i;
  }
  return 4;
}

export class StreamView{
  constructor(){
    this.dir=new T.Vector3(0,0,-1);
    this.frustum=new T.Frustum();
    this.matrix=new T.Matrix4();
    this.sphere=new T.Sphere();
    this.vx=this.vz=this.speed=0;
  }
  sample(x,z,agl,camera,dt=.016,snap=false){
    if(!this.sampled||snap||Math.hypot(x-this.x,z-this.z)>32){
      this.vx=this.vz=0;
    }else{
      const h=clamp(dt,.001,.25);
      const alpha=1-Math.exp(-h*7.61);
      this.vx+=alpha*((x-this.x)/h-this.vx);
      this.vz+=alpha*((z-this.z)/h-this.vz);
    }
    this.sampled=true;
    this.x=x;this.z=z;this.agl=agl;
    this.speed=Math.min(88,Math.hypot(this.vx,this.vz));
    const lead=Math.min(LEAD_SECONDS,LEAD_METRES/Math.max(1,Math.hypot(this.vx,this.vz)));
    this.aheadX=x+this.vx*lead;this.aheadZ=z+this.vz*lead;
    this.hasCamera=!!camera;
    if(camera){
      camera.updateWorldMatrix(true,false);
      camera.getWorldDirection(this.dir);
      this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    }
  }
  sees(x,y,z,r){
    if(!this.hasCamera)return true;
    const s=this.sphere;
    s.center.set(x,y,z);s.radius=r;
    return this.frustum.intersectsSphere(s);
  }
  distance(cx,cz,rx=0,rz=0){
    return Math.hypot(Math.max(0,Math.abs(cx-this.x)-rx),Math.max(0,Math.abs(cz-this.z)-rz));
  }
  reach(cx,cz,rx=0,rz=0,d=this.distance(cx,cz,rx,rz)){
    const a=Math.max(0,Math.abs(cx-this.aheadX)-rx),b=Math.max(0,Math.abs(cz-this.aheadZ)-rz);
    return Math.min(d,Math.hypot(a,b)+5);
  }
  priority(d,reach,visible){
    // Tiles underfoot win even if the player is looking the other way.
    if(d<14)return d-360;
    return reach*.693+d*.307+(visible?0:Math.min(d*.75,104));
  }
}

// Once the camera clears the roofs, trade close-up shop fittings for
// district coverage. The usual LOD hysteresis also applies on descent.
export function streamHeight(agl,levels,low){
  const clearance=Math.max(0,agl-(low?10:17));
  return Math.min(agl*.89+clearance*(low?2.24:Math.max(0,levels[0]-42)/15),levels[2]*.78);
}

// Leave submission time for the geometry built during this frame. A late
// frame should shorten the next slice, especially at flight speed.
export function streamBudget(low,compact,agl,dt,urgent=false){
  const base=compact?3.2:low?3.65:4.71;
  const air=clamp((agl-12)/20,0,1);
  const late=clamp((dt-.0167)*50,0,1);
  // At high refresh, split background work across more frames. Keep the
  // full slice for the same near ring we finish on teleport and for a
  // growing backlog. Never change which jobs or detail levels are requested.
  const fast=urgent?0:clamp((.015-dt)/.007,0,1);
  return base*(1-air*.31)*(1-late*.36)*(1-fast*.24);
}

export function* cells(view,levels,tiles,w,low=false){
  const half=TILE*.5,limit=levels.at(-1),n=Math.ceil((limit+55)/TILE)+1;
  const x=Math.floor(view.x/TILE),z=Math.floor(view.z/TILE);
  // At altitude the player sees streets and roofs, not shop merchandise.
  // Reserve at least the central ring of paved ground even at the ceiling.
  // From above the rooftops, drop street-level fittings earlier on economy
  // profiles. Keep full detail while jumping or walking on elevated paths.
  const height=streamHeight(view.agl,levels,low);
  for(let tx=x-n;tx<=x+n;tx++)for(let tz=z-n;tz<=z+n;tz++){
    const cx=(tx+.5)*TILE,cz=(tz+.5)*TILE;
    const d=view.distance(cx,cz,half,half);
    if(d>limit+55)continue;
    const id=cellKey(tx,tz),prev=tiles.get(id)?.userData.lod;
    const reach=view.reach(cx,cz,half,half,d);
    const lod=detail(Math.hypot(reach,height),prev,levels);
    if(lod>3)continue;
    const visible=view.sees(cx,w.height(cx,cz)+7,cz,TILE*.754);
    let score=view.priority(d,reach,visible);
    if(prev!=null&&lod>prev)score+=640;
    if(lod<3&&(prev==null||prev===3)&&reach<130)score-=Math.max(31,151-reach*.45);
    yield {id,tx,tz,d,lod,score};
  }
}

