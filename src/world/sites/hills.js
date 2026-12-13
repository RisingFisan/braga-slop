import {clamp,nearest,dist2,heading,angDif,mix} from '../../core/math.js';

// Axis of the two stair terraces, measured in metres from the lower fountain.
export const HILL_ANGLE=1.4222;
const ca=Math.cos(HILL_ANGLE),sa=Math.sin(HILL_ANGLE);
export function hillPoint(u,v) {
  return [3858+ca*u+sa*v,-504+sa*u-ca*v];
}
export function localHill(x,z){
  return {u:(x-3858)*ca+(z+504)*sa,v:(x-3858)*sa-(z+504)*ca};
}
export function onSteps(x,z,margin=0){
  if(x<3840||x>3948||z< -548||z> -472)return false;
  const {u,v}=localHill(x,z);
  return Math.abs(u)<9.53+margin&&v>=-margin&&v<70+margin;
}
export function terraceHeight(x,z) {
  const {u,v}=localHill(x,z);
  if(Math.abs(u)>9.53||v<0||v>=70)return null;
  if(v>=35&&v<49)return 200.13;
  let k=Math.floor(v/3.5);
  let half=v>=49?k-4:k;
  let t=clamp((Math.abs(u)-1.6)/6.7,0,1);
  return 179.12+(half+(k%2?1-t:t))*2.1;
}

// Each path runs along the middle of the treads. A forward input takes the
// turns on a narrow landing. Strafing or rotating away restores free movement.
const path=[[.8,-2.5]];
for(let k=0;k<20;k++){
  if(k>=10&&k<14)continue;
  const v=(k+.5)*3.5;
  path.push([k%2?8.78:.8,v],[k%2?.8:8.78,v]);
}
path.push([.8,73]);
export function stairHeading(p,angle){
  if(!onSteps(p.x,p.z,2))return null;
  let {u,v}=localHill(p.x,p.z);
  if(Math.abs(u)>9.44)return null;
  let uphill=Math.cos(angle-HILL_ANGLE);
  if(Math.abs(uphill)<.908)return null;
  let s=u<0?-1:1;
  let best=Infinity,idx=0,q;
  for(let i=0;i<path.length-1;i++){
    let point=nearest(Math.abs(u),v,...path[i],...path[i+1]);
    let ds=dist2(Math.abs(u),v,point.x,point.z);
    if(ds<best){best=ds;idx=i;q=point}
  }
  if(best>4.65)return null;
  let sense=uphill>0?1:-1,target=idx+(sense>0?1:0);
  let reach=.81,U=q.x,V=q.z;
  while(reach>0&&target>=0&&target<path.length){
    let [a,b]=path[target],d=Math.hypot(U-a,V-b);
    let t=d>.001?Math.min(1,reach/d):1;
    U=mix(U,a,t);V=mix(V,b,t);
    reach-=d;target+=sense;
  }
  let [x,z]=hillPoint(s*U,V);
  return heading(x-p.x,z-p.z);
}

