import {frame} from '../../../core/math.js';

export const PONTE_MAIN_INDEX=5440;
export const PONTE_LINK_INDEX=13648;
export const PONTE_NAME='Avenida Ponte das Traves';

// Evidenced by KartaView 2051934601 (2024-08-24) and 2051934617 (2024-08-24),
// looking north from Av. de São Lourenço past the southern mouth of 13648.
// The separator island stays strictly inside the unpaved gap between 5440's
// east pedestrian lane (u=3.47 -> x≈-2046.7) and 3100's west pavement edge.
export const islandPoly=[
  [-2046.40,3770.0],
  [-2046.28,3784.0],
  [-2046.15,3794.9],
  [-2045.88,3795.7],
  [-2045.55,3795.6],
  [-2045.35,3794.2],
  [-2044.42,3784.5],
  [-2042.20,3770.0],
];

// Low granite/concrete retaining kerb running along the northern section of
// the separator island (KartaView 2051934601 / 2051934617, 2024-08-24).
export const islandWalls=[];
function addWall(a,b,height,depth=.34){
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const n=Math.max(1,Math.ceil(span/2.6)),length=span/n;
  const at=frame(...a,angle);
  for(let i=0;i<n;i++){
    const [x,z]=at((i+.5)*length,0);
    islandWalls.push({x,z,length,depth,height,angle});
  }
}
addWall([-2042.55,3770.2],[-2043.68,3778.8],.58,.32);

// Standard Portuguese C15 no-parking disc (no text) at the southern island
// nose, facing SSE toward northbound traffic on Av. de São Lourenço and the
// mouth of 13648 (KartaView 2051934601, 2024-08-24).
export const islandSign=[-2045.85,3795.0];
export const islandSignAngle=.08; // faces +Z (south), tilted slightly east

// Low weathered grey utility pillar/cabinet (no text) just north of the nose.
export const islandCabinet=[-2045.45,3789.6];
export const islandCabinetAngle=.11;

// Tall narrow cypress rising behind the island nose, visible in both
// Mapillary 1011218749623946 (2019-08-15) and KartaView 2051934601 (2024-08-24).
export const islandCypress=[-2045.10,3784.8];

// Packed OSM highway=stop node (point kind 6) on the southbound lane of 5440.
export const stopBar={x:-2050.2,z:3790.3};

// No trees are added via w.points because addresses.js drops point-trees on
// unpaved grass (typeAt === -1). The cypress is rendered inside setup().
export const trees=[];
export const parking=[];
export const tables=[];

export function road(r){
  // C15 no-parking sign stands directly at the mouth of the 10.9 m merge link.
  if(r.index===PONTE_LINK_INDEX&&r.name===PONTE_NAME){
    r.noParking=true;
  }
}

export function bounds(w){
  w.solid(...islandSign,.09,.09,0,2.55);
  w.solid(...islandCabinet,.46,.30,islandCabinetAngle,.96);
  w.solid(...islandCypress,.36,.36,0,4.5);
  for(const p of islandWalls){
    w.solid(p.x,p.z,p.length,p.depth,p.angle,p.height);
  }
}
