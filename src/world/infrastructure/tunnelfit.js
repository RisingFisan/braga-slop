import {clamp,dSegment2,angDif} from '../../core/math.js';

// Opposing one-way tunnels. The mapped lines are the traffic axes, so
// independent, full-width shoulders would overlap in the centre. Caires is a
// single shared bore: its two road surfaces meet without an internal wall.
const twins=[
  [468966948,468966946], // Avenida João Paulo II
  [570488988,235607452,true], // Caires
  [122249969,372275034], // Frei Bartolomeu dos Mártires
  [132951672,220804197], // Imaculada Conceição / Liberdade
  [132953488,220804784]  // Avenida João XXI
];
const gap=.32;
function separation(p,points){
  let d=Infinity;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    d=Math.min(d,dSegment2(p.x,p.z,a.x,a.z,b.x,b.z));
  }
  return Math.sqrt(d);
}

// Move the centre of the physical section only. The outer wall, traffic
// data and navigation nodes stay fixed. All users of the section (wheels,
// camera, terrain mask, paving and wall mesh) see the same two edges.
function resize(p,left,right){
  const shift=(right-left)*.5;
  p.x+=p.rx*shift;p.z+=p.rz*shift;
  p.half=(right+left)*.5;
}
function divide(a,b,side=-1,clearance=gap){
  const sum=a.points[0].half+b.points[0].half;
  const widths=(t,other)=>t.points.map(p=>{
    const d=separation(p,other.points);
    const join=t.sharedBore?clamp((sum+1.5-d)/.75,0,1):0;
    const max=1+.18*join;
    return p.half*clamp((d-clearance)/sum,0,max);
  });
  const left=widths(a,b),right=widths(b,a);
  for(const [t,list,sign] of [[a,left,side],[b,right,-1]]){
    t.divider=sign;
    t.points.forEach((p,i)=>sign===1?resize(p,p.half,list[i]):resize(p,list[i],p.half));
  }
}

// A separate footway runs along the north wall of Padre Júlio Fragata.
// Continue it under the entire Largo do Areal deck. Fit both ramps into
// the strip between the two-lane road and the surface access road above.
function walkway(road,paths){
  const line=paths.flatMap(t=>t.points);
  road.divider=1;
  for(const t of paths){
    t.divider=1;
    for(const p of t.points){
      const offset=clamp(4.29-separation(p,road.points),0,.76);
      resize(p,.91+offset,.91-offset);
    }
  }
  // Share one mitre across the data split so neither roof nor wall
  // has a seam when the direction of the footway changes.
  const a=paths[0].points.at(-1),b=paths[1].points[0];
  const turn=angDif(a.angle,b.angle)*.5;
  a.angle=b.angle=a.angle+turn;
  a.rx=b.rx=Math.cos(a.angle)/Math.cos(turn);
  a.rz=b.rz=Math.sin(a.angle)/Math.cos(turn);
  a.x=b.x=(a.x+b.x)*.5;a.z=b.z=(a.z+b.z)*.5;
  for(const p of road.points){
    const side=separation(p,line)-.91-gap;
    resize(p,p.half,Math.min(p.half,side));
  }
}

// Both the stairs and ramp end below grade. The short unroofed OSM way
// (1455072155, layer -1) between them is one landing, shared at one end.
function landing(a,b){
  if(!a||!b)return;
  b.points=b.points.filter(p=>p.s<=b.length+.001);
  b.end=b.length;
  const p=a.points.at(-1),q=b.points.at(-1);
  if(Math.hypot(p.x-q.x,p.z-q.z)>.05)throw Error('Missing pedestrian landing');
  a.endLinks.push(b.road);b.endLinks.push(a.road);
  for(const t of [a,b]){
    t.portalB=null;
    for(const v of t.points)if(v.s>=-.001){
      v.progress=1;v.delta=.036-t.depth;v.h=v.ground+v.delta;
    }
  }
  b.stairs=true;
  const turn=angDif(p.angle,q.angle+Math.PI)*.5;
  p.angle+=turn;q.angle=p.angle+Math.PI;
  p.rx=Math.cos(p.angle)/Math.cos(turn);p.rz=Math.sin(p.angle)/Math.cos(turn);
  q.rx=-p.rx;q.rz=-p.rz;
}

// A very short return beside a stair can be shorter than the inside
// mitre. Keep both wall edges moving forward around each corner.
function fitCorners(t){
  const pts=t.points;
  if(pts.length>2&&t.start<0&&pts[1].s-t.start<.29&&!t.startLinks.length){
    pts.shift();
    const p=pts[0],q=pts[1];
    t.start=p.s;p.angle=Math.atan2(q.x-p.x,p.z-q.z);
    p.rx=Math.cos(p.angle);p.rz=Math.sin(p.angle);
  }
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z;
    const inset=Math.abs((b.rx*b.half-a.rx*a.half)*dx+(b.rz*b.half-a.rz*a.half)*dz);
    const available=(dx*dx+dz*dz)*.94;
    if(inset>available){
      a.half*=available/inset;b.half*=available/inset;
    }
  }
}

export const ceilingHeight=route=>route.walk?2.54:4.513;
export function isCovered(t,s){
  return t.tunnel&&(t.portalA===null||s>=t.portalA)&&(t.portalB===null||s<=t.portalB)&&
    !(t.skywell&&s>t.skywell[0]&&s<t.skywell[1]);
}

// Sample across the whole fascia, including the corners on steep streets.
// Lintels and their signboards must fit below the lowest pavement above.
export function roofLevel(w,p){
  const dx=Math.cos(p.angle),dz=Math.sin(p.angle);
  let low=Infinity;
  for(const v of [-.42,0,.42])for(let i=-5;i<=5;i++){
    const u=i*(p.half+.32)/5;
    low=Math.min(low,w.height(p.x+u*dx-v*dz,p.z+u*dz+v*dx));
  }
  return low-.075;
}
export function fitTunnels(infra){
  const get=id=>infra.byOsm.get(id);
  for(const [x,y,sharedBore=false] of twins)if(get(x)&&get(y)){
    if(sharedBore){
      get(x).sharedBore=get(y).sharedBore=true;
      get(x).sharedBorePeer=get(y).id;
      get(y).sharedBorePeer=get(x).id;
    }
    divide(get(x),get(y),-1,sharedBore?-.12:gap);
  }
  // Both mapped driveways here run west, with opposite inner edges.
  if(get(1353247232)&&get(1353247239))divide(get(1353247232),get(1353247239),1);
  if(get(467549548)&&get(1479336058)&&get(1491368291))
    walkway(get(467549548),[get(1479336058),get(1491368291)]);
  landing(get(1455072153),get(1455072154));
  for(const t of infra.routes){
    if(!t.tunnel||t.underDeck)continue;
    if(t.walk)fitCorners(t);
    const points=t.points;
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(t.divider){
        p.ground=infra.w.height(p.x,p.z);
        p.h=p.ground+p.delta;
      }
      const before=i>0&&isCovered(t,(points[i-1].s+p.s)*.5);
      const after=i+1<points.length&&isCovered(t,(p.s+points[i+1].s)*.5);
      if(before||after){
        p.roof=roofLevel(infra.w,p);
        p.h=Math.min(p.h,p.roof-ceilingHeight(t)-.065);
      }
      p.delta=p.h-p.ground;
    }
  }
}
