import {frame} from '../../core/math.js';

// Road 15686, from the service drive (18448) towards Rua de Barros.
// Distances run north along the straight, positive offsets face the houses.
export const universityAngle=Math.atan2(-82,14.4);
export const universityPoint=frame(2621.2,-1279.5,universityAngle);
export const universityBays=[[8.6,15],[17.5,23.2],[34,40.1],[42.6,49],[60,66.6]];

// OSM hump 512536265. The March 2024 views show a chequered granite
// crossing here, separate from the painted zebra on Rua de Barros.
export const barrosTable={x:2638.9,z:-1397.6,dir:.04,half:3.3,length:4.8,ramp:.9};
export const barrosInlets=[-1389.1,-1390.35,-1391.6].map(z=>[2643.45-(z+1390)*.054,z]);
export const barrosTrees=[[2643.72,-1401.3],[2645.62,-1409.8]];

// Way 1355980549. Along the bend only the campus (negative) side has a walk.
export const bendAngle=Math.atan2(-41.4,11.1),bendPoint=frame(2639.5,-1420.5,bendAngle);
export const towerBases=[[2632.5,-1437.7],[2616.5,-1436]];
export const sportsTowers=[[2568,-1107],[2554,-1121]];
export const sportsArms=[[24.5,15],[28,18],[31.2,12]];
export const towerAngle=.2,towerRadius=2.58;
export const liftGate=[2621,-1421.6],gateAngle=Math.PI/2-.06;
export const humpSign=bendPoint(37,-4.96),cabinet=bendPoint(23,-5.24);
export const blankBoard=bendPoint(3.1,5.6);

// Short lengths follow the hill. The wall steps back at the bus stop.
// The front garden walls leave pedestrian openings and the side drives clear.
export const universityWalls=[];
function wall(a,b,height,depth=.4,kind='stone'){
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
  const span=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(span/2.8),length=span/n;
  const at=frame(...a,angle);
  for(let i=0;i<n;i++){
    const [x,z]=at((i+.5)*length,0);
    universityWalls.push({x,z,length,depth,height,kind,angle});
  }
}
function run(from,to,offset,height,depth,kind){
  wall(universityPoint(from,offset),universityPoint(to,offset),height,depth,kind);
}
run(0,18,-5.64,1.34);
run(18,44,-5.64,1.56);
run(44,72,-5.64,1.28);
wall(universityPoint(72,-5.64),universityPoint(72,-6.45),1.18);
run(72,87,-6.45,1.18);
// Follow the bend past Barros, leaving the mouth of 4994 clear.
const corner=[2631.4,-1374],crossing=[2633.3,-1397.8];
wall(universityPoint(87,-6.45),corner,1.18);
wall(corner,crossing,1.43);
wall(crossing,[2633.8,-1416.4],1.22);
// Both returns frame the private service drive. Keep the uphill pavement
// continuous inside the surveyed line of the retaining wall (365704587).
wall([2633.8,-1416.4],[2621,-1418.6],1.22);
wall([2620.9,-1424.2],[2634.6,-1426.3],1.03);
wall([2634.6,-1426.3],[2636.6,-1434.8],1.03);
wall([2636.6,-1434.8],[2639.8,-1445.7],1.19);
wall([2639.8,-1445.7],[2645.2,-1462.1],1.27);
// 362880730 and 220410946. Set the inner corner back from the packed
// carriageway. The private wicket at 3671215382 stays shut.
const bendCorner=bendPoint(5.3,3.62),fenceStart=bendPoint(29.85,3.66);
wall([2655.6,-1423.7],bendCorner,1.94,.39,'rough');
wall(bendCorner,fenceStart,2.01,.39,'ivy');
wall(fenceStart,[2651.35,-1451],2.08,.22,'picket');
wall([2651.35,-1451],[2651.65,-1452],2.08,.13,'wicket');
wall([2651.65,-1452],[2653.5,-1458.1],2.08,.22,'picket');
wall([2653.5,-1458.1],[2654.2,-1459.7],1.82,.3,'rough');
wall([2654.2,-1459.7],[2673.6,-1461.4],1.82,.3,'rough');
for(const start of [6.3,32.2,58.4]){
  run(start,start+4.9,10.36,.98,.2,'garden');
  run(start+6.6,start+13.2,10.36,.98,.2,'garden');
  run(start+13.2,start+16.7,10.36,1.32,.1,start<10?'ochre':'iron');
}

export function universityRoad(road){
  // Single lift gate 2406722237 controls the only access to the private
  // loop. Neither the drive nor its interior should attract public traffic.
  if((road.index===4994||road.index===4995)&&road.info&128)road.gated=true;
  if(road.index===15687&&road.name==='Rua da Universidade'){
    road.walkOffset=-4.4;
    road.plantedSide=()=>false;
    road.noParking=true;
  }
  // The mapped garage entrance (3671215378) is on the solid façade of
  // 180027673. End the simulated driveway at the last clear approach node.
  if(road.index===6559&&road.p[0]===2672.6&&road.p[1]===-1465.2)road.p=road.p.slice(2);
}

export function universityBounds(w){
  w.solid(...liftGate,4.55,.18,gateAngle,1.04);
  w.solid(...humpSign,.09,.09,0,2.94);
  w.solid(...cabinet,.93,.34,bendAngle,.93);
  w.solid(...blankBoard,3.4,.14,.08,3.15);
  for(const [x,z] of towerBases){
    const at=frame(x,z,towerAngle);
    for(const i of [-towerRadius,towerRadius])for(const j of [-towerRadius,towerRadius])
      w.solid(...at(i,j),.69,.69,towerAngle,1.15);
  }
  for(const [x,z] of barrosInlets)w.solid(x,z,.72,.72,.054,1.105);
  for(const p of universityWalls){
    w.solid(p.x,p.z,p.length,p.depth,p.angle,p.height);
  }
}
