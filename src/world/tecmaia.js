import {World} from './world.js';
import {Hydrology} from './hydrology.js';
import {Structures} from './infrastructure/structures.js';
import {Paving,attributes} from './paving.js';
import {Spatial} from './spatial.js';
import {shuttleCollisions} from './sites/shuttle.js';
import {campusHeight,campusFloor,grade} from './sites/tecmaiaTerrain.js';
import {criticalFrame,criticalAngle,lightwell,receptionLevel,serviceBins,stairCore,stairFoot,stairWalls,
  yardBridge,yardHedges,yardSign} from './sites/critical.js';
import {dist2,extents,frame,nearest,pointInRing,rect} from '../core/math.js';
import {xy,angle,transform,perimeter,blocks,courts,lanes,streetLabels,buildingLabels,parking,stride,terraces,furniture,
  entranceWall,matchpointBalls,matchpointFlags,woods,inbound,campusPlaces} from './sites/tecmaia.js';

// Offset neighbouring edges together at a corner. Unlike a bounding box,
// this follows the cut-in at the gate and the bend round the industrial lots.
function inset(ring,pad){
  const n=ring.length,result=[];
  function normal(i,j){
    const dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1],len=Math.hypot(dx,dz);
    return [-dz/len,dx/len];
  }
  for(let i=0;i<n;i+=2){
    const [a,b]=normal((i+n-2)%n,i),[c,d]=normal(i,(i+2)%n);
    const t=pad/(1+a*c+b*d);
    result.push(ring[i]+(a+c)*t,ring[i+1]+(b+d)*t);
  }
  return result;
}
function index(table,item){
  Object.assign(item,extents(item.rings[0]));
  table.add(item,item.minX,item.minZ,item.maxX,item.maxZ);
}
class CampusPaths extends Structures{
  ceiling(x,z,level,floor){
    const cover=this.w.yardCover;
    if(cover&&floor<cover.y-1.3&&pointInRing(x,z,cover.ring))return cover.y-.22;
    return super.ceiling(x,z,level,floor);
  }
}
export class TecMaia extends World{
  constructor(){
    super();
    this.region='tecmaia';
    this.boundary=transform(perimeter);
    const {minX,minZ,maxX,maxZ}=extents(this.boundary);
    this.bounds=[minX,minZ,maxX,maxZ];
    this.insets=new Map();
    this.hydro=new Hydrology(this);
    this.paving=new Paving(this);
    this.businesses=[];this.services=[];this.racks=[];
    for(const [name,width,path,kind=4] of lanes){
      const labelPath=streetLabels[name]&&transform(streetLabels[name]);
      this.addRoad(attributes({name,width,p:transform(path),labelPath,kind,style:0,flags:0}));
    }
    this.infra=new CampusPaths(this);
    for(const drive of [false,true])this.markNetwork(drive,this.nodesList[0]);
    for(const {id,ring,x,z,height,width,a,placeId:parent,hall} of blocks){
      const placeId=parent||({porter:'tecmaia',conference:'business',auditorium:'business',
        labs:'genesis',link:'genesis',labReturn:'genesis',rearWing:'patio',workshops:'genesis',annex:'infineon'})[id]||id;
      const b={id,rings:[transform(ring)],height,ground:hall?grade(...stairFoot)+.055:grade(x,z),special:true,roof:false,
        place:campusPlaces.find(p=>p.id===placeId),label:buildingLabels[id],width,a:angle+a};
      index(this.buildings,b);this.allBuildings.push(b);this.byId.set(id,b);
      this.collider(b.rings,height);
    }
    const area=(kind,ring)=>{
      const a={kind,rings:[transform(ring)]};
      index(this.areas,a);this.allAreas.push(a);
    };
    area(4,perimeter);
    for(const ring of woods)area(2,ring);
    const bridge=rect(...criticalFrame(yardBridge.x,yardBridge.z),yardBridge.width,yardBridge.depth,criticalAngle);
    this.yardCover={ring:transform(bridge),y:grade(...stairFoot)+.055+yardBridge.soffit};
    area(6,bridge);
    for(const [x,z,width,depth] of courts)area(8,rect(x,z,width,depth,0));
    this.furniture=new Spatial();
    for(const [kind,u,v,a,scale] of furniture){
      const [x,z]=xy(u,v);
      this.furniture.add({kind,x,z,a:angle+a,scale,minX:x,minZ:z,maxX:x,maxZ:z},x,z);
    }
    this.buildObjects();
    for(const [u,v] of terraces)this.solid(...xy(u,v),2.1,2.1,angle,1.1);
    for(const [x,z,w,d] of yardHedges)this.solid(...xy(...criticalFrame(x,z)),w,d,angle+criticalAngle,.82);
    for(const [x,z] of serviceBins)this.solid(...xy(...criticalFrame(x,z)),1.37,1.02,angle+criticalAngle,1.23);
    this.solid(...xy(...criticalFrame(yardSign.x,yardSign.z)),yardSign.width,.13,angle+criticalAngle,1.46);
    for(const {x,z,width,depth,height=receptionLevel} of [lightwell,stairCore]){
      this.solid(...xy(...criticalFrame(x,z)),width,depth,angle+criticalAngle,height);
    }
    this.solid(...xy(94.6,88.62),.44,13.41,angle,2.23);
    for(const [x,z,u,v,h,k,w] of stairWalls){
      this.solid(...xy(...criticalFrame((x+u)/2,(z+v)/2)),Math.hypot(u-x,v-z)+w,w,
        angle+criticalAngle+Math.atan2(v-z,u-x),Math.max(h,k));
    }
    for(const s of [-1,1]){
      this.solid(...xy(-55+s*11.6,-71.47),11,1.05,angle,.87);
      this.solid(...xy(-55+s*25.4,-71.4),14.4,.09,angle,1.17);
      for(const x of [42,126])this.solid(...xy(x+s*18,-72.48),16,1.05,angle,.87);
    }
    for(const [x,z,r] of matchpointBalls)this.solid(...xy(x,z),2*r,2*r,angle,2*r+.43);
    for(const [x,z] of matchpointFlags)this.solid(...xy(x,z),.13,.13,angle,6.6);
    for(let i=0;i<5;i++)this.solid(...xy(-41+i*2.51,38.3),.12,.12,angle,9.7);
    for(const [x,z,width] of courts.slice(1))this.solid(...xy(x,z),width-2.56,.09,angle,1.08);
    this.solid(...xy(0,0),1.23,1.23,angle,11.9);
    this.solid(...xy(19,111),3.7,1,angle,4.8);
    this.solid(...xy(11.7,147),12.8,.2,angle,1.13);
    const wall=entranceWall;
    this.solid(...xy(wall.x,wall.z),wall.width,wall.depth,angle,wall.height);
    shuttleCollisions(this,inbound);
    for(let i=0,j=perimeter.length-2;i<perimeter.length;j=i,i+=2){
      const x=perimeter[i],z=perimeter[i+1],u=perimeter[j],v=perimeter[j+1];
      this.solid(...xy((x+u)/2,(z+v)/2),Math.hypot(x-u,z-v)+.1,.22,angle+Math.atan2(z-v,x-u),2);
    }
    this.streetParking=new Spatial();
    for(const [u,v,n,a] of parking){
      const at=frame(u,v,a);
      area(6,rect(...at((n-1)*stride/2,0),n*stride,5.25,a));
      for(let i=0;i<n;i++){
        const [x,z]=xy(...at(i*stride,0));
        if(this.blocked(x,z,2.4))continue;
        const slot={x,z,a:angle+a+(i%3?0:Math.PI),minX:x,maxX:x,minZ:z,maxZ:z};
        this.streetParking.add(slot,x,z);
      }
    }
    this.entry=campusPlaces[0];
    const [x,z]=xy(-70,4);
    this.landingPad={x,z,a:angle};
  }
  arrivalBays(pos){
    // The closest road to the café is behind the hall. Use the spaces
    // at the foot of the covered walk instead, on the Rua do Saber side.
    const patio=campusPlaces.find(p=>p.id==='patio');
    const [x,z]=dist2(pos.x,pos.z,patio.x,patio.z)<4?xy(103,20):[pos.x,pos.z];
    const cost=q=>dist2(x,z,q.x,q.z);
    return this.streetParking.query(x,z,20)
      .filter(q=>cost(q)>3.4**2&&cost(q)<20**2&&this.clearance(x,z,q.x,q.z,1.08)>.98)
      .sort((a,b)=>cost(a)-cost(b));
  }
  height(x,z){return campusHeight(x,z)}
  floor(x,z){return campusFloor(x,z)}
  water(){return false}
  contains(x,z){return pointInRing(x,z,this.boundary)}
  pushOut(p,r,altitude=0,early=false,withObjects=true,skip=null){
    if(!this.contains(p.x,p.z)){
      if(early)return true;
      this.keepInBounds(p,r+.15);
      super.pushOut(p,r,altitude,false,withObjects,skip);
      return 1;
    }
    return super.pushOut(p,r,altitude,early,withObjects,skip);
  }
  keepInBounds(p,pad=1){
    if(!this.insets.has(pad))this.insets.set(pad,inset(this.boundary,pad));
    const ring=this.insets.get(pad);
    if(pointInRing(p.x,p.z,ring))return p;
    let best=Infinity,point;
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const q=nearest(p.x,p.z,ring[j],ring[j+1],ring[i],ring[i+1]);
      const d=dist2(p.x,p.z,q.x,q.z);
      if(d<best){point=q;best=d}
    }
    p.x=point.x;p.z=point.z;
    return p;
  }
}
