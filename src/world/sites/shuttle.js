import {frame,heading} from '../../core/math.js';
import {A,xy} from './minhocenter.js';

// The minibus faces local -Z; the open passenger door is on the right.
export function shuttle([x,z],a,destination){
  const [dx,dz]=frame(x,z,a)(1.1,-1.02);
  return {x,z,a,destination,door:{x:dx,z:dz}};
}
export const outbound=shuttle(xy(22.5,35),A+Math.PI/2,'TecMaia');
const [x,z]=xy(23.6,38.3);
export const minhoStop={
  id:'shuttle',name:'TecMaia · Shuttle',category:'Transport',group:'bus',
  x,z,tx:outbound.x,tz:outbound.z,a:heading(outbound.x-x,outbound.z-z),pitch:.045,
  info:'Board the shuttle in the Minho Center car park for a direct trip to TecMaia.'
};

export function nearShuttle(d,stop){
  if(d.driving||d.flying||d.ride||d.seated||d.support||d.swimming||d.jump>.48)return false;
  const dx=d.p.x-stop.x,dz=d.p.z-stop.z,c=Math.cos(stop.a),s=Math.sin(stop.a);
  return Math.abs(dx*c+dz*s)<3.95&&Math.abs(dz*c-dx*s)<4.8;
}
