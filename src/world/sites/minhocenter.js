import {underNova} from './nova.js';
import {extents,frame,inside,mix,rect,smoothstep} from '../../core/math.js';
import {Spatial} from '../spatial.js';
import {retailBounds} from './minhoRetail.js';
import {underParque} from './bragaParque.js';

const id=41680182,X=1972.2,Z=960.2,A=1.4246,xy=frame(X,Z,A);
const both=[-1,1],entries=[[0,0,1],[117.46,1.254,-1]];
const lamps=[[-7.5,35.067],[22.5,49.95],[52.58,48.68],[82.4,49.39],
  [112.6,39.184],[142.4,51.354],[37.509,90.23],[97.55,91.37]];
const shelters=[[7.5,38.851],[37.5,65.891],[97.5,43.641],[127.5,65.742]];
export {id,X,Z,A,xy,entries,lamps,shelters};

// Level 0 is the public gallery and open-air parking terrace. P-1 opens
// directly onto the roundabout. It is an area, not a road passage ID.
export const GARAGE=-1,deckY=12.4,drop=4.5;
export const ramp={u:9.3,half:3.55,top:59,end:91};
// Both banks run along the façade. The high ends face the entrance halls;
// at P−1 a right-angle lobby opens onto the parking aisle.
export const walkLength=22,walkWidth=4,walkSpeed=.625;
export const walks=entries.map(([u,,hand])=>{
  const top=u+hand*8,base=top+hand*walkLength;
  return {top,base,hand,v:-3.3,mid:(top+base)/2,door:base+hand*3.2,end:base+hand*7.6};
});
export const lobbyWalls=[[-23,walks[0].door-3],[walks[0].door+3,walks[1].door-3],[walks[1].door+3,140]];
const c=Math.cos(A),s=Math.sin(A);
export const local=(x,z)=>[(x-X)*c+(z-Z)*s,(z-Z)*c-(x-X)*s];
export const nearMinho=(x,z)=>x>1810&&x<2200&&z>858&&z<1182;
const stairs=(u,v)=>u>=-35&&u<=-23&&Math.abs(v-12.5)<2.12;
export const belt=(u,v)=>walks.find(w=>Math.abs(u-w.mid)<=walkLength/2&&Math.abs(v-w.v)<=walkWidth/2);
const lobby=(u,v)=>walks.some(w=>Math.abs(u-w.door)<=3.2&&v>=w.v-walkWidth/2&&v<=1.3);
// The right-hand lane rises towards the nearest door.
export function carryOnWalk(p,next,dt){
  const [u,v]=local(p.x,p.z);
  const walk=belt(u,v);
  if(walk){
    const d=Math.sign(v-walk.v)*walkSpeed*dt;
    next.x+=d*c;next.z+=d*s;
  }
}
export const onRamp=(u,v)=>Math.abs(u-ramp.u)<=ramp.half&&v>=ramp.top&&v<=ramp.end;
export const onTerrace=(u,v)=>u>=-23&&u<=147&&v>=0&&v<=(u<134?124:122);
const portals=v=>v>15&&v<23.4||v>24.2&&v<33;
// Switch on the level section of road. The front bumper must already be
// on P-1 when it reaches the safety rail above the opening.
const portalStart=-26.5;

// Keep the distant terrain and neighbouring streets continuous. Only the
// detailed terrain grid is excavated; its road triangles sample the same cut.
export function minhoGrade(x,z,y){
  const [u,v]=local(x,z);
  const edge=Math.max(-36-u,u-163+15*smoothstep(16,54,v),-179-v,v-124);
  const low=(1-smoothstep(-23,-16,u))*smoothstep(-24,0,v);
  return mix(deckY-.1-drop*low,y,smoothstep(0,20,edge));
}
export function minhoCut(x,z,y){
  const [u,v]=local(x,z);
  if(u>=-23&&u<=143&&v>=-3&&v<=120||walks.some(w=>Math.abs(u-w.mid)<21&&v>-10&&v<1))
    return deckY-drop-.55;
  return y;
}
export function inCentre(w,x,z){
  return nearMinho(x,z)&&!!w.minho&&inside(x,z,w.byId.get(id).rings);
}
export function sheltered(w,p){
  const ceiling=p&&w?.officeCeiling?.(p.x,p.z,p.level);
  if(ceiling!=null&&p.y<ceiling)return true;
  if(underNova(w,p)||underParque(w,p))return true;
  if(!w?.minho||!p||!nearMinho(p.x,p.z)||p.y>deckY+10.9)return false;
  const [u,v]=local(p.x,p.z);
  if(p.level===GARAGE)return !onRamp(u,v)&&u>=-23;
  return inCentre(w,p.x,p.z)||entries.some(([x,z])=>Math.abs(u-x)<9&&v>z&&v<z+11);
}
export function minhoFloor(w,x,z,level){
  // The mapped road tunnel clips the south-west corner of the site.
  if(level!=null&&level!==GARAGE)return;
  const [u,v]=local(x,z);
  if(onRamp(u,v))return deckY-drop*(v-ramp.top)/(ramp.end-ramp.top);
  const walk=belt(u,v);
  if(walk)return deckY-drop*Math.abs(u-walk.top)/walkLength;
  // The wheelbase straddles the crest for the first/last part of the turn.
  if(level===GARAGE&&Math.abs(u-ramp.u)<ramp.half&&v>56.2&&v<ramp.top)return deckY;
  if(level===GARAGE)return deckY-drop;
  if(stairs(u,v))return deckY+drop*(u+23)/12;
  if(onTerrace(u,v)||inside(x,z,w.byId.get(id).rings))return deckY;
}
export function garageLevel(x,z,level){
  const [u,v]=local(x,z);
  if(onRamp(u,v)||belt(u,v)||u>=portalStart&&u< -23&&portals(v))return GARAGE;
  if(level===GARAGE&&(u>=portalStart&&u<=141&&v>=0&&v<=119||lobby(u,v)))return GARAGE;
  return null;
}
export function garageMove(p,x,z){
  const [u,v]=local(x,z);
  const [prevU,prevV]=local(p.x,p.z);
  if(p.level===GARAGE){
    const walk=belt(prevU,prevV);
    if(u<portalStart||onRamp(prevU,prevV)&&v<ramp.top||walk&&(u-walk.top)*walk.hand<0)return null;
    if(u< -23&&!portals(v))return null;
    return GARAGE;
  }
  // Stop a tall vehicle at the bar, before its front reaches the opening.
  if(p.spec?.roof>2.5&&((u>=-30.6-p.spec.len/2&&u< -23&&portals(v))||
    Math.abs(u-ramp.u)<ramp.half&&v>=ramp.top-p.spec.len/2&&v<=ramp.end))return 'heightLimit';
  if(onRamp(u,v)||belt(u,v)||u>=portalStart&&u< -23&&prevU< -23&&portals(v))return GARAGE;
  return null;
}
// A chase camera can be on the other side of a threshold from its target.
// In particular, the wall beneath the crest is not in the upper sightline.
export function cameraLevel(p,x,z){
  if(!nearMinho(p.x,p.z))return p.level;
  const [u,v]=local(p.x,p.z),[a,b]=local(x,z);
  if(p.level===GARAGE){
    const walk=belt(u,v);
    if(onRamp(u,v)&&b<ramp.top||walk&&(a-walk.top)*walk.hand<0||a<portalStart)return null;
  }else if(p.level==null&&u< -23&&portals(v)&&a>=portalStart)return GARAGE;
  return p.level;
}
export function minhoCeiling(w,x,z,level){
  const [u,v]=local(x,z);
  if(u> -31&&u< -23&&portals(v))return deckY-drop+2.32;
  if(level===GARAGE){
    if(onRamp(u,v)&&v<ramp.end-2)return Infinity;
    if(belt(u,v))return deckY+4.05;
    return deckY-(u< -20||v<2?2.16:1.58);
  }
  if(entries.some(([a,b])=>Math.abs(u-a)<5&&Math.abs(v-b)<1.6))return deckY+2.86;
  if(inCentre(w,x,z))return deckY+4.05;
  return Infinity;
}

// Generate the two faces of a wall from the same clipped spans. The northern
// opening straddles the last vertex of the source footprint.
export const doorHalf=3.85;
export function wallSpans(i,width,x,z,a){
  if(i!==14&&i!==21&&i!==22)return [[-width/2,width/2]];
  const u=local(x,z)[0],k=Math.cos(a-A);
  const entry=entries[i===14?1:0][0],mid=(entry-u)/k,r=doorHalf/Math.abs(k);
  return [[-width/2,Math.min(mid-r,width/2)],[Math.max(mid+r,-width/2),width/2]].filter(([l,h])=>h-l>.005);
}

export const columns=[],bays=[],deckBays=[];
export const deckRows=[[30.397,9],[60.026,19]],deckPitch=2.675;
for(let u=-7.5;u<140;u+=15){
  for(let v=15;v<=111;v+=8){
    if(Math.abs(u-ramp.u)<6&&v>=55&&v<=103)continue;
    columns.push([u,v]);
  }
  for(const [first,count] of [[32,8],[62,10],[96,6]]){
    if(u===7.5&&first>=62)continue;
    for(let i=0;i<count;i++)for(const hand of both){
      const v=first+(i+.5)*2.65;
      bays.push({u:u+hand*2.7,v,hand});
    }
  }
}
for(let u=-7.5;u<=142.5;u+=15)for(const [first,count] of deckRows){
  for(let i=0;i<count;i++){
    const v=first+(i+.5)*deckPitch;
    if(u===7.5&&v>58&&v<94||u===22.5&&(i===1||i===2)&&v<40)continue;
    for(const hand of both)deckBays.push({u:u+hand*2.35,v,hand});
  }
}
function garageBounds(w,solid){
  // The deck edge also retains the lower floor. Measure vaults against the
  // upper rail in world space so it can't be climbed from the street below.
  const fence=(u,v,width,depth,height=1.168)=>{
    solid(u,v,width,depth,3).vaultY=deckY+height;
  };
  const index=w.minho=new Spatial();
  const lower=(u,v,width,depth)=>{
    const ring=rect(...xy(u,v),width,depth,A);
    const q={rings:[ring],height:drop,...extents(ring)};
    index.add(q,q.minX,q.minZ,q.maxX,q.maxZ);
    return q;
  };
  for(const [u,v] of columns)lower(u,v,.62,.62);
  for(const [a,b] of [[1,15],[23.4,24.2],[33,118]])lower(-23,(a+b)/2,.48,b-a);
  lower(140,59.5,.55,117.5);
  lower(58.5,118,163,.55);
  for(const [a,b] of lobbyWalls)
    lower((a+b)/2,1,b-a,.52);
  for(const {top,mid,base,door,v,hand,end} of walks){
    const back=v-walkWidth/2;
    lower(door,back,6.6,.24);
    lower(door+hand*3.2,(back+1)/2,.38,1-back);
    lower(base,(v+walkWidth/2+1)/2,.22,1-v-walkWidth/2);
    solid((top+end)/2,v+2.7,Math.abs(end-top),.16,5.1);
    solid(end,v,.16,5.5,5.1);
    for(const k of both){
      lower(mid,v+k*walkWidth/2,walkLength+.22,.22).vaultY=deckY+1.11;
      fence(mid,v+k*walkWidth/2,walkLength+.12,.22,1.11);
    }
    solid(base+hand*.12,v,.2,walkWidth,3);
    const divider=lower(mid,v,walkLength,.13);
    divider.rail=true;divider.height=.95;
    fence(top,v,.24,.13,.95);
  }
  for(const k of both){
    lower(ramp.u+k*ramp.half,74,.32,35).vaultY=deckY+1.168;
    fence(ramp.u+k*ramp.half,75,.32,32.4);
    solid(-29,12.5+k*2.08,12.2,.15,3).vaultY=(x,z)=>
      deckY+drop*(local(x,z)[0]+23)/12+1.12;
  }
  lower(ramp.u,55.9,7.4,.35);
  fence(ramp.u,91.25,7.45,.31);
  for(const [a,b] of [[0,10.4],[14.6,124]])fence(-22.96,(a+b)/2,.22,b-a);
  fence(55.5,123.86,157,.23);
  for(const u of [-21,18,57,96,133])solid(u,123.82,.52,.52,3.56);
  // Clearance frames and the central pedestrian refuge at street level.
  for(const v of [15,23.8,33])solid(-30.6,v,.21,.21,3.8);
}

// The covered entrances have free central axes. Only their actual supports,
// low ends and furniture obstruct people walking underneath the roofs.
export function minhoCollisions(w){
  if(!w.byId.has(id))return;
  const solid=(u,v,width,depth,h,a=0)=>w.solid(...xy(u,v),width,depth,A+a,h);
  const p=w.byId.get(id).rings[0];
  for(let i=0;i<p.length;i+=2){
    const j=(i+2)%p.length,dx=p[j]-p[i],dz=p[j+1]-p[i+1];
    const a=Math.atan2(dz,dx),x=p[i]+dx/2,z=p[i+1]+dz/2;
    for(const [l,h] of wallSpans(i/2,Math.hypot(dx,dz),x,z,a)){
      const t=(l+h)/2;
      w.solid(x+t*Math.cos(a),z+t*Math.sin(a),h-l+.06,.26,a,11.28);
    }
  }
  garageBounds(w,solid);
  retailBounds(solid);
  for(const [u,v,hand] of entries){
    for(const k of both)solid(u+5.11*k,v+.45,2.52,.62,6.6);
    for(const k of [-2.46,-.82,.82,2.46])solid(u+k,v+1.24,.15,.15,1);
    for(const s of both){
      solid(u+7.269*s,v+1.847,1.682,3.105,6.661);
    }
    solid(u+hand*10.097,v+1.125,1.626,.276,2.61);
    solid(u+hand*21.954,v+5.539,.84,11.04,1.58);
    for(let j=0;j<2;j++)solid(u-hand*(11.643+j*3.013),v+7.824,1.802,1.416,.712);
  }
  for(const [u,v] of lamps)solid(u,v,.44,.44,11.346);
  for(const [u,v] of shelters)solid(u,v,1.861,6.078,2.61);
  for(let i=0;i<3;i++)solid(24.316+i*1.646,10.433,1.285,.216,2.44);
}
