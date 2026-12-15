import {clamp,mix,smoothstep} from '../../core/math.js';

// Both carriageways and their outer pavements cross the same cutting.
export const smithSpans=new Set([147268406,147268407,1463242653,1467468538]);
export const smithGrade=x=>7.65+.003*(x-1784)-1.9*(1-smoothstep(1670,1755,x));

// Conifers on the crest, smaller trees down the grassy banks.
export const smithTrees=[
  [1,1745,956],[1,1750,955],[1,1756,954],[1,1760,956],
  [0,1735,963],[0,1741,971],[0,1753,966],[0,1749,979],[0,1761,971],
  [1,1743,930],[1,1750,926],[1,1758,924],[0,1746,912],[0,1762,915],
  [1,1809,947],[1,1814,948],[0,1805,954],[0,1821,960],
  [1,1807,916],[1,1813,916],[0,1810,904]
];

export function smithGround(x,z,y){
  // Distances from Frei Bartolomeu and Robert Smith respectively. The
  // elevation grid averages the lower avenue and the banks on either side.
  const across=z-937+.147*(x-1784);
  const u=Math.abs(x-1784),v=Math.abs(across);
  const top=smithGrade(x);
  const approach=(1-smoothstep(12,66,v))*(1-smoothstep(57,x<1784?180:111,u));
  const avenue=mix(y,top,approach);
  const lower=mix(1.55,y,smoothstep(32,118,v));
  // Salgado Zenha curves west as it leaves the underpass.
  const offset=Math.max(0,across-26)*.19;
  const base=mix(lower,avenue,smoothstep(14,26+offset,Math.abs(x-1784+offset)));

  // The four slip roads turn through roughly 270 degrees. Spread the
  // elevation change along the arc, not across the narrow grassy island.
  const east=x>1784,south=across>0;
  const center=east?(south?29:26):(south?35:29);
  const dx=u-center,dz=v-25;
  const radius=Math.hypot(dx,dz);
  const outer=east&&!south?17:23;
  // The outer southbound link skirts the southwest loop on higher ground.
  const bypass=south&&!east?smoothstep(25.5,30,dx+.55*dz):0;
  const weight=(1-bypass)*(1-smoothstep(outer,outer+19,radius))*
    smoothstep(0,6,v)*smoothstep(6,12,u);
  if(!weight)return base;
  const angle=Math.atan2(dz-dx,dx+dz);
  // Leave the last few metres at either end level for the merges.
  const t=clamp(.5-angle/(1.28*Math.PI),0,1);
  // Fade back to the bank inside the fork, across the angle wrap.
  const fork=1-smoothstep(Math.PI*.75,Math.PI,Math.abs(angle));
  // Carry the slope across the island instead of leaving a plateau at
  // street height in the centre of each loop.
  const slope=clamp(.5+(dx-dz)/(2.8*outer),0,1);
  const bank=mix(base,mix(1.55,top,slope),smoothstep(12,21,u)*smoothstep(10,25,v));
  return mix(base,mix(bank,mix(1.55,top,t),fork*smoothstep(0,outer*.9,radius)),weight);
}
