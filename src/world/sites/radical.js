import {frame,clamp,smoothstep,pointInRing} from '../../core/math.js';

const angle=Math.atan2(-21.9,38.3),cs=Math.cos(angle),sn=Math.sin(angle);
const at=frame(-326.5,518.5,angle);
const toLocal=(x,z)=>[(x+326.5)*cs+(z-518.5)*sn,(z-518.5)*cs-(x+326.5)*sn];
// Metres along and away from the long retaining wall. Retain the rounded
// ends of the park. The final five metres taper towards the tree avenue.
const outline=[0,0,44.12,0,44.07,6.54,50.31,6.30,51.71,6.87,52.53,7.46,
  52.90,8.82,52.05,10.30,-.80,36.86,-5.95,38.41,-10.42,37.36,
  -13.75,35.33,-15.41,32.20,-15.36,26.46];
const U=12.388,V=17.394,R=4.26;
const rim=(u,v)=>Math.hypot(u-U,v-V);
// Under-cut the coarse terrain mesh below the concrete, even at the 6 m
// low-detail grid spacing. Only the exact bowl profile is used for contact.
function clearance(r){return 2.64*(1-smoothstep(4.01,7.935,r))}
export function radicalGround(x,z,y){
  const [u,v]=toLocal(x,z);
  return y-clearance(rim(u,v));
}
function bowl(r){
  const t=clamp((r-1.6)/(R-1.6),0,1);
  return 1.24*(.735*t*t+.265*t*t*t*t-1);
}
function pad(u,v,surface){
  const r=rim(u,v);
  // Remove the local crossfall around the drain and blend back into the
  // slope at the approaches. The retaining wall follows the natural grade.
  const roll=(.101*(v-V)-.037*(u-U))*(1-smoothstep(R,8.11,r));
  return surface+clearance(r)+roll+.084;
}
// [left, near, right, far, plateau left/right, plateau near/far, rise].
// The same breakpoints generate the bank faces and the physical surface.
const banks=[
  [-1.12,1.94,8.38,9.955,-.755,4.94,2.49,7.227,.724],
  [14.95,.813,19.94,5.55,15.48,18.12,1.184,2.874,.695],
  [27.94,.974,34.67,7.05,28.35,31.25,1.412,3.26,.789],
  [25.96,8.326,29.43,15.646,26.37,29.14,10.72,13.33,.68],
  [31.25,.84,40.615,6.72,33.291,38.34,1.494,3.19,.535]
];
function height(u,v){
  let y=0;
  for(const [x,z,X,Z,l,h,n,f,rise] of banks){
    if(u<=x||u>=X||v<=z||v>=Z)continue;
    const a=Math.min(1,(u-x)/(l-x),(X-u)/(X-h));
    let b=Math.min(1,(v-z)/(n-z),(Z-v)/(Z-f));
    if(x<0&&u>=1.694&&u<=4.767&&v>f)b=Math.floor(5*b+.5)/5;
    y=Math.max(y,rise*a*b);
  }
  return y;
}
export function radicalDeck(x,z,surface){
  const [u,v]=toLocal(x,z);
  if(!pointInRing(u,v,outline))return surface;
  return pad(u,v,surface)+bowl(rim(u,v))+height(u,v);
}

export {angle,at,outline,U,V,R,rim,bowl,pad,banks,height};
