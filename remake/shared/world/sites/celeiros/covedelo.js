// Avenida do Covedêlo, EM 569. Stations run west from the EN 14 roundabout
// (0 m) to Rua Senhora da Graça (930 m). Positive offsets face north-east.
// Coordinates follow the ten packed road IDs in order and are shared by the
// collision bounds, the street artwork and the regression tests.
export const corridor=[[-2212.5,4205.4],[-2219.2,4200],[-2240.1,4184.3],[-2251,4176.5],
  [-2324.9,4125.3],[-2375.1,4090.5],[-2391.7,4076.4],[-2402.1,4062.3],[-2430.2,4012.3],
  [-2432.1,4009.9],[-2447.8,3991.4],[-2452.1,3988],[-2453,3987.3],[-2461.3,3980],
  [-2472.9,3971.3],[-2488.1,3960],[-2499.4,3951.9],[-2534.7,3926.4],[-2539.5,3922.6],
  [-2545.8,3916.4],[-2558.2,3903.9],[-2567,3892.6],[-2609.4,3844.9],[-2623.1,3830],
  [-2645.5,3805.3],[-2668.5,3787.1],[-2679.7,3777.4],[-2683.6,3774],[-2688.2,3770.1],
  [-2692.5,3766.2],[-2734.4,3727.8],[-2742.9,3720.1],[-2774.2,3698.5],[-2848.6,3669.6],
  [-2865.1,3661.2],[-2879.5,3649.4],[-2893.2,3638.3],[-2916.8,3616.7]];
const stations=[];
let total=0;
for(let i=0;i<corridor.length;i++){
  const [x,z]=corridor[i];
  if(i){const [px,pz]=corridor[i-1];total+=Math.hypot(x-px,z-pz);}
  stations.push(total);
}
export const covedeloLength=total;
export const covedeloStations={bridgeEast:stations[15],bridgeWest:stations[16],
  covas:stations[17],avenida17:stations[20],saoJudas:stations[23],travessa:stations[27],
  emigrantes:stations[31],westEnd:stations.at(-1)};
export function covedeloPoint(s,offset=0){
  s=Math.max(0,Math.min(total,s));
  let i=1;
  while(i<stations.length-1&&stations[i]<s)i++;
  const a=corridor[i-1],b=corridor[i];
  const f=(s-stations[i-1])/Math.max(.0001,stations[i]-stations[i-1]);
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
  const rx=-dz/len,rz=dx/len;
  return {x:a[0]+dx*f+rx*offset,z:a[1]+dz*f+rz*offset,
    roadX:a[0]+dx*f,roadZ:a[1]+dz*f,angle:Math.atan2(dz,dx)};
}

// Retaining walls, garden walls and field boundaries read from the June 2016
// Mapillary sequence. Openings stay at Avenida 17 de Dezembro, Rua de Covas,
// Rua São Judas Tadeu, Travessa do Covedêlo and Rua da Comunidade de Emigrantes.
const wallRuns=[
  {side:1,from:444,to:552,offset:6.15,height:1.78,depth:.42,kind:'retaining',top:'hedge'},
  {side:1,from:568,to:602,offset:6.15,height:1.68,depth:.42,kind:'retaining',top:'whiteRail'},
  {side:1,from:602,to:636,offset:6.15,height:1.58,depth:.4,kind:'retaining',top:'chainlink'},
  {side:-1,from:470,to:620,offset:-5.95,height:1.02,depth:.42,kind:'lowstone',top:'iron'},
  {side:1,from:746,to:920,offset:4.75,height:.66,depth:.34,kind:'rubble',top:'granite'},
  {side:-1,from:780,to:800,offset:-5.9,height:.76,depth:.4,kind:'plinth',top:'plain'},
  {side:-1,from:840,to:858,offset:-5.9,height:.86,depth:.4,kind:'lowstone',top:'iron'}
];
export const covedeloWalls=[];
for(const run of wallRuns){
  const n=Math.max(1,Math.ceil((run.to-run.from)/3.4));
  for(let i=0;i<n;i++){
    const s0=run.from+(run.to-run.from)*i/n,s1=run.from+(run.to-run.from)*(i+1)/n;
    const a=covedeloPoint(s0,run.offset),b=covedeloPoint(s1,run.offset);
    covedeloWalls.push({x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,
      length:Math.hypot(b.x-a.x,b.z-a.z),depth:run.depth,height:run.height,
      kind:run.kind,top:run.top,side:run.side,station:(s0+s1)*.5,
      angle:Math.atan2(b.z-a.z,b.x-a.x)});
  }
}

// Bridge 3965 (flag 2): 13.9 m over a tributary of the Este. The 2016 frames
// show steel X-braced parapet panels between concrete end posts.
export const covedeloBridge={
  east:[-2488.1,3960],west:[-2499.4,3951.9],
  route:[[-2499.4,3951.9],[-2495.63,3954.6],[-2491.87,3957.3],[-2488.1,3960]],
  railOffset:4.2,pillarOffset:4.75,pillarSize:.52,pillarHeight:1.18
};
const bridgeTail=covedeloBridge.route[0],bridgeHead=covedeloBridge.route.at(-1);
export const bridgePillars=[];
const bridgeDx=bridgeTail[0]-bridgeHead[0],bridgeDz=bridgeTail[1]-bridgeHead[1];
const bridgeLen=Math.hypot(bridgeDx,bridgeDz);
const bridgeRx=-bridgeDz/bridgeLen,bridgeRz=bridgeDx/bridgeLen;
for(const [end,endpoint] of [['east',bridgeHead],['west',bridgeTail]])
  for(const side of [-1,1]){
    bridgePillars.push({end,side,
      x:endpoint[0]+bridgeRx*side*covedeloBridge.pillarOffset,
      z:endpoint[1]+bridgeRz*side*covedeloBridge.pillarOffset,
      size:covedeloBridge.pillarSize,height:covedeloBridge.pillarHeight,
      angle:Math.atan2(bridgeDz,bridgeDx)});
  }
// Panel endpoints for the two X-braced parapets. Subdivision follows the
// generic bridge rail posts (n = ceil(segment length / 2.292)).
export const bridgePanels=[];
for(const side of [-1,1]){
  const route=covedeloBridge.route;
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i];
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const rx=-dz/len,rz=dx/len;
    const n=Math.max(1,Math.ceil(len/2.292));
    for(let k=0;k<n;k++){
      const t0=k/n,t1=(k+1)/n;
      const A=[a[0]+dx*t0+rx*side*covedeloBridge.railOffset,
        a[1]+dz*t0+rz*side*covedeloBridge.railOffset];
      const B=[a[0]+dx*t1+rx*side*covedeloBridge.railOffset,
        a[1]+dz*t1+rz*side*covedeloBridge.railOffset];
      bridgePanels.push({side,a:A,b:B});
    }
  }
}

// Landmarks and trees visible in the dated views. Palms stand behind the
// north-east retaining wall; the conifer marks the Avenida 17 de Dezembro
// garden corner; the field trees line the western approach.
export const palms=[
  {s:542,offset:8,height:8.6,seed:811,lean:.09,roll:-.03},
  {s:574,offset:8.6,height:7.6,seed:812,lean:-.07,roll:.04}
].map(p=>{const q=covedeloPoint(p.s,p.offset);return {...p,x:q.x,z:q.z};});
export const signs={
  a11:{...covedeloPoint(458,5.3),s:458,height:2.86,text:'A11'},
  pylon:{...covedeloPoint(471,-6.9),s:471,height:3.72},
  zone30:{...covedeloPoint(551,5.15),s:551,height:2.48}
};
export const trees=[];
for(const [kind,s,offset] of [[1,472,-9.5],[0,520,9],[0,530,10],[0,806,14],[0,840,18],[0,872,12]]){
  const q=covedeloPoint(s,offset);
  trees.push([kind,q.x,q.z]);
}

// The fixed parking and raised-table lists stay empty: no new bay or crossing
// is evidenced in the available views, and PARKING.md is maintained separately.
export const parking=[];
export const tables=[];
export function road(){}
export function bounds(w){
  for(const p of covedeloWalls)w.solid(p.x,p.z,p.length+.02,p.depth,p.angle,p.height);
  for(const p of bridgePillars)w.solid(p.x,p.z,p.size,p.size,p.angle,p.height);
  w.solid(signs.a11.x,signs.a11.z,.11,.11,0,3.05);
  w.solid(signs.pylon.x,signs.pylon.z,.42,.16,signs.pylon.angle,3.78);
  w.solid(signs.zone30.x,signs.zone30.z,.09,.09,0,2.56);
  for(const p of palms)w.solid(p.x,p.z,.34,.34,0,4.2);
}
