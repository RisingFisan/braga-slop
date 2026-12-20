import {frame} from '../../../core/math.js';

// Avenida de São Lourenço (EN 14 north–central stretch, Celeirós).
// Shared geometry and colliders only; rendering lives in
// src/streets/celeiros/saoLourenco.js.

export const saoLourencoIds=[
  8367,2148,2146,5349,2147,2149,3100,13498,8401,13317,3102,8398,8397,8396,8395,8399
];

export const twoLaneIds=new Set([3100,13317,3102,8398,8397,8396,8395,8399]);
export const threeLaneIds=new Set([13498,8401]);
// 8367 north approach: solid southbound (west, -u), dashed northbound (east, +u).
export const northApproachId=8367;
export const roundaboutId=5349;
export const slipIds=new Set([2146,2147,2148,2149]);

// Helper: sample along a flat polyline (x0,z0,x1,z1,...) with roadpaint.js
// normal convention dir = atan2(dx, -dz), so +u points right of forward (east).
export function polyPoint(p,d){
  let s=0;
  for(let i=2;i<p.length;i+=2){
    const ax=p[i-2],az=p[i-1],bx=p[i],bz=p[i+1];
    const len=Math.hypot(bx-ax,bz-az);
    if(len<.01)continue;
    if(s+len>=d||i===p.length-2){
      const t=Math.max(0,Math.min(1,(d-s)/len));
      return {x:ax+(bx-ax)*t,z:az+(bz-az)*t,dir:Math.atan2(bx-ax,az-bz)};
    }
    s+=len;
  }
  return {x:p[0],z:p[1],dir:0};
}

export function offsetPt(pt,u){
  return [pt.x+Math.cos(pt.dir)*u,pt.z+Math.sin(pt.dir)*u];
}

// Compute a segmented straight run along a list of world points.
function segmentsFrom(pts,depth,height,kind){
  const out=[];
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i];
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(span<.2)continue;
    const n=Math.max(1,Math.ceil(span/3.2)),length=span/n;
    const at=frame(...a,angle);
    for(let j=0;j<n;j++){
      const [x,z]=at((j+.5)*length,0);
      out.push({x,z,length,depth,height,kind,angle});
    }
  }
  return out;
}

// Roundabout 5349 north splitter island (2024-08-28 roundabout/00, 03, 06).
// Blue keep-right arrow sign on black/yellow striped post sits on the grass
// nose between exit slip 2148 and entry slip 2146, facing southbound traffic.
export const keepRightSign={x:-2011.2,z:3637.6,a:.05,post:2.15};

// Bridge over Rio Este (roads 8401 & 13498, 2019-08-15 mid/01, 03, 05, 06).
// Yellow vertical-bar steel parapets sit on both outer deck edges (u = ±6.28),
// and galvanized W-beam guardrails sit along both kerbs (u = ±5.14), keeping
// the zebra at (-2047.2, 3850.4) and both footways clear.
export const bridgeSpan={
  // From 8401 d=2.4 north to 13498 d=14.6 along the road normal convention.
  westParapet:segmentsFrom([[-2053.15,3847.29],[-2050.25,3822.10],[-2048.46,3807.47]],.14,1.12,'parapet'),
  eastParapet:segmentsFrom([[-2040.68,3848.74],[-2037.78,3823.54],[-2035.99,3808.95]],.14,1.12,'parapet'),
  westGuardrail:segmentsFrom([[-2052.02,3847.42],[-2049.12,3822.23],[-2047.33,3807.60]],.16,.78,'guardrail'),
  eastGuardrail:segmentsFrom([[-2041.81,3848.61],[-2038.91,3823.41],[-2037.12,3808.82]],.16,.78,'guardrail'),
};

// Bridge & approach traffic signs (2019-08-15 mid/04, mid/06).
// East side north of bridge: 40 speed limit above yield triangle (facing north?
// No, visible to northbound traffic in mid/04 at east verge).
export const speedSign40={x:-2034.2,z:3792.9,a:Math.PI+.144,post:2.75};
// East side south of bridge: pedestrian crossing warning triangle (mid/06).
export const bridgePedSign={x:-2041.2,z:3854.5,a:Math.PI+.226,post:2.55};

// North approach (8367) west-side granite rock outcrop / concrete bank
// (2024-08-28 north/00, 04, 07), set back clear of carriageway and parking.
export const northBankRuns=segmentsFrom([
  [-2023.7,3597.5],[-2025.1,3581.5],[-2027.8,3567.5],[-2031.2,3555.0]
],.95,1.85,'rock');

// S. Lourenço II east-side curved concrete bus shelter (ref 0480, 2019-08-15
// stops/04, stops/07). Replaces the generic dark box from addresses.js while
// keeping the bus stop flag pole and boarding intact.
// Local +Z faces WSW directly into road 8398 (dir = 0.3847).
export const shelter0480={
  x:-2086.4,z:3994.6,a:Math.atan2(Math.cos(.3847),-Math.sin(.3847)),
  width:3.55,depth:1.68,height:2.42,
  solids:[
    {u:0,v:-.78,w:3.55,d:.18,h:2.35},
    {u:-1.69,v:0,w:.16,d:1.68,h:2.30},
    {u:1.69,v:0,w:.16,d:1.68,h:2.30},
    {u:0,v:-.46,w:2.85,d:.42,h:.48},
  ],
};

export function shelter0480Local(u,v){
  const c=Math.cos(shelter0480.a),s=Math.sin(shelter0480.a);
  return [shelter0480.x+u*c-v*s,shelter0480.z+u*s+v*c];
}

// Yellow "ANUNCIE AQUI" billboard north of stop 0480 (2019-08-15 stops/00, 04
// and zoom-stops-billboard.png). Small footer/header text is illegible and omitted.
export const billboardAnuncie={x:-2081.47,z:3979.45,a:.385-Math.PI/2,width:1.45,height:2.45,post:3.55};

// East-side twin-post directional sign board south of the zebra crossing at
// (-2102.5, 4013.9). Shown only from behind in 2019-08-15 stops/01, 03, 07,
// so modelled with slatted grey aluminum back and blank unlettered front.
export const blankDirBoard={x:-2099.45,z:4023.55,a:.353,width:2.35,height:1.65,post:3.35};

// West-side tall stone retaining wall with wire fence south of Rua do Outeiro
// (2019-08-15 stops/01, 03, 07). Starts past the Rua do Outeiro mouth so
// sightlines and the junction stay clear.
export const retainingWallRuns=segmentsFrom([
  [-2108.1,4010.4],[-2112.4,4022.0],[-2113.6,4025.2],[-2116.3,4031.7],[-2120.0,4040.9]
],.55,2.75,'retaining');

// South commercial stretch signs (2019-08-15 south/01, 05, 06):
// - West side white/green monolith "JAS" (zoom-south-jas.png; small print omitted).
// - East side grey/red vertical pylon "RESTAURANTE" (zoom-south-restaurante.png; logo text omitted).
export const jasSign={x:-2130.41,z:4067.94,a:.383,width:.98,height:3.05};
export const restauranteSign={x:-2126.75,z:4090.98,a:.383-Math.PI,width:.64,height:2.85};

// Tall Araucaria/Norfolk pine silhouette visible on the east side in south/02, 05, 07.
export const araucariaPos=[-2144.0,4142.9];

// Street trees placed strictly on verified unpaved ground (kind 0 = broadleaf,
// kind 1 = conifer). Coordinates checked against road edges, paving and buildings.
export const trees=[
  // East-side deciduous line north of bridge along 3100 (mid/00, 04, 06).
  [0,-2031.1,3783.2],
  [0,-2029.6,3773.2],
  [0,-2028.2,3763.3],
  [0,-2026.8,3753.5],
  [0,-2025.4,3743.5],
  // West-side conical conifers north of bridge along 3100 (mid/00, 04).
  [1,-2043.6,3761.2],
  [1,-2042.2,3751.4],
  // West-side verge trees along south stretch 8395/8399 (south/01, 05).
  [0,-2138.8,4086.5],
  [0,-2144.6,4100.8],
  [0,-2146.9,4107.6],
  [0,-2161.2,4142.0],
  [0,-2167.8,4159.0],
];

export const parking=[];
export const tables=[];

export function road(){}

export function bounds(w){
  // Suppress the generic dark-grey shelter/bench/bin on S. Lourenço II (ref 0480)
  // before addresses(w) runs, keeping the stop pole/flag and bus boarding intact.
  for(const o of w.points.query(-2086.1,3994.6,3)){
    if(o.stop?.ref==='0480'){
      o.stop.shelter=false;
      o.stop.bench=false;
      o.stop.bin=false;
    }
  }
  // Keep-right bollard on roundabout north splitter island.
  w.solid(keepRightSign.x,keepRightSign.z,.28,.28,keepRightSign.a,keepRightSign.post);
  // Bridge yellow parapets and galvanized W-beam guardrails (both sides).
  for(const run of [
    bridgeSpan.westParapet,bridgeSpan.eastParapet,
    bridgeSpan.westGuardrail,bridgeSpan.eastGuardrail,
    retainingWallRuns,northBankRuns
  ]){
    for(const p of run)w.solid(p.x,p.z,p.length,p.depth,p.angle,p.height);
  }
  // Bridge & approach traffic sign posts.
  w.solid(speedSign40.x,speedSign40.z,.10,.10,speedSign40.a,speedSign40.post);
  w.solid(bridgePedSign.x,bridgePedSign.z,.10,.10,bridgePedSign.a,bridgePedSign.post);
  // S. Lourenço II curved concrete shelter shell & bench.
  for(const q of shelter0480.solids){
    const [x,z]=shelter0480Local(q.u,q.v);
    w.solid(x,z,q.w,q.d,shelter0480.a,q.h);
  }
  // Litter bin beside the south opening of shelter 0480.
  const [bx,bz]=shelter0480Local(1.98,.36);
  w.solid(bx,bz,.34,.34,shelter0480.a,.95);
  // Billboard, blank rear directional board, JAS & RESTAURANTE pylons.
  w.solid(billboardAnuncie.x,billboardAnuncie.z,.30,.30,billboardAnuncie.a,billboardAnuncie.post);
  for(const u of [-.82,.82]){
    const x=blankDirBoard.x+Math.cos(blankDirBoard.a)*u;
    const z=blankDirBoard.z+Math.sin(blankDirBoard.a)*u;
    w.solid(x,z,.11,.11,blankDirBoard.a,blankDirBoard.post);
  }
  w.solid(jasSign.x,jasSign.z,jasSign.width,.36,jasSign.a,jasSign.height);
  w.solid(restauranteSign.x,restauranteSign.z,restauranteSign.width,.34,restauranteSign.a,restauranteSign.height);
}
