import {meetingDeck,meetingStair} from './criticalMeetings.js';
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
// Both flights continue straight across the three front gables. The
// surrounding office stays at reception height, including the rear link.
const gables=criticalBlocks.find(b=>b.id==='expeditors').hall;
export const longRooms={left:gables.left,right:gables.right,back:13.6,front:20};
export const bathroom={left:-2.18,right:.12,back:11.32,front:longRooms.back,door:12.48,opening:1.04};
export const gardenOffice={left:-27.9,right:2.4,back:-29.8,front:longRooms.back};
// Estimated footprint on the outer side of the garden workspace. The
// two risers, desk and surrounding aisle share these hall coordinates.
export const trainingRoom={left:-4.68,right:.35,front:1.96,back:11.54,
  windows:[4.59,7.36],door:[9.61,11.12],platform:3.98,tread:.32,rise:.15};
// Local training-room Z points along the hall's +X axis in all three suites.
export const trainingOffsets=[-17.60,-27.35,-36.93],trainingZ=8.895;
export function trainingRise(u,v){
  const {left,right,front,back,platform,tread,rise}=trainingRoom;
  const [x,z]=criticalLocal(u,v);
  if(trainingZ-z<left||trainingZ-z>right)return 0;
  for(const offset of trainingOffsets){
    const t=x-offset;
    if(t>=front&&t<back)return t<=platform?2*rise:t<=platform+tread?rise:0;
  }
  return 0;
}
export const rearLink=criticalBlocks.find(b=>b.id==='patioLink').hall;
// Sloping glass spans the ridge above each furnished office. Each strip
// gives its two longitudinal limits and the fraction of the half-span.
export const officeRoof={x:19.4,r:10.602,peak:8.48,rise:1.27,
  lights:[[-4.02,-1.87,.174],[-1.87,8.52,.31],[8.52,10.36,.231],[10.36,12.42,.118]]};
export const gardenCeiling=4.78;
export const gardenRoof={x:-2.65,r:5.05,peak:8.92,rise:1.26,
  lights:[[-6.3,-3.6,.956],[-1.14,1.72,.956]]};
// Hall coordinates shared by the exterior reveals and the clear inner panes.
export const officeWindows=[
  ...[16.31].map(x=>({x,z:20.2,y:4.55,w:1.84,h:2.21})),
  ...[-2,-1,0,1,2].map(i=>({x:19.4+i*3.97,z:-12.6,y:4.1,w:2.28,h:2.83})),
  {x:5.8,z:rearLink.back,y:3.952,w:6.387,h:3.28}
];
// Build the wall around each bay so the office can be seen through it.
export function officeWallPanels(left,right,z,side,top){
  const panels=[];
  const fill=(a,c,bottom,height)=>{
    if(c>a&&height>bottom)panels.push([(a+c)/2,(height+bottom)/2,z-side*.08,c-a,height-bottom,.16]);
  };
  let cursor=left;
  for(const win of officeWindows){
    if(win.z!==z||win.x<left||win.x>right)continue;
    const {x,w,h,y}=win,l=x-w/2,r=x+w/2;
    fill(cursor,l,receptionLevel,top);
    fill(l,r,receptionLevel,y-h/2);
    fill(l,r,y+h/2,top);
    cursor=r;
  }
  fill(cursor,right,receptionLevel,top);
  return panels;
}

export const shopBays=Array.from({length:6},(_,i)=>gables.left+(i+.5)*5.05);
export const kitchenWindows=shopBays.flatMap(x=>[x-.831,x+.831]);
export const inLongRoom=(x,z)=>x>=longRooms.left&&x<longRooms.right&&z>=longRooms.back&&z<=longRooms.front;
export const serviceBins=[[-28.46,-30.58,0x307673],[-30.04,-30.58,0x43698b]];

// From the public walk beside the west gable, through the open ground
// floor of the short link, then left around the corner into the café yard.
export const yardWalk=[96,55,...[[32.23,-7],[32.23,-12.85],[30.94,-15.42],[22,-15.42],
  [17.6,-15.42],[17.6,-21],[17.6,-25.23],[13,-25.23]].flatMap(p=>criticalFrame(...p))];
// Carry the roof into the angled wall of the lab at both ends of the joint.
export const stairRise=.16,receptionLevel=14*stairRise;
export const bridgeLevel=-6;
export const yardBridge={x:33.15,z:-10.771,width:7.21,depth:3.865,soffit:receptionLevel-.2};
export const yardSign={x:38.2,z:25.48,width:2.69};
export const yardHedges=[
  [23.84,-17.11,9.23,.71],[19.65,-20.3,.77,5.77],[16.18,-28.43,.78,3.98],
  [9.07,-27.3,9.1,.76],[13.31,-30.07,.75,5.55],[4.54,-21.95,.76,6.92]
];

// The flight from the pavement turns left before the last four steps.
// Treads and landings are used by both the mesh and the foot controller.
export const stairFoot=criticalFrame(14.4,26.3);
const minU=criticalFrame(16,20)[0],maxU=criticalFrame(9,27)[0];

// The garden opens to reception. Only the stair core remains enclosed.
export const lightwell={x:5.8,z:3.75,width:6.8,depth:15.7};
// Offsets in the lightwell frame. The table stands on the deck next
// to the folded metal façade, clear of the main path from reception.
export const picnic={x:1.415,z:-1.98,seatOffset:.857,deckX:1.861,width:3.05,depth:4.67};
export const stairCore={x:11.065,z:24.365,width:3.99,depth:3.05,height:2.37};
export const treads=[];
for(let i=0;i<10;i++)treads.push([13.2,15.6,26.3-(i+1)*.36,26.3-i*.36,(i+1)*stairRise]);
treads.push([13.2,15.6,20.2,22.7,10*stairRise]);
for(let i=0;i<4;i++)treads.push([13.2-(i+1)*.32,13.2-i*.32,20.2,22.7,(i+11)*stairRise]);
treads.push([9.2,11.92,20.2,22.7,receptionLevel]);
// The dark floor occupies the top landing. The last outside steps run
// along -X. Turn towards -Z through the second door into reception.
const [left,right,back,front]=treads.at(-1);
export const vestibule={x:10.62,z:(back+front)/2,side:front-back,opening:1.6,ceiling:2.82};
export const entranceDoors=[
  {x:vestibule.x+vestibule.side/2,z:vestibule.z,a:-Math.PI/2},
  {x:vestibule.x,z:back,a:0}
];
// The waiting room runs all the way from the glazed garden to the
// exterior wall. Both stairs begin beyond it, inside the first gable.
export const kitchenStep=.17,kitchenLevel=4*kitchenStep;
export const flights={start:9.36,downEnd:6.30,divider:19.75,front:21.55,well:2.4,
  upStart:3.94,upEnd:2.5,back:15.05,upFront:16.25};
export const kitchenTreads=Array.from({length:4},(_,i)=>({x:flights.upStart-(i+.5)*.36,h:(i+1)*kitchenStep}));
export const lowerOffice=-5,lowerDrop=1.49;
export const downTreads=Array.from({length:9},(_,i)=>({x:flights.start-(i+.5)*.34,h:-(i+1)*lowerDrop/9}));
export const onDownFlight=(x,z)=>x>=flights.well&&x<flights.start&&z>=flights.divider&&z<=flights.front;
export const inLowerRoom=(x,z)=>inLongRoom(x,z)||onDownFlight(x,z)||x>=2.4&&x<=5.25&&z>=18.8&&z<=19.75;
export function lowerHeight(x,z){
  return onDownFlight(x,z)?-lowerDrop*Math.min(9,1+Math.floor((flights.start-x)/.34))/9:-lowerDrop;
}
export function kitchenHeight(u,v){
  if(u<123||u>164||v<39||v>65)return null;
  const [x,z]=criticalLocal(u,v);
  if(onDownFlight(x,z)||x>=2.4&&x<5.25&&z>=18.8&&z<19.75)return receptionLevel+lowerHeight(x,z);
  if(x>=flights.upEnd&&x<flights.upStart&&z>=flights.back&&z<=flights.upFront)
    return receptionLevel+kitchenStep*(1+Math.floor((flights.upStart-x)/.36));
  if(inLongRoom(x,z)||x>=2.4&&x<5.25&&z>=16.25&&z<18.8||x>=2.4&&x<2.5&&z>=15.05&&z<16.25)return receptionLevel+kitchenLevel;
  return null;
}
export function officeHeight(u,v){
  if(u<89||u>177||v<30||v>111)return null;
  const [x,z]=criticalLocal(u,v);
  if(x>=left&&x<=right&&z>=back&&z<=front)return vestibule.ceiling;
  if(inLongRoom(x,z))return kitchenLevel+2.96;
  if(x>=rearLink.left&&x<rearLink.right&&z>=rearLink.back&&z<rearLink.front)return 3;
  if(x>=bathroom.left&&x<2.4&&z>=bathroom.back&&z<bathroom.front)return 3;
  if(x>=gardenOffice.left&&x<2.4&&z>=gardenOffice.back&&z<gardenOffice.front)
    return z>=trainingZ-trainingRoom.right&&x<trainingOffsets[0]+trainingRoom.back?3:gardenCeiling;
  if(x>=-35&&x<gardenOffice.left&&z>=8.54&&z<=13.6)return 3;
  if(x>=9.2&&x<=29.6&&z>=-12.6&&z<=20.2){
    if(z>=-.25&&z<=5&&(x<=16.75||x>=22.25||z>=meetingStair.end))return meetingDeck-.18;
    if(x<15.15&&z>11.6)return 3;
    return 4.89;
  }
  if(x>=2.4&&x<9.2&&z>=11.6&&z<=21.55)return 3;
  return null;
}
export function gardenHeight(u,v){
  if(u<115||u>135||v<47||v>72)return null;
  const [x,z]=criticalLocal(u,v);
  if(x<2.4||x>9.2||z< -4.1||z>11.6)return null;
  const deck=z>=7.785||Math.abs(x-lightwell.x)<.804||
    Math.abs(x-lightwell.x-picnic.deckX)<=picnic.width/2&&Math.abs(z-lightwell.z-picnic.z)<=picnic.depth/2;
  return receptionLevel+(deck?.081:0);
}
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
