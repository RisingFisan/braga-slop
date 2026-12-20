import {busTop} from './bus.js';
import {cycleTop} from './cycles.js';
import {PROFILES} from './vehicles.js';
import {MODELS} from './models.js';
import {clamp,mix,dist2,angDif} from '../core/math.js';

export const GRAVITY=9.81;
export function localXZ(v,x,z){
  const co=Math.cos(v.a),si=Math.sin(v.a),dx=x-v.x,dz=z-v.z;
  return {u:dx*co+dz*si,s:dz*co-dx*si};
}
function top(v,u,s){
  const spec=v.spec,model=v.model??MODELS.indexOf(spec);
  const {baseFront,baseRear,roofFront,roofRear,belt}=PROFILES[model];
  const pitch=(v.root?.rotation?.x||0)+(v.body?.rotation?.x||0);
  const roll=(v.root?.rotation?.z||0)+(v.body?.rotation?.z||0);
  // Project vertically onto the pitched bonnet, windscreen, roof and boot.
  let height=spec.roof;
  for(let i=0;i<2;i++){
    const z=s-height*Math.sin(pitch);
    if(spec.bike)height=cycleTop(spec,z);
    else if(spec.bus)height=busTop(u,z);
    else if(z<baseFront)height=mix(spec.hood-.05,belt,clamp((z+spec.len*.5)/(baseFront+spec.len*.5),0,1));
    else if(z<roofFront)height=mix(belt,spec.roof,(z-baseFront)/(roofFront-baseFront));
    else if(z<roofRear)height=spec.roof;
    else if(z<baseRear)height=mix(spec.roof,belt+.03,(z-roofRear)/(baseRear-roofRear));
    else height=belt+.013;
  }
  return (v.y||0)+.021+height/Math.max(.7,Math.cos(pitch)*Math.cos(roll))-Math.tan(pitch)*s+Math.tan(roll)*u;
}
export function vehicleTop(v,x,z){
  const {u,s}=localXZ(v,x,z);
  if(Math.abs(u)>v.spec.w*.5-.02||Math.abs(s)>v.spec.len*.5+.03)return null;
  return top(v,u,s);
}
// A jump toward a vehicle adds a vault as the feet tuck up. An ordinary
// standing jump away from a vehicle retains the shorter street trajectory.
export function jumpVelocity(d,a,speed){
  const {p}=d;
  let height=.58+.18*clamp(speed/7,0,1);
  const range=speed>4?4.6:2.55;
  for(const v of [d.car,...d.external]){
    if(!v.root.visible||v===d.support||dist2(v.x,v.z,p.x,p.z)>(range+3)**2)continue;
    const {u,s}=localXZ(v,p.x,p.z);
    const x=clamp(u,-v.spec.w*.48,v.spec.w*.48)-u,z=clamp(s,-v.spec.len*.49,v.spec.len*.49)-s;
    const gap=Math.hypot(x,z);
    if(gap>range||gap>.7&&speed<.1)continue;
    if(speed>.1&&(x*Math.sin(a-v.a)-z*Math.cos(a-v.a))<.32*gap)continue;
    const rise=v.y+.021+v.spec.roof-p.y;
    if(rise>0&&rise<(v.spec.bus?3.35:2.71))height=Math.max(height,rise+.32);
  }
  return Math.sqrt(2*GRAVITY*height);
}
// Resolve the sides only below the upper surface. A rounded rectangular
// footprint covers the corners without pushing a landing away from the roof.
export function vehicleSides(d,next,feet,previous){
  for(const v of [d.car,...d.external]){
    if(!v.root.visible||dist2(next.x,next.z,v.x,v.z)>19)continue;
    if(v===d.support||feet+1.86<v.y)continue;
    const {u,s}=localXZ(v,next.x,next.z),w=v.spec.w*.5,l=v.spec.len*.5;
    const x=clamp(u,-w+.14,w-.14),z=clamp(s,-l+.14,l-.14);
    let dx=u-x,dz=s-z,dist=Math.hypot(dx,dz);
    const r=.433;
    if(dist>=r)continue;
    const surface=top(v,u,s);
    if(feet>=surface-.047||previous>=surface-.07&&d.vy<0)continue;
    if(dist<.0001){
      if(w-Math.abs(u)<l-Math.abs(s)){dx=(u<0?-1:1)*(w+.295)-u;dz=0}
      else{dz=(s<0?-1:1)*(l+.295)-s;dx=0}
    }else{
      const k=(r-dist)/dist;
      dx*=k;dz*=k;
    }
    const co=Math.cos(v.a),si=Math.sin(v.a);
    next.x+=dx*co-dz*si;next.z+=dx*si+dz*co;
  }
}
export function stepOnVehicle(d,groundY,feet,previous,wasAir){
  const p=d.p;
  let y=groundY,stand=null;
  for(const v of [d.car,...d.external]){
    if(!v.root.visible||dist2(p.x,p.z,v.x,v.z)>16)continue;
    const deck=vehicleTop(v,p.x,p.z);
    if(deck===null||deck<y)continue;
    if(v===d.support||previous>=deck-.14||feet>=deck-.06){
      y=deck;stand=v;
    }
  }
  const movingOff=!!d.support&&!stand;
  const followSlope=!!stand&&d.support===stand&&!wasAir;
  const onGround=!wasAir&&!movingOff&&!stand;
  const landing=d.vy<=0&&(feet<=y+.004||followSlope||onGround);
  if(landing){
    if(d.vy<-3.5)d.events.land?.(stand);
    // The foot controller works in the vehicle's frame while standing on
    // it, so remove the platform speed the jump inherited on touchdown.
    if(stand&&wasAir){
      const ride=stand.speed||0;
      d.vx-=Math.sin(stand.a)*ride;d.vz+=Math.cos(stand.a)*ride;
    }
    d.jump=0;d.vy=0;d.support=stand;
    d.contact=stand?{...localXZ(stand,p.x,p.z),a:stand.a}:null;
  }else{
    d.jump=Math.max(0,feet-y);d.support=null;d.contact=null;
  }
  p.y=y;
}
export function carryRider(d){
  const v=d.support,q=d.contact;
  if(!v||!q||d.driving||d.ride)return;
  if(!v.root.visible||v!==d.car&&!d.external.includes(v)){d.support=null;d.contact=null;d.vy=-.01;return}
  const co=Math.cos(v.a),si=Math.sin(v.a);
  const x=v.x+q.u*co-q.s*si,z=v.z+q.u*si+q.s*co;
  const h=top(v,q.u,q.s);
  if(dist2(x,z,d.p.x,d.p.z)>9||d.w.blocked(x,z,.304,h-v.y,true,v.level)){
    d.contact=null;d.support=null;d.vy=-.01;return;
  }
  const twist=angDif(q.a,v.a);
  d.p.a+=twist;d.yaw+=twist;q.a=v.a;
  Object.assign(d.p,{x,y:h,z});
  d.walker.place(x,h+.024,z,d.p.a);
}
