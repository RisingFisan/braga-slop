import {frame} from '../../core/math.js';

const id=41680182,X=1972.2,Z=960.2,A=1.4246,xy=frame(X,Z,A);
const both=[-1,1],entries=[[0,0,1],[117.46,1.254,-1]];
const lamps=[[-7.5,35.067],[22.5,49.95],[52.58,48.68],[82.4,49.39],
  [112.6,39.184],[142.4,51.354],[37.509,90.23],[97.55,91.37]];
const shelters=[[7.5,38.851],[37.5,65.891],[97.5,43.641],[127.5,65.742]];
export {id,X,Z,A,xy,entries,lamps,shelters};

// The covered entrances have free central axes. Only their actual supports,
// low ends and furniture obstruct people walking underneath the roofs.
export function minhoCollisions(w){
  if(!w.byId.has(id))return;
  const solid=(u,v,width,depth,h)=>w.solid(...xy(u,v),width,depth,A,h);
  for(const [u,v,hand] of entries){
    for(const s of both){
      solid(u+7.269*s,v+1.847,1.682,3.105,6.661);
    }
    solid(u+hand*10.097,v+1.125,1.626,.276,2.61);
    solid(u+hand*21.954,v+5.539,.84,11.04,1.58);
    for(let j=0;j<2;j++)solid(u-hand*(11.643+j*3.013),v+7.824,1.802,1.416,.712);
  }
  for(const [u,v] of lamps)solid(u,v,.44,.44,11.346);
  for(const [u,v] of shelters)solid(u,v,1.861,6.078,2.61);
  for(let i=0;i<3;i++)solid(24.316+i*1.646,10.433,1.285,.216,2.44);
}
