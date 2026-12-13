import {frame,dist2} from '../core/math.js';

// Metres from the middle of the Aptiv west wall, +u along Rua Max Grundig,
// +v towards the south-west. Lines and parked vehicles use the same positions.
export const industrialAngle=.57794;
export const industrialPoint=frame(-964.85,1654.05,industrialAngle);
export const factoryRows=[
  // [first space centre, number of spaces, along-v?, stride]
  [-13.14,-67.56,46,true,2.911],[-2.61,-67.56,46,true,2.911],
  [9.44,82.488,3,false,2.799],[29.46,82.488,8,false,2.799],
  [191.64,81.631,10,false,2.771],[227.34,81.631,5,false,2.771],
  [103.714,116.22,5,true,2.839],
];
const spaces=[];
for(const [x,z,n,along,d] of factoryRows)for(let i=0;i<n;i++){
  const [X,Z]=industrialPoint(x+(along?0:i*d),z+(along?i*d:0));
  spaces.push({x:X,z:Z,a:industrialAngle+(along?Math.PI*.5:0)+(i%3?0:Math.PI)});
}

export function factoryBay(w,p,v,cars){
  if(p.x< -1140||p.x> -660||p.z<1440||p.z>1990)return;
  const n=spaces.length,start=Math.floor(v.r()*n);
  for(let i=0;i<n;i++){
    const q=spaces[(i+start)%n],d=dist2(p.x,p.z,q.x,q.z);
    if(d<100||d>115*115||w.blocked(q.x,q.z,.982))continue;
    if(cars.some(c=>c!==v&&c.root.visible&&dist2(c.x,c.z,q.x,q.z)<4.816**2))continue;
    return q;
  }
}

