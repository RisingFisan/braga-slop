// Avenida Padre Julio Fragata at Largo do Areal, Braga.
//
// The real avenue runs in an engineered cutting from Avenida Antonio Macedo
// past the Rua do Regimento viaduct and under the Largo do Areal bridge. The
// public 2023/24 Mapillary passes and OpenStreetMap show continuous sunken
// carriageways with retaining walls and grass banks, not detached 54 m ramps
// around a short tunnel. The OSM tunnel ways are the two covered bores beneath
// the Largo do Areal deck; the rest of the mapped carriageways upstream and
// downstream follow the same grade.
import {mix,smoothstep} from '../../core/math.js';

export const AREAL_EAST=467549542;   // eastbound carriageway (south side)
export const AREAL_WEST=467549548;   // westbound carriageway (north side)
export const AREAL_TUNNEL_ROUTES=new Set([AREAL_EAST,AREAL_WEST]);
export const AREAL_VIADUCT=144891143;
export const AREAL_WALKWAYS=new Set([1479336058,1491368290,1491368291]);

// Horizontal alignments from the OpenStreetMap carriageways (decimetre data
// decoded by World). Each polyline is ordered west to east for axis lookup.
const eastLine=[
  [673.7,-1286.3],[706.4,-1292.4],[743.6,-1299.1],[841.9,-1311.8],
  [888.0,-1316.8],[945.0,-1325.3],[973.8,-1329.5],[1004.9,-1334.3],
  [1012.4,-1335.7],[1039.7,-1340.6],[1102.5,-1351.0],[1123.4,-1354.3],
  [1134.1,-1356.0],[1252.2,-1377.1],[1297.7,-1384.4],[1312.2,-1386.6],
  [1327.1,-1387.5],[1338.1,-1387.2],[1349.2,-1386.3]
];
const westLine=[
  [626.0,-1282.2],[658.1,-1292.6],[692.1,-1300.3],[762.0,-1311.9],
  [815.6,-1319.0],[886.9,-1328.2],[943.9,-1335.3],[972.0,-1339.3],
  [1003.3,-1344.5],[1013.8,-1346.3],[1037.8,-1350.4],[1171.5,-1372.9],
  [1207.7,-1379.8],[1254.3,-1388.6],[1298.8,-1396.6],[1315.6,-1398.8],
  [1327.7,-1399.3],[1343.0,-1399.0],[1349.2,-1398.0]
];
// Full carriageway chains for the shared corridor passages. Points follow
// the OSM way order for each travel direction.
export const AREAL_EAST_PATH=eastLine.map(([x,z])=>[x,z]);
export const AREAL_WEST_PATH=[
  [1343.0,-1399.0],[1327.7,-1399.3],[1315.6,-1398.8],[1298.8,-1396.6],
  [1254.3,-1388.6],[1207.7,-1379.8],[1171.5,-1372.9],[1037.8,-1350.4],
  [1013.8,-1346.3],[1003.3,-1344.5],[972.0,-1339.3],[943.9,-1335.3],
  [886.9,-1328.2],[815.6,-1319.0],[762.0,-1311.9],[692.1,-1300.3],
  [658.1,-1292.6],[626.0,-1282.2]
];

export const AREAL_PORTAL_W=1004.2, AREAL_PORTAL_E=1039.4;
export const AREAL_HALF=3.885;           // two lanes, shoulder and kerb
export const AREAL_BANK=8.5;             // horizontal run of the grass banks

function curve(points){
  const n=points.length,xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const d=[],m=new Array(n).fill(0);
  for(let i=0;i<n-1;i++)d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
  for(let i=1;i<n-1;i++){
    if(d[i-1]*d[i]<=0)m[i]=0;
    else{
      const h0=xs[i]-xs[i-1],h1=xs[i+1]-xs[i];
      const w1=2*h1+h0,w2=h1+2*h0;
      m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i]);
    }
  }
  m[0]=d[0];m[n-1]=d[n-2];
  return x=>{
    if(x<=xs[0])return ys[0];
    if(x>=xs[n-1])return ys[n-1];
    let lo=0,hi=n-1;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(xs[mid]<=x)lo=mid;else hi=mid}
    const h=xs[hi]-xs[lo],t=(x-xs[lo])/h,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*ys[lo]+(t3-2*t2+t)*h*m[lo]+
      (-2*t3+3*t2)*ys[hi]+(t3-t2)*h*m[hi];
  };
}
// Longitudinal grade of the carriageways. It matches the surveyed tunnel
// floor and the natural valley climb from Avenida Antonio Macedo eastwards.
const roadCurve=curve([
  [620,4.5],[640,5.1],[674,6.3],[700,6.9],[750,7.9],[800,9.5],[860,11.5],
  [900,13.5],[950,15.8],[1000,17.55],[1012,17.95],[1020,18.25],
  [1038,19.0],[1080,20.3],[1120,21.4],[1160,22.5],[1200,23.2],
  [1240,23.6],[1280,23.4],[1320,22.4],[1349,20.1]
]);
// Depth of the cutting below the surrounding street level. Zero at the two
// junctions where the corridor rejoins the ordinary street network.
const depthCurve=curve([
  [620,0],[650,0],[674,0],[690,1.2],[700,2.0],[720,2.8],[750,4.0],
  [800,4.9],[860,5.5],[900,5.5],[950,5.4],[1000,6.0],[1004,6.0],
  [1020,5.75],[1038,5.9],[1080,5.8],[1120,5.6],[1160,5.3],[1200,4.8],
  [1240,3.6],[1280,2.1],[1320,0.7],[1349,0]
]);
export const arealRoad=x=>roadCurve(x);
export const arealDepth=x=>depthCurve(x);
export const arealUpper=x=>arealRoad(x)+arealDepth(x);

function lineZ(line,x){
  if(x<=line[0][0])return line[0][1];
  if(x>=line[line.length-1][0])return line[line.length-1][1];
  let lo=0,hi=line.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(line[mid][0]<=x)lo=mid;else hi=mid}
  const a=line[lo],b=line[hi];
  return mix(a[1],b[1],(x-a[0])/(b[0]-a[0]));
}
export const arealEastZ=x=>lineZ(eastLine,x);
export const arealWestZ=x=>lineZ(westLine,x);
export const arealAxisZ=x=>{
  if(x<eastLine[0][0])return arealWestZ(x);
  return (arealEastZ(x)+arealWestZ(x))*.5;
};
export function arealSeparation(x){
  return Math.abs(arealEastZ(x)-arealWestZ(x));
}
export const arealOuterHalf=x=>arealSeparation(x)*.5+AREAL_HALF;

// Horizontal run of the grass embankment on each side. The north side is a
// wall up to the Largo do Areal bridge and its short wing wall, then a bank;
// the south side is a bank west of the bridge and a wall east of it.
export function arealBankWidth(x,side){
  if(side<0)return AREAL_BANK*smoothstep(1066,1100,x);
  return AREAL_BANK*(1-smoothstep(975,1002,x));
}

// Terrain around the corridor sits at the upper street level (Rua do
// Regimento, the school grounds and the field above the south bank). The
// coarse 24 m elevation grid averages the cutting and reads several metres
// low near Largo do Areal, so restore the surveyed street plane and ease it
// back into the surrounding landscape.
export function arealGround(x,z,raw){
  if(x<600||x>1400)return raw;
  const zc=arealAxisZ(x);
  const lat=z-zc,al=Math.abs(lat);
  const outer=arealOuterHalf(x);
  const wx=smoothstep(610,660,x)*(1-smoothstep(1350,1400,x));
  if(!wx)return raw;
  const edge=outer+10;
  const w=smoothstep(edge,edge+42,al);
  return mix(raw,mix(arealUpper(x),raw,w),wx);
}

// Open air cutting spans. The short gap between them is the covered Largo do
// Areal underpass; the Largo do Areal deck and its paving stay in place there.
export const AREAL_CUTS=[[624.4,1004.2],[1039.4,1349.8]];
// Lateral edges of the open cutting in world Z at a given X.
export const arealNorthEdge=x=>arealAxisZ(x)-arealOuterHalf(x)-arealBankWidth(x,-1);
export const arealSouthEdge=x=>arealAxisZ(x)+arealOuterHalf(x)+arealBankWidth(x,1);
export function arealInOpenCut(x,z){
  if(x<624.4||x>1349.8||x>1004.2&&x<1039.4)return false;
  const lat=z-arealAxisZ(x);
  return lat>=-(arealOuterHalf(x)+arealBankWidth(x,-1))&&
    lat<=arealOuterHalf(x)+arealBankWidth(x,1);
}
function clipFn(poly,fn){
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    const ia=fn(a[0],a[1])>=0,ib=fn(b[0],b[1])>=0;
    if(ia)out.push(a);
    if(ia!==ib){
      let lo=0,hi=1;
      for(let k=0;k<22;k++){
        const mid=(lo+hi)*.5;
        if((fn(mix(a[0],b[0],mid),mix(a[1],b[1],mid))>=0)===ia)lo=mid;else hi=mid;
      }
      const t=(lo+hi)*.5;
      out.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);
    }
  }
  return out.length>=3?out:null;
}
function cutRing(ring,x0,x1){
  const out=[];
  const add=p=>{if(p&&p.length>=3)out.push(p)};
  add(clipFn(ring,(x)=>x0-x));
  add(clipFn(ring,(x)=>x-x1));
  let mid=clipFn(ring,(x)=>x-x0);
  if(mid)mid=clipFn(mid,(x)=>x1-x);
  if(mid){
    add(clipFn(mid,(x,z)=>arealNorthEdge(x)-z));
    add(clipFn(mid,(x,z)=>z-arealSouthEdge(x)));
  }
  return out;
}
// Remove packed paving polygons from the open cutting. They belong to the
// surface road graph and would otherwise float on the raised upper ground.
export function clipArealPaving(ring){
  if(!ring||ring.length<6)return [];
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  const start=[];
  for(let i=0;i<ring.length;i+=2){
    const x=ring[i],z=ring[i+1];
    start.push([x,z]);
    if(x<minX)minX=x;if(x>maxX)maxX=x;if(z<minZ)minZ=z;if(z>maxZ)maxZ=z;
  }
  if(maxX<AREAL_CUTS[0][0]||minX>AREAL_CUTS[1][1])return [ring];
  let touch=false;
  for(const [x0,x1] of AREAL_CUTS){
    if(maxX<x0||minX>x1)continue;
    const lo=Math.max(x0,minX),hi=Math.min(x1,maxX);
    for(const x of [lo,(lo+hi)*.5,hi]){
      if(maxZ>=arealNorthEdge(x)-.01&&minZ<=arealSouthEdge(x)+.01){touch=true;break}
    }
    if(touch)break;
  }
  if(!touch)return [ring];
  // Subdivide long edges so the curved cutting boundary is followed closely.
  const dense=[];
  for(let i=0;i<start.length;i++){
    const a=start[i],b=start[(i+1)%start.length];
    dense.push(a);
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const n=Math.ceil(len/.9);
    for(let k=1;k<n;k++){const t=k/n;dense.push([mix(a[0],b[0],t),mix(a[1],b[1],t)])}
  }
  let pieces=[dense];
  for(const [x0,x1] of AREAL_CUTS){
    const next=[];
    for(const poly of pieces){
      let pMinX=Infinity,pMaxX=-Infinity;
      for(const [x] of poly){if(x<pMinX)pMinX=x;if(x>pMaxX)pMaxX=x}
      if(pMaxX<=x0||pMinX>=x1){next.push(poly);continue}
      next.push(...cutRing(poly,x0,x1));
    }
    pieces=next;
    if(!pieces.length)break;
  }
  return pieces.map(poly=>{
    const flat=new Float64Array(poly.length*2);
    for(let i=0;i<poly.length;i++){flat[i*2]=poly[i][0];flat[i*2+1]=poly[i][1]}
    return flat;
  });
}

// 0 = full wall, 1 = grass bank at the queried station.
export function arealBankWeight(x,side){
  return arealBankWidth(x,side)/AREAL_BANK;
}

// Trees on the crest of the grass banks, matching the 2023/24 imagery.
export const arealTrees=[];
for(let x=704;x<=994;x+=14.5){
  const z=arealAxisZ(x)+arealOuterHalf(x)+AREAL_BANK+1.5;
  arealTrees.push([x%29<15?1:0,+x.toFixed(1),+z.toFixed(1)]);
}
for(let x=1098;x<=1326;x+=15){
  const z=arealAxisZ(x)-arealOuterHalf(x)-AREAL_BANK*arealBankWeight(x,-1)-1.4;
  arealTrees.push([x%31<14?1:0,+x.toFixed(1),+z.toFixed(1)]);
}
