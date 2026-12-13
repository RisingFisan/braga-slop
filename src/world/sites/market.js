import {frame} from '../../core/math.js';

const both=[-1,1];
export const MARKET={x:-209.56,z:-437.12,a:-.302};
const {x,z,a}=MARKET;
export const marketXY=frame(x,z,a);
export const boards=[];
for(let s of both){
  for(let i=0;i<3;i++)boards.push([s*(8+10.94*i),-7,i===0]);
  for(let i=0;i<4;i++)for(let j of [16,25,44,53,62])boards.push([s*(6.78+i*10.127),-j,false]);
}
export function marketCollisions(w){
  for(let s of both){
    w.solid(...marketXY(47.13*s,-36),1.81,74,a,8);
    w.solid(...marketXY(25.1*s,-71.24),43,1.79,a,8);
    w.solid(...marketXY(25.68*s,-.68),42.24,1.48,a,8);
    w.solid(...marketXY(25.68*s,-35.28),42.24,2.38,a,5);
  }
  for(let [u,v] of boards)w.solid(...marketXY(u,v),7.6,2.287,a,1.16);
  w.solid(...marketXY(0,-35.3),4.4,4.4,a,3.8);
}
