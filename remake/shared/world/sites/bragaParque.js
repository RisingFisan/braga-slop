import {extents,frame,inside,mix,rect,smoothstep} from '../../core/math.js';
import {Spatial} from '../spatial.js';
import {fixtures,counters,lifts,cinemaHeight} from './bragaRetail.js';

export const id=1415223190,X=1518.76,Z=-803.7,A=-.0845563,xy=frame(X,Z,A);
// The south approach is already below the sales floor. The single parking
// deck, bay spacing and rear door of the cinema lift are approximations.
export const parkingY=-3.9,parkingLevel=-1;
export const parkingWalls=[[96,-5, .4,170],[156,-5,.4,170],[126,-90,60,.4],
  [108.5,80,25,.4],[143.5,80,25,.4],[121,86,.4,12],[131,86,.4,12],
  [144.5,-87.1,4.1,4.4]];
export const parkingBays=[];
for(let v=-73;v<=72;v+=2.8){
  for(const u of [99,111,116.5,135.5,141,153])parkingBays.push([u,v]);
}
for(const u of [113.75,138.25])for(let v=-74.4;v<74;v+=8.4)parkingWalls.push([u,v,.5,.5]);
export const base=1.65,rise=6.5,UPPER=-2;
export const pylon=[-20,53];
const c=Math.cos(A),s=Math.sin(A);
export const local=(x,z)=>[(x-X)*c+(z-Z)*s,(z-Z)*c-(x-X)*s];
export const nearParque=(x,z)=>x>1498&&x<1728&&z>-1028&&z< -709;
export const inParque=(w,x,z)=>!!w?.parque&&nearParque(x,z)&&inside(x,z,w.byId.get(id).rings);
export const underParque=(w,p)=>p&&p.y<base+15&&inParque(w,p.x,p.z);
export const point=(u,v,level=null)=>{
  const [x,z]=xy(u,v);
  return {x,z,level};
};
export function parkingAt(x,z,level){
  if(!nearParque(x,z))return false;
  const [u,v]=local(x,z);
  return level===parkingLevel&&u>=95&&u<=157&&v>=-91&&v<=81||
    level!==UPPER&&Math.abs(u-126)<5&&v>79&&v<96&&(level===parkingLevel||v>91.5);
}
// Each lift has the same landing on both floors. Keep the destination
// clear of the shaft, the shop next door and the player's chase camera.
export function liftLanding(w,p){
  if(!w.parque||!nearParque(p.x,p.z))return;
  const [x,z]=local(p.x,p.z);
  if(Math.abs(x-144.5)<1.75&&Math.abs(z+83.85)<1.05&&p.level!==UPPER)
    return {...point(144.5,-83.85,p.level===parkingLevel?null:parkingLevel),a:A};
  if(p.level===parkingLevel)return;
  for(const [u,v,k] of lifts){
    if(Math.abs(x-u)>1.75||Math.abs(z-v-3.25*k)>1.05)continue;
    return {...point(u,v+3.25*k,p.level===UPPER?null:UPPER),a:A+(k>0?Math.PI:0)};
  }
}
export function parqueStop(key){
  const q=counters.get(key);
  if(!q)return;
  const [tx,tz]=xy(q.tx,q.tz);
  return {...point(q.u,q.v,q.l?UPPER:null),tx,tz,a:A+q.a,inWorld:true,
    checkouts:q.checkouts?.map(p=>xy(...p))};
}

// Each bank is in its own frame: +u climbs, +v is the descending lane.
// The shortened OSM centre lines are extended to the flat comb plates.
export const banks=[
  [30,-2.8,42,-2.8],[71.5,-101.4,87.9,-101.4],
  [49.3,-135.3,38.5,-135.3],[67,-141.7,67,-153.7]
].map(([x,z,X,Z],i)=>{
  const a=Math.atan2(Z-z,X-x),length=Math.hypot(X-x,Z-z);
  const u=(x+X)/2,v=(z+Z)/2;
  return {u,v,a,length,at:frame(u,v,a),stairs:i===3};
});
export const voids=[
  [39.7,-32,7,36],[39.7,7,7,11],[47,-83,4.8,13],[44,-118.5,6,20],
  [67,-119,7,19]
];
const overAtrium=(u,v)=>voids.some(([x,z,w,d])=>Math.abs(u-x)<w/2&&Math.abs(v-z)<d/2);
export const guardHeight=1.16;
// The upper collision layer takes the rider just before there is room
// for a standing pedestrian below the truss. Leave a body radius between
// the layer change and the low-clearance stop on the ground floor.
const truss=.95,headroom=1.8,soffit=5.25;
const stopAt=q=>q.length*((headroom+truss)/rise-.5);
const switchAt=q=>stopAt(q)-.46;
export const riding=(hit,level)=>hit&&(level===UPPER||hit.t<switchAt(hit.q));
// A fall only leaves the opening once the head clears the underside
// of the slab. Allow sliding along the edge during a running jump.
export function confineFall(p,next,jump){
  if(p.level!==null||jump<=soffit-headroom)return;
  const [u,v]=local(p.x,p.z);
  for(const [x,z,w,d] of voids){
    if(Math.abs(u-x)>=w/2||Math.abs(v-z)>=d/2)continue;
    const [a,b]=local(next.x,next.z),r=w/2-.31,s=d/2-.31;
    [next.x,next.z]=xy(x+Math.max(-r,Math.min(r,a-x)),z+Math.max(-s,Math.min(s,b-z)));
    return;
  }
}
export function bankAt(u,v){
  for(const q of banks){
    const dx=u-q.u,dz=v-q.v,co=Math.cos(q.a),sn=Math.sin(q.a);
    const t=dx*co+dz*sn,lane=dz*co-dx*sn;
    if(Math.abs(t)<=q.length/2&&Math.abs(lane)<=2)return {q,t,lane};
  }
}
export function carryParque(p,next,dt){
  const hit=bankAt(...local(p.x,p.z));
  if(!riding(hit,p.level)||hit.q.stairs)return;
  const d=-Math.sign(hit.lane)*.62*dt;
  next.x+=d*Math.cos(A+hit.q.a);
  next.z+=d*Math.sin(A+hit.q.a);
}
// The north street is a storey above Fragata. Ease the final metres of
// pavement into both thresholds without grading the surrounding roads.
export function parqueGrade(x,z,y){
  const [u,v]=local(x,z);
  if(Math.abs(u-126)<10&&v>86)return mix(parkingY-.04,y,smoothstep(0,4,Math.max(Math.abs(u-126)-5,v-96)));
  if(Math.abs(v)<15&&Math.abs(u)<10)
    return mix(base-.14,y,smoothstep(0,6,Math.max(-u-3,Math.abs(v)-9)));
  if(v< -190&&Math.abs(u-62)<16)
    return mix(base+rise-.13,y,smoothstep(0,11,Math.max(-v-199,Math.abs(u-62)-5)));
  return y;
}
export function parqueFloor(w,x,z,level){
  if(level===parkingLevel&&parkingAt(x,z,level))return parkingY;
  if(!inParque(w,x,z))return;
  const [u,v]=local(x,z),bank=bankAt(u,v);
  if(riding(bank,level))return base+rise*(.5+bank.t/bank.q.length);
  return base+(level===UPPER&&!overAtrium(u,v)?rise+(u>161?cinemaHeight(u,v):0):0);
}
export function parqueCeiling(x,z,level){
  const [u,v]=local(x,z);
  if(level!==UPPER&&u<7&&Math.abs(v)<11.8)return base+3.68;
  if(v< -194&&Math.abs(u-62)<4)return base+rise+3.5;
  const bank=bankAt(u,v);
  if(bank&&!riding(bank,level))return base+Math.min(soffit,rise*(.5+bank.t/bank.q.length)-truss);
  return base+(level===UPPER||bank||overAtrium(u,v)?11.6:soffit);
}
export function parqueMove(w,p,x,z){
  const [u,v]=local(x,z);
  if(v< -196&&Math.abs(u-62)<3.05&&inParque(w,x,z)&&(p.x==null||!inParque(w,p.x,p.z)))return UPPER;
  if(p.level===UPPER&&!inParque(w,x,z)&&v< -197&&Math.abs(u-62)<3.05)return null;
  const bank=bankAt(u,v);
  if(bank){
    if(bank.t<switchAt(bank.q))return null;
    if(p.level===UPPER)return UPPER;
    const prev=p.x!=null&&bankAt(...local(p.x,p.z));
    return prev?.q===bank.q&&riding(prev,p.level)?UPPER:null;
  }
  if(overAtrium(u,v))return null;
  return p.level===UPPER?UPPER:null;
}

// Cut only the open part of each door out of the perimeter. The north
// entrance straddles the sloping segment between footprint vertices 9–10.
export function perimeter(w,fn){
  const r=w.byId.get(id).rings[0];
  for(let i=0;i<r.length;i+=2){
    const j=(i+2)%r.length,[x,z]=local(r[i],r[i+1]),[X,Z]=local(r[j],r[j+1]);
    const a=Math.atan2(Z-z,X-x),d=Math.hypot(X-x,Z-z);
    const piece=(start,end)=>{
      const t=(start+end)/(2*d);
      fn(mix(x,X,t),mix(z,Z,t),end-start,a,i/2);
    };
    if(i===0){piece(0,z-11.7);piece(z+11.7,d)}
    else if(i===18){piece(0,59-x);piece(65-x,d)}
    else if(i===60){
      const start=d*(x-131)/(x-X),end=d*(x-121)/(x-X);
      piece(0,start);piece(start,end);piece(end,d);
    }else piece(0,d);
  }
}
export function parqueBounds(w){
  if(!w.byId.has(id))return;
  w.solid(...xy(...pylon),1.98,1.98,A,29);
  const upper=w.parque=new Spatial();
  upper.barriers=[];
  upper.parking=new Spatial();
  for(const [u,v,width,depth] of parkingWalls){
    const ring=rect(...xy(u,v),width,depth,A),q={rings:[ring],height:5,...extents(ring)};
    upper.parking.add(q,q.minX,q.minZ,q.maxX,q.maxZ);
  }
  function solid(l,u,v,width,depth,a=0,h=6){
    upper.barriers.push([l,u,v,a,width/2,depth/2]);
    if(!l)return w.solid(...xy(u,v),width,depth,A+a,h);
    const ring=rect(...xy(u,v),width,depth,A+a);
    const q={rings:[ring],height:h,...extents(ring)};
    upper.add(q,q.minX,q.minZ,q.maxX,q.maxZ);
    return q;
  }
  perimeter(w,(u,v,d,a,i)=>{
    // The Fragata footbridge lands 45 cm outside the west wall.
    for(let l=0;l<=1;l++)solid(l,u,v,d+.15,i===0?.2:.28,a,20);
  });
  solid(1,1.5,0,3.2,23.5);
  for(const k of [-1,1]){
    solid(0,2.8,k*11.7,5.7,.22);
    solid(0,5.6,k*8, .26,7.4);
    solid(0,5.6,k*2.08,.22,.21);
    solid(1,62+k*2.14,-197.3,1.8,.26);
  }
  const heights={table:.95,concession:1.06,checkout:1.04,till:1.04,display:4,
    seats:1.26,island:1.5,treadmill:1.56,weights:1.42,shelf:2.3,grocery:2.3};
  for(const [l,items] of fixtures.entries())
    for(const f of items)solid(l,f.u,f.v,f.w,f.d,f.a,heights[f.kind]);
  for(const [u,v,width,depth] of voids)for(const k of [-1,1]){
    for(const rail of [solid(1,u+k*width/2,v,.15,depth+.15,0,guardHeight),
      solid(1,u,v+k*depth/2,width+.15,.15,0,guardHeight)]){
      rail.rail=true;
      rail.exit=null;
    }
  }
  for(const q of banks){
    const left=-q.length/2,stop=stopAt(q);
    const handrail=(x,z)=>{
      const [u,v]=local(x,z);
      const t=(u-q.u)*Math.cos(q.a)+(v-q.v)*Math.sin(q.a);
      return base+rise*(.5+t/q.length)+1.06;
    };
    for(const v of [-1.94,0,1.94]){
      solid(0,...q.at((left+stop)/2,v),stop-left+.18,.15,q.a).vaultY=handrail;
      solid(1,...q.at(0,v),q.length+.18,.15,q.a).vaultY=v===0?handrail:base+rise+guardHeight;
    }
    solid(0,...q.at(stop,0),.15,4,q.a);
    solid(1,...q.at(left,0),.18,4,q.a).vaultY=base+rise+guardHeight;
  }
}
