import {frame,rect} from '../../core/math.js';

// Facing Génesis from Rua do Saber, local X runs right towards the pine.
// The two halls have different roof spans and meet around an open patio.
export const criticalAngle=Math.PI+.408;
export const criticalFrame=frame(129,65,criticalAngle);
const c=Math.cos(criticalAngle),s=Math.sin(criticalAngle);
export function criticalLocal(u,v){
  return [(u-129)*c+(v-65)*s,(v-65)*c-(u-129)*s];
}

// Bounds of the linked halls, in the same frame as the stairs and roof.
// Keep the opening between reception and the rear link out of the footprint.
export const criticalBlocks=[
  // id, left, right, back, front, ridge above the foot of the stairs
  ['critical',9.2,29.6,-12.6,20.2,8.48],
  ['reception',2.4,9.2,11.6,21.55,5.86],
  ['patioLink',2.4,9.2,-12.6,-4.1,6.17],
  ['expeditors',-27.9,2.4,-29.8,21,8.92],
  ['dispatch',-35,-27.9,-29.8,14.4,7.23],
  ['loading',-17.8,2.4,-34.2,-29.8,8.92],
  ['southLink',-17.8,2.4,-39.55,-34.2,6.53]
].map(([id,left,right,back,front,height])=>{
  const [x,z]=criticalFrame((left+right)/2,(back+front)/2);
  const width=right-left,depth=front-back,a=criticalAngle;
  const placeId=id==='patioLink'||id==='southLink'?'patio':'critical';
  return {id,x,z,width,depth,height,a,ring:rect(x,z,width,depth,a),placeId,
    hall:{left,right,back,front}};
});

// Two of the three gables carry on over the raised rear loading bay.
export const loadingHall=criticalBlocks.find(b=>b.id==='loading').hall;
export const serviceBins=[[-28.46,-30.58,0x307673],[-30.04,-30.58,0x43698b]];

// From the public walk beside the west gable, through the open ground
// floor of the short link, then left around the corner into the café yard.
export const yardWalk=[96,55,...[[32.23,-7],[32.23,-12.85],[30.94,-15.42],[22,-15.42],
  [17.6,-15.42],[17.6,-21],[17.6,-25.23],[13,-25.23]].flatMap(p=>criticalFrame(...p))];
// Carry the roof into the angled wall of the lab at both ends of the joint.
export const yardBridge={x:33.15,z:-10.771,width:7.21,depth:3.865,soffit:4.32};
export const yardSign={x:38.2,z:25.48,width:2.69};
export const yardHedges=[
  [23.84,-17.11,9.23,.71],[19.65,-20.3,.77,5.77],[16.18,-28.43,.78,3.98],
  [9.07,-27.3,9.1,.76],[13.31,-30.07,.75,5.55],[4.54,-21.95,.76,6.92]
];

// The flight from the pavement turns left before the last four steps.
// Treads and landings are used by both the mesh and the foot controller.
export const stairFoot=criticalFrame(14.4,26.3);
const minU=criticalFrame(16,20)[0],maxU=criticalFrame(9,27)[0];
export const stairRise=.16,receptionLevel=14*stairRise;
// These spaces are enclosed on every side. Exclude them from map pins
// and landings so the player always has a path back to the public walk.
export const lightwell={x:5.8,z:3.75,width:6.8,depth:15.7};
export const stairCore={x:11.065,z:24.365,width:3.99,depth:3.05,height:2.37};
export const treads=[];
for(let i=0;i<10;i++)treads.push([13.2,15.6,26.3-(i+1)*.36,26.3-i*.36,(i+1)*stairRise]);
treads.push([13.2,15.6,20.2,22.7,10*stairRise]);
for(let i=0;i<4;i++)treads.push([13.2-(i+1)*.32,13.2-i*.32,20.2,22.7,(i+11)*stairRise]);
treads.push([9.2,11.92,20.2,22.7,receptionLevel]);
export function stairHeight(u,v){
  if(u<minU||u>maxU||v<33||v>46)return null;
  const [x,z]=criticalLocal(u,v);
  for(const [l,r,b,f,y] of treads)if(x>=l&&x<=r&&z>=b&&z<=f)return y;
  return null;
}

// Start and end points, cap elevations at either end, thickness.
// The long white return screens the raised landing from the street.
export const stairWalls=[
  [15.69,20.2,15.69,22.7,2.49,2.49,.18],
  [15.69,22.7,15.69,26.3,2.49,.91,.18],
  [13.06,22.84,13.06,26.3,2.85,1.04,.28],
  [9.07,21.5,9.07,22.84,3.21,3.21,.26],
  [9.07,22.84,13.06,22.84,3.21,2.85,.28],
  [9.07,22.84,9.07,25.89,3.21,2.37,.28],
  [9.07,25.89,13.06,25.89,2.37,2.37,.28]
];
