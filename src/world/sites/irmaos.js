export const walls=[
  [[1837.24,793.66],[1846.49,835.47],[1870.84,835.214]],
  [[1875.46,836.262],[1894.37,839.384],[1891.57,810.18],[1901.69,808.32],[1895.31,739.44],[1850.39,751.19]],
  [[1857.77,789.4],[1837.24,793.66]],
];

export function schoolBoundary(w){
  for(const path of walls)for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i];
    w.solid((x+u)*.5,(z+v)*.5,Math.hypot(u-x,v-z),.215,Math.atan2(v-z,u-x),1.685);
  }
}
