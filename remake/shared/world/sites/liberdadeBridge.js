import {clamp,frame,mix} from '../../core/math.js';

// At the Rio Este the two carriageways fan out from a common node. The
// transverse cycle crossings, zebra and both footways share one deck.
// Parapets run along its two outer edges.
const span=[510031084,298882886,1317883992,1325598222,1455370655,
  1455404424,1455404426,1457277290,1457277291,1457318219,1457318220];
const angle=Math.atan2(-10.9,24.1),cs=Math.cos(angle),sn=Math.sin(angle);
const xy=frame(555.7,742.4,angle),end=26.45,west=-12.55,east=13.97;
const rise=t=>.061+.172*clamp(Math.min(t/4.5,(end-t)/2.3),0,1);
const half=t=>mix(7.926,5.92,clamp((t-2)/18,0,1));

// Foot traffic can cross from one mapped way to another anywhere on the
// slab. The ecovia passes below and keeps its own tunnel elevation.
export function liberdadeDeck(x,z,radius=0){
  if(x<543||x>580||z<736||z>773)return null;
  const u=(x-555.7)*cs+(z-742.4)*sn,t=(z-742.4)*cs-(x-555.7)*sn;
  if(t<0||t>end||u<west||u>east)return null;
  const inset=radius&&t>=6.6?radius+.31:0;
  const shift=clamp(u,west+inset,east-inset)-u;
  const delta=rise(t)+(Math.abs(u)>half(t)?.047:0);
  return {x:x+cs*shift,z:z+sn*shift,wall:shift!==0,delta};
}

export function fitLiberdadeBridge(byOsm){
  for(const id of span){
    const r=byOsm.get(id);
    if(!r)continue;
    r.liberdadeDeck=true;
    for(const p of r.points){
      const x=p.x-555.7,z=p.z-742.4,t=z*cs-x*sn;
      p.delta=rise(t);
      p.h=p.ground+p.delta;
      // Include the outer lanes even at the unsplit end of the road.
      if(!r.walk)p.half=half(t)-Math.abs(x*cs+z*sn);
    }
  }
}

export {span,xy,end,west,east,rise,half};
