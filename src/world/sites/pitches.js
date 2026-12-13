// Field dimensions in metres. The positive longitudinal axis points towards
// the old quarry at the Municipal and towards the curved end of 1.º de Maio.
export const MUNICIPAL={x:-405.97,z:-1388.21,a:-.8707};
export const MAIO={x:367.35,z:1237.13,a:-.2649};
export function fieldXY(p,u,v){
  let c=Math.cos(p.a),s=Math.sin(p.a);
  return [p.x+u*c-v*s,p.z+u*s+v*c];
}
export function localField(p,x,z){
  const c=Math.cos(p.a),s=Math.sin(p.a);
  return [(x-p.x)*c+(z-p.z)*s,-(x-p.x)*s+(z-p.z)*c];
}

// Shoot towards the rock wall at the Municipal and the end terrace at 1.º de Maio.
export const penaltyField={
  primeiro:{...MAIO,a:MAIO.a+Math.PI},
  stadium:{...MUNICIPAL,a:MUNICIPAL.a+Math.PI},
};
