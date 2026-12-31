import {mix} from '../../../core/math.js';

// Avenida de Trezeste (EN 14 southern climbing stretch in Celeirós).
// All five packed roads run south -> north in source coordinate order.
// Positive lateral offset (+u) is east (northbound outer edge).
// Negative lateral offset (-u) is west (southbound outer edge).
export const TREZESTE_IDS=Object.freeze([8472,8471,8469,8470,6226]);

// Exact packed polylines from assets/city.json.gz (verified against w.roads).
export const TREZESTE_PATHS=Object.freeze({
  8472:[[-2464.8,4908.4],[-2455.8,4881],[-2440,4830.5]],
  8471:[[-2472,4932.1],[-2464.8,4908.4]],
  8469:[[-2483.5,4977.1],[-2472,4932.1]],
  8470:[[-2539.1,5207.6],[-2498.1,5037.1],[-2489,4998.5],[-2483.5,4977.1]],
  6226:[
    [-3075.5,6219.5],[-3042.9,6183],[-2995.9,6128],[-2889.7,6003],
    [-2783,5878.6],[-2756.7,5848.3],[-2731.1,5817.5],[-2718.9,5802.1],
    [-2707.2,5786],[-2696,5770.1],[-2685.8,5753.8],[-2675,5732.7],
    [-2664.7,5711.3],[-2651.8,5679.8],[-2646.1,5662.6],[-2641,5644],
    [-2633.9,5615.4],[-2586.8,5411.3],[-2539.1,5207.6]
  ]
});

// Single-polyline helper: distance runs south -> north along pts.
export function polylineLength(pts){
  let s=0;
  for(let i=1;i<pts.length;i++)s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
  return s;
}

export function samplePolyline(pts,d,offset=0){
  let acc=0;
  for(let i=1;i<pts.length;i++){
    const [ax,az]=pts[i-1],[bx,bz]=pts[i];
    const len=Math.hypot(bx-ax,bz-az);
    if(d<=acc+len||i===pts.length-1){
      const t=len>1e-6?Math.max(0,Math.min(1,(d-acc)/len)):0;
      const dir=Math.atan2(bx-ax,az-bz);
      const x=mix(ax,bx,t)+Math.cos(dir)*offset;
      const z=mix(az,bz,t)+Math.sin(dir)*offset;
      return {x,z,dir};
    }
    acc+=len;
  }
  const [x,z]=pts[0];
  return {x,z,dir:0};
}

// Road-aligned point helper keyed by road ID.
export function trezestePoint(id,d,offset=0){
  return samplePolyline(TREZESTE_PATHS[id],d,offset);
}

export function trezesteAngle(id,d=0){
  return samplePolyline(TREZESTE_PATHS[id],d,0).dir;
}

// Build discrete straight segments along a road ID between [from, to].
function railRun(id,from,to,offset,step=8){
  const pts=TREZESTE_PATHS[id];
  const len=polylineLength(pts);
  const a=Math.max(0,from),b=Math.min(len,to);
  if(b<=a+.5)return [];
  const n=Math.max(1,Math.ceil((b-a)/step));
  const out=[];
  let prev=samplePolyline(pts,a,offset);
  for(let i=1;i<=n;i++){
    const cur=samplePolyline(pts,mix(a,b,i/n),offset);
    out.push({id,x0:prev.x,z0:prev.z,x1:cur.x,z1:cur.z,side:Math.sign(offset),
      mx:(prev.x+cur.x)*.5,mz:(prev.z+cur.z)*.5});
    prev=cur;
  }
  return out;
}

// W-beam guardrails evidenced by 2019-08-15 Mapillary imagery.
// Positioned at +/-5.45 m (+/-5.65 m on 8472 west for the narrow kerb walk),
// leaving >=0.40 m clear beyond the 4.95 m asphalt carriageway edge.
export const GUARDRAILS=[
  // 8472 west: starts south of the pedestrian kerb strip (north/01..06.jpg).
  ...railRun(8472,0,34,-5.65,6.8),
  // 8471 west: continuous approach to climbing-lane split (upper-mid/05.jpg).
  ...railRun(8471,0,24.77,-5.60,6.2),
  // 8469: guardrails both sides (upper-mid/00..01.jpg).
  ...railRun(8469,0,46.45,-5.45,7.8),
  ...railRun(8469,0,46.45,5.45,7.8),
  // 8470: leave the evidenced east layby/rock-cut opening (s=68..108) and west rock cutting (s=95..148).
  ...railRun(8470,0,68,-5.45,8.5),
  ...railRun(8470,148,237.11,-5.45,8.5),
  ...railRun(8470,0,68,5.45,8.5),
  ...railRun(8470,108,237.11,5.45,8.5),
  // 6226: guardrails along embankments and sweeping curves, with bare rock-cutting gaps
  // matching south/00..06.jpg, boundary/00..01.jpg, 6226-mid/00..03.jpg, 6226-south/00..05.jpg.
  ...railRun(6226,0,260,-5.45,10),
  ...railRun(6226,315,740,-5.45,10),
  ...railRun(6226,900,1115,-5.45,10),
  ...railRun(6226,0,280,5.45,10),
  ...railRun(6226,360,680,5.45,10),
  ...railRun(6226,880,1060,5.45,10)
];

// Pale concrete retaining wall along east side of road 8472 (north/01..06.jpg).
// Height tapers from ~2.85 m at the north cut-bank end down to ~1.05 m near the showroom drive.
export const RETAINING_WALL=(()=>{
  const a=trezestePoint(8472,8,6.25),b=trezestePoint(8472,50,6.25);
  const segs=[],n=8;
  for(let i=0;i<n;i++){
    const t0=i/n,t1=(i+1)/n;
    const x0=mix(a.x,b.x,t0),z0=mix(a.z,b.z,t0);
    const x1=mix(a.x,b.x,t1),z1=mix(a.z,b.z,t1);
    const h0=mix(1.05,2.85,t0),h1=mix(1.05,2.85,t1);
    segs.push({
      x:(x0+x1)*.5,z:(z0+z1)*.5,x0,z0,x1,z1,
      length:Math.hypot(x1-x0,z1-z0),
      depth:.42,
      height:(h0+h1)*.5,
      h0,h1,
      angle:Math.atan2(z1-z0,x1-x0)
    });
  }
  return segs;
})();

// Dark wheeled waste bin at south end of the concrete retaining wall (north/01..03.jpg).
export const WASTE_BIN=trezestePoint(8472,7.2,5.60);

// West-side wire-mesh fence along road 8472 (north/01..06.jpg).
export const WEST_FENCE=(()=>{
  const a=trezestePoint(8472,0,-6.95),b=trezestePoint(8472,62,-6.95);
  return {x0:a.x,z0:a.z,x1:b.x,z1:b.z,length:Math.hypot(b.x-a.x,b.z-a.z),
    angle:Math.atan2(b.z-a.z,b.x-a.x)};
})();

// Utility poles along 8472 west edge carrying overhead cables (north/01..06.jpg).
export const UTILITY_POLES=[
  trezestePoint(8472,18,-6.45),
  trezestePoint(8472,46,-6.45),
  trezestePoint(8472,72,-6.45)
];
export const EAST_UTILITY_POLE=trezestePoint(8472,3.5,6.35);

// Evidenced signage (no invented wording).
// 1. 50 km/h speed limit + Yield triangle + blank supplementary plate facing northbound (upper-mid/00.jpg).
export const SIGN_50_YIELD=trezestePoint(8471,5.5,5.60);
// 2. Blue lane-split / climbing-lane sign (1 NB down, 2 SB up) facing southbound (north/07.jpg, upper-mid/05.jpg).
export const SIGN_LANE_SPLIT=trezestePoint(8471,1.6,-5.65);
// 3. Roundabout advance direction board backing + posts facing northbound (lower-mid/00.jpg).
export const SIGN_ROUNDABOUT_BOARD=trezestePoint(8470,152,-6.25);

// Grounded pine/eucalyptus cutting backdrop clusters set well back from the carriageway
// (+/-10.5..13.5 m) so no branch or trunk enters the road or shoulders.
export const BACKDROP_TREES=(()=>{
  const out=[];
  let seed=9001;
  const pushRow=(id,from,to,step,offset,phase=0)=>{
    const pts=TREZESTE_PATHS[id];
    for(let d=from;d<=to;d+=step){
      seed+=13;
      const jitter=((seed%7)-3)*.65;
      const p=samplePolyline(pts,d,offset+Math.sign(offset)*Math.abs(jitter)+phase);
      out.push({id,x:p.x,z:p.z,seed,scale:.95+(seed%5)*.14});
    }
  };
  // East slope behind retaining wall / showroom & forest cutting.
  pushRow(8472,58,80,11,11.5);
  pushRow(8469,8,44,18,11.5);
  pushRow(8470,10,230,22,12.0);
  pushRow(6226,15,1160,34,12.5);
  // West slope behind guardrail / cutting.
  pushRow(8469,14,42,18,-12.5);
  pushRow(8470,18,225,24,-12.5);
  pushRow(6226,25,1150,36,-13.0);
  return out;
})();

// Compact chained site centres (each radius <=125 m so the compact preset loads everything).
export const SITE_CENTRES=(()=>{
  const centres=[{x:-2460,z:4895,r:125,north:true}];
  const pts8470=TREZESTE_PATHS[8470],len70=polylineLength(pts8470);
  for(let d=85;d<len70;d+=150){
    const p=samplePolyline(pts8470,d,0);
    centres.push({x:p.x,z:p.z,r:118,north:false});
  }
  const pts6226=TREZESTE_PATHS[6226],len26=polylineLength(pts6226);
  for(let d=80;d<len26;d+=165){
    const p=samplePolyline(pts6226,d,0);
    centres.push({x:p.x,z:p.z,r:118,north:false});
  }
  return centres;
})();

export function ownerSiteIndex(x,z){
  let best=0,bd=Infinity;
  for(let i=0;i<SITE_CENTRES.length;i++){
    const c=SITE_CENTRES[i],d=(x-c.x)**2+(z-c.z)**2;
    if(d<bd){bd=d;best=i;}
  }
  return best;
}

export const trees=[];
export const parking=[];
export const tables=[];

export function road(r){
  if(!TREZESTE_IDS.includes(r.index)||r.name!=='Avenida de Trezeste')return;
  // Remove generic evenly-spaced deciduous avenue trees lined right on the carriageway edge.
  r.plantedSide=()=>false;
  r.noParking=true;
}

export function bounds(w){
  for(const p of RETAINING_WALL)w.solid(p.x,p.z,p.length,p.depth,p.angle,p.height);
  w.solid(WASTE_BIN.x,WASTE_BIN.z,1.18,.95,WASTE_BIN.dir-Math.PI/2,1.28);
  for(const p of UTILITY_POLES)w.solid(p.x,p.z,.28,.28,0,8.2);
  w.solid(EAST_UTILITY_POLE.x,EAST_UTILITY_POLE.z,.28,.28,0,8.2);
  w.solid(SIGN_50_YIELD.x,SIGN_50_YIELD.z,.10,.10,0,3.1);
  w.solid(SIGN_LANE_SPLIT.x,SIGN_LANE_SPLIT.z,.10,.10,0,2.8);
  w.solid(SIGN_ROUNDABOUT_BOARD.x,SIGN_ROUNDABOUT_BOARD.z,2.8,.16,SIGN_ROUNDABOUT_BOARD.dir,3.9);
  for(const g of GUARDRAILS){
    const len=Math.hypot(g.x1-g.x0,g.z1-g.z0);
    w.solid(g.mx,g.mz,len,.16,Math.atan2(g.z1-g.z0,g.x1-g.x0),.88);
  }
}
