import {mix,clamp,heading,angDif,distance,pointInRing} from '../../core/math.js';

// DGT aerial cross-check. At Braga a string of separate roof detections
// belongs to a single open train shed. The short fragments farther south
// follow the retaining wall and stand directly on the mapped rail corridor.
const outline=(x,z)=>Math.round(x*20)*200000+Math.round(z*20);
const railRoofs=new Set([
  [-1344.55,2107.45],[-1183.6,1857.45],[-1174.45,1829.95],[-1160.55,1778],
  [-1157.85,1764.55],[-1153.75,1742.4],[-1098.7,1504.65],[-1050.95,1299.75],
  [-960.75,604.7],[-968.25,665.25],[-851.45,354.85],[-808.65,294.5],[-829.05,288.4],
  [-798.4,274.05],[-818.95,265.7],[-790.9,251.45],[-811.8,243.15],[-781.25,228.5],
  [-803.25,221.45],[-782.95,210.5],[-828.6,358.6],[-824.95,336.9],[-847.45,330.65],
  [-821,317.85],[-840.95,310.75]
].map(([x,z])=>outline(x,z)));
export const railRoof=(x,z)=>x< -750&&z>170&&z<2110&&railRoofs.has(outline(x,z));

// Ferreiros platforms 1 and 2, OSM ways 267338637 and 267338656.
// Each chain runs along the outside edge, returning along the track edge.
export const platforms=[
  [-1298.2,2051.6,-1313.9,2068.2,-1326,2079.6,-1333.8,2087,-1336,2089,-1346,2097.9,
    -1356.3,2106.4,-1370.1,2116.9,-1390.2,2131.4,-1404.2,2140.6,-1407.2,2142.5,
    -1420.1,2150.7,-1422.2,2152,-1474.8,2178.6,-1473,2182.8,-1450.1,2171.8,
    -1423.2,2157.6,-1411,2150.4,-1401.5,2144.3,-1392.4,2138.3,-1378.3,2128.6,
    -1353.8,2110.5,-1338.7,2097.7,-1322.9,2083,-1309.1,2069.3,-1295,2054],
  [-1467.9,2193.7,-1449.9,2184.9,-1433.3,2176.4,-1421.2,2170.2,-1407.6,2162.4,
    -1401.3,2158.7,-1397.6,2156.3,-1365.1,2134.4,-1351.5,2124.1,-1345.7,2119.4,
    -1336.1,2111.4,-1321.6,2098.4,-1319.3,2096.3,-1309.3,2086.8,-1288,2065.3,
    -1289,2064.4,-1291.6,2061.9,-1308.3,2079.4,-1322.6,2092.8,-1338.7,2107,
    -1357.4,2122.5,-1379.3,2138.5,-1392.1,2147.1,-1408.9,2157.7,-1426.1,2167.8,
    -1447.8,2179.1,-1469.8,2189.9]
];
export function platformLevel(x,z,h){
  const access=Math.min(Math.hypot(x+1334.2,z-2088.5),Math.hypot(x+1353,z-2126.9),
    Math.hypot(x+1421.3,z-2149.3),Math.hypot(x+1406.8,z-2164));
  return h+.147+.673*clamp((access-.55)/4.3,0,1);
}
export function platformFloor(x,z,h,floor){
  for(const p of platforms)if(pointInRing(x,z,p))return Math.max(floor,platformLevel(x,z,h));
  return floor;
}

// Both mapped tracks, aligned from the south end of Ferreiros towards
// the buffers at Braga. The endpoints also identify the correct switches.
const chains=[
  [[-1472.3,2184.4],[-1376.8,2129.5],[-1294,2054.9],[-1131.8,1668.1],[-1128.9,1655.1],
    [-1046.1,1278.2],[-971.2,682.8],[-864.4,359.6],[-832.4,285],[-781.4,154.9],[-777.4,144.4]],
  [[-1470.5,2188.3],[-1374.5,2132.8],[-1292.5,2060],[-1127.3,1668.9],[-1124.5,1655.8],
    [-1041.9,1278.7],[-978.5,753],[-860.3,360.9],[-828.4,286.5],[-777.9,156.1],[-774,145.6]]
];
const direct=(p,q)=>heading(q.x-p.x,q.z-p.z);

function approach(w,chain,index){
  const points=[];
  let s=0,ferreiros,bridge;
  const rails=w.roads.filter(q=>q.kind===11);
  for(let i=1;i<chain.length;i++){
    const [x,z]=chain[i-1],[u,v]=chain[i];
    const same=(p,x,z,u,v)=>p[0]===x&&p[1]===z&&p.at(-2)===u&&p.at(-1)===v;
    const r=rails.find(q=>same(q.p,x,z,u,v)||same(q.p,u,v,x,z));
    if(!r)return null;
    const p=r.p,sign=same(p,x,z,u,v)?2:-2;
    const path=w.infra.routes[r.passage];
    if(path)bridge=[s,s+path.length];
    for(let k=sign>0?0:p.length-2;k+sign>=0&&k+sign<p.length;k+=sign){
      const X=p[k],Z=p[k+1],U=p[k+sign],V=p[k+sign+1];
      const length=Math.hypot(U-X,V-Z);
      const n=Math.max(1,Math.ceil(length/2.63));
      for(let j=points.length?1:0;j<=n;j++){
        const a=mix(X,U,j/n),b=mix(Z,V,j/n);
        const ground=w.height(a,b),deck=path&&w.infra.pick(a,b,path.id);
        const h=Math.max(ground+.109,deck?.y??-Infinity);
        points.push({x:a,z:b,s:s+length*j/n,ground,h});
      }
      s+=length;
    }
    if(i===1)ferreiros=s;
  }
  // An embankment carries the tracks over Rua Frei José Vilaça. Smooth the
  // DEM along each rail to keep the three bogies on a continuous grade.
  for(const order of [points,points.slice().reverse()]){
    for(let i=1;i<order.length;i++){
      const p=order[i-1],q=order[i];
      q.h=Math.max(q.h,p.h-.042*Math.abs(q.s-p.s));
    }
  }
  for(let j=0;j<9;j++){
    const H=points.map(p=>p.h);
    for(let i=1;i+1<points.length;i++){
      const p=points[i],a=points[i-1],b=points[i+1];
      p.h=Math.max(p.h,mix(p.h,mix(H[i-1],H[i+1],(p.s-a.s)/(b.s-a.s)),.67));
    }
  }
  for(let i=0;i<points.length;i++){
    const p=points[i],a=points[Math.max(0,i-2)],b=points[Math.min(points.length-1,i+2)];
    p.a=direct(a,b);
    p.rx=Math.cos(p.a);p.rz=Math.sin(p.a);
  }
  const line={index,points,length:s,ferreiros,braga:s-38.4,bridge};
  line.at=metres=>railAt(line,metres);
  return line;
}

export function railAt(line,metres){
  const list=line.points;
  let l=0,r=list.length-1;
  while(r>l+1){
    const c=(l+r)>>1;
    if(list[c].s<metres)l=c;
    else r=c;
  }
  const a=list[l],b=list[r],t=clamp((metres-a.s)/(b.s-a.s),0,1);
  const angle=a.a+angDif(a.a,b.a)*t;
  return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),h:mix(a.h,b.h,t),a:angle,s:mix(a.s,b.s,t),
    rx:Math.cos(angle),rz:Math.sin(angle),ground:mix(a.ground,b.ground,t)};
}
export function railLines(w){
  if(!w.railLines)w.railLines=chains.map((q,i)=>approach(w,q,i)).filter(Boolean);
  return w.railLines;
}

