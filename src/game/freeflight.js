import {clamp,damp,angDamp,approach,mix} from '../core/math.js';
import {sheltered} from '../world/sites/minhocenter.js';
import {flightFloor,buildingRoof} from '../vehicles/flight.js';

// Personal flight is independent of the vehicle controls and garage. Ground
// interactions become available again after touching down on a clear surface.
export function setFlying(d,enabled,position){
  const {w,p,walker}=d;
  if(enabled&&(d.driving||d.ride))return false;
  if(enabled&&d.flying){d.landing=null;return true}
  if(!enabled){
    if(d.flying)d.landing=landing(d);
    return true;
  }
  if(d.seated)d.stand();
  d.indoorFlight=sheltered(w,position||p)||!!w.infra.routes[position?.level??p.level]?.tunnel;
  if(position){
    const {x,z,y}=position;
    Object.assign(p,{x,z,level:position.level,y:d.indoorFlight?y:clamp(y,flightFloor(w,x,z)+.46,w.height(x,z)+500)});
    d.vx=d.vy=d.vz=0;
  }else{
    p.y+=d.jump;
    d.vx??=0;d.vz??=0;d.vy??=0;
  }
  if(!d.indoorFlight)p.level=null;
  p.agl=p.y-w.height(p.x,p.z);p.v=p.airSpeed=Math.hypot(d.vx,d.vz);
  d.liftTo=position?null:p.y+2.6;
  d.landing=null;d.flying=true;
  d.contact=d.support=null;d.swimming=d.wading=false;d.climb=null;d.camGrace=0;d.top=null;
  d.jump=0;
  walker.shadow.visible=false;
  walker.place(p.x,p.y,p.z,p.a);
  walker.hover(0,p.v);
  if(position)d.updateCamera(0,{},true);
  return true;
}

// Scripted vehicle changes and recovery require a grounded driver immediately.
export function finishFlight(d,spot=landing(d)){
  const {w,p,walker}=d;
  p.x=spot.x;p.z=spot.z;p.level=spot.level;
  d.top=spot.roof?.c??null;
  p.y=spot.roof?.y??w.floor(p.x,p.z,p.level);p.v=0;
  d.indoorFlight=false;
  delete p.agl;delete p.airSpeed;
  d.flying=false;d.landing=d.liftTo=null;
  d.vx=d.vy=d.vz=0;
  walker.shadow.visible=true;
  walker.place(p.x,p.y+.024,p.z,p.a);
  walker.pose(0,0);
}

function landing(d){
  const {w,p}=d;
  if(d.indoorFlight)return {x:p.x,z:p.z,level:p.level};
  const roof=buildingRoof(w,p.x,p.z);
  if(roof&&p.y>=roof.y-.05)return {x:p.x,z:p.z,level:null,roof};
  function ground(x,z){
    if(x<w.bounds[0]+2||z<w.bounds[1]+2||x>w.bounds[2]-2||z>w.bounds[3]-2||
       w.blocked(x,z,.39)||w.infra.openCut(x,z)||d.intersectsCar(x,z,.39))return;
    const lane=w.infra.visible(x,z);
    if(!lane&&w.water(x,z))return;
    if(lane&&(lane.dist>lane.width-.48||lane.route.tunnel))return;
    return {x,z,level:lane?.route.id??null};
  }
  const directly=ground(p.x,p.z);
  if(directly)return directly;
  // Look for dry land around obstacles and large bodies of water. Widen
  // the search gradually so a small courtyard is favoured over a long jump.
  for(let r=.7;r<550;r+=Math.max(.7,r*.12)){
    const count=Math.ceil(Math.min(96,2*Math.PI*r/.82));
    for(let i=0;i<count;i++){
      const a=d.yaw+2*Math.PI*i/count;
      const slot=ground(p.x+Math.sin(a)*r,p.z-Math.cos(a)*r);
      if(slot)return slot;
    }
  }
  return {...d.home,level:null};
}

export function flyCharacter(d,dt,input){
  const {p,w,walker}=d;
  const startX=p.x,startY=p.y,startZ=p.z;
  const target=d.landing;
  const dx=target?target.x-p.x:0,dz=target?target.z-p.z:0;
  const distance=Math.hypot(dx,dz);
  const forward=(input.forward||0)-(input.back||0),right=input.turn||0;
  const a=target?Math.atan2(dx,-dz):d.yaw+Math.atan2(right,forward);
  const limit=d.indoorFlight?5:input.sprint?100:16;
  const speed=target?Math.min(32,5*distance):limit*Math.min(1,Math.hypot(forward,right));
  const climb=((input.brake||input.jump?1:0)-(input.descend||0))*(input.sprint?33:10);
  if(climb||target)d.liftTo=null;
  const rate=target?12:speed>20?3.5:7;
  d.vx=damp(d.vx,speed*Math.sin(a),rate,dt);
  d.vz=damp(d.vz,-speed*Math.cos(a),rate,dt);
  p.v=Math.hypot(d.vx,d.vz);
  if(speed>.2)p.a=angDamp(p.a,a,11,dt);

  if(d.indoorFlight){
    // Use the pedestrian layer for walls, stairs and floor selection.
    const n=Math.max(1,Math.ceil(p.v*dt/.23));
    for(let i=0;i<n&&!target;i++){
      const x=p.x+d.vx*dt/n,z=p.z+d.vz*dt/n;
      const next=w.infra.move(p,x,z,.31)||{x,z,level:null};
      w.pushOut(next,.31);
      const base=w.floor(next.x,next.z,next.level);
      if(Math.abs(base-w.floor(p.x,p.z,p.level))>.35)break;
      p.x=next.x;p.z=next.z;p.level=next.level;
      if(!sheltered(w,p)&&!w.infra.routes[p.level]?.tunnel){
        d.indoorFlight=false;
        break;
      }
    }
    const base=w.floor(p.x,p.z,p.level);
    const high=Math.max(base,Math.min(base+3,w.infra.ceiling(p.x,p.z,p.level,base)-1.85));
    const low=target?base:Math.min(high,base+.15);
    const desired=target?(base-p.y)*5:climb||((d.liftTo??p.y)-p.y)*5;
    d.vy=approach(d.vy,clamp(desired,-3,3),18*dt);
    p.y=clamp(p.y+d.vy*dt,Math.min(low,p.y),high);
    if(target&&p.y<=base+.01)return finishFlight(d);
    if(p.y===high||p.y===low)d.vy=0;
    if(p.y>=d.liftTo-.02||p.y===high)d.liftTo=null;
  }else{
    // Sweep the next step before moving. If a roof rises faster than we can
    // climb, hold at its edge until we have clearance.
    const floor=(x,z)=>p.y>w.height(x,z)+140?w.height(x,z):flightFloor(w,x,z)+.46;
    const touchdown=target&&distance<.025&&p.v<.2;
    const ground=touchdown?(target.roof?.y??w.floor(target.x,target.z,target.level)):floor(p.x,p.z);
    let required=ground,desired=target?0:climb;
    if(touchdown){
      // Reserve enough distance to brake, then ease through the last metre.
      const gap=p.y-ground;
      desired=-Math.min(32,Math.sqrt(100*Math.abs(gap)),5*Math.abs(gap))*Math.sign(gap);
    }else{
      const n=Math.max(1,Math.ceil(p.v*dt/.7));
      for(let i=1;i<=n;i++){
        const next={x:startX+d.vx*dt*i/n,z:startZ+d.vz*dt*i/n};
        w.keepInBounds(next,2);
        const h=floor(next.x,next.z);
        required=Math.max(required,h);
        if(h>p.y)break;
        p.x=next.x;p.z=next.z;
      }
      if(p.v>2&&p.agl<140){
        for(let i=1;i<=7;i++){
          const t=i*.12;
          const h=floor(p.x+d.vx*t,p.z+d.vz*t);
          desired=Math.max(desired,(h-p.y)/t);
        }
      }
      if(d.liftTo!==null){
        desired=Math.max(desired,(d.liftTo-p.y)*5);
        if(p.y>=d.liftTo-.02)d.liftTo=null;
      }
      if(required>p.y)desired=Math.max(desired,4+(required-p.y)*6);
      else desired=Math.max(desired,(required-p.y)*6);
    }
    const ceiling=w.height(p.x,p.z)+500;
    desired=Math.min(desired,(ceiling-p.y)*6);
    d.vy=approach(d.vy,clamp(desired,-33,38),90*dt);
    p.y+=d.vy*dt;
    const support=touchdown?ground:floor(p.x,p.z);
    if(p.y<=support&&startY>=support){p.y=support;d.vy=Math.max(0,d.vy)}
    if(p.y>=ceiling&&startY<=ceiling){p.y=ceiling;d.vy=Math.min(0,d.vy)}
    if(touchdown&&Math.abs(p.y-ground)<.015){
      const safe=target.roof?target:landing(d);
      if(Math.hypot(safe.x-target.x,safe.z-target.z)<.03)return finishFlight(d,safe);
      d.landing=safe;
    }
  }
  p.agl=p.y-w.height(p.x,p.z);
  // Include automatic climbs and account for stops at obstacles.
  if(dt>0){
    const rise=clamp((p.y-startY)/dt,Math.min(0,d.vy),Math.max(0,d.vy));
    p.airSpeed=Math.hypot((p.x-startX)/dt,(p.z-startZ)/dt,rise);
  }
  walker.place(p.x,p.y,p.z,p.a);
  walker.hover(dt,p.v);
}

export function flyingBoom(d,distance,x,z,y){
  const {w,p}=d;
  if(d.indoorFlight)return w.infra.camera(p,x,z,1.15);
  if(p.agl>135)return 1;
  const n=Math.ceil(distance/.37);
  for(let i=1;i<=n;i++){
    const t=i/n,X=mix(p.x,x,t),Z=mix(p.z,z,t);
    if(flightFloor(w,X,Z,.19)+.18>mix(p.y+1.3,y,t))return Math.max(.02,(i-1)/n);
  }
  return 1;
}

