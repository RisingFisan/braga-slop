import {frame} from '../../../core/math.js';

// Avenida Senhor da Paciência (EM 569), Celeirós — east arterial from the
// central EN 14 roundabout via slip links 5982/9979, over the A 11 overpass
// bridge 765 (passage 47) and east along 13153 towards Esporões.
export const trees=[];
export const parking=[];
export const tables=[];

export const SENHOR_PACIENCIA_IDS=[5982,9979,768,765,13153];
export const SENHOR_PACIENCIA_SLIPS=new Set([5982,9979]);
export const BRIDGE_ROAD_ID=765;
export const BRIDGE_PASSAGE_ID=47;

// Shared corridor frame for road 768 segment 0 ([-2162.9, 4240.5] -> [-2120.9, 4266.5]).
// Positive offsets face south (+z) towards 164710720; negative offsets face north (-z).
export const westOrigin=[-2162.9,4240.5];
export const westAngle=Math.atan2(4266.5-4240.5,-2120.9+2162.9);
export const westPoint=frame(...westOrigin,westAngle);

// Two corner buildings documented by 2019-07-13 Mapillary frames
// (331025045375152, 557426952045792, 377749233739797, 1187530155067816, 820546338820766).
export const SOUTH_CORNER_BUILDING_ID=164710720;
export const NORTH_CORNER_BUILDING_ID=164710192;

// Evidenced frontage wall (south side of 768 in front of 164710720, keeping
// the south pavement clear) and pedestrian metal guardrail (north verge east
// of the 5982 exit slip, keeping the north pavement clear).
export const senhorWalls=[];
function wall(a,b,height,depth,kind){
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const n=Math.max(1,Math.ceil(span/3.0));
  const length=span/n;
  const at=frame(...a,angle);
  for(let i=0;i<n;i++){
    const [x,z]=at((i+.5)*length,0);
    senhorWalls.push({x,z,length,depth,height,kind,angle});
  }
}

// Low grey concrete garden wall with square piers along the south frontage
// of 164710720 (offset +6.4 m keeps the south pavement +3.4..+5.4 m clear).
wall(westPoint(3.0,6.4),westPoint(28.0,6.4),.88,.28,'concrete');

// Metal pedestrian guardrail on the north verge just east of slip 5982
// (offset -6.0 m keeps the north pavement -3.4..-5.4 m clear).
wall(westPoint(8.0,-6.0),westPoint(22.0,-6.0),.92,.14,'guardrail');

export function road(r){
  // No parking on the one-way EM 569 roundabout slip links or on the A 11
  // motorway overpass bridge.
  if(SENHOR_PACIENCIA_SLIPS.has(r.index)||r.index===BRIDGE_ROAD_ID){
    r.noParking=true;
  }
}

export function bounds(w){
  for(const p of senhorWalls){
    w.solid(p.x,p.z,p.length,p.depth,p.angle,p.height);
  }
}
