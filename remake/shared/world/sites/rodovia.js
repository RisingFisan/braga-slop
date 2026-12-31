import {frame,clamp} from '../../core/math.js';

// Skate geometry and wheel/foot contact use the same local coordinates. Each
// runway goes along U, at road heading PI/2 + SKATE. W is the full ramp
// length, D the cross-track span, and top is the length of the flat table.
const SKATE=-.212,cs=Math.cos(SKATE),sn=Math.sin(SKATE),skateAt=frame(1612,-176,SKATE);
export const rodoviaRamps=[
  [4,23,7.8,3.8,1.08,1.84],[.28,33.05,8.48,3.26,.842,2.25],
  [16,18.3,6.17,5.46,.86,1.38],[-5.65,22.95,4.23,6.18,1.22,.93]
].map(([u,v,W,D,h,top])=>{
  const [x,z]=skateAt(u,v);
  return {x,z,a:Math.PI/2+SKATE,u,v,W,D,h,top};
});
function rampHeight(r,u,v){
  const along=clamp((r.W*.5-Math.abs(u-r.u))*2/(r.W-r.top),0,1);
  const side=clamp((r.D*.5-Math.abs(v-r.v))/.591,0,1);
  return r.h*along*side;
}
function bowlHeight(u,v){
  // Rounded multi-lobed plywood transition, with a shallower roll-in lip
  // on the plaza side. Negative distances are the flat base of the bowl.
  const rounded=(x,z,w,d,r)=>{
    const dx=Math.abs(u-x)-w+r,dz=Math.abs(v-z)-d+r;
    return Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz))-r;
  };
  const sd=Math.min(rounded(-4.37,-.91,3.994,7.53,2.021),
    rounded(4.086,.03,3.738,6.26,1.911),rounded(.816,3.091,9.183,3.68,2.199));
  const y=clamp(1+sd/2.342,0,1);
  const height=1.89-1.08*clamp((v-2.27)*.246,0,1)*clamp((3.471-Math.abs(u-1.313))*.527,0,1);
  return height*y*y*clamp((1.092-sd)/.949,0,1);
}
export function rodoviaDeck(x,z,base){
  const dx=x-1612,dz=z+176,u=dx*cs+dz*sn,v=dz*cs-dx*sn;
  if(u>=-9.51&&u<=11.13&&v>=-9.61&&v<=7.94)return base+bowlHeight(u,v);
  for(const r of rodoviaRamps)if(Math.abs(r.u-u)<r.W/2&&Math.abs(r.v-v)<r.D/2)return base+rampHeight(r,u,v);
  return base;
}

export {SKATE,bowlHeight,rampHeight};

// User Street View views 1 and 3, September 2026 and March 2024.
// Positions and proportions inferred from the verge beside the east ramp.
// x, z, height scale, crown width scale. Reuse the instanced conifer.
export const rodoviaTrees=[
  [1569.77,-313.42,1.08,.64],
  [1574.19,-315.76,1.17,.73],
  [1577.58,-317.88,.86,.54],
  [1582.78,-320.88,1.03,.68],
  [1586.28,-322.82,.94,.62],
  [1589.75,-324.81,1.09,.74],
  [1568,-310,1.21], // spreading tree near the abutment
];

// Low planting on the grass splitter in view 4, clear of the zebra.
export const rodoviaShrubs=[[1541,-346,.48],[1544,-343,.32],[1546,-342,.27]];
