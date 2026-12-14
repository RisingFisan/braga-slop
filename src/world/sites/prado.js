import {frame,smoothstep,mix,clamp} from '../../core/math.js';

// Local x runs along the nine-span Ponte do Prado toward Vila de Prado.
export const PRADO={x:-3159.2,z:-5073.7,a:Math.atan2(-184.6,-87.4),end:Math.hypot(184.6,87.4)/2};
export const pradoXY=frame(PRADO.x,PRADO.z,PRADO.a);
const c=Math.cos(PRADO.a),s=Math.sin(PRADO.a);
export function pradoLocal(x,z){
  const u=x-PRADO.x,v=z-PRADO.z;
  return {u:c*u+s*v,v:-s*u+c*v};
}
// Sampled from the Cávado bank at Merelim at five metre intervals.
const merelim=[-4855.5,-4857.75,-4860,-4862,-4864.25,-4866.5,-4868.5,-4870.75,-4873,-4880,
  -4882.5,-4883.5,-4886,-4889.75,-4895.25,-4903,-4900,-4898.75,-4899.75,-4902,-4905,
  -4908,-4911.25,-4914.25,-4917.25,-4920.25,-4923.25,-4926.25,-4929.25,-4932.25,-4935.25];
export function beachSlope(x,z){
  const u=clamp((x+3390)*.2,0,merelim.length-1.00001);
  const i=Math.floor(u);
  return z-mix(merelim[i],merelim[i+1],u-i);
}
export function pradoWaterline(x,z,base){
  if(x<-3420||x>-2840||z<-5320||z>-4833)return base;
  if(x>=-3390&&x<=-3240&&z>-4965&&z<-4833){
    const edge=smoothstep(0,14,Math.min(x+3390,-3240-x));
    const shore=beachSlope(x,z);
    const slope=1-smoothstep(1.71,17.42,Math.abs(shore));
    base=mix(base,-165.186,edge*slope);
  }
  const {u,v}=pradoLocal(x,z);
  const a=Math.abs(u),b=Math.abs(v);
  return mix(-164.27,base,smoothstep(0,39,Math.max(a-71,b-177)));
}
export function deckY(w,u){
  const end=PRADO.end;
  const radius=u<0?-u:u;
  const y=-155.708-.00047*u*u;
  if(radius<83)return y;
  const q=pradoXY(u,0);
  return mix(y,w.height(...q)+.055,smoothstep(83,end,radius));
}
export function onBridge(x,z,width=4.97){
  if(x<-3211||x>-3107||z<-5172||z>-4975)return false;
  const {u,v}=pradoLocal(x,z);
  return Math.abs(v)<=width&&Math.abs(u)<PRADO.end;
}
export function crossing(w,x,z) {
  if(!onBridge(x,z))return null;
  return deckY(w,pradoLocal(x,z).u);
}
export function bridgeBounds(w){
  for(let k of [-1,1])w.solid(...pradoXY(0,4.495*k),198,.394,PRADO.a,.99).rail=true;
}

