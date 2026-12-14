import {frame} from '../../core/math.js';

export const picoto={x:899.43,z:1348.57,a:-.562};
// Local endpoints and number of timber bays. The two returns leave the
// centre of the approach open.
export const picotoRails=[
  [-10.842,-7.968,10.842,-7.968,10],
  ...[-1,1].flatMap(i=>[
    [i*10.842,-7.968,i*10.842,7.931,7],
    [i*10.842,7.931,i*4.479,7.931,3],
  ]),
];

export function picotoBounds(w){
  const {x,z,a}=picoto,at=frame(x,z,a);
  w.solid(...at(3.342,.642),2.52,2.371,a+.128,2.14);
  for(const [u,v,U,V] of picotoRails){
    w.solid(...at((u+U)/2,(v+V)/2),Math.hypot(U-u,V-v)+.163,.165,
      a+Math.atan2(V-v,U-u),1.274);
  }
}
