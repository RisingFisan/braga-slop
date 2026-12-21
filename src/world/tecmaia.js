import {meetingLevel,meetingDeck,meetingRise,meetingStair,onMeetingDeck,onMeetingStair,meetingWalls,meetingRails,flightSides,stairBlock,upperMeetingExit} from './sites/criticalMeetings.js';
import {inLink,stairDivider,linkStair,onLinkStair,onUpperLink,onBridge,linkFraction,upperWalls,groundWalls,bridgeSides} from './sites/criticalLink.js';
import {World} from './world.js';
import {Hydrology} from './hydrology.js';
import {Structures} from './infrastructure/structures.js';
import {Paving,attributes} from './paving.js';
import {Spatial} from './spatial.js';
import {shuttleCollisions} from './sites/shuttle.js';
import {campusHeight,campusFloor,grade} from './sites/tecmaiaTerrain.js';
import {inSuite,suite,suiteParts,suiteSeats,tierExit,wing} from './sites/genesisOffice.js';
import {lowerWalls,lowerBanks,officeParts,officeSeats,officeWalls,officeX,officeZ} from './sites/criticalOffice.js';
import {lowerOffice,lowerHeight,onDownFlight,inLowerRoom,bridgeLevel,flights,criticalLocal,kitchenLevel,officeHeight,criticalFrame,criticalAngle,receptionLevel,serviceBins,stairCore,stairFoot,stairWalls,
  yardBridge,yardHedges,yardSign} from './sites/critical.js';
import {dist2,extents,frame,nearest,pointInRing,rect} from '../core/math.js';
import {xy,angle,origin,transform,perimeter,blocks,courts,lanes,streetLabels,buildingLabels,parking,stride,terraces,furniture,
  entranceWall,fenceRuns,conferenceGallery,matchpointBalls,matchpointFlags,woods,inbound,campusPlaces,sportsFences,floodlights,
  ringSigns,streetSigns,parkingSigns,pathLights,courtBeds,bust,northShelter,noEntry,
  evolutisCrossing,pergolaPosts,recyclingBank,conferenceDoor,conferenceCrossing,hydrants,infineonArrow} from './sites/tecmaia.js';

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
const hallPoint=(x,z)=>xy(...criticalFrame(x,z));
const c=Math.cos(angle),s=Math.sin(angle);
function hallLocal(x,z){
  return criticalLocal((x-origin)*c+z*s,z*c-(x-origin)*s);
}
class CampusPaths extends Structures{
  move(p,x,z,r,dir){
    if(!p.spec&&dir===undefined){
      const [u,v]=hallLocal(x,z);
      if(p.level===meetingLevel||onMeetingStair(u,v)&&v<meetingStair.start){
        const level=v<meetingStair.start-.65?null:meetingLevel;
        return {x,z,level,y:this.w.floor(x,z,level),delta:0};
      }
      const [a,b]=criticalFrame(u,v);
      if(p.level===bridgeLevel||onLinkStair(a,b)||u<=29.6&&onBridge(a,b)){
        const hallExit=a>92&&u<29&&Math.abs(v-yardBridge.z)<2;
        const level=onLinkStair(a,b)?(a<linkStair.split?bridgeLevel:null):hallExit?null:bridgeLevel;
        return {x,z,level,y:this.w.floor(x,z,level),delta:0};
      }
      if(p.level===lowerOffice||onDownFlight(u,v)){
        const level=u>=flights.start?null:lowerOffice;
        return {x,z,level,y:this.w.floor(x,z,level),delta:0};
      }
    }
    return super.move(p,x,z,r,dir);
  }
  spawn(x,z,level){
    const [u,v]=hallLocal(x,z);
    const [a,b]=criticalFrame(u,v);
    if(level===meetingLevel&&onMeetingDeck(u,v)&&!this.w.mezzanine.blocked(x,z,.3))return meetingLevel;
    if(onLinkStair(a,b))return a<linkStair.split?bridgeLevel:null;
    if(level===bridgeLevel&&onUpperLink(a,b)&&!this.w.upper.blocked(x,z,.3))return bridgeLevel;
    if(onDownFlight(u,v)||level===lowerOffice&&inLowerRoom(u,v)&&!this.w.lower.blocked(x,z,.3))return lowerOffice;
    return super.spawn(x,z,level);
  }
  camera(p,x,z,alt){
    if(p.level===meetingLevel)return this.w.mezzanine.clearance(p.x,p.z,x,z,alt);
    if(p.level===bridgeLevel)return this.w.upper.clearance(p.x,p.z,x,z,alt);
    if(p.level===lowerOffice)return this.w.lower.clearance(p.x,p.z,x,z,alt);
    const clearance=super.camera(p,x,z,alt);
    // Keep a chase camera out of the steps behind the Génesis doorway.
    const u=(p.x-origin)*c+p.z*s,v=p.z*c-(p.x-origin)*s;
    const endV=z*c-(x-origin)*s;
    if(u>=linkStair.left&&u<=linkStair.right&&v<linkStair.start&&endV>linkStair.start)
      return Math.min(clearance,(linkStair.start-v)/(endV-v));
    return clearance;
  }
  ceiling(x,z,level,floor){
    if(level===lowerOffice){
      const [u,v]=hallLocal(x,z);
      if(!onDownFlight(u,v)&&u<flights.start)return this.w.officeBase+kitchenLevel-.16;
    }
    const ceiling=this.w.officeCeiling(x,z,level);
    if(ceiling!=null&&floor<ceiling)return ceiling-.21;
    for(const cover of this.w.coveredWalks){
      if(floor<cover.y-1.3&&pointInRing(x,z,cover.ring))return cover.y-.22;
    }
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
    for(const [name,width,path,kind=4,oneWay=0] of lanes){
      const labelPath=streetLabels[name]&&transform(streetLabels[name]);
      const road=attributes({name,width,p:transform(path),labelPath,kind,style:0,flags:oneWay?1:0},oneWay?[oneWay,oneWay]:undefined);
      if(kind===5)road.limit=30;
      this.addRoad(road);
    }
    this.roads[2].roundabout=true;
    for(const node of this.nodesList){
      if(node.edges.some(e=>e.road.roundabout)&&node.edges.some(e=>!e.road.roundabout))node.giveWay=true;
    }
    this.infra=new CampusPaths(this);
    for(const drive of [false,true])this.markNetwork(drive,this.nodesList[0]);
    for(const {id,ring,x,z,height,width,a,placeId:parent,hall} of blocks){
      const placeId=parent||({porter:'tecmaia',conference:'business',auditorium:'business',
        labs:'genesis',link:'genesis',labReturn:'genesis',rearWing:'patio',workshops:'genesis',
        annex:'infineon',infineonWest:'infineon',infineonEast:'infineon'})[id]||id;
      const b={id,rings:[transform(ring)],height,ground:hall?grade(...stairFoot)+.055:grade(x,z),special:true,roof:false,
        place:campusPlaces.find(p=>p.id===placeId),label:buildingLabels[id],width,a:angle+a};
      index(this.buildings,b);this.allBuildings.push(b);this.byId.set(id,b);
      if(id==='dispatch'){
        this.solid(...hallPoint((hall.left+hall.right)/2,(hall.back+8.54)/2),width,8.54-hall.back,angle+criticalAngle,height);
      }else if(id===wing.id){
        for(const p of suiteParts)this.solid(...xy(x+p.x,z+p.z),p.w,p.d,angle+p.a,p.h);
      }else if(!['critical','reception','patioLink','expeditors','link','labReturn','rearWing'].includes(id))this.collider(b.rings,height);
    }
    for(const [x,z,w,d] of officeWalls)this.solid(...xy(...criticalFrame(x,z)),w,d,angle+criticalAngle,7.21);
    for(const {x,z,w,d,a,h} of officeParts){
      this.solid(...xy(...criticalFrame(x+officeX,z+officeZ)),w,d,angle+criticalAngle+a,h);
    }
    this.officeBase=grade(...stairFoot)+.055+receptionLevel;
    this.linkBase=grade(wing.x,wing.z)+.055;
    this.mezzanine=new World();
    for(const [x,z,w,d] of [...meetingWalls,...meetingRails,...flightSides])
      this.mezzanine.solid(...hallPoint(x,z),w,d,angle+criticalAngle,2.2);
    for(const [x,z,w,d] of [stairBlock,...flightSides])this.solid(...hallPoint(x,z),w,d,angle+criticalAngle,3.8);
    for(const p of officeParts)if(['meeting','conference','display'].includes(p.kind))
      this.mezzanine.solid(...hallPoint(p.x+officeX,p.z+officeZ),p.w,p.d,angle+criticalAngle+p.a,p.h);
    this.upper=new World();
    for(const [u,v,w,d] of [...groundWalls,stairDivider])this.solid(...xy(u,v),w,d,angle,4.3);
    for(const [u,v,w,d] of [...upperWalls,stairDivider])this.upper.solid(...xy(u,v),w,d,angle,3);
    for(const {z,end} of bridgeSides)this.upper.solid(...hallPoint((28.5+end)/2,z),end-28.5,.24,angle+criticalAngle,3);
    this.lower=new World();
    for(const [x,z,w,d] of lowerWalls)this.lower.solid(...hallPoint(x,z),w,d,angle+criticalAngle,4.9);
    this.fixedSeats=[];
    const chair=(x,z,a,lift=0,level=null)=>{
      const b={x,z,level,y:this.floor(x,z,level)+lift,c:Math.cos(a),s:Math.sin(a),chair:true,cinema:true,checkWalls:true};
      this.fixedSeats.push(b);
    };
    for(const {x,z,a,lift} of officeSeats)chair(...xy(...criticalFrame(x+officeX,z+officeZ)),angle+criticalAngle+a,lift);
    for(const p of officeParts)if(p.kind==='conference'){
      const x=p.x+officeX,z=p.z+officeZ;
      chair(...hallPoint(x,z),angle+criticalAngle+(z>2.375?Math.PI:0),.012,meetingLevel);
    }
    for(const [x,z] of lowerBanks){
      this.lower.solid(...hallPoint(x,z),4.76,1.52,angle+criticalAngle,1.35);
      for(const s of [-1,1])for(const offset of [-1.56,0,1.56]){
        const seat=hallPoint(x+offset,z+s*1.12);
        this.lower.solid(...seat,.63,.61,angle+criticalAngle,1.21);
        chair(...seat,angle+criticalAngle+(s>0?Math.PI:0),0,lowerOffice);
      }
    }
    for(const {x,z,a,lift} of suiteSeats)chair(...xy(wing.x+x,wing.z+z),angle+a,lift);
    this.benches=this.fixedSeats;
    const area=(kind,ring)=>{
      const a={kind,rings:[transform(ring)]};
      index(this.areas,a);this.allAreas.push(a);
    };
    area(4,perimeter);
    for(const ring of woods)area(2,ring);
    const bridge=rect(...criticalFrame(yardBridge.x,yardBridge.z),yardBridge.width,yardBridge.depth,criticalAngle);
    const gallery=conferenceGallery,door=conferenceDoor;
    this.coveredWalks=[
      {ring:transform(bridge),y:grade(...stairFoot)+.055+yardBridge.soffit},
      {ring:transform(rect(door.x-door.depth/2,door.z,door.depth,door.width,0)),y:this.byId.get('conference').ground+door.soffit},
      {ring:transform(rect(gallery.x,gallery.z,gallery.width,gallery.depth,0)),y:this.byId.get('conference').ground+gallery.soffit}
    ];
    area(6,bridge);
    for(const [x,z,width,depth] of courts)area(8,rect(x,z,width,depth,0));
    this.furniture=new Spatial();
    for(const [kind,u,v,a,scale] of furniture){
      const [x,z]=xy(u,v);
      this.furniture.add({kind,x,z,a:angle+a,scale,minX:x,minZ:z,maxX:x,maxZ:z},x,z);
    }
    this.buildObjects();
    for(const [u,v] of terraces){
      this.solid(...xy(u,v),1.35,1.35,angle,.86);
      this.solid(...xy(u,v),.1,.1,angle,2.9);
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2+.14;
        const [x,z]=xy(u+.96*Math.sin(a),v+.96*Math.cos(a));
        this.solid(x,z,.44,.49,angle-a,.89);
        chair(x,z,angle-a+Math.PI,-.04);
      }
    }
    for(const [x,z,w,d] of yardHedges)this.solid(...xy(...criticalFrame(x,z)),w,d,angle+criticalAngle,.82);
    for(const [x,z] of serviceBins)this.solid(...xy(...criticalFrame(x,z)),1.37,1.02,angle+criticalAngle,1.23);
    this.solid(...xy(...criticalFrame(yardSign.x,yardSign.z)),yardSign.width,.13,angle+criticalAngle,1.46);
    this.solid(...xy(...criticalFrame(stairCore.x,stairCore.z)),stairCore.width,stairCore.depth,angle+criticalAngle,stairCore.height);
    this.collider(this.byId.get('rearWing').rings,3);
    this.solid(...xy(95,84.05),6,22.1,angle,4.15);
    for(const [x,z,u,v,h,k,w] of stairWalls){
      this.solid(...xy(...criticalFrame((x+u)/2,(z+v)/2)),Math.hypot(u-x,v-z)+w,w,
        angle+criticalAngle+Math.atan2(v-z,u-x),Math.max(h,k));
    }
    for(const s of [-1,1]){
      this.solid(...xy(-55+s*11.6,-71.47),11,1.05,angle,.87);
      this.solid(...xy(-55+s*25.4,-71.4),14.4,.09,angle,1.17);
      for(const x of [42,126]){
        this.solid(...xy(x+s*18,-72.48),16,1.05,angle,x===42?.87:.59);
        this.solid(...xy(x+s*2.445,-73.059),.566,.57,angle,1.2);
        this.solid(...xy(x+s*3.48,-73.443),.2,1.19,angle,3.86);
      }
    }
    for(const [x,z,r] of matchpointBalls)this.solid(...xy(x,z),2*r,2*r,angle,2*r+.43);
    for(const [x,z] of matchpointFlags)this.solid(...xy(x,z),.13,.13,angle,6.6);
    for(let i=0;i<5;i++)this.solid(...xy(-41+i*2.51,38.3),.12,.12,angle,9.7);
    for(const [x,z,width] of courts.slice(1))this.solid(...xy(x,z),width===10?width:width-2.56,.09,angle,1.08);
    for(const [x,z,u,v] of sportsFences)this.solid(...xy((x+u)/2,(z+v)/2),
      Math.hypot(u-x,v-z)+.08,.1,angle+Math.atan2(v-z,u-x),3);
    for(const [x,z] of floodlights)this.solid(...xy(x,z),.18,.18,angle,8);
    for(const [x,z] of [...ringSigns,...streetSigns,...parkingSigns,noEntry,infineonArrow])this.solid(...xy(x,z),.11,.11,angle,2.7);
    for(const [x,z] of hydrants)this.solid(...xy(x,z),.32,.26,angle,.86);
    for(const [u,v,a] of [[...evolutisCrossing,-Math.PI/2],[...conferenceCrossing,0]]){
      const [x,z]=xy(u,v);
      this.addPropObject('sign',x,grade(u,v),z,{a:angle+a,baked:true});
    }
    for(const [x,z] of pergolaPosts)this.solid(...xy(x,z),.16,.16,angle,2.75);
    for(const [x,z] of recyclingBank)this.solid(...xy(x,z),1.34,1.24,angle,1.53);
    const shelter=northShelter;
    this.solid(...xy(shelter.x-.78,shelter.z),.14,shelter.depth,angle,2.62);
    this.solid(...xy(shelter.x-.39,shelter.z),.68,4.2,angle,.55);
    for(const s of [-1,1])this.solid(...xy(shelter.x,shelter.z+s*3.1),shelter.width,.11,angle,2.62);
    for(const [x,z] of pathLights)this.solid(...xy(x,z),.19,.16,angle,.82);
    for(const [x,z,w,d] of courtBeds)this.solid(...xy(x,z),w,d,angle,.68);
    this.solid(...xy(...bust),1,.8,angle,1.96);
    for(const s of [-1,1])this.solid(...xy(-25.74,29+s*2.78),2.54,.16,angle,1);
    for(const s of [-1,1])this.solid(...xy(-127+s*17.9,-25),1.1,4,angle,2.3);
    this.solid(...xy(0,0),1.23,1.23,angle,11.9);
    this.solid(...xy(19,111),3.7,1,angle,4.8);
    this.solid(...xy(11.7,147),12.8,.2,angle,1.13);
    const wall=entranceWall;
    this.solid(...xy(wall.x,wall.z),wall.width,wall.depth,angle,wall.height);
    shuttleCollisions(this,inbound);
    for(const run of fenceRuns)for(let i=2;i<run.length;i+=2){
      const x=run[i],z=run[i+1],u=run[i-2],v=run[i-1];
      this.solid(...xy((x+u)/2,(z+v)/2),Math.hypot(x-u,z-v)+.1,.22,angle+Math.atan2(z-v,x-u),2);
    }
    this.solid(...xy(-5,-113),11.12,.22,angle,2.3);
    this.streetParking=new Spatial();
    this.campusBays=[];
    for(const [u,v,n,a] of parking){
      const at=frame(u,v,a);
      area(6,rect(...at((n-1)*stride/2,0),n*stride,5.25,a));
      for(let i=0;i<n;i++){
        const [x,z]=xy(...at(i*stride,0));
        if(this.blocked(x,z,2.4))continue;
        const slot={x,z,a:angle+a+(i%3?0:Math.PI),minX:x,maxX:x,minZ:z,maxZ:z};
        this.streetParking.add(slot,x,z);
        this.campusBays.push(slot);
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
  officeCeiling(x,z,level=null){
    const c=Math.cos(angle),s=Math.sin(angle),dx=x-origin;
    const u=dx*c+z*s,v=z*c-dx*s;
    if(level===meetingLevel)return this.officeBase+4.89;
    if(level===bridgeLevel||onLinkStair(u,v))return this.officeBase+3;
    if(inLink(u,v))return this.officeBase-.18;
    if(inSuite(u,v))return grade(wing.x,wing.z)+.055+suite.ceiling;
    const h=officeHeight(u,v);
    return h==null?null:grade(...stairFoot)+.055+receptionLevel+h;
  }
  height(x,z){return campusHeight(x,z)}
  floor(x,z,level=null){
    const u=(x-origin)*c+z*s,v=z*c-(x-origin)*s;
    if(onLinkStair(u,v))return this.linkBase+(this.officeBase-this.linkBase)*linkFraction(u,v);
    if(level===meetingLevel){
      const [a,b]=criticalLocal(u,v);
      return this.officeBase+(onMeetingStair(a,b)?meetingRise(b):meetingDeck);
    }
    if(level===bridgeLevel)return this.officeBase;
    if(level===lowerOffice)return this.officeBase+lowerHeight(...hallLocal(x,z));
    return campusFloor(x,z);
  }
  walkTop(x,z,level,max){
    return level===lowerOffice||level===bridgeLevel||level===meetingLevel?null:super.walkTop(x,z,level,max);
  }
  interiorExit(p){
    if(p.level===meetingLevel)return upperMeetingExit(...hallLocal(p.x,p.z)).map(([a,b])=>{
      const [x,z]=hallPoint(a,b);
      return {x,z,level:b<meetingStair.start-.65?null:meetingLevel};
    });
    if(p.level===bridgeLevel){
      const u=(p.x-origin)*c+p.z*s,v=p.z*c-(p.x-origin)*s;
      const path=[];
      const via=(x,z)=>{const [X,Z]=xy(x,z);path.push({x:X,z:Z,level:bridgeLevel})};
      if(!onBridge(u,v)){
        if(v>95.1){
          via(u,99.5);
          via(89,99.5);
        }else if(u>92){
          const door=v>82?87.6:76.7;
          via(u,door);
          via(89,door);
        }else if(onLinkStair(u,v)){
          via(82.55,v);
          via(82.55,53.5);
          via(89,53.5);
        }else via(89,v);
        via(89,60.74);
      }
      const [x,z]=hallPoint(28,yardBridge.z);
      if(!onBridge(u,v))via(92,60.74);
      path.push({x,z,level:null});
      return path;
    }
    if(p.level===lowerOffice)return this.lowerRoute(p);
    const u=(p.x-origin)*c+p.z*s,v=p.z*c-(p.x-origin)*s;
    if(onLinkStair(u,v)){
      return [[84.65,v],[84.65,53.5],[84.65,51.25]].map(q=>{
        const [x,z]=xy(...q);
        return {x,z,level:null};
      });
    }
    const dx=p.x-origin;
    return tierExit(dx*c+p.z*s-wing.x,p.z*c-dx*s-wing.z);
  }
  lowerRoute(p){
    if(p.level!==lowerOffice)return null;
    const [u,v]=hallLocal(p.x,p.z);
    const path=[];
    if(!onDownFlight(u,v)){
      // Enter the long aisle via the nearest gap between desk banks.
      if(v<14.61&&u<=flights.well-.73){
        const gap=lowerBanks.flatMap(([x])=>[x-3.29,x+3.29]).sort((a,b)=>Math.abs(a-u)-Math.abs(b-u))[0];
        path.push([gap,14.18],[gap,18.97]);
      }else if(u>flights.well-.73)path.push([flights.well-.73,v]);
      else if(v<18.97)path.push([u,18.97]);
      path.push([flights.well-.73,19.4],[3.77,19.4],[3.77,20.65]);
    }
    if(onDownFlight(u,v))path.push([u,20.65]);
    path.push([flights.start+1.1,(flights.front+flights.divider)/2]);
    return path.map(([x,z])=>{
      const [X,Z]=hallPoint(x,z);
      return {x:X,z:Z,level:x<flights.start?lowerOffice:null};
    });
  }
  water(){return false}
  contains(x,z){return pointInRing(x,z,this.boundary)}
  pushOut(p,r,altitude=0,early=false,withObjects=true,skip=null){
    if(p.level===meetingLevel)return this.mezzanine.pushOut(p,r,altitude,early,false,skip);
    if(p.level===bridgeLevel)return this.upper.pushOut(p,r,altitude,early,false,skip);
    if(p.level===lowerOffice)return this.lower.pushOut(p,r,altitude,early,false,skip);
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
