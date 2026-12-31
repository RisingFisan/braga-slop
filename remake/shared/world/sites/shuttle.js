import {frame,heading} from '../../core/math.js';
import {A,xy,GARAGE} from './minhocenter.js';

// The minibus faces local -Z; the open passenger door is on the right.
export function shuttle([x,z],a,destination){
  const at=frame(x,z,a),[dx,dz]=at(1.1,-1.02);
  return {x,z,a,destination,door:{x:dx,z:dz},sign:at(1.65,3.38)};
}
export function shuttleCollisions(w,stop){
  w.solid(stop.x,stop.z,2.1,7.49,stop.a,3.03);
  w.solid(...stop.sign,.17,.17,stop.a,3.98);
}
export const outbound=shuttle(xy(22.5,35),A+Math.PI/2,'TecMaia');
const [x,z]=xy(23.6,38.3);
export const minhoStop={
  id:'shuttle',name:'TecMaia · Shuttle',category:'Transport',group:'bus',
  x,z,tx:outbound.x,tz:outbound.z,a:heading(outbound.x-x,outbound.z-z),pitch:.045,
  info:'Board the shuttle in the Minho Center car park for a direct trip to TecMaia.'
};

export function nearShuttle(d,stop){
  if(d.driving||d.flying||d.ride||d.seated||d.support||d.swimming||d.jump>.48||d.p.level===GARAGE)return false;
  return Math.hypot(d.p.x-stop.door.x,d.p.z-stop.door.z)<3.25;
}
