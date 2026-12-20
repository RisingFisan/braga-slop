export const walls=[
  [[1837.24,793.66],[1846.49,835.47],[1870.84,835.214]],
  [[1875.46,836.262],[1894.37,839.384],[1891.57,810.18],[1901.69,808.32],[1895.31,739.44],[1850.39,751.19]],
  [[1857.77,789.4],[1837.24,793.66]],
];

// Avenida Robert Smith fork. The two sign faces point towards opposite approaches.
export const turnPosts=[[1827.7,873.9,-.35],[1823.4,873.6,-2.58]];
export const pylon=[1813,886];
export const retaining=[[1809,878],[1816,885.9],[1823,892.6],[1829.6,898.1]];
export const refuge=[1826.4,866.8,1828.9,864.3,1831.13,862.35,1831.58,862.55,
  1831.2,864,1829.19,869.5,1828.9,873.05,1827.7,873.5,1826.35,871.4,1825.2,869.9,1826,869.1,1826.6,867.9];

export const squareSign=[1788.1,622.5],squarePalm=[1806.8,608.1],squareBins=[1794.3,619.1];

// Raised apron against the curved glass wall, west of the through footway.
export const eastSteps={front:1934.35,back:1926.8,north:857.65,south:862.45,
  count:6,tread:.405,rise:.164,base:6.74};
export function eastStepFloor(x,z){
  const s=eastSteps;
  if(x<s.back||x>=s.front||z<s.north||z>s.south)return;
  return s.base+s.rise*Math.min(s.count,1+Math.floor((s.front-x)/s.tread));
}

export function schoolBoundary(w){
  const s=eastSteps;
  for(const z of [s.north,s.south]){
    const end=s.front-s.tread;
    w.solid((s.back+end)/2,z,end-s.back,.093,0,1.56);
  }
  w.solid(1930.58,858.71,.26,.26,0,6);
  w.solid(...squareSign,.1,.1,0,2.7);
  w.solid(...squarePalm,.44,.44,0,3.54);
  w.solid(...squareBins,3.14,.86,-.194,1.14);
  w.solid(...pylon,.65,.65,0,15);
  for(const [x,z] of turnPosts)w.solid(x,z,.1,.1,0,2.7);
  for(let i=1;i<retaining.length;i++){
    const [x,z]=retaining[i-1],[u,v]=retaining[i];
    w.solid((x+u)/2,(z+v)/2,Math.hypot(u-x,v-z),.24,Math.atan2(v-z,u-x),.69);
  }
  for(const path of walls)for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i];
    w.solid((x+u)*.5,(z+v)*.5,Math.hypot(u-x,v-z),.215,Math.atan2(v-z,u-x),1.685);
  }
}
