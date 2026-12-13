import {clamp,damp,angDamp,smoothstep,mix} from '../core/math.js';
import {flightFloor} from '../vehicles/flight.js';

// Personal flight is independent of the vehicle controls and garage. Ground
// interactions become available again after touching down on a clear surface.
export function setFlying(d,enabled,position){
  const {w,p,walker}=d;
  if(enabled&&(d.driving||d.ride))return false;
  if(!!d.flying===enabled)return true;
  if(enabled){
    if(d.seated)d.stand();
    const x=position?.x??p.x,z=position?.z??p.z;
    const min=flightFloor(w,x,z)+.46;
    const y=Number.isFinite(position?.y)?position.y:Math.max(p.y+d.jump+2.6,min);
    Object.assign(p,{x,z,level:null,y:clamp(y,min,w.height(x,z)+500),v:0});
    p.agl=p.y-w.height(x,z);p.airSpeed=0;
    if(!position)d.pitch=-.22;
  }else{
    const spot=landing(d);
    p.x=spot.x;p.z=spot.z;p.level=spot.level;
    p.y=w.floor(p.x,p.z,p.level);p.v=0;
    delete p.agl;delete p.airSpeed;
    d.pitch=-.05;
  }
  d.flying=enabled;
  d.contact=d.support=null;d.swimming=d.wading=false;d.climb=null;d.camGrace=0;d.top=null;
  d.vx=d.vz=d.vy=d.jump=0;
  walker.shadow.visible=!enabled;
  walker.place(p.x,p.y,p.z,p.a);
  if(enabled)walker.hover(0,0);
  else walker.pose(0,0);
  d.updateCamera(0,{},true);
  return true;
}

function landing(d){
  const {w,p}=d;
  function ground(x,z){
    if(x<w.bounds[0]+1||z<w.bounds[1]+1||x>w.bounds[2]-1||z>w.bounds[3]-1||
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
  const forward=(input.forward||0)-(input.back||0),right=input.turn||0;
  const a=d.yaw+Math.atan2(right,forward);
  const speed=(input.sprint?65:16)*Math.min(1,Math.hypot(forward,right));
  const climb=((input.brake||input.jump?1:0)-(input.descend||0))*(input.sprint?33:10);
  d.vx=damp(d.vx,speed*Math.sin(a),10,dt);
  d.vz=damp(d.vz,-speed*Math.cos(a),10,dt);
  d.vy=damp(d.vy,climb,13,dt);
  p.v=Math.hypot(d.vx,d.vz);
  if(speed>.2)p.a=angDamp(p.a,a,11,dt);
  const n=Math.max(1,Math.ceil(p.v*dt/.8));
  for(let k=0;k<n;k++){
    p.x+=d.vx*dt/n;p.z+=d.vz*dt/n;
    w.keepInBounds(p,2);
    const base=w.height(p.x,p.z);
    const low=p.y>base+140?base:flightFloor(w,p.x,p.z);
    p.y=clamp(p.y+d.vy*dt/n,low+.46,base+500);
  }
  // Start gliding up before a roofline reaches the character.
  if(p.v>2&&p.y<w.height(p.x,p.z)+95){
    const reach=4+p.v*.52;
    let rise=p.y;
    for(let i=1;i<=5;i++){
      const t=reach*i/(5*p.v);
      const h=flightFloor(w,p.x+d.vx*t,p.z+d.vz*t,.5)+.46;
      rise=Math.max(rise,mix(p.y,h,1-smoothstep(0,6,i)));
    }
    p.y=damp(p.y,rise,8,dt);
  }
  p.agl=p.y-w.height(p.x,p.z);
  // Report actual displacement, including vertical movement and stops at
  // roof or altitude limits. Ignore automatic lifts over nearby obstacles.
  if(dt>0){
    const rise=clamp((p.y-startY)/dt,Math.min(0,d.vy),Math.max(0,d.vy));
    p.airSpeed=Math.hypot((p.x-startX)/dt,(p.z-startZ)/dt,rise);
  }
  walker.place(p.x,p.y,p.z,p.a);
  walker.hover(dt,p.v);
}

export function flyingBoom(d,distance,x,z,y){
  const {w,p}=d;
  if(p.agl>135)return 1;
  const n=Math.ceil(distance/.37);
  for(let i=1;i<=n;i++){
    const t=i/n,X=mix(p.x,x,t),Z=mix(p.z,z,t);
    if(flightFloor(w,X,Z,.19)+.18>mix(p.y+1.3,y,t))return Math.max(.02,(i-1)/n);
  }
  return 1;
}

