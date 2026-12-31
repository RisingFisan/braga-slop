import {clamp,mix,heading,angDif} from '../../core/math.js';

// Ground-level ways below a viaduct or the upper floors of a building.
// Keep their place in the passage table for saved vehicle and route IDs.
export const groundPassages=[
  // Peões carries the street and both footways through the same block.
  // The other level-zero ways pass under the roofs of mapped buildings.
  468956666,1364378514,1364378516,1462712819,1464067685,1464067704,
  1469621058,1473971765,
  1455736924,1176388892,1206156982,1301308825,1301308832,1301308837,
  1301308840,1301308850,1301308857,1301308860,1301308882,1301308917,
  // Covered pavements at the retail block and L-shaped apartment arcade.
  1189418013,1303521398,1302509213,1302509215
];

// Portal stations in metres along the mapped bore. A guessed approach
// sometimes cut through the carriageway above. The surveyed entries keep
// the upper roads on solid ground, including the oblique Circular Sul exits.
// End stations at the last mapped point are expressed relative to its end.
const portals=new Map([
  [293427546,[3.55]], [293427935,[3.65,29.21]], [304390666,[3.65]],
  [330223817,[3.5,20.99]], [394410408,[0,32.62]], [470173908,[0,24.21]],
  [470173905,[0,51.08]], [470173907,[0,55.88]], [582860781,[3.56,35.56]],
  [170673534,[-2.63,15.29]]
]);
export function fitPortals(path){
  const pair=portals.get(path.osm);
  if(!pair)return;
  path.portalA=pair[0];
  if(pair[1]!==undefined)path.portalB=Math.min(path.length,pair[1]);
}

// At these branches the side street starts on the ramp, below the local
// ground. Give it a matching lane and walls instead of blocking its turn.
function branch(infra,osm,index,length,atEnd){
  const path=infra.byOsm.get(osm),w=infra.w,r=w.roads[index];
  if(!path||!r)return;
  const start=atEnd?path.length:0;
  const joint=path.points.find(q=>Math.abs(q.s-start)<.01);
  if(!joint||Math.hypot(joint.x-r.p[0],joint.z-r.p[1])>.05)return;
  const id=infra.routes.length;
  const road={...r,passage:id};
  const link={id,road,roads:[road],name:r.name,osm:null,tunnel:true,walk:false,rail:false,
    startLinks:[path.road],endLinks:[],portalA:Infinity,portalB:null,start:0,points:[],fork:true};
  const points=link.points;
  let d=0;
  for(let i=2;i<r.p.length&&d<length;i+=2){
    const x=r.p[i-2],z=r.p[i-1],X=r.p[i],Z=r.p[i+1];
    const len=Math.hypot(X-x,Z-z),used=Math.min(len,length-d);
    const n=Math.ceil(used/2.1);
    const node=w.nodes.get(Math.round(x*10)*200000+Math.round(z*10));
    const e=node.edges.find(e=>e.road===r&&e.bx===X&&e.bz===Z);
    if(e)(e.ramps??=[]).push(id);
    for(let k=i===2?0:1;k<=n;k++){
      const t=used*k/n/len;
      points.push({x:mix(x,X,t),z:mix(z,Z,t),s:d+t*len,half:r.width*.5+.51,lane:r.width,road});
    }
    d+=used;
  }
  link.length=link.end=d;
  const dir=(a,b)=>heading(b.x-a.x,b.z-a.z);
  for(let i=0;i<points.length;i++){
    const p=points[i],a=i?dir(points[i-1],p):dir(p,points[1]);
    const b=points[i+1]?dir(p,points[i+1]):a;
    const turn=angDif(a,b)*.5;
    p.angle=a+turn;p.rx=Math.cos(p.angle)/Math.cos(turn);p.rz=Math.sin(p.angle)/Math.cos(turn);
    p.ground=w.height(p.x,p.z);
    const t=clamp((p.s-3)/(d-3),0,1);
    p.h=mix(joint.h,p.ground+.04,t);
    if(atEnd&&p.s<14){
      // Stay flush with the outgoing lane until the splitter clears it.
      const prev=path.points.filter(q=>q.s<=start+p.s).at(-1);
      const next=path.points[path.points.indexOf(prev)+1];
      if(next)p.h=mix(prev.h,next.h,(start+p.s-prev.s)/(next.s-prev.s));
    }
    p.delta=p.h-p.ground;p.progress=clamp(-p.delta/path.depth,0,1);
  }
  path.fork=true;
  (atEnd?path.endLinks:path.startLinks).push(road);
  infra.routes.push(link);
}
export function connectLowerTurns(infra){
  // Append after the station accesses to keep save-game identifiers stable.
  branch(infra,582860781,10904,43,false);
  branch(infra,470173907,2154,30,true);
}
