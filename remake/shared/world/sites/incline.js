import {clamp,smoothstep,mix,frame} from '../../core/math.js';

// OSM stop positions, averaged across the two parallel tracks. The surveyed
// vertical difference is 116 m. The profile replaces the coarse elevation
// samples here, so neither the rail nor its carriages disappear into the hill.
export const INCLINE={x:3682.15,z:-520.05,a:Math.atan2(-25.05,247.75),length:Math.hypot(247.75,25.05),rise:116,base:97.86};
export const railXY=frame(INCLINE.x,INCLINE.z,INCLINE.a);
export const railY=u=>INCLINE.base+INCLINE.rise*clamp(u/INCLINE.length,0,1);
export const inclineStart={x:3671.54,z:-518.85,a:Math.PI/2+INCLINE.a};
export const inclineEnd={x:3932.23,z:-539.28,a:1.829};
const c=Math.cos(INCLINE.a),s=Math.sin(INCLINE.a);
export function railLocal(x,z){
  const u=x-INCLINE.x,v=z-INCLINE.z;
  return {u:c*u+s*v,v:-s*u+c*v};
}
export function inclineHeight(x,z,h){
  if(x<3590||x>3976||z<-645||z>-427)return h;
  const {u,v}=railLocal(x,z);
  const reach=1-smoothstep(73,228,u);
  const outside=Math.max(0,-u-13,u-INCLINE.length-6);
  const d=Math.hypot(Math.max(0,Math.abs(v)-6.48),outside);
  const blend=smoothstep(0,11+48*reach,d);
  let profile=mix(railY(u),h,blend);
  // Estrada de Bom Jesus passes under the metal railway bridge. Keep
  // a drivable cutting beneath the independent, constant-grade deck.
  if(u>141&&u<207&&v>-47&&v<24){
    const dx=x-3852.9,dz=z+537.6;
    const distance=.435*dx-.9*dz;
    const lateral=dx+(distance<0?.59:.338)*dz;
    const falloff=Math.max(Math.abs(lateral)-5.33,distance-18,-distance-13);
    const road=170.29+Math.max(0,distance)*.218+Math.max(0,-distance)*.051;
    profile=mix(Math.min(profile,road),profile,smoothstep(0,8.62,falloff));
  }
  return profile;
}
export function byTracks(x,z,r=8.7){
  if(x<3670||x>3947||z<-569||z>-498)return false;
  const {u,v}=railLocal(x,z);
  return u>-11&&u<INCLINE.length+9&&Math.abs(v)<r;
}

