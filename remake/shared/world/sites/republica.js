import {TAU,extents} from '../../core/math.js';

export const fountain={x:159.36,z:-154.94,inner:9.23,outer:9.59,segments:96,rim:.49,water:.466};

export function fountainBounds(w){
  const {x,z,inner,outer,segments,rim,water}=fountain;
  const circle=r=>Array.from({length:segments},(_,i)=>{
    const a=i*TAU/segments;
    return [x+r*Math.cos(a),z+r*Math.sin(a)];
  }).flat();
  const pool=circle(inner),edge=w.collider([circle(outer),pool],rim);
  edge.standY=w.height(x,z)+rim;
  // Align the mapped pool with the inside of the raised granite rim.
  const body=w.hydro.at(x,z);
  if(body){
    body.lake.depth=.34;
    Object.assign(body,extents(pool),{rings:[pool],y:w.height(x,z)+water,rim:edge});
  }
}
